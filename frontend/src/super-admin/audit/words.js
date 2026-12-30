import { date } from '../analytics/format';

// Turns what the audit log stores into words for people.

export const CATEGORIES = {
  login: 'Sign in and out',
  approval: 'Approvals',
  student: 'Students',
  teacher: 'Teachers',
  admin: 'Admin accounts',
  finance: 'Money',
  course: 'Classes and subjects',
  content: 'Lessons and live classes',
  video: 'Videos',
  communication: 'SMS and notices',
  settings: 'Settings',
  security: 'Security',
};

export const WHO = {
  admin: 'Super admins',
  operator: 'Site operators',
  teacher: 'Teachers',
  student: 'Students',
  staff: 'Other staff',
  visitor: 'Not signed in',
  system: 'The system',
};

const ROLES = {
  super_admin: 'Super admin', admin: 'Admin', site_operator: 'Site operator', teacher: 'Teacher',
  staff: 'Staff', student: 'Student', visitor: 'Not signed in', system: 'System',
};
export const roleName = (role) => ROLES[String(role || '').toLowerCase()] || role || '';

export const RESULTS = {
  ok: { label: 'Done', badge: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  denied: { label: 'Not allowed', badge: 'border-rose-200 bg-rose-50 text-rose-800' },
  failed: { label: 'Did not work', badge: 'border-amber-200 bg-amber-50 text-amber-800' },
};
export const resultOf = (e) => RESULTS[e.result] || RESULTS.ok;

const TYPES = {
  Employee: 'Teacher or staff', Admin: 'Admin account', Course: 'Class', Class: 'Timetable class',
  CourseEnrollment: 'Class request', GradeSubject: 'Subject', LiveClass: 'Live class', Payment: 'Payment',
  VideoAccessGrant: 'Video access', TeacherBankAccount: 'Bank accounts', AcademicYear: 'Academic year',
  LeaveRequest: 'Leave request', Advance: 'Salary advance', StudyMaterial: 'Study material',
  AssignmentSubmission: 'Assignment answer', QuizSubmission: 'Quiz answer', Notification: 'Notice',
  ExtraIncome: 'Other income',
};
export const typeName = (type) => TYPES[type] || type || 'Record';
export const OPS = { created: 'Added', updated: 'Changed', deleted: 'Deleted' };

// "themeConfig.registrationFeeEnabled" -> "Registration fee enabled"
export const fieldName = (field) => {
  const words = String(field)
    .replace(/^(themeConfig|landingPageConfig)\./, '')
    .replace(/\./g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/ id$/, '')
    .replace(/\bid card\b/, 'ID card')
    .replace(/\bnic\b/, 'NIC')
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const dateTime = (d) => (d
  ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Colombo', day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true })
  : '');
export const timeOnly = (d) => new Date(d).toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo', hour: 'numeric', minute: '2-digit', hour12: true });

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
export const valueText = (value) => {
  if (value === undefined || value === null || value === '') return '';
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  if (Array.isArray(value)) return value.map(valueText).filter(Boolean).join('; ');
  if (typeof value === 'object') {
    return Object.entries(value).map(([k, v]) => `${fieldName(k)}: ${valueText(v)}`).join(', ');
  }
  if (typeof value === 'string' && ISO.test(value)) return value.endsWith('T00:00:00.000Z') ? date(value) : dateTime(value);
  return String(value);
};

const shorten = (text, max) => (text.length > max ? `${text.slice(0, max)}...` : text);

// One line about what changed, for the list
export const summaryOf = (entry) => {
  if (entry.result && entry.result !== 'ok') return entry.message || '';
  const updated = (entry.changes || []).filter((c) => c.op === 'updated');
  const main = updated.find((c) => c.id === entry.targetId) || updated[0];
  if (main && main.fields.length) {
    const parts = main.fields.slice(0, 2).map((f) => {
      const [from, to] = [shorten(valueText(f.from), 40), shorten(valueText(f.to), 40)];
      return from === to ? `${fieldName(f.field)} changed` : `${fieldName(f.field)}: ${from ? `${from} → ` : ''}${to || 'empty'}`;
    });
    const more = main.fields.length - parts.length;
    return parts.join(', ') + (more > 0 ? ` and ${more} more` : '');
  }
  return entry.details || '';
};

const changesText = (entry) => (entry.changes || []).map((c) => {
  const fields = c.fields.map((f) => `${fieldName(f.field)}: ${valueText(f.from) || '-'} → ${valueText(f.to) || '-'}`).join('; ');
  return `${OPS[c.op]} ${typeName(c.type)} ${c.name || ''}${c.count ? ` (${c.count} records)` : ''}${fields ? ` [${fields}]` : ''}`;
}).join(' | ');

export const EXPORT_COLUMNS = [
  { label: 'Date and time (Sri Lanka)', value: (e) => dateTime(e.createdAt) },
  { label: 'Who', value: (e) => e.actorName },
  { label: 'Role', value: (e) => roleName(e.actorRole) },
  { label: 'Email or student ID', value: (e) => e.actorCode || '' },
  { label: 'Action', value: (e) => e.action },
  { label: 'Part', value: (e) => CATEGORIES[e.category] || e.category },
  { label: 'Result', value: (e) => resultOf(e).label },
  { label: 'Important', value: (e) => (e.important ? 'Yes' : '') },
  { label: 'Record type', value: (e) => (e.targetType ? typeName(e.targetType) : '') },
  { label: 'Record', value: (e) => e.targetName || '' },
  { label: 'Details', value: (e) => [e.details, e.message].filter(Boolean).join('. ') },
  { label: 'Changes', value: changesText },
  { label: 'Device', value: (e) => e.device || '' },
  { label: 'IP address', value: (e) => e.ip || '' },
];
