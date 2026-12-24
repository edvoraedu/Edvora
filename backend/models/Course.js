import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Course title is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Course description is required'],
    trim: true
  },
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    default: null
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: [true, 'Teacher is required']
  },
  grade: {
    type: String,
    trim: true,
    default: ''
  },
  stream: {
    type: String,
    trim: true,
    default: ''
  },
  streams: [{
    type: String,
    trim: true
  }],
  batchYear: {
    type: String,
    trim: true,
    default: ''
  },
  classCategory: {
    type: String,
    enum: ['Theory', 'Revision', 'Paper Class'],
    default: 'Theory'
  },
  medium: {
    type: String,
    enum: ['Sinhala', 'English', 'Tamil'],
    default: 'English'
  },
  classType: {
    type: String,
    enum: ['Physical', 'Online', 'Hybrid'],
    default: 'Online'
  },
  thumbnail: {
    type: String,
    default: ''
  },
  duration: {
    type: String,
    trim: true,
    default: ''
  },
  totalLessons: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  enrolledStudents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  }],
  enrollmentLimit: {
    type: Number,
    default: null // null means unlimited
  },
  price: {
    type: Number,
    default: 0
  },
  syllabus: {
    type: String,
    trim: true,
    default: ''
  },
  // Google Drive links for the students of this class. Never loaded unless asked for
  // with +materials, so public class lists cannot leak them.
  materials: {
    type: [{
      _id: false,
      name: { type: String, trim: true, default: '' },
      url: { type: String, trim: true, required: true }
    }],
    select: false
  },
  prerequisites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course'
  }],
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
courseSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
courseSchema.index({ teacherId: 1, status: 1 });
courseSchema.index({ subjectId: 1, status: 1 });
courseSchema.index({ grade: 1, status: 1 });

const Course = mongoose.model('Course', courseSchema);

export default Course;
