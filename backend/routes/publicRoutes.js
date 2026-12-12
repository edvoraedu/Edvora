import express from 'express';
import mongoose from 'mongoose';
import Employee from '../models/Employee.js';
import Course from '../models/Course.js';
import Subject from '../models/Subject.js';
import Settings from '../models/Settings.js';

const router = express.Router();

// @desc    Get public institute settings
// @route   GET /api/public/settings
// @access  Public
export const getPublicSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }

    res.status(200).json({
      success: true,
      data: {
        instituteName: settings.instituteName || 'Edvora',
        instituteLogo: settings.instituteLogo || '',
        landingPageConfig: settings.landingPageConfig || {},
        themeConfig: settings.themeConfig || {}
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get all public teachers for landing page
// @route   GET /api/public/teachers
// @access  Public
export const getPublicTeachers = async (req, res) => {
  try {
    // Teachers with a public profile, or with at least one published course
    const teachersWithCourses = await Course.distinct('teacherId', { status: 'published' });
    const teachers = await Employee.find({
      status: 'active',
      $or: [
        { role: 'Teacher', isPublicProfile: true },
        { _id: { $in: teachersWithCourses } }
      ]
    })
      .select('name nameSinhala nameWeb qualifications bio bioSinhala classDescription classDescriptionSinhala subjectIntroduction subjectIntroductionSinhala profileImage classLogo facebookLink tiktokLink websiteLink instagramLink youtubeLink subjectStream role status')
      .sort({ name: 1 });

    // Fetch subjects conducted by each teacher
    const teacherIds = teachers.map(t => t._id);
    const subjects = await Subject.find({ conductedBy: { $in: teacherIds } })
      .select('conductedBy name grade code')
      .lean();

    // Group subjects by teacher
    const teacherSubjects = new Map();
    subjects.forEach(subject => {
      const teacherId = String(subject.conductedBy);
      if (!teacherSubjects.has(teacherId)) {
        teacherSubjects.set(teacherId, []);
      }
      teacherSubjects.get(teacherId).push(subject);
    });

    // Add subjects to each teacher
    const courseCounts = await Course.aggregate([
      { $match: { status: 'published', teacherId: { $in: teacherIds } } },
      { $group: { _id: '$teacherId', count: { $sum: 1 } } }
    ]);
    const courseCountMap = new Map(courseCounts.map((c) => [String(c._id), c.count]));
    const teachersWithSubjects = teachers.map(teacher => ({
      ...teacher.toObject(),
      subjects: teacherSubjects.get(String(teacher._id)) || [],
      courseCount: courseCountMap.get(String(teacher._id)) || 0
    }));

    res.status(200).json({
      success: true,
      count: teachersWithSubjects.length,
      data: teachersWithSubjects
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    One teacher's public profile with subjects and published courses
// @route   GET /api/public/teachers/:id
// @access  Public
export const getPublicTeacher = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }
    const teacher = await Employee.findOne({ _id: req.params.id, status: 'active' })
      .select('name nameSinhala nameWeb qualifications bio bioSinhala classDescription classDescriptionSinhala subjectIntroduction subjectIntroductionSinhala profileImage classLogo facebookLink tiktokLink websiteLink instagramLink youtubeLink subjectStream isPublicProfile');
    if (!teacher) return res.status(404).json({ success: false, message: 'Teacher not found' });
    const hasCourses = await Course.exists({ teacherId: teacher._id, status: 'published' });
    if (!teacher.isPublicProfile && !hasCourses) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }
    const [subjects, courses] = await Promise.all([
      Subject.find({ conductedBy: teacher._id }).select('name grade code').lean(),
      Course.find({ teacherId: teacher._id, status: 'published' })
        .populate('subjectId', 'name grade')
        .select('title description grade medium classType thumbnail duration totalLessons price subjectId createdAt')
        .sort({ createdAt: -1 })
    ]);
    res.json({ success: true, data: { ...teacher.toObject(), subjects, courses } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all public courses for discovery
// @route   GET /api/public/courses
// @access  Public
export const getPublicCourses = async (req, res) => {
  try {
    const { subject, grade, teacher, stream, search } = req.query;

    const query = { status: 'published' };

    // Build filters
    if (subject) {
      query.subjectId = subject;
    }
    if (grade) {
      query.grade = grade;
    }
    if (teacher) {
      query.teacherId = teacher;
    }
    if (stream) {
      query.subjectStream = stream;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const courses = await Course.find(query)
      .populate('subjectId', 'name grade code')
      .populate('teacherId', 'name nameSinhala profileImage qualifications subjectStream')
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

// @desc    Get single public course by ID
// @route   GET /api/public/courses/:id
// @access  Public
export const getPublicCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('subjectId', 'name grade code')
      .populate('teacherId', 'name nameSinhala profileImage qualifications bio classLogo subjectStream')
      .populate('prerequisites', 'title');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    if (course.status !== 'published') {
      return res.status(403).json({
        success: false,
        message: 'Course is not available'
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

// @desc    Get available filters for course discovery
// @route   GET /api/public/filters
// @access  Public
export const getPublicFilters = async (req, res) => {
  try {
    // Get unique grades from published courses
    const grades = await Course.distinct('grade', { status: 'published' });

    // Get unique subject streams
    const streams = await Course.distinct('subjectStream', { status: 'published' });

    // Get unique subjects
    const subjects = await Subject.find({}).select('name code grade').sort({ name: 1 });

    // Get active teachers
    const teachers = await Employee.find({
      role: 'Teacher',
      isPublicProfile: true,
      status: 'active'
    })
      .select('name nameSinhala subjectStream')
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      data: {
        grades: grades.filter(Boolean),
        streams: streams.filter(Boolean),
        subjects,
        teachers
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Set up routes
router.get('/settings', getPublicSettings);
router.get('/teachers', getPublicTeachers);
router.get('/teachers/:id', getPublicTeacher);
router.get('/courses', getPublicCourses);
router.get('/courses/:id', getPublicCourse);
router.get('/filters', getPublicFilters);

export default router;
