import crypto from 'crypto';
import mongoose from 'mongoose';
import Student from '../models/Student.js';
import Employee from '../models/Employee.js';
import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import Lesson from '../models/Lesson.js';
import LiveClass from '../models/LiveClass.js';
import VideoAccessTracking from '../models/VideoAccessTracking.js';
import VideoAccessGrant from '../models/VideoAccessGrant.js';
import AuditLog from '../models/AuditLog.js';
import Payment from '../models/Payment.js';
import AcademicYear from '../models/AcademicYear.js';
import { sendSMS, isSmsConfigured } from '../services/smsService.js';
import { subjectNameOfClass } from '../utils/registrationSubjects.js';

// ============================================================================
// Super admin: student registrations, promo codes, full teacher visibility,
// special video unlocks.
//
// Every endpoint here is read by the super admin only. Viewing data never
// writes anything a teacher can see (no notifications, no "seen by" flags,
// no changes to the teacher's records), so teachers cannot tell that the
// super admin looked at their classes. Only actions (approve, reject, unlock)
// go to the super admin's own AuditLog, which teachers have no route to.
// ============================================================================

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(String(id || ''));
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const fail = (res, status, message, extra = {}) =>
  res.status(status).json({ success: false, message, ...extra });

const logAudit = async (req, { action, category = 'admin', targetType = '', targetId = '', details = '' }) => {
  try {
    await AuditLog.create({
      action,
      category,
      actorId: req.user?._id || null,
      actorName: req.user?.name || 'Super Admin',
      actorRole: req.user?.role || 'super_admin',
      targetType,
      targetId: targetId ? String(targetId) : '',
      details
    });
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
};

// Default password for a newly approved student.
// STUDENT_DEFAULT_PASSWORD (env) is used when set, otherwise an easy-to-type
// random one like "Edv48213" is generated per student.
const makeDefaultPassword = () => {
  const fixed = (process.env.STUDENT_DEFAULT_PASSWORD || '').trim();
  if (fixed.length >= 6) return fixed;
  return `Edv${crypto.randomInt(10000, 100000)}`;
};

const loginUrl = () => {
  const base = (process.env.FRONTEND_URL || 'https://edvora.lk').replace(/\/+$/, '');
  return `${base}/student/login`;
};

const studentRow = (s, enrollMap) => ({
  _id: s._id,
  studentId: s.studentId,
  name: s.name,
  firstName: s.firstName || '',
  lastName: s.lastName || '',
  email: s.email || '',
  mobile: s.mobile || '',
  whatsappNumber: s.whatsappNumber || '',
  grade: s.grade || '',
  school: s.school || '',
  district: s.district || '',
  address: s.address || '',
  city: s.city || '',
  birthday: s.birthday || null,
  guardianName: s.guardianName || '',
  guardianTelephone: s.guardianTelephone || '',
  guardianRelationship: s.guardianRelationship || '',
  promoCode: s.promoCode || '',
  paymentStatus: s.paymentStatus || 'Pending',
  registrationStatus: s.registrationStatus,
  studentMode: s.studentMode || 'online',
  registrationFeeWaived: Boolean(s.registrationFeeWaived),
  teacherName: s.teacherName || '',
  subject: s.subject || '',
  registrationDate: s.registrationDate || s.createdAt,
  approvedAt: s.approvedAt || null,
  rejectedAt: s.rejectedAt || null,
  rejectionReason: s.rejectionReason || '',
  credentialsSmsSentAt: s.credentialsSmsSentAt || null,
  courses: enrollMap.get(String(s._id)) || []
});

// ==================== STUDENTS: SEARCH & FILTER ====================

// @route GET /api/super-admin/registrations
// @query search, status (Pending|Active|Inactive|all), promoCode, hasPromo (yes|no),
//        grade, teacherId, courseId, from, to, page, limit
export const listRegisteredStudents = async (req, res) => {
  try {
    const q = req.query || {};
    const query = {};

    if (q.search && String(q.search).trim()) {
      const rx = new RegExp(escapeRegex(String(q.search).trim()), 'i');
      query.$or = [
        { name: rx }, { firstName: rx }, { lastName: rx }, { studentId: rx },
        { email: rx }, { mobile: rx }, { whatsappNumber: rx }, { nic: rx }, { promoCode: rx }
      ];
    }
    if (q.status && q.status !== 'all') query.registrationStatus = q.status;
    if (q.studentMode === 'physical') query.studentMode = 'physical';
    else if (q.studentMode === 'online') query.studentMode = { $ne: 'physical' };
    if (q.promoCode && String(q.promoCode).trim()) query.promoCode = String(q.promoCode).trim().toUpperCase();
    else if (q.hasPromo === 'yes') query.promoCode = { $nin: ['', null] };
    else if (q.hasPromo === 'no') query.promoCode = { $in: ['', null] };
    if (q.grade) query.grade = q.grade;
    if (q.from || q.to) {
      query.createdAt = {};
      if (q.from) query.createdAt.$gte = new Date(q.from);
      if (q.to) { const t = new Date(q.to); t.setHours(23, 59, 59, 999); query.createdAt.$lte = t; }
    }

    // Filter by teacher / course through enrollments
    if ((q.teacherId && isObjectId(q.teacherId)) || (q.courseId && isObjectId(q.courseId))) {
      const courseFilter = q.courseId && isObjectId(q.courseId) ? { _id: q.courseId } : { teacherId: q.teacherId };
      const courseIds = (await Course.find(courseFilter).select('_id')).map((c) => c._id);
      const ids = await CourseEnrollment.distinct('studentId', { courseId: { $in: courseIds } });
      query._id = { $in: ids };
    }

    const limit = Math.min(200, Math.max(1, parseInt(q.limit, 10) || 25));
    const page = Math.max(1, parseInt(q.page, 10) || 1);

    const [total, students, statusCounts] = await Promise.all([
      Student.countDocuments(query),
      Student.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Student.aggregate([{ $group: { _id: '$registrationStatus', count: { $sum: 1 } } }])
    ]);

    const enrollments = await CourseEnrollment.find({ studentId: { $in: students.map((s) => s._id) } })
      .populate({ path: 'courseId', select: 'title teacherId', populate: { path: 'teacherId', select: 'name' } })
      .select('studentId courseId status');
    const enrollMap = new Map();
    enrollments.forEach((e) => {
      if (!e.courseId) return;
      const key = String(e.studentId);
      if (!enrollMap.has(key)) enrollMap.set(key, []);
      enrollMap.get(key).push({
        enrollmentId: e._id,
        courseId: e.courseId._id,
        title: e.courseId.title,
        teacher: e.courseId.teacherId?.name || '',
        status: e.status
      });
    });

    const counts = { Pending: 0, Active: 0, Inactive: 0 };
    statusCounts.forEach((c) => { if (c._id) counts[c._id] = c.count; });

    res.json({
      success: true,
      data: students.map((s) => studentRow(s, enrollMap)),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      statusCounts: counts,
      smsConfigured: isSmsConfigured()
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const updateRegisteredStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return fail(res, 404, 'Student not found');
    const allowed = [
      'name',
      'email',
      'mobile',
      'whatsappNumber',
      'grade',
      'school',
      'district',
      'address',
      'city',
      'guardianName',
      'guardianTelephone',
      'guardianRelationship',
      'paymentStatus',
      'studentMode',
    ];
    // Signup saves one address for both, so they change together until the guardian has their own
    if (req.body.address !== undefined && (student.guardianAddress || '') === (student.address || '')) {
      student.guardianAddress = String(req.body.address ?? '').trim();
    }
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        student[field] = String(req.body[field] ?? '').trim();
      }
    });
    await student.save();
    res.json({ success: true, data: student });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const getStudentPaymentHistory = async (req, res) => {
  try {
    const payments = await Payment.find({ studentId: req.params.id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: payments });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const listAcademicYears = async (req, res) => {
  try {
    const years = await AcademicYear.find({}).sort({ status: 1, year: -1, createdAt: -1 }).lean();
    res.json({ success: true, data: years });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const createAcademicYear = async (req, res) => {
  try {
    const { year, start, end } = req.body || {};
    if (!String(year || '').trim() || !start || !end) {
      return fail(res, 400, 'Year, start date, and end date are required');
    }
    const existingCount = await AcademicYear.countDocuments();
    const doc = await AcademicYear.create({
      year: String(year).trim(),
      start: String(start).trim(),
      end: String(end).trim(),
      status: existingCount === 0 ? 'Active' : 'Archived',
    });
    res.status(201).json({ success: true, data: doc });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const updateAcademicYear = async (req, res) => {
  try {
    const { year, start, end } = req.body || {};
    const doc = await AcademicYear.findById(req.params.id);
    if (!doc) return fail(res, 404, 'Academic year not found');
    if (year !== undefined && String(year).trim()) doc.year = String(year).trim();
    if (start !== undefined && String(start).trim()) doc.start = String(start).trim();
    if (end !== undefined && String(end).trim()) doc.end = String(end).trim();
    await doc.save();
    res.json({ success: true, data: doc });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const activateAcademicYear = async (req, res) => {
  try {
    const doc = await AcademicYear.findById(req.params.id);
    if (!doc) return fail(res, 404, 'Academic year not found');
    await AcademicYear.updateMany({}, { $set: { status: 'Archived' } });
    doc.status = 'Active';
    await doc.save();
    res.json({ success: true, data: doc });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const deleteAcademicYear = async (req, res) => {
  try {
    const doc = await AcademicYear.findByIdAndDelete(req.params.id);
    if (!doc) return fail(res, 404, 'Academic year not found');
    res.json({ success: true, message: 'Academic year removed' });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const promoteStudentGrades = async (req, res) => {
  try {
    const fromGrade = String(req.body?.fromGrade || '').trim();
    const toGrade = String(req.body?.toGrade || '').trim();
    if (!fromGrade || !toGrade) {
      return fail(res, 400, 'Both From Grade and To Grade are required');
    }
    if (fromGrade.toLowerCase() === toGrade.toLowerCase()) {
      return fail(res, 400, 'From Grade and To Grade must be different');
    }
    const escaped = fromGrade.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const result = await Student.updateMany(
      { grade: new RegExp(`^${escaped}$`, 'i') },
      { $set: { grade: toGrade } }
    );
    res.json({
      success: true,
      modifiedCount: result.modifiedCount || 0,
      message: `Promoted ${result.modifiedCount || 0} student(s) from ${fromGrade} to ${toGrade}.`,
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ==================== PROMO CODE ANALYTICS ====================

// @route GET /api/super-admin/promo-codes/stats?from=&to=
export const getPromoCodeStats = async (req, res) => {
  try {
    const match = { promoCode: { $nin: ['', null] } };
    if (req.query.from || req.query.to) {
      match.createdAt = {};
      if (req.query.from) match.createdAt.$gte = new Date(req.query.from);
      if (req.query.to) { const t = new Date(req.query.to); t.setHours(23, 59, 59, 999); match.createdAt.$lte = t; }
    }
    const rows = await Student.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$promoCode',
          total: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ['$registrationStatus', 'Active'] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ['$registrationStatus', 'Pending'] }, 1, 0] } },
          inactive: { $sum: { $cond: [{ $eq: ['$registrationStatus', 'Inactive'] }, 1, 0] } },
          firstUsedAt: { $min: '$createdAt' },
          lastUsedAt: { $max: '$createdAt' }
        }
      },
      { $sort: { total: -1, _id: 1 } }
    ]);
    const [withPromo, allStudents] = await Promise.all([
      Student.countDocuments(match),
      Student.countDocuments(match.createdAt ? { createdAt: match.createdAt } : {})
    ]);
    res.json({
      success: true,
      data: rows.map((r) => ({
        code: r._id, total: r.total, active: r.active, pending: r.pending, inactive: r.inactive,
        firstUsedAt: r.firstUsedAt, lastUsedAt: r.lastUsedAt
      })),
      summary: { withPromo, withoutPromo: allStudents - withPromo, totalStudents: allStudents, codes: rows.length }
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ==================== APPROVE / REJECT / SMS ====================

// @route PUT /api/super-admin/registrations/:id/approve
// @body  { password? }  (optional custom default password)
// Activates the student, approves their pending course requests and creates
// login credentials (email or Student ID + default password).
// No SMS is sent here: the admin is asked first, then calls /send-credentials.
export const approveStudentRegistration = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid student');
    const student = await Student.findById(req.params.id).select('+password');
    if (!student) return fail(res, 404, 'Student not found');

    const custom = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (custom && custom.length < 6) return fail(res, 400, 'Password must be at least 6 characters');
    const password = custom || makeDefaultPassword();

    student.password = password;
    student.registrationStatus = 'Active';
    student.isRegistered = true;
    student.approvedAt = new Date();
    student.rejectedAt = null;
    student.rejectionReason = '';
    if (student.email && !student.username) student.username = student.email;
    await student.save();

    // Approve this student's pending course enrollments
    const pending = await CourseEnrollment.find({ studentId: student._id, status: { $regex: /^pending$/i } })
      .populate({
        path: 'courseId',
        select: 'title subjectId teacherId grade',
        populate: [
          { path: 'subjectId', select: 'name' },
          { path: 'teacherId', select: 'name' }
        ]
      });
    const syncedSubjectIds = new Set((student.subjects || []).map(String));
    const syncedSubjectNames = new Set(
      String(student.subject || '').split(',').map((x) => x.trim()).filter(Boolean)
    );
    const syncedTeacherNames = new Set(
      String(student.teacherName || '').split(',').map((x) => x.trim()).filter(Boolean)
    );
    let studentNeedsSync = false;

    for (const e of pending) {
      e.status = 'approved';
      e.approvedBy = req.user?._id || null;
      e.approvedAt = new Date();
      await e.save();
      if (e.courseId?._id) {
        await Course.updateOne({ _id: e.courseId._id }, { $addToSet: { enrolledStudents: student._id } });
        if (e.courseId.subjectId?._id && !syncedSubjectIds.has(String(e.courseId.subjectId._id))) {
          syncedSubjectIds.add(String(e.courseId.subjectId._id));
          studentNeedsSync = true;
        }
        const subName = subjectNameOfClass(e.courseId, [...syncedSubjectNames]);
        if (subName && !syncedSubjectNames.has(subName)) {
          syncedSubjectNames.add(subName);
          studentNeedsSync = true;
        }
        const tName = e.courseId.teacherId?.name;
        if (tName && !syncedTeacherNames.has(tName)) {
          syncedTeacherNames.add(tName);
          studentNeedsSync = true;
        }
      }
    }

    if (studentNeedsSync) {
      student.subjects = Array.from(syncedSubjectIds);
      student.subject = Array.from(syncedSubjectNames).join(', ');
      student.teacherName = Array.from(syncedTeacherNames).join(', ');
      await student.save();
    }

    await logAudit(req, {
      action: 'Approved student registration',
      category: 'approval',
      targetType: 'Student',
      targetId: student._id,
      details: `${student.name} (${student.studentId}) approved; ${pending.length} course request(s) approved`
    });

    res.json({
      success: true,
      message: 'Student approved',
      data: {
        studentId: student.studentId,
        studentName: student.name,
        email: student.email || '',
        phone: student.mobile || student.whatsappNumber || '',
        password,
        loginUrl: loginUrl(),
        approvedCourses: pending.length,
        smsConfigured: isSmsConfigured()
      }
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route PUT /api/super-admin/registrations/:id/reject
// @body  { reason? }
export const rejectStudentRegistration = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid student');
    const student = await Student.findById(req.params.id);
    if (!student) return fail(res, 404, 'Student not found');

    const reason = String(req.body?.reason || '').trim().slice(0, 500);
    student.registrationStatus = 'Inactive';
    student.rejectedAt = new Date();
    student.rejectionReason = reason;
    await student.save();

    await CourseEnrollment.updateMany(
      { studentId: student._id, status: 'pending' },
      { $set: { status: 'rejected', rejectionReason: reason || 'Registration rejected', approvedAt: new Date(), approvedBy: req.user?._id || null } }
    );

    await logAudit(req, {
      action: 'Rejected student registration',
      category: 'approval',
      targetType: 'Student',
      targetId: student._id,
      details: `${student.name} (${student.studentId}) rejected. Reason: ${reason || 'Not specified'}`
    });

    res.json({ success: true, message: 'Student rejected' });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route POST /api/super-admin/registrations/:id/send-credentials
// @body  { password }  the password shown to the admin after approval
// Sent only after the admin confirms. The password is checked against the
// stored hash, so only real, working credentials can be sent.
export const sendStudentCredentialsSms = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid student');
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) return fail(res, 400, 'Password is required');

    const student = await Student.findById(req.params.id).select('+password');
    if (!student) return fail(res, 404, 'Student not found');
    if (student.registrationStatus !== 'Active') return fail(res, 400, 'Approve the student before sending login details');
    if (!(await student.comparePassword(password))) {
      return fail(res, 400, 'This password does not match the student account. Approve again to create a new one.');
    }
    const phone = student.mobile || student.whatsappNumber;
    if (!phone) return fail(res, 400, 'This student has no phone number');
    if (!isSmsConfigured()) return fail(res, 503, 'SMS gateway is not configured');

    const login = student.email ? `Email: ${student.email} or ID: ${student.studentId}` : `ID: ${student.studentId}`;
    const template = process.env.SMS_CREDENTIALS_TEMPLATE ||
      'Edvora: Dear {name}, your registration is confirmed. Login at {url} - {login} Password: {password}';
    const message = template
      .replace('{name}', (student.firstName || student.name || '').slice(0, 30))
      .replace('{url}', loginUrl())
      .replace('{login}', login)
      .replace('{password}', password);

    const result = await sendSMS(phone, message);
    if (!result.success) return fail(res, 502, `SMS failed: ${result.error || 'unknown error'}`);

    student.credentialsSmsSentAt = new Date();
    await student.save();

    await logAudit(req, {
      action: 'Sent login details SMS',
      category: 'communication',
      targetType: 'Student',
      targetId: student._id,
      details: `${student.name} (${student.studentId}) to ${phone}`
    });

    res.json({ success: true, message: 'SMS sent', sentTo: phone });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ==================== FULL TEACHER VISIBILITY ====================

const isTeacherRole = { role: { $regex: /teacher|lecturer|tutor/i } };

// @route GET /api/super-admin/teachers/insights
export const getTeachersInsights = async (req, res) => {
  try {
    const courseTeacherIds = await Course.distinct('teacherId');
    const teachers = await Employee.find({ $or: [isTeacherRole, { _id: { $in: courseTeacherIds } }] })
      .select('name nameSinhala email phone profileImage subjectStream status qualifications createdAt');
    const teacherIds = teachers.map((t) => t._id);

    const courses = await Course.find({ teacherId: { $in: teacherIds } }).select('teacherId status');
    const courseTeacher = new Map(courses.map((c) => [String(c._id), String(c.teacherId)]));
    const courseIds = courses.map((c) => c._id);

    const [videoCounts, enrollAgg, liveAgg, watchAgg] = await Promise.all([
      Lesson.aggregate([
        { $match: { courseId: { $in: courseIds }, videoProvider: 'youtube', videoProviderId: { $ne: '' } } },
        { $group: { _id: '$courseId', count: { $sum: 1 } } }
      ]),
      CourseEnrollment.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: { course: '$courseId', status: '$status' }, students: { $addToSet: '$studentId' } } }
      ]),
      LiveClass.aggregate([
        { $match: { teacherId: { $in: teacherIds } } },
        { $group: { _id: '$teacherId', total: { $sum: 1 }, upcoming: { $sum: { $cond: [{ $gte: ['$startAt', new Date()] }, 1, 0] } } } }
      ]),
      VideoAccessTracking.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: '$teacherId', views: { $sum: '$userInitiatedAttempts' }, watchSeconds: { $sum: '$totalWatchDuration' } } }
      ])
    ]);

    const per = new Map(teacherIds.map((id) => [String(id), {
      courses: 0, publishedCourses: 0, videos: 0, activeStudents: new Set(), pendingStudents: new Set(),
      liveClasses: 0, upcomingLive: 0, views: 0, watchSeconds: 0
    }]));
    courses.forEach((c) => {
      const p = per.get(String(c.teacherId)); if (!p) return;
      p.courses += 1; if (c.status === 'published') p.publishedCourses += 1;
    });
    videoCounts.forEach((v) => { const p = per.get(courseTeacher.get(String(v._id))); if (p) p.videos += v.count; });
    enrollAgg.forEach((e) => {
      const p = per.get(courseTeacher.get(String(e._id.course))); if (!p) return;
      const target = ['approved', 'active', 'completed'].includes(e._id.status) ? p.activeStudents
        : e._id.status === 'pending' ? p.pendingStudents : null;
      if (target) e.students.forEach((s) => target.add(String(s)));
    });
    liveAgg.forEach((l) => { const p = per.get(String(l._id)); if (p) { p.liveClasses = l.total; p.upcomingLive = l.upcoming; } });
    watchAgg.forEach((w) => { const p = per.get(String(w._id)); if (p) { p.views = w.views; p.watchSeconds = w.watchSeconds; } });

    res.json({
      success: true,
      data: teachers.map((t) => {
        const p = per.get(String(t._id));
        return {
          _id: t._id, name: t.name, nameSinhala: t.nameSinhala || '', email: t.email, phone: t.phone || '',
          profileImage: t.profileImage || '', subjectStream: t.subjectStream || '', status: t.status || '',
          courses: p.courses, publishedCourses: p.publishedCourses, videos: p.videos,
          students: p.activeStudents.size, pendingStudents: p.pendingStudents.size,
          liveClasses: p.liveClasses, upcomingLiveClasses: p.upcomingLive,
          videoViews: p.views, watchHours: Math.round((p.watchSeconds / 3600) * 10) / 10
        };
      })
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route GET /api/super-admin/teachers/:id/insights
// Everything about one teacher: courses, every video (with link and lock
// settings), enrolled students, live classes (with Zoom links).
export const getTeacherInsightDetail = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid teacher');
    const teacher = await Employee.findById(req.params.id)
      .select('name nameSinhala email phone profileImage qualifications bio subjectStream status createdAt');
    if (!teacher) return fail(res, 404, 'Teacher not found');

    const courses = await Course.find({ teacherId: teacher._id })
      .populate('subjectId', 'name')
      .select('title description grade medium classType status price thumbnail subjectId createdAt');
    const courseIds = courses.map((c) => c._id);

    const [lessons, enrollments, liveClasses, videoStats] = await Promise.all([
      Lesson.find({ courseId: { $in: courseIds } })
        .select('courseId title topic status order videoProvider videoProviderId originalVideoUrl videoStatus videoThumbnail accessStartAt accessEndAt maxViewsPerStudent videoDurationSeconds createdAt')
        .sort({ courseId: 1, order: 1 }),
      CourseEnrollment.find({ courseId: { $in: courseIds } })
        .populate('studentId', 'name studentId email mobile grade promoCode registrationStatus studentMode')
        .select('studentId courseId status enrolledAt progress'),
      LiveClass.find({ teacherId: teacher._id })
        .select('+zoomJoinUrl +zoomMeetingId +zoomPasscode')
        .sort({ startAt: -1 }).limit(200),
      VideoAccessTracking.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        {
          $group: {
            _id: '$lessonId', students: { $sum: 1 }, views: { $sum: '$userInitiatedAttempts' },
            watchSeconds: { $sum: '$totalWatchDuration' }, avgCompletion: { $avg: '$completionPercentage' }
          }
        }
      ])
    ]);
    const statMap = new Map(videoStats.map((s) => [String(s._id), s]));

    res.json({
      success: true,
      data: {
        teacher,
        courses: courses.map((c) => ({
          _id: c._id, title: c.title, description: c.description, grade: c.grade, medium: c.medium,
          classType: c.classType, status: c.status, price: c.price, subject: c.subjectId?.name || '',
          studentCount: enrollments.filter((e) => String(e.courseId) === String(c._id) && ['approved', 'active', 'completed'].includes(e.status)).length,
          pendingCount: enrollments.filter((e) => String(e.courseId) === String(c._id) && e.status === 'pending').length,
          lessons: lessons.filter((l) => String(l.courseId) === String(c._id)).map((l) => {
            const st = statMap.get(String(l._id));
            return {
              _id: l._id, title: l.title, topic: l.topic || '', status: l.status, videoStatus: l.videoStatus,
              hasVideo: l.videoProvider === 'youtube' && Boolean(l.videoProviderId),
              youtubeUrl: l.originalVideoUrl || (l.videoProviderId ? `https://www.youtube.com/watch?v=${l.videoProviderId}` : ''),
              accessStartAt: l.accessStartAt, accessEndAt: l.accessEndAt, maxViewsPerStudent: l.maxViewsPerStudent || 0,
              durationSeconds: l.videoDurationSeconds || 0,
              stats: st ? { students: st.students, views: st.views, watchHours: Math.round((st.watchSeconds / 3600) * 10) / 10, avgCompletion: Math.round(st.avgCompletion || 0) } : null
            };
          })
        })),
        students: enrollments.filter((e) => e.studentId).map((e) => ({
          _id: e.studentId._id, name: e.studentId.name, studentId: e.studentId.studentId, email: e.studentId.email || '',
          mobile: e.studentId.mobile || '', grade: e.studentId.grade || '', promoCode: e.studentId.promoCode || '',
          registrationStatus: e.studentId.registrationStatus,
          studentMode: e.studentId.studentMode || 'online',
          courseId: e.courseId, courseTitle: courses.find((c) => String(c._id) === String(e.courseId))?.title || '',
          enrollmentStatus: e.status, enrolledAt: e.enrolledAt, progress: e.progress || 0
        })),
        liveClasses: liveClasses.map((l) => ({
          _id: l._id, title: l.title, courseId: l.courseId, startAt: l.startAt, durationMinutes: l.durationMinutes,
          status: l.status, zoomJoinUrl: l.zoomJoinUrl, zoomMeetingId: l.zoomMeetingId, zoomPasscode: l.zoomPasscode,
          joinCount: l.joinCount, uniqueStudents: (l.joinedStudents || []).length
        }))
      }
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ==================== SPECIAL VIDEO UNLOCKS ====================

// @route GET /api/super-admin/video-lessons?search=&teacherId=&courseId=
// Lesson picker for the unlock form
export const searchVideoLessons = async (req, res) => {
  try {
    const courseFilter = {};
    if (req.query.teacherId && isObjectId(req.query.teacherId)) courseFilter.teacherId = req.query.teacherId;
    if (req.query.courseId && isObjectId(req.query.courseId)) courseFilter._id = req.query.courseId;
    const courses = await Course.find(courseFilter).select('title teacherId').populate('teacherId', 'name');
    const courseMap = new Map(courses.map((c) => [String(c._id), c]));
    const lq = { courseId: { $in: courses.map((c) => c._id) }, videoProvider: 'youtube', videoProviderId: { $ne: '' } };
    if (req.query.search) lq.title = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    const lessons = await Lesson.find(lq)
      .select('courseId title topic accessStartAt accessEndAt maxViewsPerStudent')
      .sort({ createdAt: -1 }).limit(100);
    res.json({
      success: true,
      data: lessons.map((l) => {
        const c = courseMap.get(String(l.courseId));
        return {
          _id: l._id, title: l.title, topic: l.topic || '', courseId: l.courseId, courseTitle: c?.title || '',
          teacherName: c?.teacherId?.name || '', accessStartAt: l.accessStartAt, accessEndAt: l.accessEndAt,
          maxViewsPerStudent: l.maxViewsPerStudent || 0
        };
      })
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route GET /api/super-admin/video-grants?status=active|all&studentId=&lessonId=
export const listVideoGrants = async (req, res) => {
  try {
    const q = {};
    if (req.query.studentId && isObjectId(req.query.studentId)) q.studentId = req.query.studentId;
    if (req.query.lessonId && isObjectId(req.query.lessonId)) q.lessonId = req.query.lessonId;
    if (req.query.status !== 'all') { q.revokedAt = null; q.endsAt = { $gte: new Date() }; }
    const grants = await VideoAccessGrant.find(q)
      .populate('studentId', 'name studentId mobile')
      .populate({ path: 'lessonId', select: 'title courseId' })
      .populate({ path: 'courseId', select: 'title teacherId', populate: { path: 'teacherId', select: 'name' } })
      .sort({ createdAt: -1 }).limit(300);
    res.json({
      success: true,
      data: grants.map((g) => ({
        _id: g._id,
        student: g.studentId ? { _id: g.studentId._id, name: g.studentId.name, studentId: g.studentId.studentId } : null,
        lesson: g.lessonId ? { _id: g.lessonId._id, title: g.lessonId.title } : null,
        courseTitle: g.courseId?.title || '',
        teacherName: g.courseId?.teacherId?.name || '',
        startsAt: g.startsAt, endsAt: g.endsAt, extraViews: g.extraViews, reason: g.reason,
        grantedByName: g.grantedByName, revokedAt: g.revokedAt, createdAt: g.createdAt
      }))
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route POST /api/super-admin/video-grants
// @body  { studentId, lessonId, startsAt?, endsAt, extraViews?, reason? }
export const createVideoGrant = async (req, res) => {
  try {
    const { studentId, lessonId, startsAt, endsAt, extraViews, reason } = req.body || {};
    if (!isObjectId(studentId) || !isObjectId(lessonId)) return fail(res, 400, 'Select a student and a video');
    const start = startsAt ? new Date(startsAt) : new Date();
    const end = new Date(endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return fail(res, 400, 'Invalid dates');
    if (end <= start) return fail(res, 400, 'The end time must be after the start time');
    if (end - start > 366 * 24 * 3600 * 1000) return fail(res, 400, 'A special unlock can be at most one year');

    const [student, lesson] = await Promise.all([
      Student.findById(studentId).select('name studentId'),
      Lesson.findById(lessonId).select('title courseId')
    ]);
    if (!student) return fail(res, 404, 'Student not found');
    if (!lesson) return fail(res, 404, 'Video not found');

    const enrolled = await CourseEnrollment.findOne({
      studentId, courseId: lesson.courseId, status: { $in: ['approved', 'active'] }
    }).select('_id');
    if (!enrolled) return fail(res, 400, 'This student is not enrolled in the course of this video');

    const grant = await VideoAccessGrant.create({
      studentId, lessonId, courseId: lesson.courseId, startsAt: start, endsAt: end,
      extraViews: Math.max(0, Math.min(100, parseInt(extraViews, 10) || 0)),
      reason: String(reason || '').trim().slice(0, 500),
      grantedBy: req.user?._id || null,
      grantedByName: req.user?.name || 'Super Admin'
    });

    await logAudit(req, {
      action: 'Granted special video access',
      category: 'video',
      targetType: 'VideoAccessGrant',
      targetId: grant._id,
      details: `${student.name} (${student.studentId}) - "${lesson.title}" until ${end.toISOString()}`
    });

    res.status(201).json({ success: true, data: grant });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route DELETE /api/super-admin/video-grants/:id
export const revokeVideoGrant = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid grant');
    const grant = await VideoAccessGrant.findById(req.params.id);
    if (!grant) return fail(res, 404, 'Not found');
    grant.revokedAt = new Date();
    await grant.save();
    await logAudit(req, { action: 'Revoked special video access', category: 'video', targetType: 'VideoAccessGrant', targetId: grant._id });
    res.json({ success: true });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route GET /api/super-admin/students/lookup?search=
// Small student picker (name / Student ID / phone)
export const lookupStudents = async (req, res) => {
  try {
    const term = String(req.query.search || '').trim();
    if (term.length < 2) return res.json({ success: true, data: [] });
    const rx = new RegExp(escapeRegex(term), 'i');
    const students = await Student.find({ $or: [{ name: rx }, { studentId: rx }, { mobile: rx }, { email: rx }] })
      .select('name studentId mobile email registrationStatus studentMode').limit(20);
    res.json({ success: true, data: students });
  } catch (error) {
    fail(res, 500, error.message);
  }
};
