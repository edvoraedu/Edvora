import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RefreshCw,
  AlertTriangle,
  Lock,
  Unlock,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  ShieldAlert,
  EyeOff,
} from 'lucide-react';
import { studentApi, formatClock } from '../utils/videoApi';
import { SESSION_REVOKED_EVENT } from '../utils/studentSession';

// ============================================================================
// SecureVideoPlayer
//
// Plays a YouTube-hosted lesson inside Edvora with:
//   * backend-authorised, short-lived playback tokens (video id is fetched
//     only after the token check and is never shown in the UI)
//   * custom controls, no YouTube links/buttons clickable, no download/PiP
//   * moving + tiled forensic watermark with student name/ID/phone, session & live time
//   * instant blur + lock privacy shield on screen-capture shortcuts, tab/window
//     focus loss, DevTools opening, Print, PiP, or getDisplayMedia capture attempts
//   * automatic pause + audio mute while locked, cooldown & session strike tracking
//   * automatic retry with exponential backoff, token refresh, resume position
//   * tracking events (started / progress / error / security / ended)
//
// Honest limits: YouTube has no DRM. No browser JS can 100% block OS-level
// screen recorders or external cameras, so this provides multi-layer active
// deterrence, instant blur-lock on focus/capture events, and forensic traceability.
// ============================================================================

const MAX_AUTO_RETRIES = 4;
const LOAD_TIMEOUT_MS = 20000;
const HEARTBEAT_EVERY_S = 15;
const MAX_SECURITY_STRIKES = 5;

// Errors that retrying will not fix
const NON_RETRYABLE = new Set([
  'NOT_ENROLLED', 'VIDEO_UNAVAILABLE', 'VIDEO_PROCESSING', 'NO_VIDEO', 'NOT_FOUND',
  'VIDEO_NOT_FOUND', 'EMBED_BLOCKED', 'INVALID_PARAM', 'SERVER_NOT_CONFIGURED', 'BAD_REQUEST',
  'ACCESS_EXPIRED', 'NOT_YET_OPEN', 'VIEW_LIMIT_REACHED',
  'SESSION_REPLACED', 'SESSION_EXPIRED',
]);

// Teacher-set locks (time period / view limit)
const LOCK_CODES = ['ACCESS_EXPIRED', 'NOT_YET_OPEN', 'VIEW_LIMIT_REACHED'];

const YT_ERRORS = {
  2: { code: 'INVALID_PARAM', message: 'The video reference is invalid.', retryable: false },
  5: { code: 'HTML5_ERROR', message: 'The video could not be played in this browser.', retryable: true },
  100: { code: 'VIDEO_NOT_FOUND', message: 'The original video was removed or made private by the owner.', retryable: false },
  101: { code: 'EMBED_BLOCKED', message: 'The video owner does not allow this video to be played inside other websites.', retryable: false },
  150: { code: 'EMBED_BLOCKED', message: 'The video owner does not allow this video to be played inside other websites.', retryable: false },
};

const UNAVAILABLE_MESSAGES = {
  VIDEO_NOT_FOUND: 'This video is currently unavailable. Your teacher has been notified.',
  EMBED_BLOCKED: 'This video cannot be played right now. Your teacher needs to enable embedding.',
  VIDEO_UNAVAILABLE: 'Your teacher has temporarily disabled this video. Please try again later.',
  VIDEO_PROCESSING: 'This video is still processing. Please check back later.',
  NOT_ENROLLED: 'You are not enrolled in this course.',
  ACCESS_EXPIRED: 'The viewing period for this video has expired. Contact the institute for special access.',
  NOT_YET_OPEN: 'This video is not open for viewing yet.',
  VIEW_LIMIT_REACHED: 'You have reached the maximum number of views for this video. Contact the institute for special access.',
  REGISTRATION_PAYMENT_REQUIRED: 'Please pay your one-time registration fee and upload your slip in My Payments to unlock videos.',
  MONTHLY_PAYMENT_REQUIRED: 'Please pay your monthly fee for this subject and upload your slip in My Payments to unlock videos.',
  SESSION_REPLACED: 'You were signed out because your account was logged in on another device. Only 1 active device is allowed at a time.',
  SESSION_EXPIRED: 'Your session has ended. Please sign in again.',
};

const LOCK_COPY = {
  focus_lost: {
    title: 'Video Blurred & Locked (Focus Lost)',
    detail: 'Playback paused and blurred because you switched away from the lesson window or opened another app/overlay.',
    detailSi: 'වෙනත් app එකකට හෝ window එකකට මාරු වූ නිසා ආරක්ෂාව සඳහා video එක blur වී lock කර ඇත.',
  },
  tab_hidden: {
    title: 'Video Blurred & Locked (Tab Switched)',
    detail: 'Playback paused and blurred while this lesson tab was in the background.',
    detailSi: 'වෙනත් tab එකකට මාරු වූ නිසා ආරක්ෂාව සඳහා video එක blur වී lock කර ඇත.',
  },
  printscreen: {
    title: 'Screen Capture Blocked — Video Locked',
    detail: 'Screenshot attempts are strictly prohibited on paid lessons. This attempt has been logged with your Student ID.',
    detailSi: 'Screenshot හෝ Screen Record ගැනීම තහනම්ය. මෙම උත්සාහය ඔබේ Student ID සමඟ සටහන් කර ඇත.',
  },
  screenshot_shortcut: {
    title: 'Screen Capture Blocked — Video Locked',
    detail: 'Screen capture shortcuts are disabled during paid lessons. This event has been reported to your teacher.',
    detailSi: 'Screen capture shortcuts භාවිතය තහනම්ය. ආරක්ෂාව සඳහා video එක lock කර ඇත.',
  },
  screen_recorder_shortcut: {
    title: 'Screen Recording Blocked — Video Locked',
    detail: 'Screen recording shortcuts (Game Bar / Recorder) are strictly prohibited and logged to the institute.',
    detailSi: 'Screen Recording භාවිතය තහනම්ය. ඔබේ Student ID සහ මෙම උත්සාහය ආයතනය වෙත වාර්තා කර ඇත.',
  },
  screen_capture_api: {
    title: 'Browser Screen Recording Blocked',
    detail: 'Browser screen capture / recording was blocked. Paid lessons cannot be recorded or shared.',
    detailSi: 'Browser screen recording අවහිර කර ඇත. ගෙවූ පාඩම් record කිරීම තහනම්ය.',
  },
  devtools_shortcut: {
    title: 'Developer Tools Blocked — Video Locked',
    detail: 'Developer tools are not permitted while watching protected lessons.',
    detailSi: 'Developer Tools භාවිතය අවහිර කර ඇත. නැරඹීමට පෙර ඒවා වසා දමන්න.',
  },
  devtools_opened: {
    title: 'Inspector / Side Panel Detected — Video Locked',
    detail: 'Close browser developer tools or capture side panels before resuming the lesson.',
    detailSi: 'Developer tools හෝ අමතර capture panel වසා දමා නැවත පාඩම අරඹන්න.',
  },
  print_attempt: {
    title: 'Printing Blocked — Video Locked',
    detail: 'Printing or saving lesson pages as PDF is disabled.',
    detailSi: 'පාඩම print කිරීම හෝ PDF ලෙස save කිරීම තහනම්ය.',
  },
  pip_attempt: {
    title: 'Picture-in-Picture Blocked — Video Locked',
    detail: 'Floating / Picture-in-Picture video mode is disabled to protect lesson content.',
    detailSi: 'Picture-in-Picture mode අවහිර කර ඇත.',
  },
  repeated_violations: {
    title: 'Lesson Session Locked',
    detail: 'Playback was stopped due to repeated screen capture / security alerts. Your teacher & admin have been notified.',
    detailSi: 'නැවත නැවතත් screen capture උත්සාහයන් හඳුනාගත් නිසා මෙම පාඩම් session එක අගුළු දමා ඇත.',
  },
};

// ---------- YouTube IFrame API loader (singleton) ----------
let ytApiPromise = null;
const loadYouTubeApi = () => {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ytApiPromise = null;
      reject(Object.assign(new Error('Video service did not respond'), { code: 'PLAYER_LOAD_TIMEOUT', retryable: true }));
    }, 15000);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      if (typeof prev === 'function') prev();
      resolve(window.YT);
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = () => {
      clearTimeout(timer);
      ytApiPromise = null;
      tag.remove();
      reject(Object.assign(new Error('Could not reach the video service'), { code: 'PLAYER_SCRIPT_ERROR', retryable: true }));
    };
    document.head.appendChild(tag);
  });
  return ytApiPromise;
};

const newAttemptId = () => {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `a${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
};

// Reverse of the server's light masking (see videoController.maskReference)
const unmaskReference = async (ref, sessionId) => {
  const key = new Uint8Array(await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(sessionId)));
  const bin = atob(ref);
  let out = '';
  for (let i = 0; i < bin.length; i++) out += String.fromCharCode(bin.charCodeAt(i) ^ key[i % key.length]);
  return out;
};

const WATERMARK_SPOTS = [
  { left: '6%', top: '8%' },
  { left: '54%', top: '10%' },
  { left: '26%', top: '26%' },
  { left: '60%', top: '34%' },
  { left: '8%', top: '48%' },
  { left: '34%', top: '50%' },
  { left: '58%', top: '62%' },
  { left: '14%', top: '72%' },
  { left: '42%', top: '78%' },
  { left: '8%', top: '84%' },
];

const posKey = (lessonId) => `edvora_video_pos_${lessonId}`;

const formatNowTime = () => {
  const d = new Date();
  return d.toLocaleTimeString('en-GB', { hour12: false });
};

export default function SecureVideoPlayer({ lessonId, title, onProgress, onLocked }) {
  const containerRef = useRef(null);
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const sessionRef = useRef(null);
  const attemptIdRef = useRef(null);
  const inFlightRef = useRef(false);
  const retryCountRef = useRef(0);
  const timersRef = useRef({});
  const lastPosRef = useRef(0);
  const watchedAccRef = useRef(0);
  const lastTickRef = useRef(0);
  const tickCountRef = useRef(0);
  const startedReportedRef = useRef(false);
  const failureReportedRef = useRef(false);
  const mountedRef = useRef(true);
  const runAttemptRef = useRef(() => {});

  const [phase, setPhase] = useState('idle'); // idle|starting|loading|ready|playing|paused|retrying|error|unavailable|ended
  const [message, setMessage] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [retryIn, setRetryIn] = useState(0);
  const [time, setTime] = useState({ current: 0, duration: 0 });
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [watermark, setWatermark] = useState(null);
  const [spot, setSpot] = useState(0);
  const [clockText, setClockText] = useState(formatNowTime);
  const [securityWarning, setSecurityWarning] = useState('');

  // Active blur + lock shield state
  const [lockState, setLockState] = useState(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const lockStateRef = useRef(lockState);
  lockStateRef.current = lockState;
  const wasMutedBeforeLockRef = useRef(false);
  const strikeCountRef = useRef(0);
  const lastCaptureTsRef = useRef(0);
  const viewportBaselineRef = useRef({
    dw: typeof window !== 'undefined' ? Math.max(0, window.outerWidth - window.innerWidth) : 0,
    dh: typeof window !== 'undefined' ? Math.max(0, window.outerHeight - window.innerHeight) : 0,
    dpr: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    fsTransitionUntil: 0,
  });

  const onLockedRef = useRef(onLocked);
  onLockedRef.current = onLocked;

  const isPlayerVisiblePhase = (p) => ['loading', 'ready', 'playing', 'paused', 'ended'].includes(p);

  const clearTimer = (name) => {
    const t = timersRef.current[name];
    if (t) {
      clearTimeout(t);
      clearInterval(t);
      delete timersRef.current[name];
    }
  };
  const clearAllTimers = () => Object.keys(timersRef.current).forEach(clearTimer);

  const captureViewportBaseline = useCallback(() => {
    viewportBaselineRef.current = {
      ...viewportBaselineRef.current,
      dw: Math.max(0, window.outerWidth - window.innerWidth),
      dh: Math.max(0, window.outerHeight - window.innerHeight),
      dpr: window.devicePixelRatio || 1,
    };
  }, []);

  // ---------- tracking events ----------
  const sendEvent = useCallback((type, extra = {}, { keepalive = false } = {}) => {
    const s = sessionRef.current;
    if (!s) return Promise.resolve();
    return studentApi(`/students/videos/${lessonId}/events`, {
      method: 'POST',
      keepalive,
      body: { sessionId: s.sessionId, type, position: Math.floor(lastPosRef.current || 0), ...extra },
    }).catch(() => {});
  }, [lessonId]);

  const flushProgress = useCallback((extra = {}, opts) => {
    const watched = Math.round(watchedAccRef.current);
    watchedAccRef.current = 0;
    const duration = playerRef.current?.getDuration?.() || 0;
    return sendEvent('progress', { watchedSeconds: watched, durationSeconds: Math.round(duration), ...extra }, opts);
  }, [sendEvent]);

  const destroyPlayer = () => {
    try {
      playerRef.current?.destroy?.();
    } catch {
      // ignore
    }
    playerRef.current = null;
    if (hostRef.current) hostRef.current.innerHTML = '';
  };

  // ---------- failure handling with exponential backoff ----------
  const handleFailure = useCallback((err) => {
    if (!mountedRef.current) return;
    clearTimer('load');
    const code = err?.code || 'PLAYBACK_ERROR';
    const msg = err?.message || 'Video failed to load';
    const retryable = !NON_RETRYABLE.has(code) && (err?.retryable !== false);

    if (!retryable) {
      destroyPlayer();
      if (!failureReportedRef.current) {
        failureReportedRef.current = true;
        sendEvent('error', { code, message: msg, fatal: true });
      }
      const unavailable = ['VIDEO_UNAVAILABLE', 'VIDEO_PROCESSING', 'VIDEO_NOT_FOUND', 'EMBED_BLOCKED', 'NO_VIDEO', 'NOT_FOUND', ...LOCK_CODES].includes(code);
      if (LOCK_CODES.includes(code)) onLockedRef.current?.(code);
      setErrorCode(code);
      setPhase(unavailable ? 'unavailable' : 'error');
      setMessage(UNAVAILABLE_MESSAGES[code] || msg);
      return;
    }

    if (retryCountRef.current >= MAX_AUTO_RETRIES) {
      destroyPlayer();
      if (!failureReportedRef.current) {
        failureReportedRef.current = true;
        sendEvent('error', { code, message: `${msg} (gave up after ${MAX_AUTO_RETRIES} automatic retries)`, fatal: true });
      }
      setPhase('error');
      setMessage(`${msg}. Please check your internet connection and click "Try Again".`);
      return;
    }

    sendEvent('error', { code, message: msg, fatal: false });
    retryCountRef.current += 1;
    const base = err?.retryAfter ? err.retryAfter * 1000 : Math.min(16000, 1000 * 2 ** (retryCountRef.current - 1));
    const delay = base + Math.floor(Math.random() * 400);
    setPhase('retrying');
    setMessage(msg);
    setRetryIn(Math.ceil(delay / 1000));
    clearTimer('countdown');
    timersRef.current.countdown = setInterval(() => setRetryIn((v) => Math.max(0, v - 1)), 1000);
    clearTimer('retry');
    timersRef.current.retry = setTimeout(() => {
      clearTimer('countdown');
      runAttemptRef.current(false);
    }, delay);
  }, [sendEvent]);

  // ---------- token refresh (not counted as a retry) ----------
  const scheduleTokenRefresh = useCallback(() => {
    clearTimer('refresh');
    const s = sessionRef.current;
    if (!s) return;
    const ms = Math.max(15000, new Date(s.tokenExpiresAt).getTime() - Date.now() - 60000);
    timersRef.current.refresh = setTimeout(async () => {
      try {
        const res = await studentApi(`/students/videos/${lessonId}/refresh-token`, {
          method: 'POST',
          body: { sessionId: s.sessionId },
        });
        if (sessionRef.current?.sessionId === s.sessionId) {
          sessionRef.current = { ...sessionRef.current, ...res.data };
          scheduleTokenRefresh();
        }
      } catch {
        // A later retry will start a fresh token; nothing to do here.
      }
    }, ms);
  }, [lessonId]);

  // ---------- progress ticker ----------
  const startTicker = useCallback(() => {
    clearTimer('tick');
    lastTickRef.current = Date.now();
    timersRef.current.tick = setInterval(() => {
      setClockText(formatNowTime());
      const p = playerRef.current;
      if (!p?.getCurrentTime) return;
      const now = Date.now();
      const state = p.getPlayerState?.();
      if (state === 1) watchedAccRef.current += Math.min(1.5, (now - lastTickRef.current) / 1000);
      lastTickRef.current = now;
      const current = p.getCurrentTime() || 0;
      const duration = p.getDuration() || 0;
      lastPosRef.current = current;
      setTime({ current, duration });
      try {
        localStorage.setItem(posKey(lessonId), String(Math.floor(current)));
      } catch {
        // ignore
      }
      tickCountRef.current += 1;
      if (tickCountRef.current % HEARTBEAT_EVERY_S === 0 && state === 1) {
        flushProgress();
        if (onProgress && duration) onProgress(Math.round((current / duration) * 100));
      }
    }, 1000);
  }, [flushProgress, lessonId, onProgress]);

  // ---------- create the YouTube player ----------
  const createPlayer = useCallback((YT, videoId) => {
    destroyPlayer();
    const el = document.createElement('div');
    el.style.width = '100%';
    el.style.height = '100%';
    hostRef.current.appendChild(el);

    clearTimer('load');
    timersRef.current.load = setTimeout(() => {
      handleFailure({ code: 'LOAD_TIMEOUT', message: 'The video is taking too long to load', retryable: true });
    }, LOAD_TIMEOUT_MS);

    playerRef.current = new YT.Player(el, {
      host: 'https://www.youtube-nocookie.com',
      videoId,
      width: '100%',
      height: '100%',
      playerVars: {
        autoplay: 1,
        controls: 0,
        disablekb: 1,
        fs: 0,
        rel: 0,
        modestbranding: 1,
        iv_load_policy: 3,
        playsinline: 1,
        cc_load_policy: 0,
        start: Math.floor(lastPosRef.current || 0),
        origin: window.location.origin,
      },
      events: {
        onReady: (e) => {
          clearTimer('load');
          if (!mountedRef.current) return;
          const iframe = e.target.getIframe?.();
          if (iframe) {
            iframe.setAttribute('tabindex', '-1');
            iframe.style.pointerEvents = 'none';
          }
          captureViewportBaseline();
          if (lastPosRef.current > 3) e.target.seekTo(lastPosRef.current, true);
          if (mutedRef.current || lockStateRef.current) e.target.mute();
          if (!lockStateRef.current) e.target.playVideo();
          setPhase('ready');
          startTicker();
        },
        onStateChange: (e) => {
          if (!mountedRef.current) return;
          const S = window.YT.PlayerState;
          if (e.data === S.PLAYING) {
            // If playback somehow started while locked, immediately re-pause & mute
            if (lockStateRef.current) {
              try {
                e.target.pauseVideo();
                e.target.mute();
              } catch {
                // ignore
              }
              return;
            }
            clearTimer('load');
            retryCountRef.current = 0;
            setPhase('playing');
            if (!startedReportedRef.current) {
              startedReportedRef.current = true;
              sendEvent('started', { durationSeconds: Math.round(e.target.getDuration() || 0) });
            }
          } else if (e.data === S.PAUSED) {
            setPhase('paused');
            flushProgress();
          } else if (e.data === S.ENDED) {
            setPhase('ended');
            lastPosRef.current = e.target.getDuration() || lastPosRef.current;
            flushProgress({ completed: true });
            try {
              localStorage.removeItem(posKey(lessonId));
            } catch {
              // ignore
            }
            if (onProgress) onProgress(100);
          }
        },
        onError: (e) => {
          const info = YT_ERRORS[e.data] || { code: `YT_${e.data}`, message: 'The video failed to play', retryable: true };
          handleFailure(info);
        },
      },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleFailure, sendEvent, startTicker, flushProgress, lessonId, onProgress, captureViewportBaseline]);

  // ---------- one attempt: session -> token -> source -> player ----------
  const runAttempt = useCallback(async (isUserClick) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    clearTimer('retry');
    clearTimer('countdown');

    try {
      let kind = 'retry';
      if (isUserClick) {
        attemptIdRef.current = newAttemptId();
        retryCountRef.current = 0;
        startedReportedRef.current = false;
        failureReportedRef.current = false;
        sessionRef.current = null;
        strikeCountRef.current = 0;
        setLockState(null);
        setCooldownLeft(0);
        kind = 'user';
        setPhase('starting');
        setErrorCode('');
      } else if (!sessionRef.current) {
        kind = 'user';
        setPhase('retrying');
      } else {
        setPhase('retrying');
      }
      setMessage('');

      const sessionRes = await studentApi(`/students/videos/${lessonId}/session`, {
        method: 'POST',
        body: { attemptId: attemptIdRef.current, kind },
      });
      if (!mountedRef.current) return;
      const s = sessionRes.data;
      sessionRef.current = s;
      setWatermark(s.watermark);
      if (!lastPosRef.current) {
        const local = Number(localStorage.getItem(posKey(lessonId)) || 0);
        lastPosRef.current = Math.max(local, s.resumePosition || 0);
        const dur = s.lesson?.durationSeconds || 0;
        if (dur && lastPosRef.current > dur - 10) lastPosRef.current = 0;
      }

      const srcRes = await studentApi(`/students/videos/${lessonId}/source`, {
        method: 'POST',
        headers: { 'X-Playback-Token': s.playbackToken },
      });
      const videoId = await unmaskReference(srcRes.data.ref, s.sessionId);

      const YT = await loadYouTubeApi();
      if (!mountedRef.current) return;
      setPhase('loading');
      createPlayer(YT, videoId);
      scheduleTokenRefresh();
    } catch (err) {
      handleFailure(err);
    } finally {
      inFlightRef.current = false;
    }
  }, [lessonId, createPlayer, scheduleTokenRefresh, handleFailure]);
  runAttemptRef.current = runAttempt;

  // ---------- lifecycle ----------
  useEffect(() => {
    mountedRef.current = true;
    lastPosRef.current = 0;
    strikeCountRef.current = 0;
    setLockState(null);
    setCooldownLeft(0);
    return () => {
      mountedRef.current = false;
      if (sessionRef.current) {
        const watched = Math.round(watchedAccRef.current);
        studentApi(`/students/videos/${lessonId}/events`, {
          method: 'POST',
          keepalive: true,
          body: { sessionId: sessionRef.current.sessionId, type: 'ended', position: Math.floor(lastPosRef.current || 0), watchedSeconds: watched },
        }).catch(() => {});
      }
      clearAllTimers();
      destroyPlayer();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  // Moving watermark (shifts every 6s across 10 distributed positions)
  useEffect(() => {
    const t = setInterval(() => {
      setSpot((i) => (i + 1 + Math.floor(Math.random() * 4)) % WATERMARK_SPOTS.length);
    }, 6000);
    return () => clearInterval(t);
  }, []);

  // Immediately terminate playback if another device signs into this student account
  useEffect(() => {
    const onSessionRevoked = (ev) => {
      clearAllTimers();
      destroyPlayer();
      sessionRef.current = null;
      setLockState(null);
      setErrorCode('SESSION_REPLACED');
      setPhase('unavailable');
      setMessage(ev?.detail?.message || UNAVAILABLE_MESSAGES.SESSION_REPLACED);
    };
    window.addEventListener(SESSION_REVOKED_EVENT, onSessionRevoked);
    return () => window.removeEventListener(SESSION_REVOKED_EVENT, onSessionRevoked);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fullscreen state + DevTools baseline grace period
  useEffect(() => {
    const onFs = () => {
      viewportBaselineRef.current.fsTransitionUntil = Date.now() + 1200;
      setFullscreen(document.fullscreenElement === containerRef.current);
      setTimeout(() => {
        if (mountedRef.current) captureViewportBaseline();
      }, 450);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, [captureViewportBaseline]);

  // Cooldown countdown ticker while hard-locked
  useEffect(() => {
    if (!lockState?.unlockAt) {
      setCooldownLeft(0);
      return undefined;
    }
    const update = () => {
      const rem = Math.max(0, Math.ceil((lockState.unlockAt - Date.now()) / 1000));
      setCooldownLeft(rem);
    };
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [lockState?.unlockAt]);

  // ---------- multi-layer blur & lock security engine ----------
  const flagSecurity = useCallback((reason, text) => {
    if (text) {
      setSecurityWarning(text);
      clearTimer('secwarn');
      timersRef.current.secwarn = setTimeout(() => setSecurityWarning(''), 9000);
    }
    sendEvent('security', { reason });
  }, [sendEvent]);

  const engageLock = useCallback(({ reason = 'focus_lost', hardLock = false, logSecurity = false, warningText = '' }) => {
    if (!mountedRef.current) return;
    if (!isPlayerVisiblePhase(phaseRef.current)) return;

    const currentLock = lockStateRef.current;

    // Immediately pause & mute so neither video nor audio can be captured
    if (!currentLock) {
      wasMutedBeforeLockRef.current = mutedRef.current;
    }
    try {
      playerRef.current?.pauseVideo?.();
      playerRef.current?.mute?.();
    } catch {
      // ignore
    }

    // Never downgrade an active hard capture lock or terminated session to a soft focus lock
    if (!hardLock && currentLock && (currentLock.hardLock || currentLock.sessionTerminated)) {
      return;
    }

    const now = Date.now();
    if (hardLock) {
      // Deduplicate rapid keydown/keyup bursts within 800ms
      const isDuplicateBurst = now - lastCaptureTsRef.current < 800;
      if (!isDuplicateBurst) {
        lastCaptureTsRef.current = now;
        strikeCountRef.current += 1;
        if (logSecurity) {
          flagSecurity(
            reason,
            warningText || 'Screen capture / recording is prohibited on paid lessons. Your Student ID & attempt have been logged.'
          );
        }
      }

      const strikes = strikeCountRef.current;
      if (strikes >= MAX_SECURITY_STRIKES) {
        if (!currentLock?.sessionTerminated) {
          sendEvent('security', { reason: 'repeated_violations' });
          flushProgress();
          destroyPlayer();
        }
        const copy = LOCK_COPY.repeated_violations;
        setLockState({
          reason: 'repeated_violations',
          title: copy.title,
          detail: copy.detail,
          detailSi: copy.detailSi,
          hardLock: true,
          strikes,
          unlockAt: 0,
          sessionTerminated: true,
        });
        return;
      }

      const cooldownSec = strikes === 1 ? 5 : strikes === 2 ? 10 : 15;
      const copy = LOCK_COPY[reason] || LOCK_COPY.screenshot_shortcut;
      setLockState({
        reason,
        title: copy.title,
        detail: copy.detail,
        detailSi: copy.detailSi,
        hardLock: true,
        strikes,
        unlockAt: Math.max(currentLock?.unlockAt || 0, now + cooldownSec * 1000),
        sessionTerminated: false,
      });
      return;
    }

    // Soft lock (window blur / tab switch / OS shortcut combo pressed)
    const copy = LOCK_COPY[reason] || LOCK_COPY.focus_lost;
    setLockState({
      reason,
      title: copy.title,
      detail: copy.detail,
      detailSi: copy.detailSi,
      hardLock: false,
      strikes: strikeCountRef.current,
      unlockAt: 0,
      sessionTerminated: false,
    });
  }, [flagSecurity, flushProgress, sendEvent]);

  const handleUnlock = useCallback(() => {
    const cur = lockStateRef.current;
    if (!cur) return;
    if (cur.sessionTerminated) {
      strikeCountRef.current = 0;
      setLockState(null);
      runAttemptRef.current(true);
      return;
    }
    if (cur.unlockAt && Date.now() < cur.unlockAt) return;
    if (document.hidden || !document.hasFocus()) return;

    captureViewportBaseline();
    setLockState(null);
    setCooldownLeft(0);

    try {
      const p = playerRef.current;
      if (p) {
        if (!wasMutedBeforeLockRef.current && !mutedRef.current) p.unMute?.();
        p.playVideo?.();
      }
    } catch {
      // ignore
    }
  }, [captureViewportBaseline]);

  // Guard browser screen-capture API (navigator.mediaDevices.getDisplayMedia) while mounted
  useEffect(() => {
    const md = navigator?.mediaDevices;
    if (!md || typeof md.getDisplayMedia !== 'function') return undefined;
    const original = md.getDisplayMedia;
    let patched = false;
    try {
      md.getDisplayMedia = function guardedGetDisplayMedia(...args) {
        if (isPlayerVisiblePhase(phaseRef.current)) {
          engageLock({
            reason: 'screen_capture_api',
            hardLock: true,
            logSecurity: true,
            warningText: 'Browser screen recording was blocked. Paid lessons cannot be recorded.',
          });
          return Promise.reject(new DOMException('Screen recording is disabled during Edvora lessons.', 'NotAllowedError'));
        }
        return original.apply(this, args);
      };
      patched = true;
    } catch {
      // Some hardened browsers mark mediaDevices.getDisplayMedia non-writable
    }
    return () => {
      if (patched) {
        try {
          md.getDisplayMedia = original;
        } catch {
          // ignore
        }
      }
    };
  }, [engageLock]);

  // Keyboard shortcuts, focus/tab switch, Print, PiP, and docked DevTools detection
  useEffect(() => {
    const onKey = (e) => {
      const k = (e.key || '').toLowerCase();
      const code = (e.code || '').toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const isPrintScreen = k === 'printscreen' || code === 'printscreen' || e.keyCode === 44;

      if (isPrintScreen) {
        e.preventDefault();
        try {
          navigator.clipboard?.writeText?.('');
        } catch {
          // ignore
        }
        engageLock({
          reason: 'printscreen',
          hardLock: true,
          logSecurity: true,
          warningText: 'Screenshots and screen recording are not allowed. Your name and ID are watermarked on this video.',
        });
        return;
      }

      if (e.type !== 'keydown') return;

      // Windows Game Bar (Win+G) & Windows built-in Screen Recording (Win+Alt+R / Win+Alt+G)
      if (e.metaKey && ((e.altKey && (k === 'r' || k === 'g')) || (!e.shiftKey && !e.altKey && k === 'g'))) {
        e.preventDefault();
        engageLock({
          reason: 'screen_recorder_shortcut',
          hardLock: true,
          logSecurity: true,
          warningText: 'Screen recording shortcuts are blocked during lessons.',
        });
        return;
      }

      // Windows Snipping Tool (Win+Shift+S), macOS Capture/Record (Cmd+Shift+3/4/5/6), Browser capture (Ctrl+Shift+S)
      if ((e.metaKey && e.shiftKey && ['3', '4', '5', '6', 's'].includes(k)) || (e.ctrlKey && e.shiftKey && k === 's')) {
        e.preventDefault();
        engageLock({
          reason: 'screenshot_shortcut',
          hardLock: true,
          logSecurity: true,
          warningText: 'Screen capture shortcuts are disabled during lessons.',
        });
        return;
      }

      // Pre-emptive blur when holding Meta+Shift or Meta+Alt (OS often intercepts final key)
      if (((e.key === 'Meta' || e.key === 'OS') && (e.shiftKey || e.altKey)) || (e.metaKey && (e.key === 'Shift' || e.key === 'Alt'))) {
        engageLock({ reason: 'focus_lost', hardLock: false });
        return;
      }

      // Print (Ctrl/Cmd+P)
      if (mod && k === 'p') {
        e.preventDefault();
        engageLock({
          reason: 'print_attempt',
          hardLock: true,
          logSecurity: true,
          warningText: 'Printing lesson pages is disabled.',
        });
        return;
      }

      // Save / View Source
      if (mod && (k === 's' || k === 'u')) {
        e.preventDefault();
        return;
      }

      // DevTools shortcuts (F12, Ctrl+Shift+I/J/C, Cmd+Opt+I/J/C)
      if (
        k === 'f12' ||
        (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k)) ||
        (e.metaKey && e.altKey && ['i', 'j', 'c'].includes(k))
      ) {
        e.preventDefault();
        engageLock({
          reason: 'devtools_shortcut',
          hardLock: true,
          logSecurity: true,
          warningText: 'Developer tools are disabled during lessons.',
        });
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        engageLock({ reason: 'tab_hidden', hardLock: false });
      }
    };

    const onPageHide = () => {
      engageLock({ reason: 'tab_hidden', hardLock: false });
    };

    // Focus moved to another window (OBS, Snipping Tool, Game Bar, screen recorder, other app)
    const onBlur = () => {
      setTimeout(() => {
        const inside = document.activeElement && containerRef.current?.contains(document.activeElement);
        if (!document.hasFocus() && !inside) {
          engageLock({ reason: 'focus_lost', hardLock: false });
        }
      }, 0);
    };

    const onBeforePrint = () => {
      engageLock({
        reason: 'print_attempt',
        hardLock: true,
        logSecurity: true,
        warningText: 'Printing lesson pages is disabled.',
      });
    };

    const printMql = window.matchMedia?.('print');
    const onPrintMediaChange = (ev) => {
      if (ev.matches) onBeforePrint();
    };

    const onEnterPip = () => {
      try {
        document.exitPictureInPicture?.().catch?.(() => {});
      } catch {
        // ignore
      }
      engageLock({
        reason: 'pip_attempt',
        hardLock: true,
        logSecurity: true,
        warningText: 'Picture-in-Picture is disabled during protected lessons.',
      });
    };

    // Detect newly docked DevTools without false positives on browser zoom or normal window resize
    const onResize = () => {
      if (!isPlayerVisiblePhase(phaseRef.current)) return;
      const base = viewportBaselineRef.current;
      if (Date.now() < base.fsTransitionUntil) return;
      const curDpr = window.devicePixelRatio || 1;
      if (Math.abs(curDpr - base.dpr) > 0.01) {
        // Browser zoom changed — refresh baseline instead of false-flagging
        captureViewportBaseline();
        return;
      }
      const dw = Math.max(0, window.outerWidth - window.innerWidth);
      const dh = Math.max(0, window.outerHeight - window.innerHeight);
      if (dw - base.dw > 180 || dh - base.dh > 180) {
        engageLock({
          reason: 'devtools_opened',
          hardLock: true,
          logSecurity: true,
          warningText: 'Developer tools / capture panel detected. Close it to resume watching.',
        });
      }
    };

    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('enterpictureinpicture', onEnterPip, true);
    printMql?.addEventListener?.('change', onPrintMediaChange);

    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('enterpictureinpicture', onEnterPip, true);
      printMql?.removeEventListener?.('change', onPrintMediaChange);
    };
  }, [engageLock, captureViewportBaseline]);

  // ---------- controls ----------
  const togglePlay = () => {
    if (lockStateRef.current) return;
    const p = playerRef.current;
    if (!p?.getPlayerState) return;
    if (p.getPlayerState() === 1) p.pauseVideo();
    else p.playVideo();
  };
  const seek = (e) => {
    if (lockStateRef.current) return;
    const p = playerRef.current;
    if (!p?.getDuration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const to = ratio * (p.getDuration() || 0);
    p.seekTo(to, true);
    lastPosRef.current = to;
    setTime((t) => ({ ...t, current: to }));
  };
  const skip = (delta) => {
    if (lockStateRef.current) return;
    const p = playerRef.current;
    if (!p?.getCurrentTime) return;
    const to = Math.max(0, (p.getCurrentTime() || 0) + delta);
    p.seekTo(to, true);
  };
  const toggleMute = () => {
    if (lockStateRef.current) return;
    const p = playerRef.current;
    if (!p) return;
    if (muted) p.unMute?.();
    else p.mute?.();
    setMuted(!muted);
  };
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else containerRef.current?.requestFullscreen?.();
  };

  const showPlayer = isPlayerVisiblePhase(phase);
  const isLocked = Boolean(lockState) && (showPlayer || lockState?.sessionTerminated);
  const wmParts = watermark
    ? [watermark.name, watermark.studentId, watermark.phone, 'Edvora', watermark.session, clockText].filter(Boolean)
    : [];
  const wmText = wmParts.join(' · ');
  const pct = time.duration ? (time.current / time.duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className="ev-secure-video-root relative w-full bg-black rounded-xl overflow-hidden select-none"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      style={{ WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' }}
    >
      <style>{`
        @media print {
          .ev-secure-video-root { display: none !important; visibility: hidden !important; }
        }
      `}</style>

      <div className={`relative w-full ${fullscreen ? 'h-screen' : 'aspect-video'}`}>
        {/* YouTube iframe host — instantaneously blurred & masked when locked */}
        <div
          ref={hostRef}
          className={`absolute inset-0 ${
            !showPlayer
              ? 'invisible'
              : isLocked
                ? 'blur-3xl scale-105 opacity-0 pointer-events-none transition-none'
                : ''
          }`}
        />

        {/* Click shield: blocks all clicks on the YouTube frame (title, logo, links) */}
        {showPlayer && !isLocked && (
          <div
            className="absolute inset-0 z-10"
            onClick={togglePlay}
            onDoubleClick={toggleFullscreen}
            aria-label="Play or pause"
          />
        )}

        {/* Forensic Watermark: tiled + dynamic moving with live timestamp */}
        {watermark && showPlayer && !isLocked && (
          <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden" aria-hidden="true">
            <div className="absolute -inset-1/4 grid grid-cols-4 gap-x-10 gap-y-16 rotate-[-20deg] opacity-[0.09]">
              {Array.from({ length: 32 }).map((_, i) => (
                <span key={i} className="text-white text-[11px] font-semibold whitespace-nowrap">{wmText}</span>
              ))}
            </div>
            {/* Moving forensic watermark */}
            <div
              className="absolute text-white/45 text-[11px] sm:text-xs font-semibold whitespace-nowrap px-2.5 py-1 rounded-md bg-black/20 border border-white/10"
              style={{ ...WATERMARK_SPOTS[spot], transition: 'left 1.4s ease-in-out, top 1.4s ease-in-out' }}
            >
              {wmText}
            </div>
          </div>
        )}

        {/* Idle: big play button */}
        {phase === 'idle' && (
          <button
            type="button"
            onClick={() => runAttempt(true)}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-slate-900 text-white"
          >
            <span className="w-16 h-16 rounded-full bg-violet-600 hover:bg-violet-700 flex items-center justify-center shadow-lg">
              <Play className="w-8 h-8 ml-1" />
            </span>
            <span className="text-sm font-semibold">{title}</span>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Lock className="w-3 h-3" /> Screen-Protected Paid Lesson
            </span>
          </button>
        )}

        {/* Loading / retrying */}
        {['starting', 'loading', 'retrying'].includes(phase) && !isLocked && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-slate-900/90 text-white text-center p-6">
            <RefreshCw className="w-10 h-10 text-violet-400 animate-spin" />
            {phase === 'retrying' ? (
              <>
                <p className="text-sm font-semibold">Connection issue, retrying{retryIn ? ` (${retryIn}s)` : ''}...</p>
                {message && <p className="text-xs text-slate-400">{message}</p>}
              </>
            ) : (
              <p className="text-sm text-slate-300">Loading secure video...</p>
            )}
          </div>
        )}

        {/* Error / unavailable */}
        {['error', 'unavailable'].includes(phase) && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-slate-900 text-white text-center p-6">
            <AlertTriangle className={`w-10 h-10 ${phase === 'unavailable' ? 'text-amber-400' : 'text-rose-400'}`} />
            <p className="text-sm font-semibold">{phase === 'unavailable' ? 'Video Unavailable' : 'Could Not Load Video'}</p>
            <p className="text-xs text-slate-300 max-w-md">{message}</p>
            {!LOCK_CODES.includes(errorCode) && (
              <button
                type="button"
                onClick={() => runAttempt(true)}
                className="mt-1 px-4 py-2 bg-violet-600 hover:bg-violet-700 rounded-lg text-sm font-semibold inline-flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" /> Try Again
              </button>
            )}
          </div>
        )}

        {/* Ready but autoplay blocked / paused at start */}
        {phase === 'ready' && !isLocked && (
          <button
            type="button"
            onClick={togglePlay}
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/30"
          >
            <span className="w-16 h-16 rounded-full bg-violet-600 flex items-center justify-center">
              <Play className="w-8 h-8 ml-1 text-white" />
            </span>
          </button>
        )}

        {/* Blur & Lock Privacy Shield */}
        {isLocked && (
          <div className="absolute inset-0 z-[45] bg-slate-950/95 backdrop-blur-2xl flex flex-col items-center justify-center gap-3 text-center p-6">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${
              lockState.hardLock
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                : 'bg-violet-500/15 border-violet-400/30 text-violet-300'
            }`}>
              {lockState.hardLock ? <ShieldAlert className="w-7 h-7" /> : <EyeOff className="w-7 h-7" />}
            </div>

            {lockState.hardLock && lockState.strikes > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold">
                Security Alert #{lockState.strikes} / {MAX_SECURITY_STRIKES} · Logged to Teacher &amp; Admin
              </span>
            )}

            <p className="text-sm sm:text-base text-white font-bold">{lockState.title}</p>
            <p className="text-xs text-slate-300 max-w-md leading-relaxed">{lockState.detail}</p>
            {lockState.detailSi && (
              <p className="text-[11px] text-slate-400 max-w-md leading-relaxed">{lockState.detailSi}</p>
            )}

            {watermark && (
              <p className="text-[10px] font-mono text-slate-500">
                Protected Session · {watermark.studentId || watermark.name} · #{watermark.session}
              </p>
            )}

            <button
              type="button"
              disabled={!lockState.sessionTerminated && cooldownLeft > 0}
              onClick={handleUnlock}
              className={`mt-1 px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition ${
                !lockState.sessionTerminated && cooldownLeft > 0
                  ? 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
                  : lockState.sessionTerminated
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-violet-600 hover:bg-violet-700 text-white shadow-lg shadow-violet-900/40'
              }`}
            >
              {lockState.sessionTerminated ? (
                <><RefreshCw className="w-3.5 h-3.5" /> Restart Lesson Session</>
              ) : cooldownLeft > 0 ? (
                <><Lock className="w-3.5 h-3.5" /> Locked ({cooldownLeft}s)...</>
              ) : (
                <><Unlock className="w-3.5 h-3.5" /> Unlock &amp; Resume Watching</>
              )}
            </button>
          </div>
        )}

        {/* Security warning toast */}
        {securityWarning && !isLocked && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 max-w-[90%] bg-rose-600 text-white text-xs font-semibold px-3 py-2 rounded-lg shadow-lg flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" /> {securityWarning}
          </div>
        )}

        {/* Custom controls (hidden whenever locked) */}
        {['playing', 'paused', 'ended'].includes(phase) && !isLocked && (
          <div className="absolute bottom-0 left-0 right-0 z-30 bg-gradient-to-t from-black/85 to-transparent px-3 pb-2 pt-6">
            <div className="h-1.5 bg-white/25 rounded-full cursor-pointer mb-2" onClick={seek}>
              <div className="h-full bg-violet-500 rounded-full" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex items-center gap-3 text-white">
              <button type="button" onClick={togglePlay} className="hover:text-violet-300" aria-label={phase === 'playing' ? 'Pause' : 'Play'}>
                {phase === 'playing' ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              <button type="button" onClick={() => skip(-10)} className="text-xs font-semibold hover:text-violet-300">-10s</button>
              <button type="button" onClick={() => skip(10)} className="text-xs font-semibold hover:text-violet-300">+10s</button>
              <button type="button" onClick={toggleMute} className="hover:text-violet-300" aria-label="Mute">
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <span className="text-xs tabular-nums">{formatClock(time.current)} / {formatClock(time.duration)}</span>
              <span className="ml-auto text-[11px] text-white/75 flex items-center gap-1">
                <Lock className="w-3 h-3 text-emerald-400" /> Anti-Capture Protected
              </span>
              <button type="button" onClick={toggleFullscreen} className="hover:text-violet-300" aria-label="Fullscreen">
                {fullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
