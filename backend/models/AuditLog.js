import mongoose from 'mongoose';

// One entry per action: who did what, to which record, what changed, from where and with what
// result. Written by services/auditTrail.js. Entries are never edited or removed by the app.

export const AUDIT_CATEGORIES = [
  'login', 'approval', 'student', 'teacher', 'admin', 'finance', 'course', 'content',
  'video', 'communication', 'settings', 'security'
];

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      enum: AUDIT_CATEGORIES,
      default: 'admin'
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null
    },
    actorName: {
      type: String,
      default: 'System'
    },
    actorRole: {
      type: String,
      default: 'super_admin'
    },
    // Email of staff, student ID of students: names alone are not unique
    actorCode: { type: String, default: '' },
    targetType: {
      type: String,
      default: ''
    },
    targetId: {
      type: String,
      default: ''
    },
    targetName: { type: String, default: '' },
    details: {
      type: String,
      default: ''
    },
    // [{ type, id, name, op: created|updated|deleted, count?, fields: [{ field, from, to }] }]
    changes: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    result: { type: String, enum: ['ok', 'denied', 'failed'], default: 'ok' },
    message: { type: String, default: '' },
    important: { type: Boolean, default: false },
    method: { type: String, default: '' },
    path: { type: String, default: '' },
    ip: { type: String, default: '' },
    device: { type: String, default: '' }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ category: 1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ targetId: 1, createdAt: -1 });

const readOnly = function readOnly() {
  throw new Error('Audit log entries cannot be changed or removed');
};
auditLogSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'findOneAndReplace', 'deleteOne', 'deleteMany', 'findOneAndDelete'], readOnly);

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
