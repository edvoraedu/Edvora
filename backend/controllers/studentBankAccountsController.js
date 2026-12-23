import Subject from '../models/Subject.js';
import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import { getTeachersOfSubjects, subjectKey, subjectNameOfClass } from '../utils/registrationSubjects.js';
import { listBankAccounts } from '../services/teacherBankAccountService.js';

// The student's own teachers: Map(teacherId -> subject names), plus every subject name.
// The class a student is in decides the teacher. Only a subject without a class falls back
// to its saved teacher, then to the one teacher offering it. When several offer it, none is
// shown, so that no one pays the wrong teacher.
const findMyTeachers = async (student) => {
  const [subjectDocs, enrollments] = await Promise.all([
    student.subjects?.length
      ? Subject.find({ _id: { $in: student.subjects } }).select('name conductedBy').lean()
      : [],
    CourseEnrollment.find({ studentId: student._id, status: { $nin: ['rejected', 'dropped', 'completed'] } })
      .select('courseId').lean()
  ]);
  const courses = enrollments.length
    ? await Course.find({ _id: { $in: enrollments.map((e) => e.courseId) } })
      .select('title teacherId subjectId').populate('subjectId', 'name').lean()
    : [];

  const names = new Map(); // subject key -> name shown
  const addName = (name) => {
    const text = String(name || '').trim();
    if (text && !names.has(subjectKey(text))) names.set(subjectKey(text), text);
    return text;
  };
  subjectDocs.forEach((s) => addName(s.name));
  (student.enrolledSubjects || []).forEach((s) => addName(s?.subjectName));
  String(student.subject || '').split(',').forEach(addName);

  const teachers = new Map();
  const covered = new Set();
  const addTeacher = (teacherId, name) => {
    if (!teacherId || !name) return;
    const label = names.get(subjectKey(name)) || name;
    const labels = teachers.get(String(teacherId)) || [];
    if (!labels.includes(label)) teachers.set(String(teacherId), [...labels, label]);
    covered.add(subjectKey(name));
  };

  const ownNames = [...names.values()];
  courses.forEach((c) => addTeacher(c.teacherId, addName(subjectNameOfClass(c, ownNames))));

  const inClass = new Set(covered);
  subjectDocs.filter((s) => !inClass.has(subjectKey(s.name))).forEach((s) => addTeacher(s.conductedBy, s.name));

  for (const [key, name] of names) {
    if (covered.has(key)) continue;
    const offering = await getTeachersOfSubjects({ grade: student.grade, stream: student.stream, names: [name] });
    if (offering.size === 1) addTeacher([...offering.keys()][0], name);
  }
  return { teachers, names: [...names.values()] };
};

// @desc    Bank accounts of the logged-in student's own teachers
// @route   GET /api/students/payments/bank-accounts
// @access  Private (Student)
export const getMyTeacherBankAccounts = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    // Physical students pay at the institute, as on the registration form
    if (req.student.studentMode === 'physical') {
      return res.json({ success: true, data: { payAtInstitute: true, teachers: [], missing: [] } });
    }
    const { teachers, names } = await findMyTeachers(req.student);
    const list = await listBankAccounts(teachers);
    const shown = new Set(list.flatMap((t) => t.subjects));
    res.json({
      success: true,
      data: { payAtInstitute: false, teachers: list, missing: names.filter((n) => !shown.has(n)) }
    });
  } catch (error) {
    console.error('Student bank accounts error:', error.message);
    res.status(500).json({ success: false, message: 'Bank details could not be loaded.' });
  }
};
