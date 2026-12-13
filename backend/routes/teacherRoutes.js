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
  getTeacherDashboard,
  getMyTeacherProfile,
  updateMyTeacherProfile,
  uploadMyTeacherProfileImage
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
import { getMyAllocatedSubjects } from '../controllers/academicController.js';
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

// Apply protection to all teacher routes
router.use(protect);

// ==================== PROFILE ====================
router.get('/profile', getMyTeacherProfile);
router.put('/profile', updateMyTeacherProfile);
router.post('/profile/image', (req, res, next) => {
  profileImageUpload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'Image upload failed' });
    }
    next();
  });
}, uploadMyTeacherProfileImage);

// ==================== MY SUBJECTS (allocated by super admin) ====================
router.get('/my-subjects', getMyAllocatedSubjects);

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

export default router;
