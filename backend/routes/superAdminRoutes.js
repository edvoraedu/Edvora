import express from 'express';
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
  getPendingEnrollments,
  approveEnrollment,
  rejectEnrollment,
  getAllCourses,
  getCourseById,
  updateCourseAdmin,
  deleteCourseAdmin
} from '../controllers/superAdminController.js';
import {
  getAdminVideoStatistics,
  getAdminVideoActivity
} from '../controllers/videoController.js';
import {
  listRegisteredStudents,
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

const router = express.Router();

const requireAdminAccount = (req, res, next) => {
  if (req.userType !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only Institute Administrators can access the Super Admin Portal.'
    });
  }
  next();
};

router.use(protect, requireAdminAccount);

router.get('/overview', getSuperAdminOverview);

router.post('/admins', createAdminAccount);
router.put('/admins/:id', updateAdminAccount);
router.delete('/admins/:id', deleteAdminAccount);

router.put('/approvals/leaves/:id', actionLeaveApproval);
router.put('/approvals/expenses/:id', actionExpenseApproval);
router.put('/approvals/advances/:id', actionAdvanceApproval);

router.put('/settings', updateInstitutePolicies);

// Enrollment Management
router.get('/enrollments/pending', getPendingEnrollments);
router.put('/enrollments/:id/approve', approveEnrollment);
router.put('/enrollments/:id/reject', rejectEnrollment);

// Course Management (Admin view)
router.get('/courses', getAllCourses);
router.get('/courses/:id', getCourseById);
router.put('/courses/:id', updateCourseAdmin);
router.delete('/courses/:id', deleteCourseAdmin);

// Video Monitoring
router.get('/videos/statistics', getAdminVideoStatistics);
router.get('/videos/activity', getAdminVideoActivity);

// Student registrations: search, filter, approve / reject, login SMS
router.get('/registrations', listRegisteredStudents);
router.put('/registrations/:id/approve', approveStudentRegistration);
router.put('/registrations/:id/reject', rejectStudentRegistration);
router.post('/registrations/:id/send-credentials', sendStudentCredentialsSms);
router.get('/promo-codes/stats', getPromoCodeStats);
router.get('/students/lookup', lookupStudents);

// Teacher accounts: register teachers and manage their logins
router.get('/teacher-accounts', listTeacherAccounts);
router.post('/teacher-accounts', createTeacherAccount);
router.put('/teacher-accounts/:id', updateTeacherAccount);
router.post('/teacher-accounts/:id/reset-password', resetTeacherPassword);
router.post('/teacher-accounts/:id/send-credentials', sendTeacherCredentialsSms);

// Full teacher visibility (read only, nothing is written that teachers can see)
router.get('/teachers/insights', getTeachersInsights);
router.get('/teachers/:id/insights', getTeacherInsightDetail);

// Special per-student video unlocks
router.get('/video-lessons', searchVideoLessons);
router.get('/video-grants', listVideoGrants);
router.post('/video-grants', createVideoGrant);
router.delete('/video-grants/:id', revokeVideoGrant);

export default router;
