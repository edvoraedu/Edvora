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

export default router;
