import crypto from 'crypto';
import mongoose from 'mongoose';
import Employee from '../models/Employee.js';
import Subject from '../models/Subject.js';
import GradeSubject from '../models/GradeSubject.js';
import '../models/Grade.js';
import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import AuditLog from '../models/AuditLog.js';
import TeacherBankAccount from '../models/TeacherBankAccount.js';
import { sendSMS, isSmsConfigured } from '../services/smsService.js';

// ============================================================================
// Super admin: register teachers and manage their logins.
// Teachers log in on the normal staff login and get the full teacher portal,
// scoped to their own courses, students, videos and live classes.
// ============================================================================

const TEACHER_ROLE = { role: { $regex: /^(teacher|lecturer|tutor)$/i } };
const isObjectId = (id) => mongoose.Types.ObjectId.isValid(String(id || ''));
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fail = (res, status, message, extra = {}) =>
  res.status(status).json({ success: false, message, ...extra });

const PROFILE_FIELDS = [
  'nameSinhala', 'nameWeb', 'qualifications', 'bio', 'bioSinhala',
  'classDescription', 'classDescriptionSinhala', 'subjectStream',
  'facebookLink', 'youtubeLink', 'tiktokLink', 'instagramLink', 'websiteLink',
  'profileImage'
];

const generatePassword = () => `Edv${crypto.randomInt(10000, 100000)}`;

const loginUrl = () => {
  const base = (process.env.FRONTEND_URL || 'https://edvora.lk').replace(/\/+$/, '');
  return `${base}/student/login`;
};

const logAudit = async (req, action, teacher, details = '') => {
  try {
    await AuditLog.create({
      action,
      category: 'admin',
      actorId: req.user?._id || null,
      actorName: req.user?.name || 'Super Admin',
      actorRole: req.user?.role || 'super_admin',
      targetType: 'Employee',
      targetId: teacher?._id ? String(teacher._id) : '',
      details: details || (teacher ? `${teacher.name} (${teacher.email})` : '')
    });
  } catch {
    // audit must never block the action
  }
};

const nextTeacherCode = async () => {
  const last = await Employee.find({ teacherCode: /^EDV-TCH-\d+$/ })
    .select('teacherCode').sort({ teacherCode: -1 }).limit(50).lean();
  let max = 0;
  for (const t of last) {
    const n = parseInt(String(t.teacherCode).split('-').pop(), 10);
    if (n > max) max = n;
  }
  return `EDV-TCH-${String(max + 1).padStart(3, '0')}`;
};

const cleanList = (value, max = 30) => {
  const list = Array.isArray(value) ? value : String(value || '').split(',');
  return [...new Set(list.map((s) => String(s || '').trim()).filter(Boolean))].slice(0, max);
};

const cleanTeachingAssignments = (raw) => {
  if (!Array.isArray(raw)) return [];
  const seen = new Map();
  for (const item of raw) {
    const grade = String(item?.grade || '').trim();
    if (!grade) continue;
    const streams = grade === 'A/L' ? cleanList(item?.streams, 20) : [];
    const subjects = cleanList(item?.subjects, 40);
    seen.set(grade, { grade, streams, subjects });
  }
  return Array.from(seen.values());
};

// Keep Subject allocations and Course workspaces automatically in sync with a teacher's teachingAssignments.
export const syncTeacherAllocationsAndCourses = async (teacher) => {
  const assignments = Array.isArray(teacher?.teachingAssignments) ? teacher.teachingAssignments : [];
  if (!assignments.length) return;

  const catalogItems = await GradeSubject.find({ status: { $ne: 'inactive' } })
    .populate('gradeId', 'name')
    .lean()
    .catch(() => []);

  for (const a of assignments) {
    const grade = String(a.grade || '').trim();
    if (!grade) continue;
    const streams = grade === 'A/L' ? cleanList(a.streams, 20) : [];

    for (const rawSubName of (a.subjects || [])) {
      const subName = String(rawSubName || '').trim();
      if (!subName) continue;

      const nameRx = new RegExp(`^${escapeRegex(subName)}$`, 'i');
      const gradeRx = new RegExp(`^${escapeRegex(grade)}$`, 'i');

      const catalogMatch = catalogItems.find(
        (cs) => String(cs.name || '').trim().toLowerCase() === subName.toLowerCase()
          && String(cs.gradeId?.name || '').trim().toLowerCase() === grade.toLowerCase()
      );

      let subDoc = await Subject.findOne({
        conductedBy: teacher._id,
        name: nameRx,
        grade: gradeRx,
      });

      const mergedStreams = streams.length
        ? streams
        : (Array.isArray(catalogMatch?.streams) ? catalogMatch.streams : []);

      if (!subDoc) {
        subDoc = await Subject.create({
          name: catalogMatch?.name || subName,
          conductedBy: teacher._id,
          grade: catalogMatch?.gradeId?.name || grade,
          streams: grade === 'A/L' ? mergedStreams : [],
          stream: grade === 'A/L' ? mergedStreams.join(', ') : '',
          gradeId: catalogMatch?.gradeId?._id || catalogMatch?.gradeId || null,
          gradeSubjectId: catalogMatch?._id || null,
          monthlyFee: Number(catalogMatch?.monthlyFee || 0),
          price: Number(catalogMatch?.monthlyFee || 0),
          description: catalogMatch?.description || '',
          status: 'active',
        });
      } else {
        subDoc.streams = grade === 'A/L' ? mergedStreams : [];
        subDoc.stream = grade === 'A/L' ? mergedStreams.join(', ') : '';
        if (!subDoc.gradeSubjectId && catalogMatch) {
          subDoc.gradeSubjectId = catalogMatch._id;
          subDoc.gradeId = catalogMatch.gradeId?._id || catalogMatch.gradeId || null;
        }
        if ((!subDoc.monthlyFee || subDoc.monthlyFee === 0) && catalogMatch?.monthlyFee) {
          subDoc.monthlyFee = Number(catalogMatch.monthlyFee);
          subDoc.price = Number(catalogMatch.monthlyFee);
        }
        subDoc.status = 'active';
        await subDoc.save();
      }

      const existingCourse = await Course.findOne({ teacherId: teacher._id, subjectId: subDoc._id });
      if (!existingCourse) {
        await Course.create({
          title: `${subDoc.grade} ${subDoc.name}`.trim(),
          description: subDoc.description || `${subDoc.name} for ${subDoc.grade} by ${teacher.name}`,
          subjectId: subDoc._id,
          teacherId: teacher._id,
          grade: subDoc.grade || '',
          price: subDoc.monthlyFee || 0,
          status: 'published',
        });
      } else if (existingCourse.status === 'archived') {
        existingCourse.status = 'published';
        await existingCourse.save();
      }
    }
  }
};

const shape = (t, stats = {}) => ({
  id: t._id,
  teacherCode: t.teacherCode || '',
  name: t.name,
  email: t.email,
  phone: t.phone || '',
  role: t.role,
  status: t.status,
  grades: t.grades || [],
  teachingAssignments: t.teachingAssignments || [],
  subjects: t.subjects || [],
  subjectStream: t.subjectStream || '',
  nameSinhala: t.nameSinhala || '',
  qualifications: t.qualifications || '',
  bio: t.bio || '',
  bioSinhala: t.bioSinhala || '',
  profileImage: t.profileImage || '',
  isPublicProfile: t.isPublicProfile !== false,
  credentialsSmsSentAt: t.credentialsSmsSentAt || null,
  lastLoginAt: t.lastLoginAt || null,
  createdAt: t.createdAt,
  courseCount: stats.courseCount || 0,
  studentCount: stats.studentCount || 0,
  bankAccountCount: stats.bankAccountCount || 0
});

// @route GET /api/super-admin/teacher-accounts
export const listTeacherAccounts = async (req, res) => {
  try {
    const { search = '', status = '' } = req.query;
    const filter = { ...TEACHER_ROLE };
    if (['active', 'inactive'].includes(status)) filter.status = status;
    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$and = [{ $or: [{ name: rx }, { email: rx }, { phone: rx }, { teacherCode: rx }, { subjects: rx }, { nameSinhala: rx }] }];
    }
    // Give older teacher accounts (created before Teacher IDs) an ID once
    const missing = await Employee.find({ ...TEACHER_ROLE, $or: [{ teacherCode: { $exists: false } }, { teacherCode: null }, { teacherCode: '' }] })
      .sort({ createdAt: 1 }).select('_id');
    for (const m of missing) {
      await Employee.updateOne({ _id: m._id }, { $set: { teacherCode: await nextTeacherCode() } });
    }

    const teachers = await Employee.find(filter).sort({ createdAt: -1 }).lean();
    const ids = teachers.map((t) => t._id);

    const courses = await Course.find({ teacherId: { $in: ids } }).select('teacherId').lean();
    const courseTeacher = new Map(courses.map((c) => [String(c._id), String(c.teacherId)]));
    const enrollments = await CourseEnrollment.find({
      courseId: { $in: courses.map((c) => c._id) },
      status: { $in: ['approved', 'active', 'Approved', 'Active'] }
    }).select('courseId studentId').lean();

    const stats = new Map();
    for (const c of courses) {
      const k = String(c.teacherId);
      const s = stats.get(k) || { courseCount: 0, students: new Set() };
      s.courseCount += 1;
      stats.set(k, s);
    }
    for (const e of enrollments) {
      const k = courseTeacher.get(String(e.courseId));
      if (k && stats.has(k)) stats.get(k).students.add(String(e.studentId));
    }

    // Only the count goes to the list; a failure here must not hide the teachers
    const bankDocs = await TeacherBankAccount.find({ teacherId: { $in: ids } }).lean().catch(() => []);
    const bankCounts = new Map(bankDocs.map((d) => [String(d.teacherId), (d.accounts || []).length]));

    const counts = await Employee.aggregate([
      { $match: TEACHER_ROLE },
      { $group: { _id: '$status', n: { $sum: 1 } } }
    ]);
    const statusCounts = { active: 0, inactive: 0 };
    counts.forEach((c) => { statusCounts[c._id] = c.n; });

    res.json({
      success: true,
      data: teachers.map((t) => {
        const s = stats.get(String(t._id));
        return shape(t, { courseCount: s?.courseCount, studentCount: s?.students.size, bankAccountCount: bankCounts.get(String(t._id)) });
      }),
      statusCounts,
      smsConfigured: isSmsConfigured()
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route POST /api/super-admin/teacher-accounts
export const createTeacherAccount = async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    if (!name) return fail(res, 400, 'Teacher name is required');
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, 'A valid email is required for the teacher login');

    let password = typeof body.password === 'string' ? body.password.trim() : '';
    if (password && password.length < 6) return fail(res, 400, 'Password must be at least 6 characters');
    if (!password) password = generatePassword();

    const taken = await Employee.findOne({ email });
    if (taken) return fail(res, 409, 'A teacher or staff login already exists with this email');

    const assignments = cleanTeachingAssignments(body.teachingAssignments);
    const derivedGrades = assignments.length
      ? assignments.map((a) => a.grade)
      : cleanList(body.grades, 20);
    const derivedSubjects = assignments.length
      ? cleanList(assignments.flatMap((a) => a.subjects), 60)
      : cleanList(body.subjects, 40);
    const derivedStreams = assignments.length
      ? cleanList(assignments.flatMap((a) => a.streams || []), 20).join(', ')
      : '';

    const doc = {
      name,
      email,
      password,
      phone: String(body.phone || '').trim(),
      role: 'Teacher',
      status: body.status === 'inactive' ? 'inactive' : 'active',
      teacherCode: await nextTeacherCode(),
      grades: derivedGrades,
      teachingAssignments: assignments,
      subjects: derivedSubjects,
      createdByAdmin: true,
      isPublicProfile: body.isPublicProfile !== false
    };
    for (const f of PROFILE_FIELDS) {
      if (typeof body[f] === 'string') doc[f] = body[f].trim();
    }
    if (derivedStreams && !doc.subjectStream) doc.subjectStream = derivedStreams;

    const teacher = await Employee.create(doc);
    await syncTeacherAllocationsAndCourses(teacher).catch((e) => console.error('syncTeacherAllocationsAndCourses error:', e.message));
    await logAudit(req, 'Created teacher login', teacher);

    res.status(201).json({
      success: true,
      message: 'Teacher login created',
      data: shape(teacher.toObject()),
      credentials: { login: teacher.email, password, loginUrl: loginUrl() }
    });
  } catch (error) {
    if (error?.code === 11000) return fail(res, 409, 'This email or teacher code is already in use');
    fail(res, 500, error.message);
  }
};

// @route PUT /api/super-admin/teacher-accounts/:id
export const updateTeacherAccount = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid teacher');
    const teacher = await Employee.findOne({ _id: req.params.id, ...TEACHER_ROLE });
    if (!teacher) return fail(res, 404, 'Teacher not found');
    const body = req.body || {};

    if (typeof body.name === 'string' && body.name.trim()) teacher.name = body.name.trim();
    if (typeof body.email === 'string' && body.email.trim()) {
      const email = body.email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, 'Invalid email');
      if (email !== teacher.email) {
        const taken = await Employee.findOne({ email, _id: { $ne: teacher._id } });
        if (taken) return fail(res, 409, 'Another login already uses this email');
        teacher.email = email;
      }
    }
    if (typeof body.phone === 'string') teacher.phone = body.phone.trim();
    if (['active', 'inactive'].includes(body.status)) teacher.status = body.status;
    if (body.teachingAssignments !== undefined) {
      const assignments = cleanTeachingAssignments(body.teachingAssignments);
      teacher.teachingAssignments = assignments;
      teacher.grades = assignments.map((a) => a.grade);
      teacher.subjects = cleanList(assignments.flatMap((a) => a.subjects), 60);
      const streamJoined = cleanList(assignments.flatMap((a) => a.streams || []), 20).join(', ');
      if (streamJoined) teacher.subjectStream = streamJoined;
      else if (assignments.every((a) => a.grade !== 'A/L')) teacher.subjectStream = '';
    } else {
      if (body.grades !== undefined) teacher.grades = cleanList(body.grades, 20);
      if (body.subjects !== undefined) teacher.subjects = cleanList(body.subjects, 40);
    }
    if (typeof body.isPublicProfile === 'boolean') teacher.isPublicProfile = body.isPublicProfile;
    for (const f of PROFILE_FIELDS) {
      if (typeof body[f] === 'string') teacher[f] = body[f].trim();
    }
    if (!teacher.teacherCode) teacher.teacherCode = await nextTeacherCode();

    await teacher.save();
    if (body.teachingAssignments !== undefined) {
      await syncTeacherAllocationsAndCourses(teacher).catch((e) => console.error('syncTeacherAllocationsAndCourses error:', e.message));
    }
    await logAudit(req, 'Updated teacher account', teacher, `${teacher.name} status: ${teacher.status}`);
    res.json({ success: true, message: 'Teacher updated', data: shape(teacher.toObject()) });
  } catch (error) {
    if (error?.code === 11000) return fail(res, 409, 'This email is already in use');
    fail(res, 500, error.message);
  }
};

// @route POST /api/super-admin/teacher-accounts/:id/reset-password
export const resetTeacherPassword = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid teacher');
    const teacher = await Employee.findOne({ _id: req.params.id, ...TEACHER_ROLE });
    if (!teacher) return fail(res, 404, 'Teacher not found');

    let password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password && password.length < 6) return fail(res, 400, 'Password must be at least 6 characters');
    if (!password) password = generatePassword();

    teacher.password = password;
    if (!teacher.teacherCode) teacher.teacherCode = await nextTeacherCode();
    await teacher.save();
    await logAudit(req, 'Reset teacher password', teacher);

    res.json({
      success: true,
      message: 'New password set',
      data: shape(teacher.toObject()),
      credentials: { login: teacher.email, password, loginUrl: loginUrl() }
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route POST /api/super-admin/teacher-accounts/:id/send-credentials
// Only called after the super admin pressed OK on the confirm dialog.
export const sendTeacherCredentialsSms = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid teacher');
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) return fail(res, 400, 'Password is required');

    const teacher = await Employee.findOne({ _id: req.params.id, ...TEACHER_ROLE }).select('+password');
    if (!teacher) return fail(res, 404, 'Teacher not found');
    if (teacher.status !== 'active') return fail(res, 400, 'Activate the teacher before sending login details');
    if (!(await teacher.comparePassword(password))) {
      return fail(res, 400, 'This password does not match the teacher login. Reset the password to create a new one.');
    }
    if (!teacher.phone) return fail(res, 400, 'This teacher has no phone number');
    if (!isSmsConfigured()) return fail(res, 503, 'SMS gateway is not configured');

    const template = process.env.SMS_TEACHER_CREDENTIALS_TEMPLATE ||
      'Edvora: Dear {name}, your teacher account is ready. Login at {url} - Email: {login} Password: {password}';
    const message = template
      .replace('{name}', teacher.name.slice(0, 30))
      .replace('{url}', loginUrl())
      .replace('{login}', teacher.email)
      .replace('{password}', password);

    const result = await sendSMS(teacher.phone, message);
    if (!result.success) return fail(res, 502, `SMS failed: ${result.error || 'unknown error'}`);

    teacher.credentialsSmsSentAt = new Date();
    await teacher.save();
    await logAudit(req, 'Sent teacher login SMS', teacher, `${teacher.name} to ${teacher.phone}`);
    res.json({ success: true, message: 'SMS sent', sentTo: teacher.phone });
  } catch (error) {
    fail(res, 500, error.message);
  }
};
