import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Lesson from '../models/Lesson.js';
import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import VideoSession from '../models/VideoSession.js';
import VideoAccessTracking from '../models/VideoAccessTracking.js';
import VideoAccessGrant from '../models/VideoAccessGrant.js';
import { extractYouTubeId, youTubeThumbnailUrl } from '../utils/youtube.js';
import { getStudentPaymentAccess } from '../services/paymentAccessService.js';
import { subjectNameOfClass } from '../utils/registrationSubjects.js';

// ============================================================================
// Secure video playback (YouTube-hosted, best-effort protection)
//
// What this does:
//   * Students never receive the YouTube URL/ID in lesson listings.
//   * The video reference is released only through /source, which needs a
//     short-lived signed playback token bound to the student, lesson and
//     playback session, and re-checks enrollment every time.
//   * Tracking separates user-initiated attempts, technical retries,
//     successes and failures.
//
// What this cannot do (YouTube limitation): YouTube has no DRM, HDCP or
// screen-capture blocking, and the browser must load the video from
// youtube.com, so a technical user can still find the video id in DevTools.
// ============================================================================

const PLAYBACK_TOKEN_TTL_SECONDS = 5 * 60; // 5 minutes
const ACTIVE_SESSION_WINDOW_MS = 2 * 60 * 1000; // heartbeat within 2 minutes = active
const MAX_HEARTBEAT_DELTA_SECONDS = 120;
const ERROR_LOG_LIMIT = 20;

const ALLOWED_ENROLLMENT_STATUSES = ['approved', 'active'];

const getVideoSecret = () => {
  const secret = process.env.VIDEO_TOKEN_SECRET || process.env.JWT_SECRET;
  if (!secret || secret === 'your-secret-key' || secret.startsWith('change_me')) {
    // Fail closed: never sign playback tokens with a guessable secret.
    const err = new Error('Video playback is not configured on the server (set JWT_SECRET or VIDEO_TOKEN_SECRET).');
    err.status = 503;
    err.code = 'SERVER_NOT_CONFIGURED';
    throw err;
  }
  return secret;
};

const httpError = (status, code, message) => {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
};

const sendError = (res, error) => {
  const status = error.status || 500;
  if (status >= 500 && !error.code) console.error('[video]', error);
  res.status(status).json({
    success: false,
    code: error.code || 'SERVER_ERROR',
    message: status >= 500 && !error.code ? 'Something went wrong on the server' : error.message
  });
};

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(String(id || ''));
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clampNumber = (n, min, max) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
};
const clientIp = (req) => req.ip || req.socket?.remoteAddress || '';

const lessonDurationSeconds = (lesson) =>
  lesson.videoDurationSeconds > 0
    ? lesson.videoDurationSeconds
    : (lesson.duration > 0 ? lesson.duration * 60 : 0);

const signPlaybackToken = (session) =>
  jwt.sign(
    {
      sid: session.sessionId,
      lid: String(session.lessonId),
      stu: String(session.studentId)
    },
    getVideoSecret(),
    { expiresIn: PLAYBACK_TOKEN_TTL_SECONDS, audience: 'edvora-video', issuer: 'edvora' }
  );

// Light obfuscation so the id is not readable in the network tab at a glance.
// This is NOT encryption: the browser must decode it to play the video.
const maskReference = (ref, sessionId) => {
  const key = crypto.createHash('sha256').update(sessionId).digest();
  const buf = Buffer.from(ref, 'utf8');
  for (let i = 0; i < buf.length; i++) buf[i] ^= key[i % key.length];
  return buf.toString('base64');
};


// ==================== ACCESS RULES (time window, view limit, special grants) ====================

// The newest grant that is active right now for this student + lesson, if any
const findActiveGrant = (studentId, lessonId, now = new Date()) =>
  VideoAccessGrant.findOne({
    studentId,
    lessonId,
    revokedAt: null,
    startsAt: { $lte: now },
    endsAt: { $gte: now }
  }).sort({ endsAt: -1 });

// Pure function: works out whether a lesson video is open for a student.
// viewsUsed = Play clicks so far; grantViewsUsed = Play clicks since the grant started.
export const evaluateVideoAccess = ({ lesson, viewsUsed = 0, grant = null, grantViewsUsed = 0, now = new Date() }) => {
  const maxViews = Number(lesson.maxViewsPerStudent || 0);
  const state = {
    locked: false,
    code: 'OPEN',
    accessStartAt: lesson.accessStartAt || null,
    accessEndAt: lesson.accessEndAt || null,
    maxViews,
    viewsUsed,
    viewsLeft: maxViews > 0 ? Math.max(0, maxViews - viewsUsed) : null,
    specialAccess: null
  };

  if (grant) {
    const extra = Number(grant.extraViews || 0);
    state.specialAccess = {
      endsAt: grant.endsAt,
      extraViews: extra,
      viewsLeft: extra > 0 ? Math.max(0, extra - grantViewsUsed) : null
    };
    if (extra > 0 && grantViewsUsed >= extra) {
      return { ...state, locked: true, code: 'VIEW_LIMIT_REACHED' };
    }
    return state;
  }

  if (lesson.accessStartAt && now < new Date(lesson.accessStartAt)) {
    return { ...state, locked: true, code: 'NOT_YET_OPEN' };
  }
  if (lesson.accessEndAt && now > new Date(lesson.accessEndAt)) {
    return { ...state, locked: true, code: 'ACCESS_EXPIRED' };
  }
  if (maxViews > 0 && viewsUsed >= maxViews) {
    return { ...state, locked: true, code: 'VIEW_LIMIT_REACHED' };
  }
  return state;
};

const LOCK_MESSAGES = {
  NOT_YET_OPEN: 'මෙම වීඩියෝව තවම නැරඹීමට විවෘත කර නැත.',
  ACCESS_EXPIRED: 'මෙම වීඩියෝව නැරඹිය හැකි කාල සීමාව අවසන් වී ඇත.',
  VIEW_LIMIT_REACHED: 'මෙම වීඩියෝව නැරඹිය හැකි උපරිම වාර ගණන අවසන් වී ඇත.',
  REGISTRATION_PAYMENT_REQUIRED: 'කරුණාකර පළමුව Registration Fee එක ගෙවා payment slip එක upload කර admin approval ලබාගන්න.',
  MONTHLY_PAYMENT_REQUIRED: 'මෙම මාසයේ (1–10) පන්ති ගාස්තුව ගෙවා admin approve කළ පසු වීඩියෝ නැවත unlock වේ.'
};

const applyPaymentLock = (access, paymentAccess, subjectName = '') => {
  if (!access || access.specialAccess || !paymentAccess) return access;
  if (!paymentAccess.registrationPaid) {
    return { ...access, locked: true, code: 'REGISTRATION_PAYMENT_REQUIRED', paymentRequired: 'registration' };
  }
  const key = String(subjectName || '').toLowerCase().trim();
  const subStatus = key ? paymentAccess.subjectStatuses?.[key] : null;
  if (subStatus && subStatus.status === 'locked') {
    return { ...access, locked: true, code: 'MONTHLY_PAYMENT_REQUIRED', paymentRequired: 'monthly', billingMonth: paymentAccess.billingMonth };
  }
  return access;
};

// Loads counts + grant and evaluates access for one student and lesson
const loadVideoAccess = async (studentId, lesson) => {
  const now = new Date();
  const [tracking, grant] = await Promise.all([
    VideoAccessTracking.findOne({ studentId, lessonId: lesson._id }).select('userInitiatedAttempts'),
    findActiveGrant(studentId, lesson._id, now)
  ]);
  let grantViewsUsed = 0;
  if (grant && grant.extraViews > 0) {
    grantViewsUsed = await VideoSession.countDocuments({
      studentId, lessonId: lesson._id, createdAt: { $gte: grant.createdAt > grant.startsAt ? grant.createdAt : grant.startsAt }
    });
  }
  return evaluateVideoAccess({
    lesson,
    viewsUsed: tracking?.userInitiatedAttempts || 0,
    grant,
    grantViewsUsed,
    now
  });
};

const assertVideoOpen = (access, { forNewView = false } = {}) => {
  if (!access.locked) return;
  // An already running playback is not stopped by the view limit, only by time
  if (access.code === 'VIEW_LIMIT_REACHED' && !forNewView) return;
  throw httpError(403, access.code, LOCK_MESSAGES[access.code] || 'This video is locked');
};

// Verifies the student may watch this lesson right now. Throws httpError.
const authorizeStudentLesson = async (student, lessonId, { skipAccessRules = false } = {}) => {
  if (!isObjectId(lessonId)) throw httpError(400, 'BAD_REQUEST', 'Invalid lesson');

  const lesson = await Lesson.findById(lessonId);
  if (!lesson || lesson.status !== 'published') {
    throw httpError(404, 'NOT_FOUND', 'This lesson is not available');
  }
  if (lesson.videoProvider !== 'youtube' || !lesson.videoProviderId) {
    throw httpError(404, 'NO_VIDEO', 'This lesson has no video');
  }

  const course = await Course.findById(lesson.courseId).select('title teacherId status subjectId').populate('subjectId', 'name');
  if (!course || course.status === 'archived') {
    throw httpError(404, 'NOT_FOUND', 'This course is not available');
  }

  const enrollment = await CourseEnrollment.findOne({ studentId: student._id, courseId: lesson.courseId })
    .select('status');
  if (!enrollment || !ALLOWED_ENROLLMENT_STATUSES.includes(enrollment.status)) {
    throw httpError(403, 'NOT_ENROLLED', 'You do not have access to this course');
  }

  if (lesson.videoStatus === 'unavailable') {
    throw httpError(409, 'VIDEO_UNAVAILABLE', 'Your teacher has marked this video as unavailable right now. Please check again later.');
  }
  if (lesson.videoStatus === 'processing') {
    throw httpError(409, 'VIDEO_PROCESSING', 'This video is still being prepared. Please check again later.');
  }

  // Time window / special grant / payment cycle lock
  if (skipAccessRules) return { lesson, course, access: null };
  const [rawAccess, paymentAccess] = await Promise.all([
    loadVideoAccess(student._id, lesson),
    getStudentPaymentAccess(student)
  ]);
  const access = applyPaymentLock(rawAccess, paymentAccess, subjectNameOfClass(course, paymentAccess.subjects.map((s) => s.name)));
  assertVideoOpen(access);

  return { lesson, course, access };
};

const sessionPayload = (session, lesson, tracking, student) => {
  const token = signPlaybackToken(session);
  return {
    sessionId: session.sessionId,
    playbackToken: token,
    tokenExpiresAt: new Date(Date.now() + PLAYBACK_TOKEN_TTL_SECONDS * 1000).toISOString(),
    lesson: {
      _id: lesson._id,
      title: lesson.title,
      durationSeconds: lessonDurationSeconds(lesson)
    },
    resumePosition: tracking?.lastWatchPosition || 0,
    watermark: {
      name: student.name || '',
      studentId: student.studentId || '',
      phone: student.mobile || student.whatsappNumber || '',
      session: session.sessionId.slice(0, 8).toUpperCase()
    }
  };
};

// ==================== STUDENT: LIBRARY ====================

// @desc    Lessons with videos in the student's approved courses (no video refs)
// @route   GET /api/students/videos/library
// @access  Private (Student)
export const getStudentVideoLibrary = async (req, res) => {
  try {
    const studentId = req.student._id;
    const now = new Date();

    const loadCoursesAndLessons = async () => {
      const enrollments = await CourseEnrollment.find({
        studentId,
        status: { $in: ALLOWED_ENROLLMENT_STATUSES }
      }).select('courseId');
      const courseIds = enrollments.map((e) => e.courseId);
      return Promise.all([
        Course.find({ _id: { $in: courseIds }, status: { $ne: 'archived' } })
          .select('title description thumbnail grade medium subjectId teacherId')
          .populate('subjectId', 'name')
          .populate('teacherId', 'name nameSinhala profileImage'),
        Lesson.find({
          courseId: { $in: courseIds },
          status: 'published',
          videoProvider: 'youtube',
          videoProviderId: { $ne: '' }
        })
          .select('courseId title description order duration videoDurationSeconds videoStatus videoThumbnail topic materials accessStartAt accessEndAt maxViewsPerStudent createdAt')
          .sort({ order: 1 })
      ]);
    };

    // Asked for together: each database round trip adds a noticeable wait
    const [[courses, lessons], tracking, grants, paymentAccess] = await Promise.all([
      loadCoursesAndLessons(),
      VideoAccessTracking.find({ studentId })
        .select('lessonId lastWatchPosition completionPercentage isCompleted lastAccessAt userInitiatedAttempts'),
      VideoAccessGrant.find({
        studentId,
        revokedAt: null,
        startsAt: { $lte: now },
        endsAt: { $gte: now }
      }).sort({ endsAt: -1 }),
      getStudentPaymentAccess(req.student, now)
    ]);
    const trackMap = new Map(tracking.map((t) => [String(t.lessonId), t]));
    const lessonIds = new Set(lessons.map((l) => String(l._id)));
    const grantMap = new Map();
    grants.filter((g) => lessonIds.has(String(g.lessonId))).forEach((g) => { if (!grantMap.has(String(g.lessonId))) grantMap.set(String(g.lessonId), g); });
    const grantViewCounts = new Map();
    await Promise.all(Array.from(grantMap.values()).filter((g) => g.extraViews > 0).map(async (g) => {
      const since = g.createdAt > g.startsAt ? g.createdAt : g.startsAt;
      grantViewCounts.set(String(g.lessonId), await VideoSession.countDocuments({ studentId, lessonId: g.lessonId, createdAt: { $gte: since } }));
    }));

    const data = courses.map((c) => ({
      _id: c._id,
      title: c.title,
      description: c.description,
      grade: c.grade,
      medium: c.medium,
      subject: c.subjectId?.name || '',
      teacher: c.teacherId
        ? { _id: c.teacherId._id, name: c.teacherId.name, nameSinhala: c.teacherId.nameSinhala || '', profileImage: c.teacherId.profileImage || '' }
        : null,
      lessons: lessons
        .filter((l) => String(l.courseId) === String(c._id))
        .map((l) => {
          const t = trackMap.get(String(l._id));
          return {
            _id: l._id,
            title: l.title,
            description: l.description,
            order: l.order,
            durationSeconds: lessonDurationSeconds(l),
            videoStatus: l.videoStatus,
            topic: l.topic || '',
            materials: Array.isArray(l.materials) ? l.materials : [],
            createdAt: l.createdAt,
            access: applyPaymentLock(
              evaluateVideoAccess({
                lesson: l,
                viewsUsed: t?.userInitiatedAttempts || 0,
                grant: grantMap.get(String(l._id)) || null,
                grantViewsUsed: grantViewCounts.get(String(l._id)) || 0,
                now
              }),
              paymentAccess,
              subjectNameOfClass(c, paymentAccess.subjects.map((s) => s.name))
            ),
            // Custom thumbnails are fine to share; YouTube thumbnails would reveal
            // the video id, so those are served through the thumbnail endpoint.
            customThumbnail: l.videoThumbnail && !/ytimg\.com|youtube\.com/.test(l.videoThumbnail)
              ? l.videoThumbnail
              : '',
            progress: t
              ? {
                lastWatchPosition: t.lastWatchPosition,
                completionPercentage: t.completionPercentage,
                isCompleted: t.isCompleted,
                lastAccessAt: t.lastAccessAt
              }
              : null
          };
        })
    })).filter((c) => c.lessons.length > 0);

    res.json({ success: true, data });
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Lesson thumbnail (proxied so the YouTube id is never sent to students)
// @route   GET /api/students/videos/:lessonId/thumbnail
// @access  Private (Student)
export const getLessonThumbnail = async (req, res) => {
  try {
    const { lesson } = await authorizeStudentLesson(req.student, req.params.lessonId, { skipAccessRules: true });
    const upstream = await fetch(youTubeThumbnailUrl(lesson.videoProviderId));
    if (!upstream.ok) throw httpError(404, 'NO_THUMBNAIL', 'Thumbnail not available');
    res.set('Content-Type', upstream.headers.get('content-type') || 'image/jpeg');
    res.set('Cache-Control', 'private, max-age=3600');
    res.send(Buffer.from(await upstream.arrayBuffer()));
  } catch (error) {
    sendError(res, error);
  }
};

// ==================== STUDENT: PLAYBACK ====================

// @desc    Start a playback attempt (user click) or a technical retry of one
// @route   POST /api/students/videos/:lessonId/session
// @body    { attemptId: string, kind: 'user' | 'retry' }
// @access  Private (Student)
export const startPlaybackSession = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { attemptId, kind = 'user' } = req.body || {};
    const student = req.student;

    if (typeof attemptId !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(attemptId)) {
      throw httpError(400, 'BAD_REQUEST', 'Invalid attempt id');
    }
    if (!['user', 'retry'].includes(kind)) throw httpError(400, 'BAD_REQUEST', 'Invalid kind');

    const { lesson, course, access } = await authorizeStudentLesson(student, lessonId);
    const now = new Date();

    let session = await VideoSession.findOne({ studentId: student._id, lessonId, attemptId });

    // A new Play click counts as one view: enforce the teacher's view limit
    if (kind === 'user' && !session) assertVideoOpen(access, { forNewView: true });

    if (kind === 'retry') {
      if (!session) throw httpError(404, 'SESSION_NOT_FOUND', 'Playback session not found. Press Play to start again.');
      // Ignore duplicate retry calls fired within 1.5 s of each other
      const isDuplicate = session.lastRetryAt && now - session.lastRetryAt < 1500;
      if (!isDuplicate) {
        session.retryCount += 1;
        session.lastRetryAt = now;
        await VideoAccessTracking.updateOne(
          { studentId: student._id, lessonId },
          { $inc: { technicalRetries: 1 }, $set: { lastAccessAt: now } }
        );
      }
      session.isActive = true;
      session.lastHeartbeatAt = now;
      session.tokenExpiresAt = new Date(Date.now() + PLAYBACK_TOKEN_TTL_SECONDS * 1000);
      await session.save();
    } else if (!session) {
      // New user-initiated attempt
      let created = false;
      try {
        session = await VideoSession.create({
          sessionId: crypto.randomBytes(24).toString('hex'),
          attemptId,
          studentId: student._id,
          lessonId,
          courseId: lesson.courseId,
          teacherId: course.teacherId,
          tokenExpiresAt: new Date(Date.now() + PLAYBACK_TOKEN_TTL_SECONDS * 1000),
          ipAddress: clientIp(req),
          userAgent: (req.get('user-agent') || '').slice(0, 300)
        });
        created = true;
      } catch (e) {
        // Two identical clicks raced: reuse the session that won
        if (e.code !== 11000) throw e;
        session = await VideoSession.findOne({ studentId: student._id, lessonId, attemptId });
      }

      if (created) {
        await VideoAccessTracking.findOneAndUpdate(
          { studentId: student._id, lessonId },
          {
            $inc: { userInitiatedAttempts: 1 },
            $set: {
              lastAccessAt: now,
              sessionId: session.sessionId,
              studentName: student.name || '',
              studentIdNumber: student.studentId || '',
              courseName: course.title,
              lessonTitle: lesson.title,
              teacherId: course.teacherId,
              courseId: lesson.courseId,
              ipAddress: clientIp(req),
              userAgent: (req.get('user-agent') || '').slice(0, 300)
            },
            $setOnInsert: { firstAccessAt: now }
          },
          { upsert: true, setDefaultsOnInsert: true }
        );
      }
    } else {
      // Same click sent twice (e.g. double click): reuse, do not count again
      session.isActive = true;
      session.lastHeartbeatAt = now;
      await session.save();
    }

    const tracking = await VideoAccessTracking.findOne({ studentId: student._id, lessonId })
      .select('lastWatchPosition');

    res.json({ success: true, data: sessionPayload(session, lesson, tracking, student) });
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Exchange a valid playback token for the (masked) video reference
// @route   POST /api/students/videos/:lessonId/source
// @header  X-Playback-Token
// @access  Private (Student)
export const getPlaybackSource = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const token = req.get('x-playback-token') || '';
    let payload;
    try {
      payload = jwt.verify(token, getVideoSecret(), { audience: 'edvora-video', issuer: 'edvora' });
    } catch (e) {
      if (e.status) throw e;
      throw httpError(401, 'TOKEN_EXPIRED', 'Playback token expired');
    }

    if (payload.lid !== String(lessonId) || payload.stu !== String(req.student._id)) {
      throw httpError(403, 'TOKEN_MISMATCH', 'Playback token does not match this lesson');
    }

    const session = await VideoSession.findOne({
      sessionId: payload.sid,
      studentId: req.student._id,
      lessonId,
      isActive: true
    });
    if (!session) throw httpError(401, 'SESSION_ENDED', 'Playback session ended');

    // Re-check enrollment and availability on every source request
    const { lesson } = await authorizeStudentLesson(req.student, lessonId);

    res.set('Cache-Control', 'no-store');
    res.json({
      success: true,
      data: {
        provider: 'youtube',
        ref: maskReference(lesson.videoProviderId, session.sessionId)
      }
    });
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Refresh playback token for an active session (not counted as a retry)
// @route   POST /api/students/videos/:lessonId/refresh-token
// @access  Private (Student)
export const refreshVideoToken = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { sessionId } = req.body || {};
    if (typeof sessionId !== 'string') throw httpError(400, 'BAD_REQUEST', 'Missing session');

    const session = await VideoSession.findOne({ sessionId, studentId: req.student._id, lessonId, isActive: true });
    if (!session) throw httpError(404, 'SESSION_NOT_FOUND', 'Session not found or ended');

    await authorizeStudentLesson(req.student, lessonId);

    session.tokenExpiresAt = new Date(Date.now() + PLAYBACK_TOKEN_TTL_SECONDS * 1000);
    session.lastHeartbeatAt = new Date();
    await session.save();

    res.json({
      success: true,
      data: {
        sessionId: session.sessionId,
        playbackToken: signPlaybackToken(session),
        tokenExpiresAt: session.tokenExpiresAt.toISOString()
      }
    });
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Playback events: started | progress | error | security | ended
// @route   POST /api/students/videos/:lessonId/events
// @access  Private (Student)
export const recordPlaybackEvent = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { sessionId, type } = req.body || {};
    const studentId = req.student._id;

    if (!isObjectId(lessonId) || typeof sessionId !== 'string') {
      throw httpError(400, 'BAD_REQUEST', 'Invalid request');
    }
    if (!['started', 'progress', 'error', 'security', 'ended'].includes(type)) {
      throw httpError(400, 'BAD_REQUEST', 'Unknown event');
    }

    const session = await VideoSession.findOne({ sessionId, studentId, lessonId });
    if (!session) throw httpError(404, 'SESSION_NOT_FOUND', 'Session not found');

    const lesson = await Lesson.findById(lessonId).select('duration videoDurationSeconds');
    const now = new Date();
    const position = clampNumber(req.body.position, 0, 24 * 3600);
    const reportedDuration = clampNumber(req.body.durationSeconds, 0, 24 * 3600);
    const durationSec = (lesson && lessonDurationSeconds(lesson)) || reportedDuration;

    // Learn exact duration from the player if the teacher did not set one
    if (lesson && !lesson.videoDurationSeconds && reportedDuration > 0) {
      await Lesson.updateOne({ _id: lessonId, videoDurationSeconds: 0 }, { $set: { videoDurationSeconds: Math.round(reportedDuration) } });
    }

    const inc = {};
    const set = { lastAccessAt: now };
    const push = {};

    if (type === 'started') {
      if (!session.playbackSucceeded) {
        session.playbackSucceeded = true;
        inc.successfulPlaybacks = 1;
      }
    }

    if (type === 'progress' || type === 'ended' || type === 'started') {
      // Never trust the client's watch time more than the wall clock allows
      const elapsed = (now - session.lastHeartbeatAt) / 1000 + 5;
      const delta = Math.min(
        clampNumber(req.body.watchedSeconds, 0, MAX_HEARTBEAT_DELTA_SECONDS),
        Math.max(0, elapsed)
      );
      if (delta > 0) {
        inc.totalWatchDuration = Math.round(delta);
        session.totalWatched += Math.round(delta);
      }
      session.currentPosition = position;
      set.lastWatchPosition = position;
    }

    if (type === 'error') {
      const code = String(req.body.code || 'PLAYBACK_ERROR').slice(0, 60);
      const message = String(req.body.message || 'Playback error').slice(0, 300);
      const fatal = Boolean(req.body.fatal);
      push.errorLog = {
        $each: [{ code, message, fatal, position, sessionId, at: now }],
        $slice: -ERROR_LOG_LIMIT
      };
      set.lastError = `${code}: ${message}`;
      set.lastErrorAt = now;
      if (fatal && !session.failureCounted) {
        session.failureCounted = true;
        session.isActive = false; // the attempt is over; a new click starts a new session
        session.endedAt = now;
        inc.failedPlaybacks = 1;
      } else if (!fatal) {
        inc.technicalErrors = 1;
      }
    }

    if (type === 'security') {
      inc.securityEvents = 1;
      set.lastSecurityEvent = String(req.body.reason || 'suspicious_activity').slice(0, 60);
      set.lastSecurityEventAt = now;
    }

    if (type === 'ended') {
      session.isActive = false;
      session.endedAt = now;
    }

    session.lastHeartbeatAt = now;
    await session.save();

    const update = { $set: set };
    if (Object.keys(inc).length) update.$inc = inc;
    if (Object.keys(push).length) update.$push = push;
    const tracking = await VideoAccessTracking.findOneAndUpdate(
      { studentId, lessonId },
      update,
      { new: true }
    );

    // Completion: keep the highest % reached
    if (tracking && durationSec > 0 && (type === 'progress' || type === 'ended' || req.body.completed)) {
      const pct = req.body.completed ? 100 : Math.min(100, Math.round((position / durationSec) * 100));
      if (pct > tracking.completionPercentage) {
        tracking.completionPercentage = pct;
        if (pct >= 90) tracking.isCompleted = true;
        await tracking.save();
      }
    }

    res.json({ success: true });
  } catch (error) {
    sendError(res, error);
  }
};

// ==================== TEACHER: VIDEO MANAGEMENT ====================

const teacherOwnsCourse = async (teacherId, courseId) => {
  if (!isObjectId(courseId)) return null;
  const course = await Course.findById(courseId);
  if (!course || String(course.teacherId) !== String(teacherId)) return null;
  return course;
};

const applyVideoFields = (lesson, body) => {
  const { youtubeUrl, videoStatus, durationMinutes, thumbnail } = body;
  if (youtubeUrl !== undefined) {
    const id = extractYouTubeId(youtubeUrl);
    if (!id) throw httpError(400, 'BAD_VIDEO_URL', 'Please enter a valid YouTube link');
    lesson.videoProvider = 'youtube';
    lesson.videoType = 'youtube';
    lesson.videoProviderId = id;
    lesson.originalVideoUrl = `https://www.youtube.com/watch?v=${id}`;
    lesson.videoUrl = ''; // never keep a playable URL in a field older code may expose
    lesson.videoDurationSeconds = 0; // re-learned from the player
  }
  if (videoStatus !== undefined) {
    if (!['available', 'unavailable', 'processing'].includes(videoStatus)) {
      throw httpError(400, 'BAD_REQUEST', 'Invalid availability status');
    }
    lesson.videoStatus = videoStatus;
  }
  if (durationMinutes !== undefined && durationMinutes !== '') {
    const mins = clampNumber(durationMinutes, 0, 24 * 60);
    lesson.duration = mins;
    lesson.videoDurationSeconds = Math.round(mins * 60);
  }
  if (thumbnail !== undefined) lesson.videoThumbnail = String(thumbnail || '').trim();
  if (body.topic !== undefined) lesson.topic = String(body.topic || '').trim().slice(0, 120);
  const parseDate = (v, label) => {
    if (v === null || v === '' ) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) throw httpError(400, 'BAD_REQUEST', `Invalid ${label}`);
    return d;
  };
  if (body.accessStartAt !== undefined) lesson.accessStartAt = parseDate(body.accessStartAt, 'start time');
  if (body.accessEndAt !== undefined) lesson.accessEndAt = parseDate(body.accessEndAt, 'end time');
  if (lesson.accessStartAt && lesson.accessEndAt && lesson.accessEndAt <= lesson.accessStartAt) {
    throw httpError(400, 'BAD_REQUEST', 'The end time must be after the start time');
  }
  if (body.maxViewsPerStudent !== undefined && body.maxViewsPerStudent !== '') {
    lesson.maxViewsPerStudent = Math.round(clampNumber(body.maxViewsPerStudent, 0, 1000));
  }
  lesson.watermarkEnabled = true;
  lesson.downloadProtected = true;
};

const teacherVideoView = (lesson, courseTitle, stats) => ({
  _id: lesson._id,
  courseId: lesson.courseId,
  courseTitle,
  title: lesson.title,
  description: lesson.description,
  order: lesson.order,
  status: lesson.status,
  videoStatus: lesson.videoStatus || 'available',
  youtubeUrl: lesson.originalVideoUrl || (lesson.videoProviderId ? `https://www.youtube.com/watch?v=${lesson.videoProviderId}` : ''),
  videoId: lesson.videoProviderId,
  thumbnail: lesson.videoThumbnail || (lesson.videoProviderId ? youTubeThumbnailUrl(lesson.videoProviderId) : ''),
  durationSeconds: lessonDurationSeconds(lesson),
  topic: lesson.topic || '',
  accessStartAt: lesson.accessStartAt || null,
  accessEndAt: lesson.accessEndAt || null,
  maxViewsPerStudent: lesson.maxViewsPerStudent || 0,
  stats: stats || null,
  updatedAt: lesson.updatedAt
});

// @desc    List the teacher's lesson videos with per-video stats
// @route   GET /api/teacher/videos?courseId=
// @access  Private (Teacher)
export const getTeacherVideos = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const courseFilter = { teacherId };
    if (req.query.courseId) {
      if (!isObjectId(req.query.courseId)) throw httpError(400, 'BAD_REQUEST', 'Invalid course');
      courseFilter._id = req.query.courseId;
    }
    const courses = await Course.find(courseFilter).select('title');
    const courseMap = new Map(courses.map((c) => [String(c._id), c.title]));

    const lessons = await Lesson.find({
      courseId: { $in: courses.map((c) => c._id) },
      videoProvider: 'youtube',
      videoProviderId: { $ne: '' }
    }).sort({ courseId: 1, order: 1 });

    const stats = await VideoAccessTracking.aggregate([
      { $match: { lessonId: { $in: lessons.map((l) => l._id) } } },
      {
        $group: {
          _id: '$lessonId',
          students: { $sum: 1 },
          userInitiatedAttempts: { $sum: '$userInitiatedAttempts' },
          technicalRetries: { $sum: '$technicalRetries' },
          successfulPlaybacks: { $sum: '$successfulPlaybacks' },
          failedPlaybacks: { $sum: '$failedPlaybacks' },
          technicalErrors: { $sum: '$technicalErrors' },
          totalWatchDuration: { $sum: '$totalWatchDuration' },
          avgCompletion: { $avg: '$completionPercentage' }
        }
      }
    ]);
    const statMap = new Map(stats.map((s) => [String(s._id), s]));

    res.json({
      success: true,
      data: lessons.map((l) => teacherVideoView(l, courseMap.get(String(l.courseId)), statMap.get(String(l._id))))
    });
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Add a video: creates a new lesson, or attaches to an existing lesson
// @route   POST /api/teacher/courses/:courseId/videos
// @body    { lessonId?, title, description, youtubeUrl, durationMinutes, thumbnail, status, videoStatus }
// @access  Private (Teacher)
export const createTeacherVideo = async (req, res) => {
  try {
    const course = await teacherOwnsCourse(req.user._id, req.params.courseId);
    if (!course) throw httpError(403, 'FORBIDDEN', 'You can only add videos to your own courses');

    const { lessonId, title, description, status } = req.body || {};
    if (!req.body?.youtubeUrl) throw httpError(400, 'BAD_VIDEO_URL', 'YouTube link is required');

    let lesson;
    if (lessonId) {
      if (!isObjectId(lessonId)) throw httpError(400, 'BAD_REQUEST', 'Invalid lesson');
      lesson = await Lesson.findOne({ _id: lessonId, courseId: course._id });
      if (!lesson) throw httpError(404, 'NOT_FOUND', 'Lesson not found in this course');
      if (title) lesson.title = String(title).trim();
      if (description !== undefined) lesson.description = String(description);
    } else {
      if (!title || !String(title).trim()) throw httpError(400, 'BAD_REQUEST', 'Video title is required');
      const last = await Lesson.findOne({ courseId: course._id }).sort({ order: -1 }).select('order');
      lesson = new Lesson({
        courseId: course._id,
        title: String(title).trim(),
        description: String(description || ''),
        order: last ? last.order + 1 : 1,
        status: 'published'
      });
    }
    if (status && ['draft', 'published'].includes(status)) lesson.status = status;
    applyVideoFields(lesson, req.body);
    await lesson.save();

    await Course.updateOne(
      { _id: course._id },
      { $set: { totalLessons: await Lesson.countDocuments({ courseId: course._id }) } }
    );

    res.status(201).json({ success: true, data: teacherVideoView(lesson, course.title) });
  } catch (error) {
    if (error.name === 'ValidationError') error.status = 400;
    sendError(res, error);
  }
};

// @desc    Update a lesson video (link, title, availability, duration...)
// @route   PUT /api/teacher/videos/:lessonId
// @access  Private (Teacher)
export const updateTeacherVideo = async (req, res) => {
  try {
    if (!isObjectId(req.params.lessonId)) throw httpError(400, 'BAD_REQUEST', 'Invalid lesson');
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) throw httpError(404, 'NOT_FOUND', 'Lesson not found');
    const course = await teacherOwnsCourse(req.user._id, lesson.courseId);
    if (!course) throw httpError(403, 'FORBIDDEN', 'You can only edit videos in your own courses');

    const { title, description, status } = req.body || {};
    if (title !== undefined) {
      if (!String(title).trim()) throw httpError(400, 'BAD_REQUEST', 'Title cannot be empty');
      lesson.title = String(title).trim();
    }
    if (description !== undefined) lesson.description = String(description);
    if (status && ['draft', 'published'].includes(status)) lesson.status = status;
    if (req.body?.youtubeUrl === '') delete req.body.youtubeUrl;
    applyVideoFields(lesson, req.body || {});
    await lesson.save();

    if (title !== undefined) {
      await VideoAccessTracking.updateMany({ lessonId: lesson._id }, { $set: { lessonTitle: lesson.title } });
    }

    res.json({ success: true, data: teacherVideoView(lesson, course.title) });
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Remove the video from a lesson (lesson and tracking history are kept)
// @route   DELETE /api/teacher/videos/:lessonId
// @access  Private (Teacher)
export const removeTeacherVideo = async (req, res) => {
  try {
    if (!isObjectId(req.params.lessonId)) throw httpError(400, 'BAD_REQUEST', 'Invalid lesson');
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) throw httpError(404, 'NOT_FOUND', 'Lesson not found');
    const course = await teacherOwnsCourse(req.user._id, lesson.courseId);
    if (!course) throw httpError(403, 'FORBIDDEN', 'You can only edit videos in your own courses');

    lesson.videoProvider = 'none';
    lesson.videoType = 'none';
    lesson.videoProviderId = '';
    lesson.originalVideoUrl = '';
    lesson.videoUrl = '';
    lesson.videoDurationSeconds = 0;
    await lesson.save();
    await VideoSession.updateMany({ lessonId: lesson._id, isActive: true }, { $set: { isActive: false, endedAt: new Date() } });

    res.json({ success: true, message: 'Video removed from lesson' });
  } catch (error) {
    sendError(res, error);
  }
};

// ==================== TEACHER: MONITORING ====================

const buildTrackingQuery = (base, q) => {
  const query = { ...base };
  if (q.courseId) {
    if (!isObjectId(q.courseId)) throw httpError(400, 'BAD_REQUEST', 'Invalid course');
    query.courseId = new mongoose.Types.ObjectId(String(q.courseId));
  }
  if (q.lessonId) {
    if (!isObjectId(q.lessonId)) throw httpError(400, 'BAD_REQUEST', 'Invalid lesson');
    query.lessonId = new mongoose.Types.ObjectId(String(q.lessonId));
  }
  const search = String(q.search || q.studentName || q.studentId || '').trim().slice(0, 80);
  if (search) {
    const rx = { $regex: escapeRegex(search), $options: 'i' };
    query.$or = [{ studentName: rx }, { studentIdNumber: rx }];
  }
  if (q.onlyFailures === 'true') query.failedPlaybacks = { $gt: 0 };
  return query;
};

const trackingRowView = (t) => ({
  _id: t._id,
  studentId: t.studentId,
  studentName: t.studentName,
  studentIdNumber: t.studentIdNumber,
  courseId: t.courseId,
  courseName: t.courseName,
  lessonId: t.lessonId,
  lessonTitle: t.lessonTitle,
  userInitiatedAttempts: t.userInitiatedAttempts,
  technicalRetries: t.technicalRetries,
  successfulPlaybacks: t.successfulPlaybacks,
  failedPlaybacks: t.failedPlaybacks,
  technicalErrors: t.technicalErrors || 0,
  firstAccessAt: t.firstAccessAt,
  lastAccessAt: t.lastAccessAt,
  totalWatchDuration: t.totalWatchDuration,
  lastWatchPosition: t.lastWatchPosition,
  completionPercentage: t.completionPercentage,
  isCompleted: t.isCompleted,
  lastError: t.lastError,
  lastErrorAt: t.lastErrorAt,
  errorLog: t.errorLog || [],
  securityEvents: t.securityEvents || 0,
  lastSecurityEvent: t.lastSecurityEvent || ''
});

const paginate = (q) => {
  const limit = clampNumber(q.limit || 50, 1, 200);
  const page = clampNumber(q.page || 1, 1, 10000);
  return { limit, skip: (page - 1) * limit, page };
};

// Teacher's course ids (source of truth for ownership, not tracking.teacherId)
const teacherCourseIds = async (teacherId) =>
  (await Course.find({ teacherId }).select('_id')).map((c) => c._id);

// @desc    Student-wise video activity for the teacher's courses
// @route   GET /api/teacher/videos/tracking?courseId&lessonId&search&onlyFailures&page&limit
// @access  Private (Teacher)
export const getTeacherVideoTracking = async (req, res) => {
  try {
    const courseIds = await teacherCourseIds(req.user._id);
    const query = buildTrackingQuery({ courseId: { $in: courseIds } }, req.query);
    if (req.query.courseId && !courseIds.some((id) => String(id) === String(req.query.courseId))) {
      throw httpError(403, 'FORBIDDEN', 'Not your course');
    }
    const { limit, skip, page } = paginate(req.query);
    const [rows, total] = await Promise.all([
      VideoAccessTracking.find(query).sort({ lastAccessAt: -1 }).skip(skip).limit(limit),
      VideoAccessTracking.countDocuments(query)
    ]);
    res.json({ success: true, total, page, limit, data: rows.map(trackingRowView) });
  } catch (error) {
    sendError(res, error);
  }
};

const overviewPipeline = (match) => ([
  { $match: match },
  {
    $group: {
      _id: null,
      totalViews: { $sum: '$userInitiatedAttempts' },
      technicalRetries: { $sum: '$technicalRetries' },
      successfulPlaybacks: { $sum: '$successfulPlaybacks' },
      failedPlaybacks: { $sum: '$failedPlaybacks' },
      technicalErrors: { $sum: '$technicalErrors' },
      securityEvents: { $sum: '$securityEvents' },
      totalWatchDuration: { $sum: '$totalWatchDuration' },
      avgCompletion: { $avg: '$completionPercentage' },
      uniqueStudents: { $addToSet: '$studentId' },
      uniqueLessons: { $addToSet: '$lessonId' },
      uniqueCourses: { $addToSet: '$courseId' }
    }
  },
  {
    $project: {
      _id: 0,
      totalViews: 1,
      technicalRetries: 1,
      successfulPlaybacks: 1,
      failedPlaybacks: 1,
      technicalErrors: 1,
      securityEvents: 1,
      totalWatchDuration: 1,
      avgCompletion: { $round: [{ $ifNull: ['$avgCompletion', 0] }, 0] },
      uniqueStudents: { $size: '$uniqueStudents' },
      uniqueLessons: { $size: '$uniqueLessons' },
      uniqueCourses: { $size: '$uniqueCourses' }
    }
  }
]);

const EMPTY_OVERVIEW = {
  totalViews: 0, technicalRetries: 0, successfulPlaybacks: 0, failedPlaybacks: 0,
  technicalErrors: 0, securityEvents: 0, totalWatchDuration: 0, avgCompletion: 0,
  uniqueStudents: 0, uniqueLessons: 0, uniqueCourses: 0
};

const monitoringBlocks = async (match) => {
  const [overview, mostViewedCourses, studentsWithFailures, problemVideos, errorCodes] = await Promise.all([
    VideoAccessTracking.aggregate(overviewPipeline(match)),
    VideoAccessTracking.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$courseId',
          courseName: { $last: '$courseName' },
          views: { $sum: '$userInitiatedAttempts' },
          watchSeconds: { $sum: '$totalWatchDuration' },
          uniqueStudents: { $addToSet: '$studentId' }
        }
      },
      { $project: { courseId: '$_id', courseName: 1, views: 1, watchSeconds: 1, uniqueStudents: { $size: '$uniqueStudents' } } },
      { $sort: { views: -1 } },
      { $limit: 10 }
    ]),
    VideoAccessTracking.aggregate([
      { $match: { ...match, failedPlaybacks: { $gt: 0 } } },
      {
        $group: {
          _id: '$studentId',
          studentName: { $last: '$studentName' },
          studentIdNumber: { $last: '$studentIdNumber' },
          totalAttempts: { $sum: '$userInitiatedAttempts' },
          totalRetries: { $sum: '$technicalRetries' },
          totalFailures: { $sum: '$failedPlaybacks' },
          lastError: { $last: '$lastError' },
          lastErrorAt: { $max: '$lastErrorAt' }
        }
      },
      { $match: { totalFailures: { $gte: 2 } } },
      { $sort: { totalFailures: -1 } },
      { $limit: 20 }
    ]),
    VideoAccessTracking.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$lessonId',
          lessonTitle: { $last: '$lessonTitle' },
          courseName: { $last: '$courseName' },
          attempts: { $sum: '$userInitiatedAttempts' },
          retries: { $sum: '$technicalRetries' },
          failures: { $sum: '$failedPlaybacks' },
          technicalErrors: { $sum: '$technicalErrors' },
          successes: { $sum: '$successfulPlaybacks' }
        }
      },
      { $match: { $or: [{ failures: { $gt: 0 } }, { technicalErrors: { $gt: 0 } }] } },
      {
        $addFields: {
          failureRate: {
            $cond: [{ $gt: ['$attempts', 0] }, { $round: [{ $multiply: [{ $divide: ['$failures', '$attempts'] }, 100] }, 0] }, 0]
          }
        }
      },
      { $sort: { failures: -1, technicalErrors: -1 } },
      { $limit: 15 }
    ]),
    VideoAccessTracking.aggregate([
      { $match: match },
      { $unwind: '$errorLog' },
      { $group: { _id: '$errorLog.code', count: { $sum: 1 }, fatal: { $sum: { $cond: ['$errorLog.fatal', 1, 0] } }, lastAt: { $max: '$errorLog.at' } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ])
  ]);

  return {
    overview: overview[0] || EMPTY_OVERVIEW,
    mostViewedCourses,
    studentsWithFailures,
    problemVideos,
    errorCodes
  };
};

// @desc    Video statistics for the teacher's courses
// @route   GET /api/teacher/videos/statistics?courseId=
// @access  Private (Teacher)
export const getTeacherVideoStatistics = async (req, res) => {
  try {
    const courseIds = await teacherCourseIds(req.user._id);
    const match = buildTrackingQuery({ courseId: { $in: courseIds } }, { courseId: req.query.courseId });
    if (req.query.courseId && !courseIds.some((id) => String(id) === String(req.query.courseId))) {
      throw httpError(403, 'FORBIDDEN', 'Not your course');
    }
    const blocks = await monitoringBlocks(match);
    const activeSessions = await VideoSession.countDocuments({
      courseId: { $in: courseIds },
      isActive: true,
      lastHeartbeatAt: { $gt: new Date(Date.now() - ACTIVE_SESSION_WINDOW_MS) }
    });
    res.json({ success: true, data: { ...blocks, activeSessions } });
  } catch (error) {
    sendError(res, error);
  }
};

// ==================== ADMIN: MONITORING ====================

// @desc    Overall video statistics
// @route   GET /api/super-admin/videos/statistics
// @access  Private (Admin)
export const getAdminVideoStatistics = async (req, res) => {
  try {
    const blocks = await monitoringBlocks({});
    const activeSessions = await VideoSession.countDocuments({
      isActive: true,
      lastHeartbeatAt: { $gt: new Date(Date.now() - ACTIVE_SESSION_WINDOW_MS) }
    });
    const recentErrors = await VideoAccessTracking.find({ lastError: { $ne: '' } })
      .sort({ lastErrorAt: -1 })
      .limit(20)
      .select('studentName studentIdNumber courseName lessonTitle lastError lastErrorAt failedPlaybacks technicalRetries');

    res.json({ success: true, data: { ...blocks, activeSessions, recentErrors } });
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    All student video activity (paginated, filterable)
// @route   GET /api/super-admin/videos/activity?courseId&lessonId&search&onlyFailures&page&limit
// @access  Private (Admin)
export const getAdminVideoActivity = async (req, res) => {
  try {
    const query = buildTrackingQuery({}, req.query);
    const { limit, skip, page } = paginate(req.query);
    const [rows, total] = await Promise.all([
      VideoAccessTracking.find(query).sort({ lastAccessAt: -1 }).skip(skip).limit(limit),
      VideoAccessTracking.countDocuments(query)
    ]);
    res.json({ success: true, total, page, limit, data: rows.map(trackingRowView) });
  } catch (error) {
    sendError(res, error);
  }
};
