import mongoose from 'mongoose';

// One document per student-initiated playback attempt.
// Technical retries and token refreshes reuse the same session.
const videoSessionSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    unique: true
  },
  // Client-generated id for the click that started this attempt.
  // Makes session creation idempotent (double clicks, retries).
  attemptId: {
    type: String,
    required: true
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true,
    index: true
  },
  lessonId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    required: true,
    index: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee'
  },
  tokenExpiresAt: {
    type: Date,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  lastHeartbeatAt: {
    type: Date,
    default: Date.now
  },
  endedAt: {
    type: Date
  },
  currentPosition: {
    type: Number,
    default: 0 // seconds
  },
  totalWatched: {
    type: Number,
    default: 0 // seconds
  },
  retryCount: {
    type: Number,
    default: 0
  },
  lastRetryAt: {
    type: Date
  },
  playbackSucceeded: {
    type: Boolean,
    default: false
  },
  failureCounted: {
    type: Boolean,
    default: false
  },
  ipAddress: {
    type: String,
    default: ''
  },
  userAgent: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

videoSessionSchema.index(
  { studentId: 1, lessonId: 1, attemptId: 1 },
  { unique: true, partialFilterExpression: { attemptId: { $type: 'string' } } }
);
videoSessionSchema.index({ isActive: 1, lastHeartbeatAt: -1 });

const VideoSession = mongoose.model('VideoSession', videoSessionSchema);

export default VideoSession;
