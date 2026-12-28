import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import Employee from '../models/Employee.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';

/**
 * Resolves teacher identity and scoping from request
 * @param {Object} req - Express request
 * @returns {Promise<{isTeacher: boolean, teacherId: any, teacherName: string, isAdmin: boolean}>}
 */
export const getTeacherScope = async (req) => {
  try {
    let user = req.user;
    let userType = req.userType;

    // If req.user is not yet populated by protect middleware, try parsing Bearer token
    if (!user && req.headers && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      const token = req.headers.authorization.split(' ')[1];
      if (token) {
        try {
          const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
          if (decoded && decoded.id) {
            user = await Admin.findById(decoded.id);
            userType = 'admin';
            if (!user) {
              user = await Employee.findById(decoded.id);
              userType = 'employee';
            }
          }
        } catch (_) {}
      }
    }

    if (!user) {
      return { isTeacher: false, teacherId: null, teacherName: '', isAdmin: false };
    }

    // Full system admin / Super Admin has unrestricted access across all teachers
    if (userType === 'admin' && (user.role === 'super_admin' || user.role === 'admin')) {
      return { isTeacher: false, teacherId: null, teacherName: user.name || 'Admin', isAdmin: true };
    }

    // Check if user is an Employee with Teacher role or teacher role in general
    const roleStr = String(user.role || '').toLowerCase();
    const isTeacher = roleStr === 'teacher' || roleStr === 'instructor' || userType === 'employee';

    if (isTeacher) {
      return {
        isTeacher: true,
        teacherId: user._id,
        teacherName: user.name || 'Teacher',
        employee: user,
        isAdmin: false
      };
    }

    return { isTeacher: false, teacherId: null, teacherName: user.name || '', isAdmin: false };
  } catch (err) {
    console.error('Error resolving teacher scope:', err.message);
    return { isTeacher: false, teacherId: null, teacherName: '', isAdmin: false };
  }
};

/**
 * Returns all Subject ObjectIds assigned to this teacher
 */
export const getTeacherSubjectIds = async (teacherId) => {
  if (!teacherId) return [];
  try {
    const subjects = await Subject.find({ conductedBy: teacherId, status: { $ne: 'inactive' } }).select('_id');
    return subjects.map(s => s._id);
  } catch (err) {
    console.error('Error fetching teacher subjects:', err.message);
    return [];
  }
};

/**
 * Returns all Subject names assigned to this teacher
 */
export const getTeacherSubjectNames = async (teacherId) => {
  if (!teacherId) return [];
  try {
    const subjects = await Subject.find({ conductedBy: teacherId, status: { $ne: 'inactive' } }).select('name');
    return subjects.map(s => (s.name || '').trim()).filter(Boolean);
  } catch (err) {
    console.error('Error fetching teacher subject names:', err.message);
    return [];
  }
};

const APPROVED_ENROLLMENT = ['approved', 'active', 'completed'];

/**
 * Approved places in this teacher's own classes: approved enrollment, approved student.
 * This is the one rule for which students a teacher may see.
 */
export const getTeacherEnrollments = async (teacherId) => {
  if (!teacherId) return [];
  const courses = await Course.find({ teacherId }).select('_id').lean();
  const enrollments = await CourseEnrollment.find({
    courseId: { $in: courses.map((c) => c._id) },
    status: { $in: APPROVED_ENROLLMENT }
  }).select('studentId courseId').lean();
  const approved = await Student.find({
    _id: { $in: enrollments.map((e) => e.studentId) },
    registrationStatus: 'Active'
  }).select('_id').lean();
  const approvedIds = new Set(approved.map((s) => String(s._id)));
  return enrollments.filter((e) => approvedIds.has(String(e.studentId)));
};

/**
 * Returns the ids of the students approved for this teacher's own classes
 */
export const getTeacherStudentIds = async (teacherId) =>
  [...new Set((await getTeacherEnrollments(teacherId)).map((e) => String(e.studentId)))];

/**
 * Route guard for institute-wide student and finance data, which teachers must not reach
 */
export const blockTeachers = async (req, res, next) => {
  if (!(await getTeacherScope(req)).isTeacher) return next();
  return res.status(403).json({
    success: false,
    message: 'Access denied. Teachers can only see students in their own classes.'
  });
};
