import Payment from '../models/Payment.js';
import Settings from '../models/Settings.js';
import Subject from '../models/Subject.js';
import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import { classFee, getMonthlyFeesByName, subjectNameOfClass } from '../utils/registrationSubjects.js';

export const currentBillingMonth = (now = new Date()) => {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const monthNameFromKey = (billingMonth) => {
  const m = parseInt(String(billingMonth || '').split('-')[1], 10);
  return m >= 1 && m <= 12 ? MONTH_NAMES[m - 1] : MONTH_NAMES[new Date().getMonth()];
};

export const getRegistrationFeeAmount = async () => {
  try {
    const settings = await Settings.findOne().select('themeConfig').lean();
    const fee = Number(settings?.themeConfig?.admissionFee);
    return Number.isFinite(fee) && fee > 0 ? fee : 1000;
  } catch {
    return 1000;
  }
};

/**
 * Evaluates a student's one-time registration fee and monthly subject fee cycle (1st-10th).
 * Rules:
 *  - One-time Registration Fee must be Approved for full LMS / video access, unless the fee is
 *    switched off in Super Admin settings or the student joined while it was off.
 *  - Each month between day 1 and day 10 is the payment window (grace period).
 *  - After day 10, if a subject has no Approved payment for currentBillingMonth (YYYY-MM),
 *    videos inside that subject are locked until a payment slip is uploaded & approved.
 *  - Free Card students bypass the monthly fee lock.
 */
export const getStudentPaymentAccess = async (student, now = new Date()) => {
  const billingMonth = currentBillingMonth(now);
  const dayOfMonth = now.getDate();
  const inGraceWindow = dayOfMonth <= 10;
  const isFreeCard = student?.cardType === 'Free Card';
  const isPhysicalStudent = student?.studentMode === 'physical';
  const studentMode = isPhysicalStudent ? 'physical' : 'online';

  const loadMyClasses = async () => {
    const enrollments = await CourseEnrollment.find({
      studentId: student._id,
      status: { $in: ['approved', 'active'] }
    }).select('courseId').lean();
    if (!enrollments.length) return [];
    return Course.find({ _id: { $in: enrollments.map((e) => e.courseId) } })
      .select('title price subjectId').populate('subjectId', 'name monthlyFee price').sort({ title: 1 }).lean();
  };

  // Asked for together: each database round trip adds a noticeable wait
  const [registrationFeeAmount, registrationFeeOn, payments, subjectDocs, myClasses] = await Promise.all([
    getRegistrationFeeAmount(),
    Settings.isRegistrationFeeOn(),
    Payment.find({ studentId: student._id }).sort({ createdAt: -1 }).lean(),
    Array.isArray(student.subjects) && student.subjects.length > 0
      ? Subject.find({ _id: { $in: student.subjects } }).select('name grade stream monthlyFee price conductedBy').populate('conductedBy', 'name').lean()
      : [],
    loadMyClasses()
  ]);

  const regPayments = payments.filter((p) =>
    p.paymentType === 'Registration Fee' || p.paymentType === 'Admission Fee' || p.paymentType === 'Admission & Monthly Fee'
  );
  const regApproved = regPayments.some(
    (p) => (p.approvalStatus === 'Approved' || (!p.approvalStatus && p.paymentStatus === 'Paid'))
  );
  const registrationFree = !isPhysicalStudent && !regApproved && (!registrationFeeOn || Boolean(student.registrationFeeWaived));
  const regPending = !regApproved && !registrationFree && regPayments.some((p) => p.approvalStatus === 'Pending');
  const latestRegPayment = regPayments[0] || null;

  // Build list of student's selected subjects
  const subjectMap = new Map();
  subjectDocs.forEach((s) => {
    const key = String(s.name || '').toLowerCase().trim();
    if (!key) return;
    subjectMap.set(key, {
      subjectId: String(s._id),
      name: s.name,
      grade: s.grade || '',
      stream: s.stream || '',
      teacherName: s.conductedBy?.name || '',
      monthlyFee: Number(s.monthlyFee || s.price || 0),
    });
  });

  (student.enrolledSubjects || []).forEach((es) => {
    const key = String(es?.subjectName || '').toLowerCase().trim();
    if (!key || subjectMap.has(key)) return;
    subjectMap.set(key, {
      subjectId: es.subjectId ? String(es.subjectId) : '',
      name: es.subjectName,
      grade: '',
      stream: '',
      teacherName: es.teacherName || '',
      monthlyFee: Number(es.monthlyClassFee || 0),
    });
  });

  // Subjects picked at registration whose teacher is not decided yet are stored by name only
  const nameOnly = String(student.subject || '')
    .split(',')
    .map((x) => x.trim())
    .filter((n) => n && !subjectMap.has(n.toLowerCase()));
  const feesByName = nameOnly.length > 0 && student.grade
    ? await getMonthlyFeesByName(student.grade)
    : new Map();
  nameOnly.forEach((n) => {
    const key = n.toLowerCase();
    if (!subjectMap.has(key)) {
      subjectMap.set(key, {
        subjectId: '',
        name: n,
        grade: student.grade || '',
        stream: student.stream || '',
        teacherName: subjectDocs.length ? '' : (student.teacherName || ''),
        monthlyFee: feesByName.get(key) || 0,
      });
    }
  });

  // What the student pays for a subject is the fee of their own classes in it. The subject's
  // own fee stays only when none of those classes has one.
  const subjectNames = [...subjectMap.values()].map((s) => s.name);
  myClasses.forEach((c) => {
    const sub = subjectMap.get(subjectNameOfClass(c, subjectNames).toLowerCase().trim());
    if (sub) sub.classes = [...(sub.classes || []), { title: c.title, fee: classFee(c) }];
  });
  subjectMap.forEach((sub) => {
    sub.monthlyFee = (sub.classes || []).reduce((sum, c) => sum + c.fee, 0) || sub.monthlyFee;
  });

  const subjectStatuses = {};
  const subjectList = Array.from(subjectMap.values()).map((sub) => {
    const key = sub.name.toLowerCase().trim();
    const matching = payments.filter((p) => {
      if (p.paymentType !== 'Monthly Fee' && p.paymentType !== 'Admission & Monthly Fee') return false;
      const pMonth = p.billingMonth || '';
      const sameMonth = pMonth === billingMonth || (!pMonth && p.month === monthNameFromKey(billingMonth));
      if (!sameMonth) return false;
      const pSubName = String(p.subjectName || '').toLowerCase().trim();
      const hasSubId = sub.subjectId && Array.isArray(p.subjects) && p.subjects.some((id) => String(id) === sub.subjectId);
      return hasSubId || (pSubName && pSubName === key);
    });

    const approved = matching.some((p) => p.approvalStatus === 'Approved' || (!p.approvalStatus && p.paymentStatus === 'Paid'));
    const pending = !approved && matching.some((p) => p.approvalStatus === 'Pending');
    const latest = matching[0] || null;

    let status = 'approved';
    if (isPhysicalStudent || isFreeCard || approved) status = 'approved';
    else if (pending) status = 'pending';
    else if (inGraceWindow) status = 'grace_due';
    else status = 'locked';

    subjectStatuses[key] = {
      status,
      billingMonth,
      lastPayment: latest,
    };

    return {
      ...sub,
      billingMonth,
      status,
      lastPayment: latest,
    };
  });

  return {
    studentMode,
    financialsManagedOffline: isPhysicalStudent,
    registrationPaid: isPhysicalStudent || regApproved || registrationFree,
    registrationFree,
    registrationPending: isPhysicalStudent ? false : regPending,
    registrationFeeAmount,
    latestRegistrationPayment: latestRegPayment,
    billingMonth,
    monthName: monthNameFromKey(billingMonth),
    dayOfMonth,
    inGraceWindow,
    isFreeCard,
    subjectStatuses,
    subjects: subjectList,
    payments,
  };
};
