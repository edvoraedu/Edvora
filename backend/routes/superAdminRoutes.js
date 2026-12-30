import express from 'express';
import multer from 'multer';
import { protect } from '../middleware/authMiddleware.js';
import {
  getSuperAdminOverview,
  createAdminAccount,
  updateAdminAccount,
  deleteAdminAccount,
  actionLeaveApproval,
  actionExpenseApproval,
  actionAdvanceApproval,
  updateInstitutePolicies,
  uploadInstituteLogo,
  removeInstituteLogo,
  getPendingEnrollments,
  approveEnrollment,
  rejectEnrollment,
  getAllCourses,
  createCourseAdmin,
  getCourseById,
  updateCourseAdmin,
  deleteCourseAdmin,
  listClassesForEnrollment,
  addStudentToClass
} from '../controllers/superAdminController.js';
import {
  getAdminVideoStatistics,
  getAdminVideoActivity
} from '../controllers/videoController.js';
import {
  listRegisteredStudents,
  updateRegisteredStudent,
  getStudentPaymentHistory,
  promoteStudentGrades,
  listAcademicYears,
  createAcademicYear,
  updateAcademicYear,
  activateAcademicYear,
  deleteAcademicYear,
  getPromoCodeStats,
  approveStudentRegistration,
  rejectStudentRegistration,
  sendStudentCredentialsSms,
  getTeachersInsights,
  getTeacherInsightDetail,
  searchVideoLessons,
  listVideoGrants,
  createVideoGrant,
  revokeVideoGrant,
  lookupStudents
} from '../controllers/adminInsightsController.js';
import {
  listTeacherAccounts,
  createTeacherAccount,
  updateTeacherAccount,
  resetTeacherPassword,
  sendTeacherCredentialsSms
} from '../controllers/teacherAccountsController.js';
import {
  listGrades,
  createGrade,
  updateGrade,
  deleteGrade,
  listGradeSubjects,
  createGradeSubject,
  updateGradeSubject,
  uploadGradeSubjectCover,
  deleteGradeSubject,
  listAllocatableTeachers,
  assignTeacherToSubject,
  removeTeacherFromSubject
} from '../controllers/academicController.js';

import { getTeacherBankAccounts, saveTeacherBankAccounts } from '../controllers/teacherBankAccountsController.js';

import { resumeAudit } from '../services/auditTrail.js';
import { getAuditLog, getAuditSummary, exportAuditLog } from '../controllers/auditController.js';
import { analyticsOverview, analyticsTeacher, analyticsClass } from '../controllers/analyticsController.js';

const router = express.Router();

const subjectCoverUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPG, PNG, WebP) are allowed'));
    }
  }
});

const requireAdminAccount = (req, res, next) => {
  if (req.userType !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only Institute Administrators can access this portal.'
    });
  }
  next();
};

const requireFullAdmin = (req, res, next) => {
  if (req.admin?.role === 'site_operator') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Site Operators cannot access executive or system settings.'
    });
  }
  next();
};

router.use(protect, requireAdminAccount);

router.get('/overview', requireFullAdmin, getSuperAdminOverview);

router.post('/admins', requireFullAdmin, createAdminAccount);
router.put('/admins/:id', requireFullAdmin, updateAdminAccount);
router.delete('/admins/:id', requireFullAdmin, deleteAdminAccount);

router.put('/approvals/leaves/:id', requireFullAdmin, actionLeaveApproval);
router.put('/approvals/expenses/:id', requireFullAdmin, actionExpenseApproval);
router.put('/approvals/advances/:id', requireFullAdmin, actionAdvanceApproval);

router.put('/settings', requireFullAdmin, updateInstitutePolicies);
router.post('/settings/logo', requireFullAdmin, (req, res, next) => {
  subjectCoverUpload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message || 'Logo upload failed' });
    resumeAudit(req, next);
  });
}, uploadInstituteLogo);
router.delete('/settings/logo', requireFullAdmin, removeInstituteLogo);

// Enrollment Management
router.get('/enrollments/pending', getPendingEnrollments);
router.put('/enrollments/:id/approve', approveEnrollment);
router.put('/enrollments/:id/reject', rejectEnrollment);
router.post('/enrollments/manual', addStudentToClass);
router.get('/operator/classes', listClassesForEnrollment);

// Course Management (Admin view)
router.get('/courses', requireFullAdmin, getAllCourses);
router.post('/courses', requireFullAdmin, createCourseAdmin);
router.get('/courses/:id', requireFullAdmin, getCourseById);
router.put('/courses/:id', requireFullAdmin, updateCourseAdmin);
router.delete('/courses/:id', requireFullAdmin, deleteCourseAdmin);

// Video Monitoring
router.get('/videos/statistics', requireFullAdmin, getAdminVideoStatistics);
router.get('/videos/activity', requireFullAdmin, getAdminVideoActivity);

// Student registrations: search, filter, approve / reject, login SMS
router.get('/registrations', listRegisteredStudents);
router.put('/registrations/:id', updateRegisteredStudent);
router.get('/registrations/:id/payments', getStudentPaymentHistory);
router.put('/registrations/:id/approve', approveStudentRegistration);
router.put('/registrations/:id/reject', rejectStudentRegistration);
router.post('/registrations/:id/send-credentials', sendStudentCredentialsSms);
router.get('/promo-codes/stats', requireFullAdmin, getPromoCodeStats);
router.get('/students/lookup', lookupStudents);

// Teacher accounts: register teachers and manage their logins
router.get('/teacher-accounts', requireFullAdmin, listTeacherAccounts);
router.post('/teacher-accounts', requireFullAdmin, createTeacherAccount);
router.put('/teacher-accounts/:id', requireFullAdmin, updateTeacherAccount);
router.post('/teacher-accounts/:id/reset-password', requireFullAdmin, resetTeacherPassword);
router.post('/teacher-accounts/:id/send-credentials', requireFullAdmin, sendTeacherCredentialsSms);
router.get('/teacher-accounts/:id/bank-accounts', requireFullAdmin, getTeacherBankAccounts);
router.put('/teacher-accounts/:id/bank-accounts', requireFullAdmin, saveTeacherBankAccounts);

// Academic management: grades, subjects per grade, teacher allocation
router.get('/academic/grades', requireFullAdmin, listGrades);
router.post('/academic/grades', requireFullAdmin, createGrade);
router.put('/academic/grades/:id', requireFullAdmin, updateGrade);
router.delete('/academic/grades/:id', requireFullAdmin, deleteGrade);
router.get('/academic/subjects', requireFullAdmin, listGradeSubjects);
router.post('/academic/subjects', requireFullAdmin, createGradeSubject);
router.put('/academic/subjects/:id', requireFullAdmin, updateGradeSubject);
router.post('/academic/subjects/:id/cover', requireFullAdmin, (req, res, next) => {
  subjectCoverUpload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message || 'Cover upload failed' });
    resumeAudit(req, next);
  });
}, uploadGradeSubjectCover);
router.delete('/academic/subjects/:id', requireFullAdmin, deleteGradeSubject);
router.get('/academic/teachers', requireFullAdmin, listAllocatableTeachers);
router.post('/academic/promote-students', requireFullAdmin, promoteStudentGrades);
router.get('/academic-years', requireFullAdmin, listAcademicYears);
router.post('/academic-years', requireFullAdmin, createAcademicYear);
router.put('/academic-years/:id', requireFullAdmin, updateAcademicYear);
router.put('/academic-years/:id/activate', requireFullAdmin, activateAcademicYear);
router.delete('/academic-years/:id', requireFullAdmin, deleteAcademicYear);
router.post('/academic/subjects/:id/teachers', requireFullAdmin, assignTeacherToSubject);
router.delete('/academic/subjects/:id/teachers/:teacherId', requireFullAdmin, removeTeacherFromSubject);

// Full teacher visibility (read only, nothing is written that teachers can see)
router.get('/teachers/insights', requireFullAdmin, getTeachersInsights);
router.get('/teachers/:id/insights', requireFullAdmin, getTeacherInsightDetail);

// Analytics (read only)
router.get('/analytics', requireFullAdmin, analyticsOverview);
router.get('/analytics/teachers/:id', requireFullAdmin, analyticsTeacher);
router.get('/analytics/classes/:id', requireFullAdmin, analyticsClass);

// Audit log: read only, there is no way to edit or delete an entry
router.get('/audit', requireFullAdmin, getAuditLog);
router.get('/audit/summary', requireFullAdmin, getAuditSummary);
router.get('/audit/export', requireFullAdmin, exportAuditLog);

// Special per-student video unlocks
router.get('/video-lessons', requireFullAdmin, searchVideoLessons);
router.get('/video-grants', requireFullAdmin, listVideoGrants);
router.post('/video-grants', requireFullAdmin, createVideoGrant);
router.delete('/video-grants/:id', requireFullAdmin, revokeVideoGrant);

export default router;
