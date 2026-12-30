import express from 'express';
import multer from 'multer';
import { protect } from '../middleware/authMiddleware.js';
import {
  getTeacherCourses,
  getTeacherCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  getCourseLessons,
  createLesson,
  updateLesson,
  deleteLesson,
  getTeacherAssignments,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  getAssignmentSubmissions,
  gradeAssignmentSubmission,
  getTeacherQuizzes,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  getQuizSubmissions,
  getTeacherStudents,
  getTeacherPendingEnrollments,
  approveTeacherEnrollment,
  rejectTeacherEnrollment,
  getTeacherDashboard,
  getMyTeacherProfile,
  updateMyTeacherProfile,
  uploadMyTeacherProfileImage,
  uploadCourseCoverImage,
  getMyScheduledClasses,
  createMyScheduledClass,
  updateMyScheduledClass,
  deleteMyScheduledClass
} from '../controllers/teacherController.js';
import {
  getTeacherVideos,
  createTeacherVideo,
  updateTeacherVideo,
  removeTeacherVideo,
  getTeacherVideoTracking,
  getTeacherVideoStatistics
} from '../controllers/videoController.js';
import {
  getTeacherLiveClasses,
  createLiveClass,
  updateLiveClass,
  deleteLiveClass
} from '../controllers/liveClassController.js';
import { getTeacherBankAccounts, saveTeacherBankAccounts } from '../controllers/teacherBankAccountsController.js';
import { getMyAllocatedSubjects } from '../controllers/academicController.js';
import { listAcademicYears } from '../controllers/adminInsightsController.js';
import { resumeAudit } from '../services/auditTrail.js';
import { saveImage } from '../services/imageStorageService.js';
import { getTeacherMainTopicsList } from '../services/classNotificationService.js';
import {
  getLessonBuilder,
  createBuilderLesson,
  updateBuilderLesson,
  deleteBuilderLesson,
  getLessonStudents,
  getLessonGrants,
  createLessonGrant,
  revokeLessonGrant
} from '../controllers/lessonBuilderController.js';

const router = express.Router();

const profileImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPG, PNG, WEBP) are allowed'));
    }
  }
});

const materialUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const mime = String(file.mimetype || '').toLowerCase();
    const ok = mime.startsWith('image/')
      || mime === 'application/pdf'
      || mime.includes('word')
      || mime.includes('presentation')
      || mime.includes('powerpoint')
      || mime.includes('spreadsheet')
      || mime.includes('excel')
      || mime.includes('text/')
      || mime.includes('zip');
    if (ok) cb(null, true);
    else cb(new Error('Allowed file types: PDF, Images, Word, PowerPoint, Excel, TXT, ZIP'));
  }
});

// Apply protection to all teacher routes
router.use(protect);

// ==================== TEACHER MAIN TOPICS (per-teacher auto-suggestions) ====================
router.get('/topics', async (req, res) => {
  try {
    const topics = await getTeacherMainTopicsList(req.user._id);
    res.json({ success: true, data: topics });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== LESSON / LIVE CLASS MATERIALS UPLOAD ====================
router.post('/materials/upload', (req, res, next) => {
  materialUpload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message || 'Material upload failed' });
    resumeAudit(req, next);
  });
}, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Please attach a file.' });
    const url = await saveImage(req.file);
    res.status(201).json({
      success: true,
      data: {
        name: req.file.originalname || 'Material',
        url,
        mimetype: req.file.mimetype || '',
        size: req.file.size || 0,
        uploadedAt: new Date(),
      }
    });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message || 'Upload failed' });
  }
});

// ==================== PROFILE ====================
router.get('/profile', getMyTeacherProfile);
router.put('/profile', updateMyTeacherProfile);
router.get('/bank-accounts', getTeacherBankAccounts);
router.put('/bank-accounts', saveTeacherBankAccounts);
router.post('/profile/image', (req, res, next) => {
  profileImageUpload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'Image upload failed' });
    }
    resumeAudit(req, next);
  });
}, uploadMyTeacherProfileImage);

// ==================== MY SUBJECTS (allocated by super admin) ====================
router.get('/my-subjects', getMyAllocatedSubjects);
router.get('/academic-years', listAcademicYears);

// ==================== LESSON BUILDER (Create New Lessons) ====================
router.get('/lesson-builder', getLessonBuilder);
router.post('/lesson-builder', createBuilderLesson);
router.delete('/lesson-builder/grants/:grantId', revokeLessonGrant);
router.put('/lesson-builder/:id', updateBuilderLesson);
router.delete('/lesson-builder/:id', deleteBuilderLesson);
router.get('/lesson-builder/:id/students', getLessonStudents);
router.get('/lesson-builder/:id/grants', getLessonGrants);
router.post('/lesson-builder/:id/grants', createLessonGrant);

// ==================== DASHBOARD ====================
router.get('/dashboard', getTeacherDashboard);

// ==================== COURSES ====================
router.get('/courses', getTeacherCourses);
router.get('/courses/:id', getTeacherCourse);
router.post('/courses', createCourse);
router.post('/courses/upload-cover', (req, res, next) => {
  profileImageUpload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message || 'Cover upload failed' });
    resumeAudit(req, next);
  });
}, uploadCourseCoverImage);
router.post('/courses/:id/cover', (req, res, next) => {
  profileImageUpload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message || 'Cover upload failed' });
    resumeAudit(req, next);
  });
}, uploadCourseCoverImage);
router.put('/courses/:id', updateCourse);
router.delete('/courses/:id', deleteCourse);

// ==================== LESSONS ====================
router.get('/courses/:courseId/lessons', getCourseLessons);
router.post('/courses/:courseId/lessons', createLesson);
router.put('/lessons/:id', updateLesson);
router.delete('/lessons/:id', deleteLesson);

// ==================== ASSIGNMENTS ====================
router.get('/assignments', getTeacherAssignments);
router.post('/assignments', createAssignment);
router.put('/assignments/:id', updateAssignment);
router.delete('/assignments/:id', deleteAssignment);
router.get('/assignments/:id/submissions', getAssignmentSubmissions);
router.put('/assignment-submissions/:id/grade', gradeAssignmentSubmission);

// ==================== QUIZZES ====================
router.get('/quizzes', getTeacherQuizzes);
router.post('/quizzes', createQuiz);
router.put('/quizzes/:id', updateQuiz);
router.delete('/quizzes/:id', deleteQuiz);
router.get('/quizzes/:id/submissions', getQuizSubmissions);

// ==================== STUDENTS ====================
router.get('/students', getTeacherStudents);
router.get('/enrollments/pending', getTeacherPendingEnrollments);
router.put('/enrollments/:enrollmentId/approve', approveTeacherEnrollment);
router.put('/enrollments/:enrollmentId/reject', rejectTeacherEnrollment);

// ==================== LESSON VIDEOS ====================
router.get('/videos', getTeacherVideos);
router.post('/courses/:courseId/videos', createTeacherVideo);
router.get('/videos/tracking', getTeacherVideoTracking);
router.get('/videos/statistics', getTeacherVideoStatistics);
router.put('/videos/:lessonId', updateTeacherVideo);
router.delete('/videos/:lessonId', removeTeacherVideo);

// Live (Zoom) classes
router.get('/live-classes', getTeacherLiveClasses);
router.post('/live-classes', createLiveClass);
router.put('/live-classes/:id', updateLiveClass);
router.delete('/live-classes/:id', deleteLiveClass);

// Scheduled Classes / Timetable
router.get('/scheduled-classes', getMyScheduledClasses);
router.post('/scheduled-classes', createMyScheduledClass);
router.put('/scheduled-classes/:id', updateMyScheduledClass);
router.delete('/scheduled-classes/:id', deleteMyScheduledClass);

export default router;
