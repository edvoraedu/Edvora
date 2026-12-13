import mongoose from 'mongoose';

// A scheduled live (Zoom) class. The Zoom link is never sent to students:
// they join through a short-lived, single-use ticket from the LMS.
const liveClassSchema = new mongoose.Schema({
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  topic: { type: String, trim: true, default: '' },
  materials: [{
    name: { type: String, trim: true, default: '' },
    url: { type: String, trim: true, default: '' },
    mimetype: { type: String, trim: true, default: '' },
    size: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: Date.now },
  }],
  startAt: { type: Date, required: true },
  durationMinutes: { type: Number, default: 60, min: 5, max: 600 },
  // Students may join this many minutes before the start time
  joinOpensMinutesBefore: { type: Number, default: 15, min: 0, max: 120 },
  zoomJoinUrl: { type: String, trim: true, default: '', select: false },
  zoomMeetingId: { type: String, trim: true, default: '', select: false },
  zoomPasscode: { type: String, trim: true, default: '', select: false },
  status: { type: String, enum: ['scheduled', 'cancelled', 'completed'], default: 'scheduled' },
  joinCount: { type: Number, default: 0 },
  joinedStudents: [{
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
    firstJoinedAt: Date,
    lastJoinedAt: Date,
    joins: { type: Number, default: 0 }
  }]
}, { timestamps: true });

liveClassSchema.index({ courseId: 1, startAt: -1 });
liveClassSchema.index({ teacherId: 1, startAt: -1 });

const LiveClass = mongoose.model('LiveClass', liveClassSchema);

export default LiveClass;
