import express from 'express';
import { protectStudent } from '../middleware/authMiddleware.js';
import { rateLimit } from '../middleware/rateLimit.js';
import {
  getStudentVideoLibrary,
  getLessonThumbnail,
  startPlaybackSession,
  getPlaybackSource,
  refreshVideoToken,
  recordPlaybackEvent
} from '../controllers/videoController.js';

const router = express.Router();

// All video routes require an authenticated, active student
router.use(protectStudent);

const FIVE_MIN = 5 * 60 * 1000;

router.get('/library', getStudentVideoLibrary);
router.get('/:lessonId/thumbnail', rateLimit({ name: 'video-thumb', windowMs: FIVE_MIN, max: 300 }), getLessonThumbnail);

// Playback session + short-lived signed token (rate limited per student)
router.post('/:lessonId/session', rateLimit({ name: 'video-session', windowMs: FIVE_MIN, max: 40 }), startPlaybackSession);
router.post('/:lessonId/source', rateLimit({ name: 'video-source', windowMs: FIVE_MIN, max: 60 }), getPlaybackSource);
router.post('/:lessonId/refresh-token', rateLimit({ name: 'video-refresh', windowMs: FIVE_MIN, max: 30 }), refreshVideoToken);

// Progress / error / security / end events
router.post('/:lessonId/events', rateLimit({ name: 'video-events', windowMs: FIVE_MIN, max: 200 }), recordPlaybackEvent);

export default router;
