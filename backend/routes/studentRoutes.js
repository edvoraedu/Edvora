import express from 'express';
import {
  studentAuthSignup,
  studentAuthSignin,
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
  searchStudentsForAutocomplete,
  getStudentCourses,
  getStudentCourseLessons,
  markLessonComplete,
  getStudentAssignments,
  submitAssignment,
  getStudentQuizzes,
  submitQuiz,
  getStudentProgress,
  enrollInCourse,
} from '../controllers/studentController.js';
import { protect, protectStudent, protectStudentOptional } from '../middleware/authMiddleware.js';
import { getStudentLiveClasses, joinLiveClass } from '../controllers/liveClassController.js';

const router = express.Router();

// Public routes for student portal authentication
router.post('/auth/signup', studentAuthSignup);
router.post('/auth/signin', studentAuthSignin);
router.get('/portal/:identifier', protectStudentOptional, getStudentPortalProfile);

// Public / semi-protected routes
router.get('/grade-counts', getGradeStudentCounts);

// Finance routes - protected (admin only)
router.get('/finance/summary', protect, getFinanceSummary);
router.get('/finance/student-fees', protect, getStudentFeesSummary);
router.get('/finance/payments', protect, getAllPaymentsAdmin);
router.post('/finance/collect', protect, collectStudentPayment);
router.get('/finance/expenses', protect, getExpensesAdmin);
router.post('/finance/expenses', protect, createExpenseAdmin);
router.delete('/finance/expenses/:id', protect, deleteExpenseAdmin);

// Student search (public, limited data)
router.get('/search/autocomplete', searchStudentsForAutocomplete);

// Student-protected routes (student must be logged in)
router.get('/me', protectStudent, getStudentProfile);
router.put('/me', protectStudent, updateStudentProfile);
router.post('/me/profile-image', protectStudent, uploadStudentProfileImage);
router.post('/enroll-subject', protectStudent, studentSelfEnrollSubject);
router.post('/request-id-card', protectStudent, requestStudentIdCard);
router.post('/reset-id-card', protectStudent, resetStudentIdCard);

// Admin-protected Super Admin routes
router.get('/invitations', protect, getStudentInvitations);
router.post('/invitations/:id/accept', protect, acceptStudentInvitation);
router.post('/invitations/:id/reject', protect, rejectStudentInvitation);

// Admin CRUD for students
router.get('/manage', protect, getAllStudentsAdmin);
router.post('/manage', protect, createStudentAdmin);
router.put('/manage/:id', protect, updateStudentAdmin);
router.delete('/manage/:id', protect, deleteStudentAdmin);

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

// General student routes (admin access)
router.get('/', protect, getStudents);
router.get('/:id', protect, getStudent);
router.post('/:id/add-subject', protect, addSubjectToStudent);
router.post('/:id/remove-subject', protect, removeSubjectFromStudent);
router.put('/:id/id-card-status', protect, updateStudentIdCardStatus);

export default router;
