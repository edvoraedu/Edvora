import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import Employee from '../models/Employee.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import Class from '../models/Class.js';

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

/**
 * Returns all Student ObjectIds enrolled in this teacher's subjects
 */
export const getTeacherStudentIds = async (teacherId) => {
  if (!teacherId) return [];
  try {
    const subjectIds = await getTeacherSubjectIds(teacherId);
    const subjectNames = await getTeacherSubjectNames(teacherId);

    const nameRegexes = subjectNames.map(n => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));

    const query = {
      $or: [
        { subjects: { $in: subjectIds } },
        { 'enrolledSubjects.subjectId': { $in: subjectIds } },
        ...(nameRegexes.length > 0
          ? [
              { 'enrolledSubjects.subjectName': { $in: nameRegexes } },
              { subject: { $in: nameRegexes } }
            ]
          : [])
      ]
    };

    const students = await Student.find(query).select('_id');
    return students.map(s => s._id);
  } catch (err) {
    console.error('Error fetching teacher students:', err.message);
    return [];
  }
};
