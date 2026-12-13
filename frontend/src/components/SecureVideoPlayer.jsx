import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Pause, RefreshCw, AlertTriangle, Lock, Maximize, Minimize, Volume2, VolumeX, ShieldAlert } from 'lucide-react';
import { studentApi, formatClock } from '../utils/videoApi';

// ============================================================================
// SecureVideoPlayer
//
// Plays a YouTube-hosted lesson inside Edvora with:
//   * backend-authorised, short-lived playback tokens (video id is fetched
//     only after the token check and is never shown in the UI)
//   * custom controls, no YouTube links/buttons clickable, no download/PiP
//   * moving + tiled watermark with student name/ID and session code
//   * automatic retry with exponential backoff, token refresh, resume position
//   * tracking events (started / progress / error / security / ended)
//
// Honest limits: YouTube has no DRM. A technical user can still find the
// video id in DevTools, and no browser code can block OS screen recording.
// ============================================================================

const MAX_AUTO_RETRIES = 4;
const LOAD_TIMEOUT_MS = 20000;
const HEARTBEAT_EVERY_S = 15;

// Errors that retrying will not fix
const NON_RETRYABLE = new Set([
  'NOT_ENROLLED', 'VIDEO_UNAVAILABLE', 'VIDEO_PROCESSING', 'NO_VIDEO', 'NOT_FOUND',
  'VIDEO_NOT_FOUND', 'EMBED_BLOCKED', 'INVALID_PARAM', 'SERVER_NOT_CONFIGURED', 'BAD_REQUEST',
  'ACCESS_EXPIRED', 'NOT_YET_OPEN', 'VIEW_LIMIT_REACHED',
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
  { left: '6%', top: '8%' }, { left: '58%', top: '10%' }, { left: '30%', top: '30%' },
  { left: '8%', top: '55%' }, { left: '62%', top: '48%' }, { left: '36%', top: '70%' },
  { left: '10%', top: '82%' }, { left: '60%', top: '80%' },
];

const posKey = (lessonId) => `edvora_video_pos_${lessonId}`;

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
  const [securityWarning, setSecurityWarning] = useState('');
  // Privacy screen: the video area goes black while the page is not in focus
  // (another app, snipping tool, screen recorder window, tab switch) and for a
  // few seconds after a screenshot key. Best effort: browsers cannot detect
  // every recorder, unlike banking apps on Android (FLAG_SECURE).
  const [blackout, setBlackout] = useState(false);
  const onLockedRef = useRef(onLocked);
  onLockedRef.current = onLocked;

  const clearTimer = (name) => {
    const t = timersRef.current[name];
    if (t) {
      clearTimeout(t);
      clearInterval(t);
      delete timersRef.current[name];
    }
  };
  const clearAllTimers = () => Object.keys(timersRef.current).forEach(clearTimer);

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
          if (lastPosRef.current > 3) e.target.seekTo(lastPosRef.current, true);
          if (muted) e.target.mute();
          e.target.playVideo();
          setPhase('ready');
          startTicker();
        },
        onStateChange: (e) => {
          if (!mountedRef.current) return;
          const S = window.YT.PlayerState;
          if (e.data === S.PLAYING) {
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
  }, [handleFailure, sendEvent, startTicker, flushProgress, lessonId, onProgress]);

  // ---------- one attempt: session -> token -> source -> player ----------
  // isUserClick=true starts a new user-initiated attempt; false is a technical retry.
  const runAttempt = useCallback(async (isUserClick) => {
    if (inFlightRef.current) return; // prevent duplicate requests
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
        kind = 'user';
        setPhase('starting');
        setErrorCode('');
      } else if (!sessionRef.current) {
        // The first session request itself failed: same click, still not counted twice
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

  // Moving watermark
  useEffect(() => {
    const t = setInterval(() => setSpot((i) => (i + 1 + Math.floor(Math.random() * 3)) % WATERMARK_SPOTS.length), 8000);
    return () => clearInterval(t);
  }, []);

  // Fullscreen state
  useEffect(() => {
    const onFs = () => setFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // ---------- best-effort capture deterrents ----------
  const flagSecurity = useCallback((reason, text) => {
    setSecurityWarning(text);
    clearTimer('secwarn');
    timersRef.current.secwarn = setTimeout(() => setSecurityWarning(''), 8000);
    sendEvent('security', { reason });
  }, [sendEvent]);

  useEffect(() => {
    const onKey = (e) => {
      const k = (e.key || '').toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      // PrintScreen usually only fires keyup (Windows); handle it once, on keyup
      if (k === 'printscreen' && e.type !== 'keyup') return;
      if (e.type === 'keyup' && k !== 'printscreen') return;
      if (k === 'printscreen') {
        flagSecurity('printscreen', 'Screenshots and screen recording are not allowed. Your name and ID are watermarked on this video.');
        setBlackout(true);
        clearTimer('blackout');
        timersRef.current.blackout = setTimeout(() => setBlackout(!document.hasFocus() || document.hidden), 4000);
        try {
          navigator.clipboard?.writeText?.('');
        } catch {
          // ignore
        }
        try {
          playerRef.current?.pauseVideo?.();
        } catch {
          // ignore
        }
      } else if (e.metaKey && e.shiftKey && ['3', '4', '5', 's'].includes(k)) {
        flagSecurity('screenshot_shortcut', 'Screen capture shortcuts are disabled during lessons.');
        setBlackout(true);
      } else if (mod && (k === 's' || k === 'u' || k === 'p')) {
        e.preventDefault();
      } else if (k === 'f12' || (mod && e.shiftKey && ['i', 'j', 'c'].includes(k))) {
        e.preventDefault();
        flagSecurity('devtools_shortcut', 'Developer tools are disabled during lessons.');
      }
    };
    const pause = () => {
      try {
        if (playerRef.current?.getPlayerState?.() === 1) playerRef.current.pauseVideo();
      } catch {
        // ignore
      }
    };
    const onVisibility = () => {
      if (document.hidden) {
        setBlackout(true);
        pause();
      }
    };
    // Focus moved to another window (Snipping Tool, recorder, other app)
    const onBlur = () => {
      // The YouTube iframe itself takes focus when clicked; that is not leaving the page
      setTimeout(() => {
        const inside = document.activeElement && containerRef.current?.contains(document.activeElement);
        if (!document.hasFocus() && !inside) {
          setBlackout(true);
          pause();
        }
      }, 0);
    };
    const onFocus = () => {
      clearTimer('blackout');
      timersRef.current.blackout = setTimeout(() => setBlackout(false), 600);
    };
    // Mac Cmd+Shift+3/4/5 and Windows Win+Shift+S often fire only keydown of Shift/Meta
    const onKeyDownGuard = (e) => {
      if ((e.key === 'Meta' || e.key === 'OS') && e.shiftKey) setBlackout(true);
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    window.addEventListener('keydown', onKeyDownGuard, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const onBeforePrint = () => setBlackout(true);
    window.addEventListener('beforeprint', onBeforePrint);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
      window.removeEventListener('keydown', onKeyDownGuard, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeprint', onBeforePrint);
    };
  }, [flagSecurity]);

  // ---------- controls ----------
  const togglePlay = () => {
    const p = playerRef.current;
    if (!p?.getPlayerState) return;
    if (p.getPlayerState() === 1) p.pauseVideo();
    else p.playVideo();
  };
  const seek = (e) => {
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
    const p = playerRef.current;
    if (!p?.getCurrentTime) return;
    const to = Math.max(0, (p.getCurrentTime() || 0) + delta);
    p.seekTo(to, true);
  };
  const toggleMute = () => {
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

  const showPlayer = ['loading', 'ready', 'playing', 'paused', 'ended'].includes(phase);
  const wmText = watermark ? `${watermark.name || ''} · ${watermark.studentId || ''} · Edvora · ${watermark.session}` : '';
  const pct = time.duration ? (time.current / time.duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full bg-black rounded-xl overflow-hidden select-none"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
    >
      <div className={`relative w-full ${fullscreen ? 'h-screen' : 'aspect-video'}`}>
        {/* YouTube iframe host */}
        <div ref={hostRef} className={`absolute inset-0 ${showPlayer ? '' : 'invisible'}`} />

        {/* Click shield: blocks all clicks on the YouTube frame (title, logo, links) */}
        {showPlayer && (
          <div
            className="absolute inset-0 z-10"
            onClick={togglePlay}
            onDoubleClick={toggleFullscreen}
            aria-label="Play or pause"
          />
        )}

        {/* Tiled watermark (hard to crop out) */}
        {watermark && showPlayer && (
          <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden" aria-hidden="true">
            <div className="absolute -inset-1/4 grid grid-cols-4 gap-x-10 gap-y-16 rotate-[-20deg] opacity-[0.08]">
              {Array.from({ length: 32 }).map((_, i) => (
                <span key={i} className="text-white text-[11px] font-semibold whitespace-nowrap">{wmText}</span>
              ))}
            </div>
            {/* Moving watermark */}
            <div
              className="absolute text-white/40 text-[11px] sm:text-xs font-semibold whitespace-nowrap px-2 py-0.5 rounded bg-black/10"
              style={{ ...WATERMARK_SPOTS[spot], transition: 'left 1.5s ease-in-out, top 1.5s ease-in-out' }}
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
            <span className="text-[11px] text-slate-400 flex items-center gap-1"><Lock className="w-3 h-3" /> Secure Lesson Video</span>
          </button>
        )}

        {/* Loading / retrying */}
        {['starting', 'loading', 'retrying'].includes(phase) && (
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
            {!LOCK_CODES.includes(errorCode) && <button
              type="button"
              onClick={() => runAttempt(true)}
              className="mt-1 px-4 py-2 bg-violet-600 hover:bg-violet-700 rounded-lg text-sm font-semibold inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Try Again
            </button>}
          </div>
        )}

        {/* Ready but autoplay blocked / paused at start */}
        {phase === 'ready' && (
          <button
            type="button"
            onClick={togglePlay}
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/30"
          >
            <span className="w-16 h-16 rounded-full bg-violet-600 flex items-center justify-center"><Play className="w-8 h-8 ml-1 text-white" /></span>
          </button>
        )}

        {/* Privacy screen (black) */}
        {blackout && showPlayer && (
          <div className="absolute inset-0 z-[45] bg-black flex flex-col items-center justify-center gap-2 text-center p-6" onClick={() => setBlackout(false)}>
            <ShieldAlert className="w-8 h-8 text-slate-500" />
            <p className="text-sm text-slate-300 font-semibold">Video Hidden</p>
            <p className="text-xs text-slate-500 max-w-sm">For security, the video turns black when you switch windows or try to take a screenshot. Click here to resume watching.</p>
          </div>
        )}

        {/* Security warning */}
        {securityWarning && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 max-w-[90%] bg-rose-600 text-white text-xs font-semibold px-3 py-2 rounded-lg shadow-lg flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" /> {securityWarning}
          </div>
        )}

        {/* Custom controls */}
        {['playing', 'paused', 'ended'].includes(phase) && (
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
              <span className="ml-auto text-[11px] text-white/70 flex items-center gap-1"><Lock className="w-3 h-3" /> Protected</span>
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
