import mongoose from 'mongoose';

const quizSubmissionSchema = new mongoose.Schema({
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: [true, 'Quiz is required']
  },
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
  answers: [{
    questionId: {
      type: String,
      required: true
    },
    selectedOption: {
      type: String,
      trim: true
    },
    selectedOptions: [{
      type: String
    }],
    textAnswer: {
      type: String,
      trim: true
    },
    isCorrect: {
      type: Boolean,
      default: false
    },
    marksObtained: {
      type: Number,
      default: 0
    },
    maxMarks: {
      type: Number,
      default: 1
    }
  }],
  startTime: {
    type: Date,
    default: Date.now
  },
  submitTime: {
    type: Date,
    default: null
  },
  timeTaken: {
    type: Number,
    default: 0 // in seconds
  },
  totalMarks: {
    type: Number,
    default: 0
  },
  maxMarks: {
    type: Number,
    default: 0
  },
  percentage: {
    type: Number,
    default: 0
  },
  grade: {
    type: String,
    trim: true,
    default: ''
  },
  passed: {
    type: Boolean,
    default: false
  },
  attemptNumber: {
    type: Number,
    default: 1
  },
  status: {
    type: String,
    enum: ['in_progress', 'submitted', 'auto_graded', 'graded'],
    default: 'in_progress'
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
quizSubmissionSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
quizSubmissionSchema.index({ quizId: 1, studentId: 1 });
quizSubmissionSchema.index({ studentId: 1, status: 1 });
quizSubmissionSchema.index({ quizId: 1, status: 1 });

const QuizSubmission = mongoose.model('QuizSubmission', quizSubmissionSchema);

export default QuizSubmission;
