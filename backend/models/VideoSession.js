import mongoose from 'mongoose';

const videoSessionSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    unique: true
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
  playbackToken: {
    type: String,
    required: true
  },
  tokenExpiresAt: {
    type: Date,
    required: true,
    index: true
  },
  signedVideoUrl: {
    type: String,
    required: true
  },
  signedUrlExpiresAt: {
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
  currentPosition: {
    type: Number,
    default: 0 // in seconds
  },
  totalWatched: {
    type: Number,
    default: 0 // in seconds
  },
  ipAddress: {
    type: String,
    default: ''
  },
  userAgent: {
    type: String,
    default: ''
  },
  drmKey: {
    type: String,
    default: ''
  },
  drmKeyId: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Index for cleanup of expired sessions
videoSessionSchema.index({ tokenExpiresAt: 1, isActive: 1 });
videoSessionSchema.index({ studentId: 1, isActive: 1 });

const VideoSession = mongoose.model('VideoSession', videoSessionSchema);

export default VideoSession;
