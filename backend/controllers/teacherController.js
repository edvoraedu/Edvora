import { parseClassMaterials } from '../utils/classMaterials.js';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Assignment from '../models/Assignment.js';
import AssignmentSubmission from '../models/AssignmentSubmission.js';
import Quiz from '../models/Quiz.js';
import QuizSubmission from '../models/QuizSubmission.js';
import LessonProgress from '../models/LessonProgress.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import Employee from '../models/Employee.js';
import Class from '../models/Class.js';
import Payment from '../models/Payment.js';
import { deleteImage, saveImage } from '../services/imageStorageService.js';

const ALLOWED_GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];

const normalizeTeacherGrades = (grades) => {
  if (!Array.isArray(grades)) return [];
  const clean = [];
  for (const raw of grades) {
    const g = String(raw || '').trim();
    if (!g) continue;
    const found = ALLOWED_GRADES.find((a) => a.toLowerCase() === g.toLowerCase());
    const val = found || g;
    if (!clean.includes(val)) clean.push(val);
  }
  return clean;
};

const normalizeStringList = (val) => {
  const arr = Array.isArray(val) ? val : String(val || '').split(',');
  return Array.from(new Set(arr.map((s) => String(s || '').trim()).filter(Boolean)));
};

// ==================== COURSE MANAGEMENT ====================

// @desc    Get all courses for a teacher
// @route   GET /api/teacher/courses
// @access  Private (Teacher)
export const getTeacherCourses = async (req, res) => {
  try {
    const teacherId = req.user._id;

    const courses = await Course.find({ teacherId })
      .select('+materials')
      .populate('subjectId', 'name grade')
      .populate('enrolledStudents', 'name studentId email grade')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single course
// @route   GET /api/teacher/courses/:id
// @access  Private (Teacher)
export const getTeacherCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('subjectId', 'name grade description')
      .populate('teacherId', 'name email')
      .populate('enrolledStudents', 'name studentId email grade');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Verify teacher owns this course
    if (String(course.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.status(200).json({
      success: true,
      data: course
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new course
// @route   POST /api/teacher/courses
// @access  Private (Teacher)
export const createCourse = async (req, res) => {
  try {
    const { title, description, subjectId, grade, stream, streams, batchYear, classCategory, medium, classType, thumbnail, duration, syllabus, enrollmentLimit, price } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Title and description are required'
      });
    }

    const { materials, error: materialsError } = parseClassMaterials(req.body.materials);
    if (materialsError) return res.status(400).json({ success: false, message: materialsError });

    const normalizedStreams = Array.isArray(streams)
      ? Array.from(new Set(streams.map((s) => String(s || '').trim()).filter(Boolean)))
      : (stream ? [String(stream).trim()] : []);

    const course = await Course.create({
      title,
      description,
      subjectId: subjectId || undefined,
      teacherId: req.user._id,
      grade: grade || '',
      stream: normalizedStreams[0] || stream || '',
      streams: normalizedStreams,
      batchYear: batchYear || '',
      classCategory: classCategory || 'Theory',
      medium: medium || 'English',
      classType: classType || 'Online',
      thumbnail: thumbnail || '',
      duration: duration || '',
      totalLessons: 0,
      status: 'draft',
      enrolledStudents: [],
      enrollmentLimit: enrollmentLimit || null,
      price: price || 0,
      syllabus: syllabus || '',
      materials
    });

    res.status(201).json({
      success: true,
      data: course
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update course
// @route   PUT /api/teacher/courses/:id
// @access  Private (Teacher)
export const updateCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Verify teacher owns this course
    if (String(course.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const { title, description, grade, stream, streams, batchYear, classCategory, medium, classType, thumbnail, duration, status, enrollmentLimit, price, syllabus } = req.body;

    if (req.body.materials !== undefined) {
      const { materials, error: materialsError } = parseClassMaterials(req.body.materials);
      if (materialsError) return res.status(400).json({ success: false, message: materialsError });
      course.materials = materials;
    }
    if (title) course.title = title;
    if (description) course.description = description;
    if (grade !== undefined) course.grade = grade;
    if (streams !== undefined) {
      const normalizedStreams = Array.isArray(streams)
        ? Array.from(new Set(streams.map((s) => String(s || '').trim()).filter(Boolean)))
        : [];
      course.streams = normalizedStreams;
      course.stream = normalizedStreams[0] || '';
    } else if (stream !== undefined) {
      course.stream = stream;
      course.streams = stream ? [String(stream).trim()] : [];
    }
    if (batchYear !== undefined) course.batchYear = batchYear;
    if (classCategory) course.classCategory = classCategory;
    if (medium) course.medium = medium;
    if (classType) course.classType = classType;
    if (thumbnail !== undefined) course.thumbnail = thumbnail;
    if (duration !== undefined) course.duration = duration;
    if (status) course.status = status;
    if (enrollmentLimit !== undefined) course.enrollmentLimit = enrollmentLimit;
    if (price !== undefined) course.price = price;
    if (syllabus !== undefined) course.syllabus = syllabus;

    await course.save();

    res.status(200).json({
      success: true,
      data: course
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete course
// @route   DELETE /api/teacher/courses/:id
// @access  Private (Teacher)
export const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Verify teacher owns this course
    if (String(course.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await course.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Course deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==================== LESSON MANAGEMENT ====================

// @desc    Get lessons for a course
// @route   GET /api/teacher/courses/:courseId/lessons
// @access  Private (Teacher)
export const getCourseLessons = async (req, res) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Verify teacher owns this course
    if (String(course.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const lessons = await Lesson.find({ courseId })
      .sort({ order: 1 });

    res.status(200).json({
      success: true,
      count: lessons.length,
      data: lessons
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new lesson
// @route   POST /api/teacher/courses/:courseId/lessons
// @access  Private (Teacher)
export const createLesson = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, content, videoUrl, videoType, videoThumbnail, duration, materials, isPreview } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: 'Lesson title is required'
      });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Verify teacher owns this course
    if (String(course.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get the next order number
    const lastLesson = await Lesson.findOne({ courseId }).sort({ order: -1 });
    const order = lastLesson ? lastLesson.order + 1 : 1;

    const lesson = await Lesson.create({
      courseId,
      title,
      description: description || '',
      content: content || '',
      videoUrl: videoUrl || '',
      videoType: videoType || 'none',
      videoThumbnail: videoThumbnail || '',
      duration: duration || 0,
      order,
      materials: materials || [],
      isPreview: isPreview || false,
      status: 'published'
    });

    // Update course total lessons
    course.totalLessons = await Lesson.countDocuments({ courseId });
    await course.save();

    res.status(201).json({
      success: true,
      data: lesson
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update lesson
// @route   PUT /api/teacher/lessons/:id
// @access  Private (Teacher)
export const updateLesson = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    const course = await Course.findById(lesson.courseId);
    if (!course || String(course.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const { title, description, content, videoUrl, videoType, videoThumbnail, duration, materials, isPreview, status, order } = req.body;

    if (title) lesson.title = title;
    if (description !== undefined) lesson.description = description;
    if (content !== undefined) lesson.content = content;
    if (videoUrl !== undefined) lesson.videoUrl = videoUrl;
    if (videoType) lesson.videoType = videoType;
    if (videoThumbnail !== undefined) lesson.videoThumbnail = videoThumbnail;
    if (duration !== undefined) lesson.duration = duration;
    if (materials !== undefined) lesson.materials = materials;
    if (isPreview !== undefined) lesson.isPreview = isPreview;
    if (status) lesson.status = status;
    if (order !== undefined) lesson.order = order;

    await lesson.save();

    res.status(200).json({
      success: true,
      data: lesson
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete lesson
// @route   DELETE /api/teacher/lessons/:id
// @access  Private (Teacher)
export const deleteLesson = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    const course = await Course.findById(lesson.courseId);
    if (!course || String(course.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await lesson.deleteOne();

    // Update course total lessons
    course.totalLessons = await Lesson.countDocuments({ courseId: course._id });
    await course.save();

    res.status(200).json({
      success: true,
      message: 'Lesson deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==================== ASSIGNMENT MANAGEMENT ====================

// @desc    Get assignments for a teacher
// @route   GET /api/teacher/assignments
// @access  Private (Teacher)
export const getTeacherAssignments = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const { courseId } = req.query;

    const query = { teacherId };
    if (courseId) query.courseId = courseId;

    const assignments = await Assignment.find(query)
      .populate('courseId', 'title')
      .populate('lessonId', 'title')
      .sort({ dueDate: -1 });

    res.status(200).json({
      success: true,
      count: assignments.length,
      data: assignments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new assignment
// @route   POST /api/teacher/assignments
// @access  Private (Teacher)
export const createAssignment = async (req, res) => {
  try {
    const { courseId, lessonId, title, description, instructions, attachments, dueDate, maxMarks, submissionType, allowLateSubmission, latePenalty } = req.body;

    if (!courseId || !title || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Course, title, and due date are required'
      });
    }

    const course = await Course.findById(courseId);
    if (!course || String(course.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied or course not found'
      });
    }

    const assignment = await Assignment.create({
      courseId,
      lessonId: lessonId || null,
      teacherId: req.user._id,
      title,
      description: description || '',
      instructions: instructions || '',
      attachments: attachments || [],
      dueDate: new Date(dueDate),
      maxMarks: maxMarks || 100,
      submissionType: submissionType || 'file',
      allowLateSubmission: allowLateSubmission || false,
      latePenalty: latePenalty || 0,
      status: 'published'
    });

    res.status(201).json({
      success: true,
      data: assignment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update assignment
// @route   PUT /api/teacher/assignments/:id
// @access  Private (Teacher)
export const updateAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    if (String(assignment.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const { title, description, instructions, attachments, dueDate, maxMarks, submissionType, allowLateSubmission, latePenalty, status } = req.body;

    if (title) assignment.title = title;
    if (description !== undefined) assignment.description = description;
    if (instructions !== undefined) assignment.instructions = instructions;
    if (attachments !== undefined) assignment.attachments = attachments;
    if (dueDate) assignment.dueDate = new Date(dueDate);
    if (maxMarks !== undefined) assignment.maxMarks = maxMarks;
    if (submissionType) assignment.submissionType = submissionType;
    if (allowLateSubmission !== undefined) assignment.allowLateSubmission = allowLateSubmission;
    if (latePenalty !== undefined) assignment.latePenalty = latePenalty;
    if (status) assignment.status = status;

    await assignment.save();

    res.status(200).json({
      success: true,
      data: assignment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete assignment
// @route   DELETE /api/teacher/assignments/:id
// @access  Private (Teacher)
export const deleteAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    if (String(assignment.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await assignment.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Assignment deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get assignment submissions
// @route   GET /api/teacher/assignments/:id/submissions
// @access  Private (Teacher)
export const getAssignmentSubmissions = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    if (String(assignment.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const submissions = await AssignmentSubmission.find({ assignmentId: req.params.id })
      .populate('studentId', 'name studentId email grade')
      .sort({ submittedAt: -1 });

    res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Grade assignment submission
// @route   PUT /api/teacher/assignment-submissions/:id/grade
// @access  Private (Teacher)
export const gradeAssignmentSubmission = async (req, res) => {
  try {
    const { marks, grade, feedback, feedbackAttachments } = req.body;

    const submission = await AssignmentSubmission.findById(req.params.id)
      .populate('assignmentId');

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    if (String(submission.assignmentId.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    submission.marks = marks !== undefined ? marks : null;
    submission.grade = grade || '';
    submission.feedback = feedback || '';
    submission.feedbackAttachments = feedbackAttachments || [];
    submission.status = 'graded';
    submission.gradedAt = new Date();
    submission.gradedBy = req.user._id;

    await submission.save();

    res.status(200).json({
      success: true,
      data: submission
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==================== QUIZ MANAGEMENT ====================

// @desc    Get quizzes for a teacher
// @route   GET /api/teacher/quizzes
// @access  Private (Teacher)
export const getTeacherQuizzes = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const { courseId } = req.query;

    const query = { teacherId };
    if (courseId) query.courseId = courseId;

    const quizzes = await Quiz.find(query)
      .populate('courseId', 'title')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: quizzes.length,
      data: quizzes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new quiz
// @route   POST /api/teacher/quizzes
// @access  Private (Teacher)
export const createQuiz = async (req, res) => {
  try {
    const { courseId, lessonId, title, description, instructions, questions, timeLimit, maxAttempts, passingScore, shuffleQuestions, showResults, allowReview, startDate, endDate } = req.body;

    if (!courseId || !title || !questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Course, title, and at least one question are required'
      });
    }

    const course = await Course.findById(courseId);
    if (!course || String(course.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied or course not found'
      });
    }

    const quiz = await Quiz.create({
      courseId,
      lessonId: lessonId || null,
      teacherId: req.user._id,
      title,
      description: description || '',
      instructions: instructions || '',
      questions,
      timeLimit: timeLimit || 0,
      maxAttempts: maxAttempts || 1,
      passingScore: passingScore || 50,
      shuffleQuestions: shuffleQuestions || false,
      showResults: showResults || 'immediately',
      allowReview: allowReview !== undefined ? allowReview : true,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      status: 'published'
    });

    res.status(201).json({
      success: true,
      data: quiz
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update quiz
// @route   PUT /api/teacher/quizzes/:id
// @access  Private (Teacher)
export const updateQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (String(quiz.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const { title, description, instructions, questions, timeLimit, maxAttempts, passingScore, shuffleQuestions, showResults, allowReview, startDate, endDate, status } = req.body;

    if (title) quiz.title = title;
    if (description !== undefined) quiz.description = description;
    if (instructions !== undefined) quiz.instructions = instructions;
    if (questions) quiz.questions = questions;
    if (timeLimit !== undefined) quiz.timeLimit = timeLimit;
    if (maxAttempts !== undefined) quiz.maxAttempts = maxAttempts;
    if (passingScore !== undefined) quiz.passingScore = passingScore;
    if (shuffleQuestions !== undefined) quiz.shuffleQuestions = shuffleQuestions;
    if (showResults) quiz.showResults = showResults;
    if (allowReview !== undefined) quiz.allowReview = allowReview;
    if (startDate !== undefined) quiz.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) quiz.endDate = endDate ? new Date(endDate) : null;
    if (status) quiz.status = status;

    await quiz.save();

    res.status(200).json({
      success: true,
      data: quiz
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete quiz
// @route   DELETE /api/teacher/quizzes/:id
// @access  Private (Teacher)
export const deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (String(quiz.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await quiz.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Quiz deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get quiz submissions
// @route   GET /api/teacher/quizzes/:id/submissions
// @access  Private (Teacher)
export const getQuizSubmissions = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (String(quiz.teacherId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const submissions = await QuizSubmission.find({ quizId: req.params.id })
      .populate('studentId', 'name studentId email grade')
      .sort({ submitTime: -1 });

    res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==================== STUDENT MANAGEMENT FOR TEACHER ====================

// @desc    Get students enrolled in teacher's courses
// @route   GET /api/teacher/students
// @access  Private (Teacher)
export const getTeacherStudents = async (req, res) => {
  try {
    const teacherId = req.user._id;

    // 1. Get all courses taught by this teacher and subjects allocated to this teacher
    const [courses, subjects] = await Promise.all([
      Course.find({ teacherId }).select('_id title subjectId price enrolledStudents').lean(),
      Subject.find({ $or: [{ conductedBy: teacherId }, { teachers: teacherId }] }).select('_id name grade monthlyFee').lean()
    ]);

    const courseIds = courses.map((c) => c._id);
    const subjectIds = [
      ...new Set([
        ...courses.map((c) => c.subjectId).filter(Boolean).map(String),
        ...subjects.map((s) => String(s._id))
      ])
    ];
    const subjectNames = [
      ...new Set([
        ...subjects.map((s) => String(s.name || '').trim()).filter(Boolean)
      ])
    ];

    // 2. Collect student IDs from CourseEnrollment and Course.enrolledStudents
    const enrollments = await CourseEnrollment.find({
      courseId: { $in: courseIds },
      status: { $in: ['active', 'completed'] }
    })
      .populate('courseId', 'title')
      .lean();

    const enrolledIdSet = new Set();
    const studentCourseMap = new Map();

    enrollments.forEach((e) => {
      if (e.studentId) {
        const sid = String(e.studentId);
        enrolledIdSet.add(sid);
        if (e.courseId?.title && !studentCourseMap.has(sid)) {
          studentCourseMap.set(sid, e.courseId.title);
        }
      }
    });
    courses.forEach((c) => {
      (c.enrolledStudents || []).forEach((stId) => {
        const sid = String(stId);
        enrolledIdSet.add(sid);
        if (c.title && !studentCourseMap.has(sid)) {
          studentCourseMap.set(sid, c.title);
        }
      });
    });

    // 3. Query Student records matching enrollments OR selected subjects
    const orClauses = [];
    if (enrolledIdSet.size > 0) {
      orClauses.push({ _id: { $in: Array.from(enrolledIdSet) } });
    }
    if (subjectIds.length > 0) {
      orClauses.push({ subjects: { $in: subjectIds } });
      orClauses.push({ 'enrolledSubjects.subjectId': { $in: subjectIds } });
    }
    subjectNames.forEach((name) => {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      orClauses.push({ subject: new RegExp(`(^|,\\s*)${escaped}(\\s*,|$)`, 'i') });
      orClauses.push({ 'enrolledSubjects.subjectName': new RegExp(`^${escaped}$`, 'i') });
    });

    if (orClauses.length === 0) {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }

    const students = await Student.find({ $or: orClauses })
      .select('name studentId email grade mobile whatsappNumber birthday createdAt status studentMode subject subjects enrolledSubjects guardianName guardianTelephone guardianRelationship parentName parentPhone')
      .sort({ name: 1 })
      .lean();

    const sIds = students.map((s) => s._id);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const payments = sIds.length > 0
      ? await Payment.find({
          studentId: { $in: sIds },
          approvalStatus: 'Approved',
          paymentType: { $ne: 'registration' }
        })
          .select('studentId amount billingMonth subjectName subjects createdAt')
          .sort({ createdAt: -1 })
          .lean()
      : [];

    const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
    const subjectFeeMap = new Map(subjects.map((sb) => [String(sb._id), Number(sb.monthlyFee) || 0]));
    const subjectNameFeeMap = new Map(subjects.map((sb) => [String(sb.name || '').trim().toLowerCase(), Number(sb.monthlyFee) || 0]));

    const formatted = students.map((s) => {
      const sid = String(s._id);
      const matchedEnrolled = (s.enrolledSubjects || []).find(
        (es) => subjectIds.includes(String(es.subjectId)) || subjectNames.includes(String(es.subjectName || '').trim())
      );
      const matchedSubject =
        matchedEnrolled?.subjectName ||
        subjectNames[0] ||
        s.grade ||
        'Enrolled';

      const feeFromSubject =
        (matchedEnrolled?.subjectId && subjectFeeMap.get(String(matchedEnrolled.subjectId))) ||
        subjectNameFeeMap.get(String(matchedSubject).trim().toLowerCase()) ||
        Number(courses.find((c) => c.subjectId && subjectIds.includes(String(c.subjectId)))?.price) ||
        0;

      const isPhysical = s.studentMode === 'physical';
      const stuPayments = isPhysical ? [] : payments.filter((p) => String(p.studentId) === sid);
      const monthPayments = stuPayments.filter((p) => p.billingMonth === currentMonth);
      const paidThisMonth = monthPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const totalPaidEver = stuPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const effectivePaid = paidThisMonth > 0 ? paidThisMonth : (stuPayments[0] ? Number(stuPayments[0].amount) || 0 : 0);
      const totalFee = isPhysical ? 0 : (feeFromSubject > 0 ? feeFromSubject : effectivePaid);
      const balanceFee = isPhysical ? 0 : Math.max(0, totalFee - effectivePaid);
      const lastPaidDate = isPhysical ? 'Offline (Physical)' : (stuPayments[0]?.createdAt ? fmtDate(stuPayments[0].createdAt) : '—');

      return {
        _id: s._id,
        id: s.studentId || sid,
        studentId: s.studentId || sid,
        name: s.name || 'Student',
        email: s.email || '',
        phone: s.mobile || s.whatsappNumber || '',
        grade: s.grade || '',
        dob: fmtDate(s.birthday),
        joinDate: fmtDate(s.createdAt),
        className: studentCourseMap.get(sid) || matchedSubject,
        studentMode: isPhysical ? 'physical' : 'online',
        financialsManagedOffline: isPhysical,
        status: s.status === 'inactive' || s.status === 'suspended' ? 'Inactive' : 'Active',
        attendance: '—',
        avgMark: '—',
        totalFee,
        paidFee: isPhysical ? 0 : (totalPaidEver || effectivePaid),
        balanceFee,
        overdueDays: 0,
        lastPaidDate,
        parentName: s.guardianName || s.parentName || '—',
        parentPhone: s.guardianTelephone || s.parentPhone || s.mobile || '—',
        relationship: s.guardianRelationship || 'Parent / Guardian',
        parentRelationship: s.guardianRelationship || 'Parent / Guardian',
        preferredContact: s.guardianTelephone
          ? `Call (${s.guardianTelephone})`
          : s.whatsappNumber
            ? `WhatsApp (${s.whatsappNumber})`
            : s.mobile || '—',
      };
    });

    res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get pending course enrollment requests for teacher's courses
// @route   GET /api/teacher/enrollments/pending
// @access  Private (Teacher)
export const getTeacherPendingEnrollments = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const courses = await Course.find({ teacherId }).select('_id title grade').lean();
    const courseIds = courses.map((c) => c._id);
    if (courseIds.length === 0) {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }

    const pending = await CourseEnrollment.find({
      courseId: { $in: courseIds },
      status: { $regex: /^pending$/i }
    })
      .populate('studentId', 'name studentId email mobile whatsappNumber grade studentMode registrationStatus')
      .populate('courseId', 'title grade')
      .sort({ enrolledAt: -1 })
      .lean();

    const data = pending
      .filter((e) => e.studentId && e.courseId)
      .map((e) => ({
        _id: e._id,
        status: e.status,
        paymentRequired: e.paymentRequired !== false,
        notes: e.notes || '',
        enrolledAt: e.enrolledAt,
        course: {
          _id: e.courseId._id,
          title: e.courseId.title,
          grade: e.courseId.grade || ''
        },
        student: {
          _id: e.studentId._id,
          name: e.studentId.name,
          studentId: e.studentId.studentId,
          email: e.studentId.email || '',
          phone: e.studentId.mobile || e.studentId.whatsappNumber || '',
          grade: e.studentId.grade || '',
          studentMode: e.studentId.studentMode || 'online',
          registrationStatus: e.studentId.registrationStatus || 'Pending'
        }
      }));

    res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve a pending enrollment for one of teacher's courses
// @route   PUT /api/teacher/enrollments/:enrollmentId/approve
// @access  Private (Teacher)
export const approveTeacherEnrollment = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const enrollment = await CourseEnrollment.findById(req.params.enrollmentId).populate('courseId', 'teacherId title');
    if (!enrollment || !enrollment.courseId) {
      return res.status(404).json({ success: false, message: 'Enrollment request not found' });
    }
    if (String(enrollment.courseId.teacherId) !== String(teacherId)) {
      return res.status(403).json({ success: false, message: 'You can only approve enrollments for your own courses' });
    }

    enrollment.status = 'approved';
    enrollment.approvedAt = new Date();
    enrollment.rejectionReason = '';
    await enrollment.save();

    await Course.updateOne(
      { _id: enrollment.courseId._id },
      { $addToSet: { enrolledStudents: enrollment.studentId } }
    );

    res.status(200).json({ success: true, message: 'Enrollment approved', data: enrollment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reject a pending enrollment for one of teacher's courses
// @route   PUT /api/teacher/enrollments/:enrollmentId/reject
// @access  Private (Teacher)
export const rejectTeacherEnrollment = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const enrollment = await CourseEnrollment.findById(req.params.enrollmentId).populate('courseId', 'teacherId title');
    if (!enrollment || !enrollment.courseId) {
      return res.status(404).json({ success: false, message: 'Enrollment request not found' });
    }
    if (String(enrollment.courseId.teacherId) !== String(teacherId)) {
      return res.status(403).json({ success: false, message: 'You can only reject enrollments for your own courses' });
    }

    enrollment.status = 'rejected';
    enrollment.rejectionReason = String(req.body?.reason || '').trim().slice(0, 300);
    await enrollment.save();

    res.status(200).json({ success: true, message: 'Enrollment rejected', data: enrollment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get teacher dashboard data
// @route   GET /api/teacher/dashboard
// @access  Private (Teacher)
export const getTeacherDashboard = async (req, res) => {
  try {
    const teacherId = req.user._id;

    const [courses, assignments, quizzes, enrollments] = await Promise.all([
      Course.find({ teacherId }).countDocuments(),
      Assignment.find({ teacherId }).countDocuments(),
      Quiz.find({ teacherId }).countDocuments(),
      CourseEnrollment.find({ courseId: { $in: (await Course.find({ teacherId }).select('_id')).map(c => c._id) } }).countDocuments()
    ]);

    const coursesList = await Course.find({ teacherId })
      .populate('subjectId', 'name')
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalCourses: courses,
          totalAssignments: assignments,
          totalQuizzes: quizzes,
          totalStudents: enrollments
        },
        recentCourses: coursesList
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==================== TEACHER OWN PROFILE ====================

// @desc    Get logged-in teacher profile
// @route   GET /api/teacher/profile
// @access  Private (Teacher)
export const getMyTeacherProfile = async (req, res) => {
  try {
    const teacher = await Employee.findById(req.user._id).select('-password');
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher profile not found' });
    }
    res.status(200).json({
      success: true,
      data: teacher
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update logged-in teacher public profile (qualifications, bio, subjects, grades, links)
// @route   PUT /api/teacher/profile
// @access  Private (Teacher)
export const updateMyTeacherProfile = async (req, res) => {
  try {
    const teacher = await Employee.findById(req.user._id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher profile not found' });
    }

    const {
      name,
      nameSinhala,
      nameWeb,
      phone,
      qualifications,
      bio,
      bioSinhala,
      classDescription,
      subjectIntroduction,
      subjectStream,
      subjects,
      grades,
      isPublicProfile,
      facebookLink,
      youtubeLink,
      tiktokLink,
      instagramLink,
      websiteLink
    } = req.body || {};

    if (name !== undefined && String(name).trim()) teacher.name = String(name).trim();
    if (nameSinhala !== undefined) teacher.nameSinhala = String(nameSinhala || '').trim();
    if (nameWeb !== undefined) teacher.nameWeb = String(nameWeb || '').trim();
    if (phone !== undefined) teacher.phone = String(phone || '').trim();
    if (qualifications !== undefined) teacher.qualifications = String(qualifications || '').trim();
    if (bio !== undefined) teacher.bio = String(bio || '').trim();
    if (bioSinhala !== undefined) teacher.bioSinhala = String(bioSinhala || '').trim();
    if (classDescription !== undefined) teacher.classDescription = String(classDescription || '').trim();
    if (subjectIntroduction !== undefined) teacher.subjectIntroduction = String(subjectIntroduction || '').trim();
    if (subjectStream !== undefined) teacher.subjectStream = String(subjectStream || '').trim();
    if (subjects !== undefined) teacher.subjects = normalizeStringList(subjects);
    if (grades !== undefined) teacher.grades = normalizeTeacherGrades(grades);
    if (isPublicProfile !== undefined) teacher.isPublicProfile = Boolean(isPublicProfile);
    if (facebookLink !== undefined) teacher.facebookLink = String(facebookLink || '').trim();
    if (youtubeLink !== undefined) teacher.youtubeLink = String(youtubeLink || '').trim();
    if (tiktokLink !== undefined) teacher.tiktokLink = String(tiktokLink || '').trim();
    if (instagramLink !== undefined) teacher.instagramLink = String(instagramLink || '').trim();
    if (websiteLink !== undefined) teacher.websiteLink = String(websiteLink || '').trim();

    await teacher.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: teacher.toJSON()
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Upload profile picture for logged-in teacher
// @route   POST /api/teacher/profile/image
// @access  Private (Teacher)
export const uploadMyTeacherProfileImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select an image file' });
    }
    const teacher = await Employee.findById(req.user._id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher profile not found' });
    }

    const imageUrl = await saveImage(req.file);
    const oldImage = teacher.profileImage;
    teacher.profileImage = imageUrl;
    await teacher.save();
    await deleteImage(oldImage);

    res.status(200).json({
      success: true,
      message: 'Profile picture uploaded successfully',
      data: {
        profileImage: imageUrl,
        teacher: teacher.toJSON()
      }
    });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
};

export const uploadCourseCoverImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select a cover image' });
    }
    const imageUrl = await saveImage(req.file);
    if (req.params.id) {
      const course = await Course.findOne({ _id: req.params.id, teacherId: req.user._id });
      if (!course) {
        return res.status(404).json({ success: false, message: 'Course not found' });
      }
      course.thumbnail = imageUrl;
      await course.save();
      return res.status(200).json({ success: true, message: 'Cover photo updated', data: { thumbnail: imageUrl, course } });
    }
    res.status(200).json({ success: true, message: 'Cover photo uploaded', data: { thumbnail: imageUrl } });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
};

// ==================== TEACHER SCHEDULED CLASSES ====================

// @desc    Get all scheduled classes for the logged-in teacher
// @route   GET /api/teacher/scheduled-classes
// @access  Private (Teacher)
export const getMyScheduledClasses = async (req, res) => {
  try {
    const classes = await Class.find({
      teacherId: req.user._id,
      isDeleted: { $ne: true }
    })
      .populate('subjectId', 'name grade')
      .sort({ date: 1, startTime: 1, time: 1 });

    res.status(200).json({
      success: true,
      count: classes.length,
      data: classes
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a scheduled class for the logged-in teacher
// @route   POST /api/teacher/scheduled-classes
// @access  Private (Teacher)
export const createMyScheduledClass = async (req, res) => {
  try {
    const {
      subjectId,
      subjectName,
      grade,
      date,
      time,
      startTime,
      endTime,
      classType = 'Physical',
      location = '',
      onlineLink = '',
      topic = ''
    } = req.body || {};

    const cleanDate = String(date || '').trim();
    const cleanStart = String(startTime || time || '').trim();
    if (!cleanDate || !cleanStart) {
      return res.status(400).json({
        success: false,
        message: 'Date and start time are required'
      });
    }

    let resolvedSubjectId = null;
    let resolvedSubjectName = String(subjectName || '').trim();

    if (subjectId && String(subjectId).match(/^[a-f\d]{24}$/i)) {
      const subjDoc = await Subject.findById(subjectId).select('name');
      if (subjDoc) {
        resolvedSubjectId = subjDoc._id;
        if (!resolvedSubjectName) resolvedSubjectName = subjDoc.name;
      }
    }

    if (!resolvedSubjectName && !resolvedSubjectId) {
      return res.status(400).json({
        success: false,
        message: 'Please select or enter a subject'
      });
    }

    const newClass = await Class.create({
      teacherId: req.user._id,
      subjectId: resolvedSubjectId,
      subjectName: resolvedSubjectName,
      grade: String(grade || '').trim(),
      date: cleanDate,
      time: cleanStart,
      startTime: cleanStart,
      endTime: String(endTime || '').trim(),
      classType: classType === 'Online' ? 'Online' : 'Physical',
      location: String(location || '').trim(),
      onlineLink: String(onlineLink || '').trim(),
      topic: String(topic || '').trim(),
      status: 'scheduled'
    });

    const populated = await Class.findById(newClass._id).populate('subjectId', 'name grade');
    res.status(201).json({
      success: true,
      message: 'Class scheduled successfully',
      data: populated
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a scheduled class owned by the logged-in teacher
// @route   PUT /api/teacher/scheduled-classes/:id
// @access  Private (Teacher)
export const updateMyScheduledClass = async (req, res) => {
  try {
    const cls = await Class.findOne({
      _id: req.params.id,
      teacherId: req.user._id,
      isDeleted: { $ne: true }
    });
    if (!cls) {
      return res.status(404).json({ success: false, message: 'Scheduled class not found' });
    }

    const { subjectName, grade, date, time, startTime, endTime, classType, location, onlineLink, topic, status } = req.body || {};
    if (subjectName !== undefined) cls.subjectName = String(subjectName || '').trim();
    if (grade !== undefined) cls.grade = String(grade || '').trim();
    if (date !== undefined && String(date).trim()) cls.date = String(date).trim();
    if (startTime !== undefined && String(startTime).trim()) {
      cls.startTime = String(startTime).trim();
      cls.time = cls.startTime;
    } else if (time !== undefined && String(time).trim()) {
      cls.time = String(time).trim();
      cls.startTime = cls.time;
    }
    if (endTime !== undefined) cls.endTime = String(endTime || '').trim();
    if (classType === 'Online' || classType === 'Physical') cls.classType = classType;
    if (location !== undefined) cls.location = String(location || '').trim();
    if (onlineLink !== undefined) cls.onlineLink = String(onlineLink || '').trim();
    if (topic !== undefined) cls.topic = String(topic || '').trim();
    if (status && ['scheduled', 'ongoing', 'completed', 'cancelled'].includes(status)) cls.status = status;

    await cls.save();
    const populated = await Class.findById(cls._id).populate('subjectId', 'name grade');
    res.status(200).json({
      success: true,
      message: 'Class updated successfully',
      data: populated
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete (soft) a scheduled class owned by the logged-in teacher
// @route   DELETE /api/teacher/scheduled-classes/:id
// @access  Private (Teacher)
export const deleteMyScheduledClass = async (req, res) => {
  try {
    const cls = await Class.findOne({
      _id: req.params.id,
      teacherId: req.user._id,
      isDeleted: { $ne: true }
    });
    if (!cls) {
      return res.status(404).json({ success: false, message: 'Scheduled class not found' });
    }
    cls.isDeleted = true;
    cls.deletedAt = new Date();
    await cls.save();
    res.status(200).json({ success: true, message: 'Scheduled class removed' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
