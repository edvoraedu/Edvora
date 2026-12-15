import mongoose from 'mongoose';

// A subject offered for one grade (the catalog). Teachers are allocated to it;
// each allocation is stored as a normal Subject document (conductedBy = teacher)
// so the rest of the system (teacher scope, public pages, fees) keeps working.
const gradeSubjectSchema = new mongoose.Schema({
  gradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Grade', required: true, index: true },
  name: { type: String, required: [true, 'Subject name is required'], trim: true },
  nameKey: { type: String, required: true },
  description: { type: String, trim: true, default: '' },
  monthlyFee: { type: Number, min: 0, default: 0 },
  // A/L only: the stream(s) this subject belongs to (e.g. Physical Science, Commerce)
  streams: [{ type: String, trim: true }],
  thumbnail: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });

gradeSubjectSchema.index({ gradeId: 1, nameKey: 1 }, { unique: true });

gradeSubjectSchema.pre('validate', function setKey() {
  this.nameKey = String(this.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
});

const GradeSubject = mongoose.models.GradeSubject || mongoose.model('GradeSubject', gradeSubjectSchema);

export default GradeSubject;
