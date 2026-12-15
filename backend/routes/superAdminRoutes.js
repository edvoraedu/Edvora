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
router.put('/registrations/:id', updateRegisteredStudent);
router.get('/registrations/:id/payments', getStudentPaymentHistory);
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

// Academic management: grades, subjects per grade, teacher allocation
router.get('/academic/grades', listGrades);
router.post('/academic/grades', createGrade);
router.put('/academic/grades/:id', updateGrade);
router.delete('/academic/grades/:id', deleteGrade);
router.get('/academic/subjects', listGradeSubjects);
router.post('/academic/subjects', createGradeSubject);
router.put('/academic/subjects/:id', updateGradeSubject);
router.post('/academic/subjects/:id/cover', (req, res, next) => {
  subjectCoverUpload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message || 'Cover upload failed' });
    next();
  });
}, uploadGradeSubjectCover);
router.delete('/academic/subjects/:id', deleteGradeSubject);
router.get('/academic/teachers', listAllocatableTeachers);
router.post('/academic/promote-students', promoteStudentGrades);
router.get('/academic-years', listAcademicYears);
router.post('/academic-years', createAcademicYear);
router.put('/academic-years/:id', updateAcademicYear);
router.put('/academic-years/:id/activate', activateAcademicYear);
router.delete('/academic-years/:id', deleteAcademicYear);
router.post('/academic/subjects/:id/teachers', assignTeacherToSubject);
router.delete('/academic/subjects/:id/teachers/:teacherId', removeTeacherFromSubject);

// Full teacher visibility (read only, nothing is written that teachers can see)
router.get('/teachers/insights', getTeachersInsights);
router.get('/teachers/:id/insights', getTeacherInsightDetail);

// Special per-student video unlocks
router.get('/video-lessons', searchVideoLessons);
router.get('/video-grants', listVideoGrants);
router.post('/video-grants', createVideoGrant);
router.delete('/video-grants/:id', revokeVideoGrant);

export default router;
