import express from 'express';
import { protectStudent } from '../middleware/authMiddleware.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  requestVideoToken,
  refreshVideoToken,
  reportVideoError,
  updateVideoProgress,
  endVideoSession
} from '../controllers/videoController.js';

const router = express.Router();

// All video routes require student authentication
router.use(protectStudent);

// Video playback token management
router.post('/:lessonId/token', requestVideoToken);
router.post('/:lessonId/refresh-token', refreshVideoToken);
router.post('/:lessonId/error', reportVideoError);
router.post('/:lessonId/progress', updateVideoProgress);
router.post('/:lessonId/end-session', endVideoSession);

export default router;
