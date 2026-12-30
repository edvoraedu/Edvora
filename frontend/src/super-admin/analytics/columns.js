import { money, percent, watchTime } from './format';

// Table columns shared by the analytics screens. See DataTable in parts.jsx.
const classTitle = { label: 'Class', value: (c) => c.title };
const classTeacher = { label: 'Teacher', value: (c) => c.teacher };
const n = (label, key, show) => ({ label, right: true, value: (r) => r[key], ...(show ? { show: (r) => show(r[key]) } : {}) });
const fee = (label, key, show) => ({ label, right: true, value: (r) => r.fees[key], ...(show ? { show: (r) => show(r.fees[key]) } : {}) });

export const CLASS_COLUMNS = {
  income: [classTitle, classTeacher, { label: 'Subject', value: (c) => c.subject }, n('Monthly fee', 'fee', (v) => (v ? money(v) : 'Not set')), n('Students', 'students'), n('Income', 'income', money), n('All time', 'incomeAllTime', money)],
  fees: [classTitle, classTeacher, n('Fee', 'fee', (v) => (v ? money(v) : 'Not set')), fee('Paid', 'paid'), fee('Slip to check', 'waiting'), fee('Not paid', 'unpaid'), fee('Physical', 'institute'), fee('Free Card', 'free'), fee('Collected', 'collected', money), fee('Still due', 'outstanding', money)],
  popular: [classTitle, classTeacher, { label: 'Type', value: (c) => c.classType }, n('Students', 'students'), n('New', 'newStudents'), n('Waiting for approval', 'waitingStudents'), n('Left', 'leftStudents')],
  videos: [classTitle, classTeacher, n('Students', 'students'), n('Videos', 'videos'), n('Plays', 'plays'), n('Watch time', 'watchSeconds', watchTime), n('Never watched', 'neverWatched'), n('Videos opened', 'openedPct', percent), n('Watched to', 'watchedPct', percent)],
  teacher: [classTitle, { label: 'Type', value: (c) => c.classType }, n('Fee', 'fee', (v) => (v ? money(v) : 'Not set')), n('Students', 'students'), n('New', 'newStudents'), n('Waiting', 'waitingStudents'), n('Income', 'income', money), fee('Paid', 'paid'), fee('Not paid', 'unpaid'), n('Videos', 'videos'), n('Videos opened', 'openedPct', percent), n('Live joined', 'attendancePct', percent)],
};

export const LESSON_COLUMNS = [
  { label: 'Video', value: (l) => l.title },
  { label: 'Class', value: (l) => l.className },
  { label: 'Teacher', value: (l) => l.teacher },
  n('Plays', 'plays'), n('Students', 'viewers'), n('Watch time', 'watchSeconds', watchTime), n('Watched to', 'watchedPct', percent),
];
