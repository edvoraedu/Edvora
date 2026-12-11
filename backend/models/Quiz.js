import mongoose from 'mongoose';

const quizSchema = new mongoose.Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Course is required']
  },
  lessonId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    default: null
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: [true, 'Teacher is required']
  },
  title: {
    type: String,
    required: [true, 'Quiz title is required'],
    trim: true
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  instructions: {
    type: String,
    trim: true,
    default: ''
  },
  questions: [{
    id: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['multiple_choice', 'true_false', 'short_answer', 'essay'],
      required: true
    },
    question: {
      type: String,
      required: true
    },
    options: [{
      id: String,
      text: String,
      isCorrect: {
        type: Boolean,
        default: false
      }
    }],
    correctAnswer: {
      type: String,
      trim: true
    },
    marks: {
      type: Number,
      default: 1
    },
    explanation: {
      type: String,
      trim: true
    }
  }],
  timeLimit: {
    type: Number,
    default: 0 // 0 means no time limit (in minutes)
  },
  maxAttempts: {
    type: Number,
    default: 1
  },
  passingScore: {
    type: Number,
    default: 50 // percentage
  },
  shuffleQuestions: {
    type: Boolean,
    default: false
  },
  showResults: {
    type: String,
    enum: ['immediately', 'after_deadline', 'after_grading', 'never'],
    default: 'immediately'
  },
  allowReview: {
    type: Boolean,
    default: true
  },
  startDate: {
    type: Date,
    default: null
  },
  endDate: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'closed'],
    default: 'draft'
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
quizSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
quizSchema.index({ courseId: 1, status: 1 });
quizSchema.index({ teacherId: 1, status: 1 });
quizSchema.index({ startDate: 1, endDate: 1 });

const Quiz = mongoose.model('Quiz', quizSchema);

export default Quiz;
