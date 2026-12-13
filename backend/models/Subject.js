import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Subject name is required'],
    trim: true
  },
  conductedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: [true, 'Teacher is required']
  },
  grade: {
    type: String,
    trim: true,
    default: ''
  },
  // Set when this subject was allocated from Academic Management (Grades & Subjects)
  gradeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Grade',
    default: null
  },
  gradeSubjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GradeSubject',
    default: null,
    index: true
  },
  monthlyFee: {
    type: Number,
    min: 0,
    default: 0
  },
  price: {
    type: Number,
    min: 0,
    default: 0
  },
  image: {
    type: String,
    required: false,
    default: '',
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Subject = mongoose.model('Subject', subjectSchema);

export default Subject;

