import mongoose from 'mongoose';

const classSchema = new mongoose.Schema({
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: false,
    default: null
  },
  subjectName: {
    type: String,
    trim: true,
    default: ''
  },
  location: {
    type: String,
    trim: true,
    default: ''
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: [true, 'Teacher ID is required']
  },
  date: {
    type: String,
    required: [true, 'Class date is required']
  },
  time: {
    type: String,
    required: [true, 'Class time is required']
  },
  startTime: {
    type: String,
    trim: true
  },
  endTime: {
    type: String,
    trim: true
  },
  classType: {
    type: String,
    enum: ['Physical', 'Online'],
    default: 'Physical'
  },
  onlineLink: {
    type: String,
    trim: true,
    default: ''
  },
  topic: {
    type: String,
    trim: true,
    default: ''
  },
  grade: {
    type: String,
    trim: true,
    default: 'Grade 10'
  },
  status: {
    type: String,
    enum: ['scheduled', 'ongoing', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  startedAt: {
    type: Date,
    default: null
  },
  breakStatus: {
    type: String,
    enum: ['none', 'on_break', 'class_starting'],
    default: 'none'
  },
  breakStartTime: {
    type: Date
  },
  breaks: [{
    startTime: {
      type: Date,
      required: true
    },
    endTime: {
      type: Date
    },
    duration: {
      type: Number // Duration in milliseconds
    }
  }],
  totalBreakDuration: {
    type: Number, // Total break duration in milliseconds
    default: 0
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  },
  recording: {
    type: String, // URL or relative path to recording video / link
    default: ''
  },
  recording_thumbnail: {
    type: String, // URL or relative path to recording thumbnail image
    default: ''
  },
  recording_status: {
    type: String,
    enum: ['draft', 'published'],
    default: 'draft'
  },
  published_at: {
    type: Date,
    default: null
  },
  recording_title: {
    type: String,
    trim: true,
    default: ''
  },
  recording_duration: {
    type: String,
    trim: true,
    default: ''
  },
  recording_expires_at: {
    type: Date,
    default: null // null indicates permanent access (no expiry)
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Class = mongoose.model('Class', classSchema);

export default Class;
