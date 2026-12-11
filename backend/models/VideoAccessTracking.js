import mongoose from 'mongoose';

const videoAccessTrackingSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true,
    index: true
  },
  studentName: {
    type: String,
    required: true
  },
  studentIdNumber: {
    type: String,
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
    index: true
  },
  courseName: {
    type: String,
    required: true
  },
  lessonId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    required: true,
    index: true
  },
  lessonTitle: {
    type: String,
    required: true
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true,
    index: true
  },
  sessionId: {
    type: String,
    required: true
  },
  userInitiatedAttempts: {
    type: Number,
    default: 0
  },
  technicalRetries: {
    type: Number,
    default: 0
  },
  successfulPlaybacks: {
    type: Number,
    default: 0
  },
  failedPlaybacks: {
    type: Number,
    default: 0
  },
  firstAccessAt: {
    type: Date,
    default: Date.now
  },
  lastAccessAt: {
    type: Date,
    default: Date.now
  },
  totalWatchDuration: {
    type: Number,
    default: 0 // in seconds
  },
  lastWatchPosition: {
    type: Number,
    default: 0 // in seconds
  },
  completionPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  lastError: {
    type: String,
    default: ''
  },
  lastErrorAt: {
    type: Date
  },
  isCompleted: {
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

// Indexes for faster queries
videoAccessTrackingSchema.index({ studentId: 1, lessonId: 1 });
videoAccessTrackingSchema.index({ teacherId: 1, lessonId: 1 });
videoAccessTrackingSchema.index({ courseId: 1, lastAccessAt: -1 });

const VideoAccessTracking = mongoose.model('VideoAccessTracking', videoAccessTrackingSchema);

export default VideoAccessTracking;
