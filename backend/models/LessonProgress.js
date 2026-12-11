import mongoose from 'mongoose';

const lessonProgressSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student is required']
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Course is required']
  },
  lessonId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    required: [true, 'Lesson is required']
  },
  completed: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date,
    default: null
  },
  timeSpent: {
    type: Number,
    default: 0 // in seconds
  },
  lastAccessedAt: {
    type: Date,
    default: Date.now
  },
  videoProgress: {
    type: Number,
    default: 0 // percentage 0-100
  },
  materialsViewed: [{
    type: String // material IDs
  }],
  quizScore: {
    type: Number,
    default: null
  },
  quizPassed: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Update the updatedAt field before saving
lessonProgressSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
lessonProgressSchema.index({ studentId: 1, courseId: 1, lessonId: 1 }, { unique: true });
lessonProgressSchema.index({ studentId: 1, courseId: 1 });
lessonProgressSchema.index({ lessonId: 1, completed: 1 });

const LessonProgress = mongoose.model('LessonProgress', lessonProgressSchema);

export default LessonProgress;
