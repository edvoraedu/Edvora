import express from 'express';
import mongoose from 'mongoose';
import Employee from '../models/Employee.js';
import Course from '../models/Course.js';
import Subject from '../models/Subject.js';
import GradeSubject from '../models/GradeSubject.js'; // registers the model for nested populate
import Settings from '../models/Settings.js';
import Student from '../models/Student.js';
import TeacherBankAccount from '../models/TeacherBankAccount.js';
import { getRegistrationOptions, getTeachersOfSubjects } from '../utils/registrationSubjects.js';
import { readVerifyCode } from '../utils/studentIdVerification.js';

const router = express.Router();

// @desc    Get public institute settings
// @route   GET /api/public/settings
// @access  Public
export const getPublicSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }

    res.status(200).json({
      success: true,
      data: {
        instituteName: settings.instituteName || 'Edvora',
        instituteLogo: settings.instituteLogo || '',
        landingPageConfig: settings.landingPageConfig || {},
        themeConfig: settings.themeConfig || {}
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const STANDARD_GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];

const normalizeGradeLabel = (raw) => {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^grade\s*([6-9]|10)$/i.test(s)) return `Grade ${s.match(/\d+/)[0]}`;
  if (/^([6-9]|10)$/.test(s)) return `Grade ${s}`;
  if (/^(o\/l|ol|grade\s*11|11)$/i.test(s)) return 'O/L';
  if (/^(a\/l|al|grade\s*1[23]|1[23])$/i.test(s)) return 'A/L';
  return s;
};

// @desc    Get all public teachers for landing page
// @route   GET /api/public/teachers
// @access  Public
export const getPublicTeachers = async (req, res) => {
  try {
    const { subject, grade, search } = req.query || {};
    // Teachers with a public profile, or with at least one published course
    const teachersWithCourses = await Course.distinct('teacherId', { status: 'published' });
    const teachers = await Employee.find({
      status: 'active',
      $or: [
        { role: { $regex: /^(teacher|lecturer|tutor)$/i }, isPublicProfile: { $ne: false } },
        { _id: { $in: teachersWithCourses } }
      ]
    })
      .select('name nameSinhala nameWeb qualifications bio bioSinhala classDescription classDescriptionSinhala subjectIntroduction subjectIntroductionSinhala profileImage classLogo facebookLink tiktokLink websiteLink instagramLink youtubeLink subjectStream subjects grades role status')
      .sort({ name: 1 });

    // Fetch subjects and published courses conducted by each teacher
    const teacherIds = teachers.map(t => t._id);
    const [subjectsDocs, publishedCourses] = await Promise.all([
      Subject.find({ conductedBy: { $in: teacherIds }, status: { $ne: 'inactive' } }).select('conductedBy name grade code').lean(),
      Course.find({ status: 'published', teacherId: { $in: teacherIds } }).select('teacherId grade subjectId title').lean()
    ]);

    // Group subjects and courses by teacher
    const teacherSubjects = new Map();
    subjectsDocs.forEach(s => {
      const teacherId = String(s.conductedBy);
      if (!teacherSubjects.has(teacherId)) teacherSubjects.set(teacherId, []);
      teacherSubjects.get(teacherId).push(s);
    });

    const teacherCourseGrades = new Map();
    const courseCountMap = new Map();
    publishedCourses.forEach(c => {
      const tid = String(c.teacherId);
      courseCountMap.set(tid, (courseCountMap.get(tid) || 0) + 1);
      if (c.grade) {
        if (!teacherCourseGrades.has(tid)) teacherCourseGrades.set(tid, new Set());
        teacherCourseGrades.get(tid).add(normalizeGradeLabel(c.grade));
      }
    });

    let teachersWithSubjects = teachers.map(teacher => {
      const tid = String(teacher._id);
      const assignedSubjects = teacherSubjects.get(tid) || [];
      const customSubjectNames = Array.isArray(teacher.subjects) ? teacher.subjects.filter(Boolean) : [];
      const subjectNames = Array.from(new Set([
        ...assignedSubjects.map(s => s.name).filter(Boolean),
        ...customSubjectNames
      ]));

      const mergedGradesSet = new Set();
      (Array.isArray(teacher.grades) ? teacher.grades : []).forEach(g => {
        const ng = normalizeGradeLabel(g);
        if (ng) mergedGradesSet.add(ng);
      });
      assignedSubjects.forEach(s => {
        const ng = normalizeGradeLabel(s.grade);
        if (ng) mergedGradesSet.add(ng);
      });
      (teacherCourseGrades.get(tid) || new Set()).forEach(g => {
        if (g) mergedGradesSet.add(g);
      });
      const grades = Array.from(mergedGradesSet);

      return {
        ...teacher.toObject(),
        subjects: assignedSubjects.length > 0
          ? assignedSubjects
          : subjectNames.map((name, idx) => ({ _id: `${tid}-sub-${idx}`, name })),
        subjectNames,
        grades,
        courseCount: courseCountMap.get(tid) || 0
      };
    });

    if (subject && String(subject).trim()) {
      const subQ = String(subject).trim().toLowerCase();
      teachersWithSubjects = teachersWithSubjects.filter(t =>
        t.subjectNames.some(n => n.toLowerCase() === subQ) ||
        String(t.subjectStream || '').toLowerCase() === subQ
      );
    }

    if (grade && String(grade).trim()) {
      const gradeQ = normalizeGradeLabel(grade).toLowerCase();
      teachersWithSubjects = teachersWithSubjects.filter(t =>
        t.grades.some(g => g.toLowerCase() === gradeQ)
      );
    }

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      teachersWithSubjects = teachersWithSubjects.filter(t =>
        [t.name, t.nameSinhala, t.nameWeb, t.qualifications, t.bio, t.subjectStream, ...t.subjectNames, ...t.grades]
          .some(v => String(v || '').toLowerCase().includes(q))
      );
    }

    res.status(200).json({
      success: true,
      count: teachersWithSubjects.length,
      data: teachersWithSubjects
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    One teacher's public profile with subjects and published courses
// @route   GET /api/public/teachers/:id
// @access  Public
export const getPublicTeacher = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }
    const teacher = await Employee.findOne({ _id: req.params.id, status: 'active' })
      .select('name nameSinhala nameWeb qualifications bio bioSinhala classDescription classDescriptionSinhala subjectIntroduction subjectIntroductionSinhala profileImage classLogo facebookLink tiktokLink websiteLink instagramLink youtubeLink subjectStream subjects grades isPublicProfile');
    if (!teacher) return res.status(404).json({ success: false, message: 'Teacher not found' });
    const hasCourses = await Course.exists({ teacherId: teacher._id, status: 'published' });
    if (teacher.isPublicProfile === false && !hasCourses) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }
    const [assignedSubjects, courses] = await Promise.all([
      Subject.find({ conductedBy: teacher._id, status: { $ne: 'inactive' } }).select('name grade code').lean(),
      Course.find({ teacherId: teacher._id, status: 'published' })
        .populate('subjectId', 'name grade')
        .select('title description grade medium classType thumbnail duration totalLessons price subjectId createdAt')
        .sort({ createdAt: -1 })
    ]);
    const customNames = Array.isArray(teacher.subjects) ? teacher.subjects.filter(Boolean) : [];
    const subjectNames = Array.from(new Set([...assignedSubjects.map(s => s.name).filter(Boolean), ...customNames]));
    const gradesSet = new Set();
    (Array.isArray(teacher.grades) ? teacher.grades : []).forEach(g => { const ng = normalizeGradeLabel(g); if (ng) gradesSet.add(ng); });
    assignedSubjects.forEach(s => { const ng = normalizeGradeLabel(s.grade); if (ng) gradesSet.add(ng); });
    courses.forEach(c => { const ng = normalizeGradeLabel(c.grade); if (ng) gradesSet.add(ng); });

    res.json({
      success: true,
      data: {
        ...teacher.toObject(),
        subjects: assignedSubjects.length > 0
          ? assignedSubjects
          : subjectNames.map((name, idx) => ({ _id: `${teacher._id}-sub-${idx}`, name })),
        subjectNames,
        grades: Array.from(gradesSet),
        courses
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all public courses for discovery
// @route   GET /api/public/courses
// @access  Public
export const getPublicCourses = async (req, res) => {
  try {
    const { subject, grade, teacher, stream, batchYear, classCategory, medium, search } = req.query;

    const query = { status: 'published' };

    // Build filters
    if (subject) {
      const subStr = String(subject).trim();
      if (/^[a-f\d]{24}$/i.test(subStr)) {
        query.subjectId = subStr;
      } else {
        const escaped = subStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const nameRegex = new RegExp(`^${escaped}$`, 'i');
        const matchingSubjects = await Subject.find({ name: nameRegex }).select('_id');
        const matchingIds = matchingSubjects.map((s) => s._id);
        query.$and = [
          ...(query.$and || []),
          {
            $or: [
              { title: nameRegex },
              ...(matchingIds.length > 0 ? [{ subjectId: { $in: matchingIds } }] : []),
            ],
          },
        ];
      }
    }
    if (grade) {
      const gNorm = String(grade).trim().toLowerCase();
      const gradeNumMatch = gNorm.match(/^(?:grade\s*)?([6-9]|1[0-3])$/);
      if (gNorm === 'o/l' || gNorm === 'ol') {
        query.grade = /^(o\/l|ol|grade\s*([6-9]|1[01])|[6-9]|1[01])$/i;
      } else if (gNorm === 'a/l' || gNorm === 'al') {
        query.grade = /^(a\/l|al|grade\s*1[23]|1[23])$/i;
      } else if (gradeNumMatch) {
        const num = gradeNumMatch[1];
        query.grade = new RegExp(`^(?:grade\\s*)?${num}$`, 'i');
      } else {
        query.grade = grade;
      }
    }
    if (batchYear) {
      const yrDigits = String(batchYear).trim().replace(/\D/g, '');
      if (yrDigits) {
        query.batchYear = new RegExp(`^${yrDigits}(?:\\s*a\\/l)?$`, 'i');
      } else {
        query.batchYear = String(batchYear).trim();
      }
    }
    if (classCategory) {
      query.classCategory = String(classCategory).trim();
    }
    if (medium) {
      query.medium = new RegExp(`^${String(medium).trim()}$`, 'i');
    }
    if (teacher) {
      query.teacherId = teacher;
    }
    if (stream) {
      const streamRegex = new RegExp(`^${String(stream).trim()}$`, 'i');
      query.$and = [
        ...(query.$and || []),
        { $or: [{ streams: streamRegex }, { stream: streamRegex }] }
      ];
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const found = await Course.find(query)
      .populate({
        path: 'subjectId',
        select: 'name grade code stream streams gradeSubjectId',
        populate: { path: 'gradeSubjectId', select: 'streams' }
      })
      .populate('teacherId', 'name nameWeb nameSinhala profileImage classLogo qualifications subjectStream')
      .sort({ createdAt: -1 });

    // subjectStreams: the A/L stream(s) picked when the subject was created
    // (Grades & Subjects), so the home page can group courses by them
    const courses = found.map((doc) => {
      const c = doc.toObject();
      const sub = c.subjectId && typeof c.subjectId === 'object' ? c.subjectId : null;
      const catalogStreams = Array.isArray(sub?.gradeSubjectId?.streams) ? sub.gradeSubjectId.streams : [];
      const subjectStreams = catalogStreams.length
        ? catalogStreams
        : (Array.isArray(sub?.streams) && sub.streams.length
          ? sub.streams
          : String(sub?.stream || '').split(','));
      c.subjectStreams = [...new Set(subjectStreams.map((st) => String(st || '').trim()).filter(Boolean))];
      if (sub) sub.gradeSubjectId = sub.gradeSubjectId?._id || sub.gradeSubjectId || null;
      return c;
    });

    res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single public course by ID
// @route   GET /api/public/courses/:id
// @access  Public
export const getPublicCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('subjectId', 'name grade code')
      .populate('teacherId', 'name nameSinhala profileImage qualifications bio classLogo subjectStream')
      .populate('prerequisites', 'title');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    if (course.status !== 'published') {
      return res.status(403).json({
        success: false,
        message: 'Course is not available'
      });
    }

    res.status(200).json({
      success: true,
      data: course
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get available filters for course discovery
// @route   GET /api/public/filters
// @access  Public
export const getPublicFilters = async (req, res) => {
  try {
    // Get unique grades from published courses
    const grades = await Course.distinct('grade', { status: 'published' });

    // Get unique subject streams
    const streams = await Course.distinct('subjectStream', { status: 'published' });

    // Get unique subjects
    const subjects = await Subject.find({ status: { $ne: 'inactive' } }).select('name code grade').sort({ name: 1 });

    // Get active teachers
    const teachers = await Employee.find({
      role: { $regex: /^(teacher|lecturer|tutor)$/i },
      isPublicProfile: { $ne: false },
      status: 'active'
    })
      .select('name nameSinhala subjectStream subjects grades')
      .sort({ name: 1 });

    const allGrades = Array.from(new Set([
      ...STANDARD_GRADES,
      ...grades.filter(Boolean).map(normalizeGradeLabel)
    ]));

    res.status(200).json({
      success: true,
      data: {
        grades: allGrades,
        streams: streams.filter(Boolean),
        subjects,
        teachers
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Streams, subjects and classes a student can pick on the registration form
// @route   GET /api/public/registration-options
// @access  Public
export const getPublicRegistrationOptions = async (req, res) => {
  try {
    res.status(200).json({ success: true, data: await getRegistrationOptions(STANDARD_GRADES) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Bank accounts of the teachers of the subjects picked on the registration form
// @route   GET /api/public/registration-bank-accounts?grade=&stream=&subject=&subject=&class=
// @access  Public. Answers only for the chosen grade, stream and subjects.
export const getRegistrationBankAccounts = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const names = [req.query.subject].flat().filter((n) => typeof n === 'string' && n.trim()).slice(0, 20);
    const classIds = [req.query.class].flat().filter((id) => typeof id === 'string').slice(0, 50);
    const subjectsByTeacher = names.length
      ? await getTeachersOfSubjects({ grade: req.query.grade, stream: req.query.stream, names, classIds })
      : new Map();
    const ids = [...subjectsByTeacher.keys()];
    if (!ids.length) return res.status(200).json({ success: true, data: [] });

    const [teachers, bankDocs] = await Promise.all([
      Employee.find({ _id: { $in: ids }, status: 'active' }).select('name').lean(),
      TeacherBankAccount.find({ teacherId: { $in: ids } }).lean()
    ]);
    const nameById = new Map(teachers.map((t) => [String(t._id), t.name]));
    const accountsById = new Map(bankDocs.map((d) => [String(d.teacherId), d.accounts || []]));

    res.status(200).json({
      success: true,
      data: ids
        .filter((id) => nameById.has(id) && accountsById.get(id)?.length)
        .map((id) => ({
          teacher: nameById.get(id),
          subjects: subjectsByTeacher.get(id),
          accounts: accountsById.get(id).map(({ bankName, branchName, accountName, accountNumber }) =>
            ({ bankName, branchName: branchName || '', accountName, accountNumber }))
        }))
    });
  } catch (error) {
    console.error('Registration bank accounts error:', error.message);
    res.status(500).json({ success: false, message: 'Bank details could not be loaded.' });
  }
};

// @desc    Check the QR code on a virtual student ID. Shows only what is needed to
//          match the card: no phone, address, birthday, school or photo.
// @route   GET /api/public/verify-student/:code
// @access  Public
export const verifyStudentCard = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const id = readVerifyCode(req.params.code);
    const student = id
      ? await Student.findById(id).select('name studentId grade stream registrationStatus')
      : null;
    if (!student) {
      return res.status(404).json({ success: false, code: 'NOT_GENUINE', message: 'This code was not issued by Edvora.' });
    }
    res.status(200).json({
      success: true,
      data: {
        active: student.registrationStatus === 'Active',
        name: student.name,
        studentId: student.studentId,
        grade: student.grade || '',
        stream: student.stream || ''
      }
    });
  } catch {
    res.status(500).json({ success: false, message: 'Could not check this ID right now.' });
  }
};

// Set up routes
router.get('/settings', getPublicSettings);
router.get('/teachers', getPublicTeachers);
router.get('/teachers/:id', getPublicTeacher);
router.get('/courses', getPublicCourses);
router.get('/courses/:id', getPublicCourse);
router.get('/filters', getPublicFilters);
router.get('/registration-options', getPublicRegistrationOptions);
router.get('/registration-bank-accounts', getRegistrationBankAccounts);
router.get('/verify-student/:code', verifyStudentCard);

export default router;
