import mongoose from 'mongoose';

// A grade / level offered by the institute (for example "Grade 6", "O/L", "A/L").
// Super admin adds grades first, then adds subjects under each grade.
const gradeSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Grade name is required'], trim: true },
  nameKey: { type: String, required: true, unique: true },
  description: { type: String, trim: true, default: '' },
  order: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });

gradeSchema.pre('validate', function setKey() {
  this.nameKey = String(this.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
});

const Grade = mongoose.models.Grade || mongoose.model('Grade', gradeSchema);

export default Grade;
