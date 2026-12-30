import Student from '../models/Student.js';
import Employee from '../models/Employee.js';
import Course from '../models/Course.js';
import Subject from '../models/Subject.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import Payment from '../models/Payment.js';
import Lesson from '../models/Lesson.js';
import LiveClass from '../models/LiveClass.js';
import VideoAccessTracking from '../models/VideoAccessTracking.js';
import VideoSession from '../models/VideoSession.js';
import Assignment from '../models/Assignment.js';
import AssignmentSubmission from '../models/AssignmentSubmission.js';
import QuizSubmission from '../models/QuizSubmission.js';
import { MONTH_NAMES } from './paymentAccessService.js';
import { classFee, subjectKey, subjectNameOfClass } from '../utils/registrationSubjects.js';

// ============================================================================
// Super Admin analytics. Read only.
//
// Every figure is counted from saved records each time it is asked for. Nothing is
// estimated: money that cannot be tied to a class or a teacher is reported as "not
// linked" instead of being shared out by guesswork.
//
// All records are asked for together (one wait for the database, not one per figure)
// and counted here.
// ============================================================================

const IN_CLASS = ['approved', 'active', 'completed'];
const LEFT_CLASS = ['dropped', 'suspended'];
const MONTHLY_TYPES = ['Monthly Fee', 'Admission & Monthly Fee'];
const ADMISSION_TYPES = ['Registration Fee', 'Admission Fee', 'Admission & Monthly Fee'];

// ==================== DATES (Sri Lanka time) ====================

const COLOMBO_MS = 5.5 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

export const dayKey = (d) => {
  const t = d ? new Date(d).getTime() : NaN;
  return Number.isNaN(t) ? '' : new Date(t + COLOMBO_MS).toISOString().slice(0, 10);
};
export const monthKey = (d) => dayKey(d).slice(0, 7);
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
export const addMonths = (month, n) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && addDays(s, 0) === s;
const isMonth = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

// ?from=YYYY-MM-DD&to=YYYY-MM-DD (both optional, no `from` = since the beginning) &month=YYYY-MM
// &teacher=<id> &class=<id> &type=Online|Physical|Both: only what belongs to those classes
export const readFilters = (query = {}, now = new Date()) => {
  const text = (v) => (typeof v === 'string' ? v.trim() : '');
  const today = dayKey(now);
  let from = isDay(text(query.from)) ? text(query.from) : '';
  let to = isDay(text(query.to)) ? text(query.to) : today;
  if (from && from > to) [from, to] = [to, from];
  return { from, to, today, month: isMonth(text(query.month)) ? text(query.month) : today.slice(0, 7), now, teacher: text(query.teacher), class: text(query.class), type: text(query.type) };
};

// ==================== SMALL HELPERS ====================

const id = (v) => String(v?._id || v || '');
const sum = (list, get) => list.reduce((total, x) => total + (Number(get(x)) || 0), 0);
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : null);
const average = (list) => (list.length ? Math.round(sum(list, (x) => x) / list.length) : null);
const clean = (v) => String(v || '').trim().replace(/\s+/g, ' ');
const later = (a, b) => (!a || (b && new Date(b) > new Date(a)) ? b || a || null : a);

const groupBy = (list, key) => {
  const map = new Map();
  list.forEach((x) => {
    const k = key(x);
    if (map.has(k)) map.get(k).push(x);
    else map.set(k, [x]);
  });
  return map;
};

// "colombo", "Colombo " and "COLOMBO" are one place, shown in the spelling used most
const countByText = (list, get, blank = 'Not given') => {
  const groups = groupBy(list, (x) => clean(get(x)).toLowerCase());
  return [...groups].map(([key, items]) => {
    const spellings = [...groupBy(items, (x) => clean(get(x)))].sort((a, b) => b[1].length - a[1].length);
    return { name: key ? spellings[0][0] : blank, blank: !key, count: items.length, active: items.filter((s) => s.registrationStatus === 'Active').length };
  }).sort((a, b) => a.blank - b.blank || b.count - a.count || a.name.localeCompare(b.name));
};

// ==================== LOAD ====================

const load = async ({ from, to }) => {
  const sessionRange = { $lt: new Date(Date.parse(`${addDays(to, 1)}T00:00:00Z`) - COLOMBO_MS) };
  if (from) sessionRange.$gte = new Date(Date.parse(`${from}T00:00:00Z`) - COLOMBO_MS);

  const [
    students, employees, courses, subjects, enrollments, payments, lessons, liveClasses,
    tracking, sessions, assignments, submissions, quizzes
  ] = await Promise.all([
    Student.find().select('name studentId mobile whatsappNumber grade stream district city school promoCode registrationStatus studentMode cardType feeConcession createdAt approvedAt rejectedAt lastLoginAt').lean(),
    Employee.find().select('name nameWeb role status profileImage phone createdAt lastLoginAt').lean(),
    Course.find().select('title teacherId subjectId grade batchYear classCategory classType status price createdAt').lean(),
    Subject.find().select('name grade conductedBy monthlyFee price').lean(),
    CourseEnrollment.find().select('studentId courseId status enrolledAt approvedAt createdAt').lean(),
    Payment.find().select('studentId subjects subjectName billingMonth month approvalStatus paymentStatus paymentType totalAmount admissionFee monthlyFee paymentDate createdAt').lean(),
    Lesson.find().select('courseId title status videoProvider videoProviderId videoStatus createdAt').lean(),
    LiveClass.find().select('teacherId courseId title startAt status joinedStudents').lean(),
    VideoAccessTracking.find().select('studentId courseId lessonId completionPercentage lastAccessAt').lean(),
    VideoSession.find({ startedAt: sessionRange }).select('studentId courseId lessonId startedAt totalWatched playbackSucceeded').lean(),
    Assignment.find({ status: { $in: ['published', 'closed'] } }).select('courseId title dueDate createdAt').lean(),
    AssignmentSubmission.find({ status: { $ne: 'draft' } }).select('assignmentId studentId courseId marks maxMarks').lean(),
    QuizSubmission.find({ status: { $ne: 'in_progress' } }).select('studentId courseId percentage').lean()
  ]);

  const subjectById = new Map(subjects.map((s) => [id(s), s]));
  courses.forEach((c) => { c.subjectId = subjectById.get(id(c.subjectId)) || null; });
  return {
    students, employees, courses, subjects, enrollments, payments, lessons, liveClasses,
    tracking, sessions, assignments, submissions, quizzes, subjectById
  };
};

// ==================== MONEY ====================

// Money that has come in: approved, not waiting for a check. The dashboard uses this too, so
// both pages show the same income.
export const isReceived = (p) => !['Pending', 'Rejected'].includes(p.approvalStatus) && (!p.paymentStatus || p.paymentStatus === 'Paid');
const isWaiting = (p) => p.approvalStatus === 'Pending';

// One payment split into what it was for
export const partsOf = (p) => {
  const total = Number(p.totalAmount) || 0;
  if (p.paymentType === 'Admission & Monthly Fee') {
    const monthly = Math.min(total, Number(p.monthlyFee) || 0);
    return { monthly, registration: total - monthly, other: 0 };
  }
  if (MONTHLY_TYPES.includes(p.paymentType)) return { monthly: total, registration: 0, other: 0 };
  if (ADMISSION_TYPES.includes(p.paymentType)) return { monthly: 0, registration: total, other: 0 };
  return { monthly: 0, registration: 0, other: total };
};

// The month a monthly fee was paid for. Older payments only have a month name, so the
// year comes from the payment date.
const feeMonthOf = (p) => {
  if (isMonth(p.billingMonth || '')) return p.billingMonth;
  const paid = monthKey(p.paymentDate || p.createdAt);
  const index = MONTH_NAMES.findIndex((m) => m.toLowerCase() === clean(p.month).toLowerCase());
  return index >= 0 && paid ? `${paid.slice(0, 4)}-${String(index + 1).padStart(2, '0')}` : paid;
};

const shareOut = (amount, classes) => {
  const weights = classes.map(classFee);
  const total = sum(weights, (w) => w);
  let left = amount;
  return classes.map((c, i) => {
    const share = i === classes.length - 1 ? left
      : Math.round(amount * (total > 0 ? weights[i] / total : 1 / classes.length));
    left -= share;
    return share;
  });
};

// ==================== THE MODEL ALL ANSWERS ARE READ FROM ====================

const cardFor = (student, subjectName) => {
  const concession = student.feeConcession;
  if (concession?.scope === 'specific') {
    const covered = (concession.subjects || []).some((s) => subjectKey(s) === subjectKey(subjectName));
    return covered ? concession.cardType : 'Full Card';
  }
  return student.cardType && student.cardType !== 'Full Card' ? student.cardType : concession?.cardType || 'Full Card';
};

const buildModel = (data, filters) => {
  const { from, to, month, now } = filters;
  const inRange = (d) => { const k = dayKey(d); return Boolean(k) && (!from || k >= from) && k <= to; };

  const studentById = new Map(data.students.map((s) => [id(s), s]));
  const courseById = new Map(data.courses.map((c) => [id(c), c]));
  const employeeById = new Map(data.employees.map((e) => [id(e), e]));
  const subjectNames = [...new Set(data.subjects.map((s) => clean(s.name)).filter(Boolean))];
  const subjectOfClass = new Map(data.courses.map((c) => [id(c), clean(subjectNameOfClass(c, subjectNames))]));
  const teacherName = (tid) => { const t = employeeById.get(tid); return t ? t.nameWeb || t.name : 'Removed teacher'; };

  // A place in a class counts only when both the class and the student are approved
  const enrollments = data.enrollments
    .filter((e) => studentById.has(id(e.studentId)) && courseById.has(id(e.courseId)))
    .map((e) => ({
      sid: id(e.studentId),
      cid: id(e.courseId),
      status: String(e.status || '').toLowerCase(),
      askedAt: e.enrolledAt || e.createdAt,
      approvedAt: e.approvedAt,
      joinedAt: e.approvedAt || e.enrolledAt || e.createdAt
    }));
  const places = enrollments.filter((e) => IN_CLASS.includes(e.status) && studentById.get(e.sid).registrationStatus === 'Active');
  const everIn = groupBy(enrollments.filter((e) => IN_CLASS.includes(e.status) || LEFT_CLASS.includes(e.status)), (e) => e.sid);
  const placesOfClass = groupBy(places, (p) => p.cid);
  const placesOfStudent = groupBy(places, (p) => p.sid);

  // Which class(es) a monthly fee was for. One subject fee can cover two classes of that
  // subject: it is divided by the classes' own fees, which is how it was added up.
  const linkMonthly = (p, amount) => {
    const ids = (p.subjects || []).map(id);
    const name = clean(p.subjectName);
    const paidOn = [`${feeMonthOf(p)}-31`, dayKey(p.paymentDate || p.createdAt)].sort()[1];
    const mine = everIn.get(id(p.studentId)) || [];
    const current = mine.filter((e) => IN_CLASS.includes(e.status));
    const named = Boolean(ids.length || name);
    const matches = (list) => {
      const found = list.filter((e) => {
        if (!named) return true;
        const c = courseById.get(e.cid);
        return (c.subjectId && ids.includes(id(c.subjectId)))
          || (name && clean(subjectNameOfClass(c, [name])).toLowerCase() === name.toLowerCase());
      });
      const already = found.filter((e) => dayKey(e.askedAt) <= paidOn);
      return (already.length ? already : found).map((e) => courseById.get(e.cid));
    };
    let classes = matches(current);
    if (!classes.length) classes = matches(mine);
    const subject = name || clean(data.subjectById.get(ids[0])?.name);

    if (classes.length === 1 || (classes.length && named)) {
      const shares = shareOut(amount, classes);
      return classes.map((c, i) => ({ cid: id(c), tid: id(c.teacherId), subject: subject || subjectOfClass.get(id(c)), amount: shares[i] }));
    }
    const teachers = new Set(classes.length ? classes.map((c) => id(c.teacherId))
      : ids.map((x) => id(data.subjectById.get(x)?.conductedBy)).filter(Boolean));
    return [{ cid: '', tid: teachers.size === 1 ? [...teachers][0] : '', subject, amount }];
  };

  const money = data.payments.filter((p) => isReceived(p) || isWaiting(p)).map((p) => {
    const parts = partsOf(p);
    return {
      pid: id(p),
      sid: id(p.studentId),
      at: p.paymentDate || p.createdAt,
      received: isReceived(p),
      total: Number(p.totalAmount) || 0,
      ...parts,
      feeMonth: MONTHLY_TYPES.includes(p.paymentType) ? feeMonthOf(p) : '',
      links: MONTHLY_TYPES.includes(p.paymentType) ? linkMonthly(p, parts.monthly) : []
    };
  });
  const received = money.filter((m) => m.received);
  // One line per class a fee was for
  const classMoney = received.flatMap((m) => m.links.map((l) => ({ ...l, pid: m.pid, sid: m.sid, at: m.at })));

  // Fee state of every place in a class for the chosen month
  const feeLinks = groupBy(
    money.filter((m) => m.feeMonth === month).flatMap((m) => m.links.filter((l) => l.cid).map((l) => ({ ...l, sid: m.sid, received: m.received }))),
    (l) => `${l.sid}|${l.cid}`
  );
  const feeState = (place) => {
    const student = studentById.get(place.sid);
    const course = courseById.get(place.cid);
    const links = feeLinks.get(`${place.sid}|${place.cid}`) || [];
    const paid = sum(links.filter((l) => l.received), (l) => l.amount);
    const waiting = sum(links.filter((l) => !l.received), (l) => l.amount);
    const card = cardFor(student, subjectOfClass.get(place.cid));
    const fee = classFee(course);
    const due = card === 'Half Card' ? Math.round(fee / 2) : fee;
    let state = 'unpaid';
    if (links.some((l) => l.received)) state = 'paid';
    else if (links.length) state = 'waiting';
    else if (card === 'Free Card') state = 'free';
    else if (student.studentMode === 'physical') state = 'institute';
    else if (!fee) state = 'noFee';
    return { state, paid, waiting, due: state === 'unpaid' ? due : 0 };
  };
  const feePlaces = places.filter((p) => monthKey(p.joinedAt) <= month).map((p) => ({ ...p, ...feeState(p) }));

  const isVideo = (l) => l.status === 'published' && l.videoProvider === 'youtube' && l.videoProviderId && l.videoStatus !== 'unavailable';
  const videosOfClass = groupBy(data.lessons.filter(isVideo), (l) => id(l.courseId));
  const trackingOf = new Map(data.tracking.map((t) => [`${id(t.studentId)}|${id(t.lessonId)}`, t]));
  const liveOfClass = groupBy(data.liveClasses.filter((l) => l.status !== 'cancelled'), (l) => id(l.courseId));
  const isHeld = (l) => new Date(l.startAt) <= now;
  const assignmentsOfClass = groupBy(data.assignments, (a) => id(a.courseId));
  const submissionOf = new Map(data.submissions.map((s) => [`${id(s.studentId)}|${id(s.assignmentId)}`, s]));
  const quizzesOf = groupBy(data.quizzes, (q) => `${id(q.studentId)}|${id(q.courseId)}`);

  // What one student has done in one class. Live classes and assignments from before the
  // student joined do not count against them.
  const workOf = (place) => {
    const videos = videosOfClass.get(place.cid) || [];
    const opened = videos.map((v) => trackingOf.get(`${place.sid}|${id(v)}`)).filter(Boolean);
    const joined = new Date(place.joinedAt);
    const live = (liveOfClass.get(place.cid) || []).filter((l) => isHeld(l)
      && (new Date(l.startAt) >= joined || (l.joinedStudents || []).some((j) => id(j.studentId) === place.sid)));
    const tasks = (assignmentsOfClass.get(place.cid) || []);
    const handed = tasks.map((a) => submissionOf.get(`${place.sid}|${id(a)}`)).filter(Boolean);
    const expected = tasks.filter((a) => new Date(a.dueDate) >= joined || submissionOf.has(`${place.sid}|${id(a)}`));
    return {
      videos: videos.length,
      opened: opened.length,
      watched: opened.map((t) => Number(t.completionPercentage) || 0),
      lastWatchAt: opened.reduce((last, t) => later(last, t.lastAccessAt), null),
      live: live.length,
      attended: live.filter((l) => (l.joinedStudents || []).some((j) => id(j.studentId) === place.sid)).length,
      assignments: expected.length,
      handed: handed.length,
      marks: [
        ...handed.filter((s) => s.marks !== null && s.marks !== undefined && Number(s.maxMarks) > 0).map((s) => (s.marks / s.maxMarks) * 100),
        ...(quizzesOf.get(`${place.sid}|${place.cid}`) || []).map((q) => Number(q.percentage) || 0)
      ]
    };
  };

  return {
    data, filters, inRange, studentById, courseById, employeeById, subjectOfClass, teacherName,
    enrollments, places, placesOfClass, placesOfStudent, money, received, classMoney, feePlaces,
    videosOfClass, liveOfClass, isHeld, assignmentsOfClass, workOf,
    sessionsOfClass: groupBy(data.sessions, (s) => id(s.courseId))
  };
};

export const CLASS_TYPES = ['Online', 'Physical', 'Both'];
const typeOf = (c) => (c.classType === 'Hybrid' ? 'Both' : c.classType || 'Online');

// The classes the figures are limited to, by teacher, class and class type. null = everything,
// undefined = no such teacher or class.
const scopeOf = (m, { teacher, class: classId, type }) => {
  if (!teacher && !classId && !type) return null;
  if (teacher && !teacherIds(m).includes(teacher)) return undefined;
  const classes = m.data.courses.filter((c) => (!teacher || id(c.teacherId) === teacher)
    && (!classId || id(c) === classId) && (!type || typeOf(c) === type));
  if (classId && !classes.length) return undefined;
  const ids = new Set(classes.map(id));
  return {
    teacherId: teacher || (classId ? id(classes[0].teacherId) : ''),
    classId,
    type,
    classes,
    has: (cid) => ids.has(cid),
    // A fee known to be for the teacher, but not for which class, counts for the teacher only
    hasMoney: (l) => ids.has(l.cid) || (Boolean(teacher) && !classId && !type && !l.cid && l.tid === teacher)
  };
};

// ==================== SUMMARIES ====================

const feeTotals = (list) => {
  const count = (state) => list.filter((f) => f.state === state).length;
  return {
    paid: count('paid'), waiting: count('waiting'), unpaid: count('unpaid'),
    free: count('free'), institute: count('institute'), noFee: count('noFee'),
    collected: sum(list, (f) => f.paid),
    waitingAmount: sum(list, (f) => f.waiting),
    outstanding: sum(list, (f) => f.due)
  };
};

const progressTotals = (works) => ({
  // Of all the videos these students could open, how many they opened
  openedPct: pct(sum(works, (w) => w.opened), sum(works, (w) => w.videos)),
  // How far into the opened videos they got
  watchedPct: average(works.flatMap((w) => w.watched)),
  attendancePct: pct(sum(works, (w) => w.attended), sum(works, (w) => w.live)),
  handedPct: pct(sum(works, (w) => w.handed), sum(works, (w) => w.assignments)),
  averageMark: average(works.flatMap((w) => w.marks))
});

// The same figures for one class, one teacher's classes, or any other set of classes
const summarise = (m, classIds, extraMoney = []) => {
  const wanted = new Set(classIds);
  const places = classIds.flatMap((cid) => m.placesOfClass.get(cid) || []);
  const asked = m.enrollments.filter((e) => wanted.has(e.cid));
  const money = [...m.classMoney.filter((l) => wanted.has(l.cid)), ...extraMoney];
  const live = classIds.flatMap((cid) => m.liveOfClass.get(cid) || []);
  const sessions = classIds.flatMap((cid) => m.sessionsOfClass.get(cid) || []);
  const works = places.map(m.workOf);
  const first = new Map();
  places.forEach((p) => {
    if (!first.has(p.sid) || new Date(p.joinedAt) < new Date(first.get(p.sid))) first.set(p.sid, p.joinedAt);
  });
  const withVideos = places.map((p, i) => ({ sid: p.sid, ...works[i] })).filter((w) => w.videos > 0);
  const openers = new Set(withVideos.filter((w) => w.opened > 0).map((w) => w.sid));
  return {
    students: first.size,
    newStudents: [...first.values()].filter(m.inRange).length,
    waitingStudents: new Set(asked.filter((e) => e.status === 'pending').map((e) => e.sid)).size,
    leftStudents: new Set(asked.filter((e) => LEFT_CLASS.includes(e.status) && !first.has(e.sid)).map((e) => e.sid)).size,
    income: sum(money.filter((l) => m.inRange(l.at)), (l) => l.amount),
    incomeAllTime: sum(money, (l) => l.amount),
    fees: feeTotals(m.feePlaces.filter((f) => wanted.has(f.cid))),
    videos: sum(classIds, (cid) => (m.videosOfClass.get(cid) || []).length),
    plays: sessions.filter((s) => s.playbackSucceeded).length,
    watchSeconds: sum(sessions, (s) => s.totalWatched),
    neverWatched: new Set(withVideos.filter((w) => !openers.has(w.sid)).map((w) => w.sid)).size,
    liveHeld: live.filter((l) => m.isHeld(l) && m.inRange(l.startAt)).length,
    liveUpcoming: live.filter((l) => !m.isHeld(l)).length,
    assignments: sum(classIds, (cid) => (m.assignmentsOfClass.get(cid) || []).length),
    ...progressTotals(works)
  };
};

const classRow = (m, c) => ({
  id: id(c),
  title: c.title,
  teacherId: id(c.teacherId),
  teacher: m.teacherName(id(c.teacherId)),
  subject: m.subjectOfClass.get(id(c)),
  grade: c.grade || '',
  batchYear: c.batchYear || '',
  classType: typeOf(c),
  status: c.status,
  fee: classFee(c),
  ...summarise(m, [id(c)])
});

const isTeacher = (e) => /teacher|lecturer|tutor/i.test(e.role || '');

const teacherIds = (m) => [...new Set([
  ...m.data.employees.filter(isTeacher).map(id),
  ...m.data.courses.map((c) => id(c.teacherId))
])].filter((tid) => m.employeeById.has(tid));

// `scope`: only the class(es) chosen, otherwise all of the teacher's classes
const teacherRow = (m, tid, scope = scopeOf(m, { teacher: tid })) => {
  const teacher = m.employeeById.get(tid);
  const { classes } = scope;
  const classIds = classes.map(id);
  const lastLesson = m.data.lessons.filter((l) => classIds.includes(id(l.courseId))).reduce((last, l) => later(last, l.createdAt), null);
  const lastLive = classIds.flatMap((cid) => m.liveOfClass.get(cid) || []).filter(m.isHeld).reduce((last, l) => later(last, l.startAt), null);
  return {
    id: tid,
    name: m.teacherName(tid),
    photo: /^https?:|^\/uploads\//.test(teacher.profileImage || '') ? teacher.profileImage : '',
    status: teacher.status || '',
    subjects: [...new Set(classes.map((c) => m.subjectOfClass.get(id(c))))],
    classes: classes.filter((c) => c.status === 'published').length,
    lastLessonAt: lastLesson,
    lastLiveAt: lastLive,
    lastLoginAt: teacher.lastLoginAt || null,
    ...summarise(m, classIds, m.classMoney.filter((l) => !l.cid && scope.hasMoney(l)))
  };
};

// Every day, or every month for longer periods, with zeros where nothing happened
const makeBuckets = (m, dates) => {
  const { from, to } = m.filters;
  const first = from || dates.map(dayKey).filter(Boolean).sort()[0] || to;
  const start = first > to ? to : first;
  if (daysBetween(start, to) <= 62) {
    const keys = Array.from({ length: daysBetween(start, to) }, (_, i) => addDays(start, i));
    return { unit: 'day', keys, keyOf: dayKey };
  }
  const keys = [];
  for (let k = start.slice(0, 7); k <= to.slice(0, 7); k = addMonths(k, 1)) keys.push(k);
  return { unit: 'month', keys, keyOf: monthKey };
};

const fill = (buckets, items, at, fields) => {
  const groups = groupBy(items, (x) => buckets.keyOf(at(x)));
  return buckets.keys.map((key) => ({
    key, ...Object.fromEntries(Object.entries(fields).map(([name, get]) => [name, sum(groups.get(key) || [], get)]))
  }));
};

const signupState = (s) => (s.registrationStatus === 'Active' ? 'approved'
  : s.registrationStatus === 'Pending' ? 'pending' : s.rejectedAt ? 'rejected' : 'inactive');

// Who signed up, when, and what became of it. For a teacher, class or class type: who asked to join.
const signupsOf = (m, scope) => {
  if (!scope) return m.data.students.map((s) => ({ s, at: s.createdAt, approvedAt: s.approvedAt, state: signupState(s) }));
  return [...groupBy(m.enrollments.filter((e) => scope.has(e.cid)), (e) => e.sid)].map(([sid, asked]) => {
    const s = m.studentById.get(sid);
    const first = [...asked].sort((a, b) => new Date(a.askedAt) - new Date(b.askedAt))[0];
    const any = (statuses) => asked.some((e) => statuses.includes(e.status));
    let state = 'rejected';
    if (any(IN_CLASS)) state = signupState(s);
    else if (any(['pending'])) state = 'pending';
    else if (any(LEFT_CLASS)) state = 'inactive';
    return { s, at: first.askedAt, approvedAt: first.approvedAt, state };
  });
};

const lessonRows = (m, classIds) => {
  const wanted = new Set(classIds);
  const videos = classIds.flatMap((cid) => m.videosOfClass.get(cid) || []);
  const sessions = groupBy(m.data.sessions.filter((s) => wanted.has(id(s.courseId))), (s) => id(s.lessonId));
  const tracking = groupBy(m.data.tracking.filter((t) => wanted.has(id(t.courseId))), (t) => id(t.lessonId));
  return videos.map((v) => {
    const mine = sessions.get(id(v)) || [];
    const course = m.courseById.get(id(v.courseId));
    return {
      id: id(v),
      title: v.title,
      className: course.title,
      teacher: m.teacherName(id(course.teacherId)),
      plays: mine.filter((s) => s.playbackSucceeded).length,
      viewers: new Set(mine.filter((s) => s.playbackSucceeded).map((s) => id(s.studentId))).size,
      watchSeconds: sum(mine, (s) => s.totalWatched),
      watchedPct: average((tracking.get(id(v)) || []).map((t) => Number(t.completionPercentage) || 0)),
      addedAt: v.createdAt
    };
  }).sort((a, b) => b.plays - a.plays || b.watchSeconds - a.watchSeconds || a.title.localeCompare(b.title));
};

const studentRows = (m, classIds, isMoneyOf) => {
  const wanted = new Set(classIds);
  const places = groupBy(m.places.filter((p) => wanted.has(p.cid)), (p) => p.sid);
  const fees = groupBy(m.feePlaces.filter((f) => wanted.has(f.cid)), (f) => f.sid);
  const money = groupBy(m.classMoney.filter(isMoneyOf), (l) => l.sid);
  return [...places].map(([sid, mine]) => {
    const s = m.studentById.get(sid);
    const works = mine.map(m.workOf);
    const states = (fees.get(sid) || []).map((f) => f.state);
    return {
      id: sid,
      studentId: s.studentId,
      name: s.name,
      phone: s.mobile || s.whatsappNumber || '',
      grade: s.grade || '',
      district: s.district || '',
      mode: s.studentMode === 'physical' ? 'Physical' : 'Online',
      promoCode: s.promoCode || '',
      classes: mine.map((p) => m.courseById.get(p.cid).title),
      joinedAt: mine.map((p) => p.joinedAt).sort((a, b) => new Date(a) - new Date(b))[0],
      // The one that needs attention first, when the student has several classes here
      feeState: ['unpaid', 'waiting', 'noFee', 'paid', 'institute', 'free'].find((x) => states.includes(x)) || '',
      due: sum(fees.get(sid) || [], (f) => f.due),
      paidAllTime: sum(money.get(sid) || [], (l) => l.amount),
      videos: sum(works, (w) => w.videos),
      opened: sum(works, (w) => w.opened),
      watchedPct: average(works.flatMap((w) => w.watched)),
      live: sum(works, (w) => w.live),
      attended: sum(works, (w) => w.attended),
      assignments: sum(works, (w) => w.assignments),
      handed: sum(works, (w) => w.handed),
      averageMark: average(works.flatMap((w) => w.marks)),
      lastWatchAt: works.reduce((last, w) => later(last, w.lastWatchAt), null),
      lastLoginAt: s.lastLoginAt || null
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
};

// people: see signupsOf. money: [{ sid, at, amount }]
const promoRows = (m, people, money) => [...groupBy(people.filter((p) => clean(p.s.promoCode)), (p) => clean(p.s.promoCode).toUpperCase())]
  .map(([code, list]) => {
    const ids = new Set(list.map((p) => id(p.s)));
    const paid = money.filter((x) => ids.has(x.sid));
    const count = (state) => list.filter((p) => p.state === state).length;
    return {
      code,
      students: list.length,
      newStudents: list.filter((p) => m.inRange(p.at)).length,
      approved: count('approved'), pending: count('pending'), rejected: count('rejected') + count('inactive'),
      income: sum(paid.filter((x) => m.inRange(x.at)), (x) => x.amount),
      incomeAllTime: sum(paid, (x) => x.amount),
      lastUsedAt: list.reduce((last, p) => later(last, p.at), null)
    };
  }).sort((a, b) => b.students - a.students || a.code.localeCompare(b.code));

// ==================== ANSWERS ====================

const filtersOut = ({ from, to, month, today, now }) => ({ from, to, month, today, generatedAt: now });

// What the teacher and class filters offer: always everything, whatever is chosen now
const optionsOf = (m) => {
  const paidFor = new Set(m.classMoney.map((l) => l.cid));
  return {
    teachers: teacherIds(m).map((tid) => ({ id: tid, name: m.teacherName(tid) })).sort((a, b) => a.name.localeCompare(b.name)),
    classes: m.data.courses.filter((c) => c.status !== 'archived' || m.placesOfClass.has(id(c)) || paidFor.has(id(c)))
      .map((c) => ({ id: id(c), title: c.title, teacherId: id(c.teacherId), teacher: m.teacherName(id(c.teacherId)), type: typeOf(c) }))
      .sort((a, b) => a.title.localeCompare(b.title) || a.teacher.localeCompare(b.teacher))
  };
};

export const getOverview = async (filters) => {
  const m = buildModel(await load(filters), filters);
  const scope = scopeOf(m, filters);
  if (scope === undefined) return null;
  const { students } = m.data;
  const { from, to } = filters;
  const inScope = (cid) => !scope || scope.has(cid);
  const inScopeMoney = (l) => !scope || scope.hasMoney(l);

  // For chosen classes only monthly class fees count: other fees belong to no class
  const classMoney = m.classMoney.filter(inScopeMoney);
  const allReceived = scope
    ? classMoney.map((l) => ({ pid: l.pid, sid: l.sid, at: l.at, total: l.amount, monthly: l.amount, registration: 0, other: 0 }))
    : m.received;
  const received = allReceived.filter((r) => m.inRange(r.at));
  const waitingSlips = m.money.filter((x) => !x.received && (!scope || x.links.some(inScopeMoney)));
  const sessions = m.data.sessions.filter((s) => inScope(id(s.courseId)));
  const people = signupsOf(m, scope);
  const signups = people.filter((p) => m.inRange(p.at));
  const newStudents = signups.map((p) => p.s);
  const count = (state) => signups.filter((p) => p.state === state).length;
  const waits = signups.filter((p) => p.approvedAt && p.state === 'approved')
    .map((p) => (new Date(p.approvedAt) - new Date(p.at)) / 3600000).filter((h) => h >= 0).sort((a, b) => a - b);

  // The same number of days just before the chosen period
  const span = from ? daysBetween(from, to) : 0;
  const before = (d) => { const k = dayKey(d); return span > 0 && k >= addDays(from, -span) && k < from; };

  const buckets = makeBuckets(m, [
    ...allReceived.map((r) => r.at), ...people.map((p) => p.at), ...sessions.map((s) => s.startedAt)
  ]);
  const options = optionsOf(m);
  const classes = scope
    ? scope.classes.map((c) => classRow(m, c)).filter((c) => scope.classId || options.classes.some((o) => o.id === c.id))
    : options.classes.map((o) => classRow(m, m.courseById.get(o.id)));
  const teachers = (!scope ? teacherIds(m)
    : scope.teacherId ? [scope.teacherId] : [...new Set(scope.classes.map((c) => id(c.teacherId)))])
    .filter((tid) => m.employeeById.has(tid))
    .map((tid) => teacherRow(m, tid, scopeOf(m, { teacher: tid, class: filters.class, type: filters.type })));
  const summary = scope && summarise(m, scope.classes.map(id), classMoney.filter((l) => !l.cid));
  const lines = classMoney.filter((l) => m.inRange(l.at));
  const notLinked = lines.filter((l) => !l.cid);
  const feeMonthUnlinked = m.received.filter((r) => r.feeMonth === filters.month && r.links.some((l) => !l.cid && inScopeMoney(l)));

  return {
    filters: filtersOut(filters),
    options,
    scope: scope && {
      teacherId: scope.teacherId,
      teacher: scope.teacherId ? m.teacherName(scope.teacherId) : '',
      type: scope.type,
      classId: scope.classId,
      className: scope.classId ? scope.classes[0].title : ''
    },
    summary,
    kpis: {
      income: sum(received, (r) => r.total),
      incomeBefore: span ? sum(allReceived.filter((r) => before(r.at)), (r) => r.total) : null,
      waitingSlips: waitingSlips.length,
      waitingAmount: sum(waitingSlips, (x) => (scope ? sum(x.links.filter(inScopeMoney), (l) => l.amount) : x.total)),
      signups: signups.length,
      signupsBefore: span ? people.filter((p) => before(p.at)).length : null,
      activeStudents: scope ? summary.students : students.filter((s) => s.registrationStatus === 'Active').length,
      pendingStudents: scope ? summary.waitingStudents : students.filter((s) => s.registrationStatus === 'Pending').length,
      studentsInClasses: scope ? summary.students : m.placesOfStudent.size,
      classes: classes.filter((c) => c.status === 'published').length,
      teachers: teachers.filter((t) => t.status === 'active').length,
      watchSeconds: sum(sessions, (s) => s.totalWatched),
      plays: sessions.filter((s) => s.playbackSucceeded).length
    },
    income: {
      unit: buckets.unit,
      trend: fill(buckets, received, (r) => r.at, {
        monthly: (r) => r.monthly, registration: (r) => r.registration, other: (r) => r.other
      }),
      monthly: sum(received, (r) => r.monthly),
      registration: sum(received, (r) => r.registration),
      other: sum(received, (r) => r.other),
      payments: new Set(received.map((r) => r.pid)).size,
      payers: new Set(received.map((r) => r.sid)).size,
      subjects: [...groupBy(lines, (l) => (l.subject ? subjectKey(l.subject) : ''))].map(([key, list]) => ({
        name: key ? list[0].subject : 'Subject not recorded',
        income: sum(list, (l) => l.amount),
        students: new Set(list.map((l) => l.sid)).size
      })).sort((a, b) => b.income - a.income),
      notLinked: { payments: notLinked.length, amount: sum(notLinked, (l) => l.amount) }
    },
    fees: { ...feeTotals(m.feePlaces.filter((f) => inScope(f.cid))), notLinked: { payments: feeMonthUnlinked.length, amount: sum(feeMonthUnlinked, (r) => r.monthly) } },
    registrations: {
      unit: buckets.unit,
      trend: fill(buckets, signups, (p) => p.at, {
        approved: (p) => Number(p.state === 'approved'),
        pending: (p) => Number(p.state === 'pending'),
        rejected: (p) => Number(p.state === 'rejected' || p.state === 'inactive')
      }),
      total: signups.length,
      approved: count('approved'), pending: count('pending'), rejected: count('rejected'), inactive: count('inactive'),
      online: newStudents.filter((s) => s.studentMode !== 'physical').length,
      physical: newStudents.filter((s) => s.studentMode === 'physical').length,
      medianApprovalHours: waits.length ? Math.round(waits[Math.floor((waits.length - 1) / 2)] * 10) / 10 : null
    },
    places: {
      district: countByText(newStudents, (s) => s.district),
      city: countByText(newStudents, (s) => s.city),
      school: countByText(newStudents, (s) => s.school),
      stream: countByText(newStudents, (s) => s.stream, 'No stream (not A/L)'),
      grade: countByText(newStudents, (s) => s.grade)
    },
    videos: {
      unit: buckets.unit,
      trend: fill(buckets, sessions, (s) => s.startedAt, {
        plays: (s) => Number(Boolean(s.playbackSucceeded)), watchHours: (s) => (Number(s.totalWatched) || 0) / 3600
      }).map((r) => ({ ...r, watchHours: Math.round(r.watchHours * 100) / 100 })),
      viewers: new Set(sessions.filter((s) => s.playbackSucceeded).map((s) => id(s.studentId))).size,
      lessons: lessonRows(m, m.data.courses.map(id).filter(inScope))
    },
    promo: {
      codes: promoRows(m, people, allReceived.map((r) => ({ sid: r.sid, at: r.at, amount: r.total }))),
      withCode: newStudents.filter((s) => clean(s.promoCode)).length,
      withoutCode: newStudents.filter((s) => !clean(s.promoCode)).length
    },
    classes: classes.sort((a, b) => b.students - a.students || a.title.localeCompare(b.title)),
    teachers: teachers.sort((a, b) => b.students - a.students || a.name.localeCompare(b.name))
  };
};

export const getTeacher = async (tid, filters) => {
  const m = buildModel(await load(filters), filters);
  const scope = teacherIds(m).includes(tid) ? scopeOf(m, { teacher: tid, class: filters.class, type: filters.type }) : null;
  if (!scope) return null;
  const { classes } = scope;
  const classIds = classes.map(id);
  const students = studentRows(m, classIds, scope.hasMoney);
  const months = Array.from({ length: 12 }, (_, i) => addMonths(filters.to.slice(0, 7), i - 11));
  const money = m.classMoney.filter(scope.hasMoney);
  const people = students.map((s) => m.studentById.get(s.id));

  return {
    filters: filtersOut(filters),
    teacher: teacherRow(m, tid, scope),
    byMonth: months.map((key) => ({
      key,
      income: sum(money.filter((l) => monthKey(l.at) === key), (l) => l.amount),
      newStudents: students.filter((s) => monthKey(s.joinedAt) === key).length
    })),
    classes: classes.map((c) => classRow(m, c)).sort((a, b) => b.students - a.students),
    students,
    lessons: lessonRows(m, classIds),
    live: classIds.flatMap((cid) => m.liveOfClass.get(cid) || []).map((l) => ({
      id: id(l), title: l.title, className: m.courseById.get(id(l.courseId)).title, startAt: l.startAt, held: m.isHeld(l),
      joined: (l.joinedStudents || []).length,
      students: (m.placesOfClass.get(id(l.courseId)) || []).filter((p) => new Date(p.joinedAt) <= new Date(l.startAt)).length
    })).sort((a, b) => new Date(b.startAt) - new Date(a.startAt)),
    districts: countByText(people, (s) => s.district),
    schools: countByText(people, (s) => s.school),
    promo: promoRows(m, signupsOf(m, scope).filter((p) => people.includes(p.s)), []).map(({ code, students: n }) => ({ code, students: n }))
  };
};

export const getClass = async (cid, filters) => {
  const m = buildModel(await load(filters), filters);
  const course = m.courseById.get(cid);
  if (!course) return null;
  return {
    filters: filtersOut(filters),
    class: classRow(m, course),
    students: studentRows(m, [cid], (l) => l.cid === cid)
  };
};
