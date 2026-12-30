import express from 'express';
import multer from 'multer';
import {
  getMyPaymentStatus,
  uploadStudentPaymentSlip,
  listPaymentSlipsAdmin,
  approvePaymentSlipAdmin,
  rejectPaymentSlipAdmin,
  viewMyPaymentSlip,
  viewPaymentSlipAdmin,
} from '../controllers/paymentSlipController.js';
import {
  studentAuthSignup,
  studentAuthSignin,
  studentAuthSignout,
  studentSessionCheck,
  getGradeStudentCounts,
  getAllStudentsAdmin,
  createStudentAdmin,
  updateStudentAdmin,
  deleteStudentAdmin,
  getStudentInvitations,
  acceptStudentInvitation,
  rejectStudentInvitation,
  getFinanceSummary,
  getStudentFeesSummary,
  collectStudentPayment,
  getAllPaymentsAdmin,
  getExpensesAdmin,
  createExpenseAdmin,
  deleteExpenseAdmin,
  getStudentProfile,
  updateStudentProfile,
  uploadStudentProfileImage,
  getStudents,
  getStudent,
  addSubjectToStudent,
  removeSubjectFromStudent,
  studentSelfEnrollSubject,
  updateStudentIdCardStatus,
  requestStudentIdCard,
  resetStudentIdCard,
  getStudentPortalProfile,
  getStudentCourses,
  getStudentCourseLessons,
  markLessonComplete,
  getStudentAssignments,
  submitAssignment,
  getStudentQuizzes,
  submitQuiz,
  getStudentProgress,
  enrollInCourse,
  getStudentScheduledClasses,
} from '../controllers/studentController.js';
import { getMyTeacherBankAccounts } from '../controllers/studentBankAccountsController.js';
import { resumeAudit } from '../services/auditTrail.js';
import { protect, protectStudent, protectStudentOptional } from '../middleware/authMiddleware.js';
import { blockTeachers } from '../utils/teacherPermission.js';
import { getStudentLiveClasses, joinLiveClass } from '../controllers/liveClassController.js';

const router = express.Router();

const slipUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = file.mimetype && (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf');
    if (ok) cb(null, true);
    else cb(new Error('Only image files (JPG, PNG, WEBP) or PDF files are allowed.'));
  }
});

// Public routes for student portal authentication
router.post('/auth/signup', studentAuthSignup);
router.post('/auth/signin', studentAuthSignin);
router.post('/auth/signout', protectStudent, studentAuthSignout);
router.get('/auth/session-check', protectStudent, studentSessionCheck);
router.get('/portal/:identifier', protectStudentOptional, getStudentPortalProfile);

// Public / semi-protected routes
router.get('/grade-counts', getGradeStudentCounts);

// Finance routes - protected (admin only)
router.get('/finance/summary', protect, blockTeachers, getFinanceSummary);
router.get('/finance/student-fees', protect, blockTeachers, getStudentFeesSummary);
router.get('/finance/payments', protect, blockTeachers, getAllPaymentsAdmin);
router.post('/finance/collect', protect, blockTeachers, collectStudentPayment);
router.get('/finance/expenses', protect, blockTeachers, getExpensesAdmin);
router.post('/finance/expenses', protect, blockTeachers, createExpenseAdmin);
router.delete('/finance/expenses/:id', protect, blockTeachers, deleteExpenseAdmin);

// Admin Payment Slip Approvals (Registration Fee + Monthly Subject Fees)
router.get('/finance/slips', protect, blockTeachers, listPaymentSlipsAdmin);
router.get('/finance/slips/:id/file', protect, blockTeachers, viewPaymentSlipAdmin);
router.put('/finance/slips/:id/approve', protect, blockTeachers, approvePaymentSlipAdmin);
router.put('/finance/slips/:id/reject', protect, blockTeachers, rejectPaymentSlipAdmin);

// Student-protected routes (student must be logged in)
router.get('/me', protectStudent, getStudentProfile);
router.put('/me', protectStudent, updateStudentProfile);
router.post('/me/profile-image', protectStudent, uploadStudentProfileImage);
router.post('/enroll-subject', protectStudent, studentSelfEnrollSubject);
router.post('/request-id-card', protectStudent, requestStudentIdCard);
router.post('/reset-id-card', protectStudent, resetStudentIdCard);

// Student My Payments & Slip Upload
router.get('/payments/my-status', protectStudent, getMyPaymentStatus);
router.get('/payments/bank-accounts', protectStudent, getMyTeacherBankAccounts);
router.get('/payments/:id/slip', protectStudent, viewMyPaymentSlip);
router.post('/payments/upload-slip', protectStudent, (req, res, next) => {
  slipUpload.single('slip')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'Slip upload failed' });
    }
    resumeAudit(req, next);
  });
}, uploadStudentPaymentSlip);

// Admin-protected Super Admin routes
router.get('/invitations', protect, blockTeachers, getStudentInvitations);
router.post('/invitations/:id/accept', protect, blockTeachers, acceptStudentInvitation);
router.post('/invitations/:id/reject', protect, blockTeachers, rejectStudentInvitation);

// Admin CRUD for students
router.get('/manage', protect, blockTeachers, getAllStudentsAdmin);
router.post('/manage', protect, blockTeachers, createStudentAdmin);
router.put('/manage/:id', protect, blockTeachers, updateStudentAdmin);
router.delete('/manage/:id', protect, blockTeachers, deleteStudentAdmin);

// ==================== STUDENT LMS ROUTES ====================
router.get('/courses', protectStudent, getStudentCourses);
router.post('/courses/:courseId/enroll', protectStudent, enrollInCourse);
router.get('/courses/:courseId/lessons', protectStudent, getStudentCourseLessons);
router.post('/lessons/:lessonId/complete', protectStudent, markLessonComplete);
router.get('/assignments', protectStudent, getStudentAssignments);
router.post('/assignments/:assignmentId/submit', protectStudent, submitAssignment);
router.get('/quizzes', protectStudent, getStudentQuizzes);
router.post('/quizzes/:quizId/submit', protectStudent, submitQuiz);
router.get('/progress', protectStudent, getStudentProgress);
router.get('/live-classes', protectStudent, getStudentLiveClasses);
router.post('/live-classes/:id/join', protectStudent, joinLiveClass);
router.get('/scheduled-classes', protectStudent, getStudentScheduledClasses);

// General student routes (admin access)
router.get('/', protect, getStudents);
router.get('/:id', protect, getStudent);
router.post('/:id/add-subject', protect, blockTeachers, addSubjectToStudent);
router.post('/:id/remove-subject', protect, blockTeachers, removeSubjectFromStudent);
router.put('/:id/id-card-status', protect, blockTeachers, updateStudentIdCardStatus);

export default router;
