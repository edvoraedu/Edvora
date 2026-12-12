import mongoose from 'mongoose';

// A special, per-student unlock of one video, granted by the super admin
// (for example after a special request agreed with the teacher).
// While a grant is active it overrides the lesson's time window and view limit.
const videoAccessGrantSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  lessonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  // Extra plays allowed during the grant. 0 = unlimited within the window.
  extraViews: { type: Number, default: 0, min: 0 },
  reason: { type: String, trim: true, default: '' },
  grantedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  grantedByName: { type: String, trim: true, default: '' },
  revokedAt: { type: Date, default: null }
}, { timestamps: true });

videoAccessGrantSchema.index({ studentId: 1, lessonId: 1, endsAt: -1 });

const VideoAccessGrant = mongoose.model('VideoAccessGrant', videoAccessGrantSchema);

export default VideoAccessGrant;
