import crypto from 'crypto';
import Lesson from '../models/Lesson.js';
import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import VideoSession from '../models/VideoSession.js';
import VideoAccessTracking from '../models/VideoAccessTracking.js';
import Student from '../models/Student.js';

// Generate a unique session ID
const generateSessionId = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Generate a signed playback token (valid for 1 hour)
const generatePlaybackToken = (sessionId, lessonId, studentId) => {
  const payload = {
    sessionId,
    lessonId,
    studentId,
    exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour expiry
    iat: Math.floor(Date.now() / 1000)
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64');
};

// Verify playback token
const verifyPlaybackToken = (token) => {
  try {
    const payload = JSON.parse(Buffer.from(token, 'base64').toString());
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null; // Token expired
    }
    return payload;
  } catch (error) {
    return null;
  }
};

// @desc    Request video playback token
// @route   POST /api/students/videos/:lessonId/token
// @access  Private (Student)
export const requestVideoToken = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const studentId = req.student._id;
    const student = req.student;

    // Get lesson details
    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Verify student enrollment
    const enrollment = await CourseEnrollment.findOne({
      studentId,
      courseId: lesson.courseId
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course'
      });
    }

    if (enrollment.status !== 'approved' && enrollment.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: `Your enrollment is ${enrollment.status}`
      });
    }

    // Check if lesson is published
    if (lesson.status !== 'published') {
      return res.status(403).json({
        success: false,
        message: 'This lesson is not available'
      });
    }

    // Get course and teacher info
    const course = await Course.findById(lesson.courseId);
    const studentName = student.name;
    const studentIdNumber = student.studentId || '';

    // Generate session ID and token
    const sessionId = generateSessionId();
    const playbackToken = generatePlaybackToken(sessionId, lessonId, studentId);

    // Determine video URL (use signed URL for secure providers)
    let signedVideoUrl = lesson.videoUrl;
    if (lesson.videoType === 'signed' || lesson.videoType === 'drm') {
      // In production, this would generate a signed URL from the video provider
      // For now, we'll use the original URL with a token parameter
      const url = new URL(lesson.originalVideoUrl || lesson.videoUrl);
      url.searchParams.append('token', playbackToken);
      url.searchParams.append('session', sessionId);
      signedVideoUrl = url.toString();
    }

    // Create video session
    const tokenExpiresAt = new Date(Date.now() + 3600000); // 1 hour
    const signedUrlExpiresAt = new Date(Date.now() + 7200000); // 2 hours

    const videoSession = await VideoSession.create({
      sessionId,
      studentId,
      lessonId,
      courseId: lesson.courseId,
      playbackToken,
      tokenExpiresAt,
      signedVideoUrl,
      signedUrlExpiresAt,
      ipAddress: req.ip || req.connection.remoteAddress || '',
      userAgent: req.get('user-agent') || '',
      drmKey: lesson.drmKey || '',
      drmKeyId: lesson.drmKeyId || ''
    });

    // Create or update video access tracking
    let accessTracking = await VideoAccessTracking.findOne({
      studentId,
      lessonId
    });

    if (accessTracking) {
      accessTracking.userInitiatedAttempts += 1;
      accessTracking.lastAccessAt = new Date();
      accessTracking.sessionId = sessionId;
      accessTracking.ipAddress = req.ip || req.connection.remoteAddress || '';
      accessTracking.userAgent = req.get('user-agent') || '';
      await accessTracking.save();
    } else {
      accessTracking = await VideoAccessTracking.create({
        studentId,
        studentName,
        studentIdNumber,
        courseId: lesson.courseId,
        courseName: course.title,
        lessonId,
        lessonTitle: lesson.title,
        teacherId: course.teacherId,
        sessionId,
        userInitiatedAttempts: 1,
        firstAccessAt: new Date(),
        lastAccessAt: new Date(),
        ipAddress: req.ip || req.connection.remoteAddress || '',
        userAgent: req.get('user-agent') || ''
      });
    }

    res.status(200).json({
      success: true,
      data: {
        sessionId,
        playbackToken,
        signedVideoUrl,
        videoType: lesson.videoType,
        videoThumbnail: lesson.videoThumbnail,
        duration: lesson.duration,
        enableDrm: lesson.enableDrm,
        watermarkEnabled: lesson.watermarkEnabled,
        downloadProtected: lesson.downloadProtected,
        tokenExpiresAt: tokenExpiresAt.toISOString(),
        drmKey: lesson.drmKey || null,
        drmKeyId: lesson.drmKeyId || null
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Refresh video playback token
// @route   POST /api/students/videos/:lessonId/refresh-token
// @access  Private (Student)
export const refreshVideoToken = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { sessionId } = req.body;
    const studentId = req.student._id;

    // Verify existing session
    const existingSession = await VideoSession.findOne({
      sessionId,
      studentId,
      lessonId,
      isActive: true
    });

    if (!existingSession) {
      return res.status(404).json({
        success: false,
        message: 'Session not found or expired'
      });
    }

    // Generate new token
    const newSessionId = generateSessionId();
    const newPlaybackToken = generatePlaybackToken(newSessionId, lessonId, studentId);

    // Get lesson details
    const lesson = await Lesson.findById(lessonId);
    let signedVideoUrl = existingSession.signedVideoUrl;

    if (lesson.videoType === 'signed' || lesson.videoType === 'drm') {
      const url = new URL(lesson.originalVideoUrl || lesson.videoUrl);
      url.searchParams.append('token', newPlaybackToken);
      url.searchParams.append('session', newSessionId);
      signedVideoUrl = url.toString();
    }

    // Update session
    existingSession.sessionId = newSessionId;
    existingSession.playbackToken = newPlaybackToken;
    existingSession.signedVideoUrl = signedVideoUrl;
    existingSession.tokenExpiresAt = new Date(Date.now() + 3600000);
    existingSession.signedUrlExpiresAt = new Date(Date.now() + 7200000);
    existingSession.lastHeartbeatAt = new Date();
    await existingSession.save();

    // Update access tracking - count as technical retry
    const accessTracking = await VideoAccessTracking.findOne({
      studentId,
      lessonId
    });

    if (accessTracking) {
      accessTracking.technicalRetries += 1;
      accessTracking.sessionId = newSessionId;
      await accessTracking.save();
    }

    res.status(200).json({
      success: true,
      data: {
        sessionId: newSessionId,
        playbackToken: newPlaybackToken,
        signedVideoUrl,
        tokenExpiresAt: existingSession.tokenExpiresAt.toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Report video playback error
// @route   POST /api/students/videos/:lessonId/error
// @access  Private (Student)
export const reportVideoError = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { sessionId, error, errorCode, position } = req.body;
    const studentId = req.student._id;

    // Update access tracking
    const accessTracking = await VideoAccessTracking.findOne({
      studentId,
      lessonId
    });

    if (accessTracking) {
      accessTracking.failedPlaybacks += 1;
      accessTracking.lastError = error || 'Unknown error';
      accessTracking.lastErrorAt = new Date();
      if (position !== undefined) {
        accessTracking.lastWatchPosition = position;
      }
      await accessTracking.save();
    }

    // Mark session as inactive if critical error
    if (errorCode === 'AUTH_ERROR' || errorCode === 'DRM_ERROR') {
      await VideoSession.updateOne(
        { sessionId, studentId, lessonId },
        { isActive: false }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Error reported'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update video playback progress
// @route   POST /api/students/videos/:lessonId/progress
// @access  Private (Student)
export const updateVideoProgress = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { sessionId, position, duration, isCompleted } = req.body;
    const studentId = req.student._id;

    // Update video session
    const session = await VideoSession.findOne({
      sessionId,
      studentId,
      lessonId,
      isActive: true
    });

    if (session) {
      session.currentPosition = position || 0;
      session.totalWatched = duration || 0;
      session.lastHeartbeatAt = new Date();
      await session.save();
    }

    // Update access tracking
    const accessTracking = await VideoAccessTracking.findOne({
      studentId,
      lessonId
    });

    if (accessTracking) {
      accessTracking.lastWatchPosition = position || 0;
      accessTracking.totalWatchDuration = duration || 0;
      accessTracking.lastAccessAt = new Date();

      // Calculate completion percentage
      const lesson = await Lesson.findById(lessonId);
      if (lesson && lesson.duration > 0) {
        const videoDurationSeconds = lesson.duration * 60;
        accessTracking.completionPercentage = Math.min(
          100,
          Math.round((position / videoDurationSeconds) * 100)
        );
      }

      if (isCompleted && !accessTracking.isCompleted) {
        accessTracking.isCompleted = true;
        accessTracking.successfulPlaybacks += 1;
      }

      await accessTracking.save();
    }

    res.status(200).json({
      success: true,
      message: 'Progress updated'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    End video session
// @route   POST /api/students/videos/:lessonId/end-session
// @access  Private (Student)
export const endVideoSession = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { sessionId, position, duration } = req.body;
    const studentId = req.student._id;

    // Deactivate session
    await VideoSession.updateOne(
      { sessionId, studentId, lessonId },
      {
        isActive: false,
        currentPosition: position || 0,
        totalWatched: duration || 0
      }
    );

    // Update access tracking
    const accessTracking = await VideoAccessTracking.findOne({
      studentId,
      lessonId
    });

    if (accessTracking) {
      accessTracking.lastWatchPosition = position || 0;
      accessTracking.totalWatchDuration = duration || 0;
      accessTracking.lastAccessAt = new Date();
      accessTracking.successfulPlaybacks += 1;

      const lesson = await Lesson.findById(lessonId);
      if (lesson && lesson.duration > 0) {
        const videoDurationSeconds = lesson.duration * 60;
        accessTracking.completionPercentage = Math.min(
          100,
          Math.round((position / videoDurationSeconds) * 100)
        );
      }

      if (accessTracking.completionPercentage >= 90) {
        accessTracking.isCompleted = true;
      }

      await accessTracking.save();
    }

    res.status(200).json({
      success: true,
      message: 'Session ended'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==================== TEACHER VIDEO MONITORING ====================

// @desc    Get video access tracking for teacher's courses
// @route   GET /api/teacher/videos/tracking
// @access  Private (Teacher)
export const getTeacherVideoTracking = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const { courseId, lessonId, studentName, studentId } = req.query;

    // Build query
    const query = { teacherId };

    if (courseId) query.courseId = courseId;
    if (lessonId) query.lessonId = lessonId;
    if (studentName) query.studentName = { $regex: studentName, $options: 'i' };
    if (studentId) query.studentIdNumber = { $regex: studentId, $options: 'i' };

    const tracking = await VideoAccessTracking.find(query)
      .sort({ lastAccessAt: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: tracking.length,
      data: tracking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get video statistics for teacher
// @route   GET /api/teacher/videos/statistics
// @access  Private (Teacher)
export const getTeacherVideoStatistics = async (req, res) => {
  try {
    const teacherId = req.user._id;

    const stats = await VideoAccessTracking.aggregate([
      { $match: { teacherId } },
      {
        $group: {
          _id: null,
          totalViews: { $sum: '$userInitiatedAttempts' },
          successfulPlaybacks: { $sum: '$successfulPlaybacks' },
          failedPlaybacks: { $sum: '$failedPlaybacks' },
          totalWatchDuration: { $sum: '$totalWatchDuration' },
          uniqueStudents: { $addToSet: '$studentId' },
          uniqueLessons: { $addToSet: '$lessonId' }
        }
      },
      {
        $project: {
          totalViews: 1,
          successfulPlaybacks: 1,
          failedPlaybacks: 1,
          totalWatchDuration: 1,
          uniqueStudents: { $size: '$uniqueStudents' },
          uniqueLessons: { $size: '$uniqueLessons' }
        }
      }
    ]);

    // Get most viewed courses
    const mostViewedCourses = await VideoAccessTracking.aggregate([
      { $match: { teacherId } },
      {
        $group: {
          _id: '$courseId',
          courseName: { $first: '$courseName' },
          views: { $sum: '$userInitiatedAttempts' },
          uniqueStudents: { $addToSet: '$studentId' }
        }
      },
      {
        $project: {
          courseId: '$_id',
          courseName: 1,
          views: 1,
          uniqueStudents: { $size: '$uniqueStudents' }
        }
      },
      { $sort: { views: -1 } },
      { $limit: 10 }
    ]);

    // Get students with repeated failures
    const studentsWithFailures = await VideoAccessTracking.aggregate([
      { $match: { teacherId, failedPlaybacks: { $gt: 0 } } },
      {
        $group: {
          _id: '$studentId',
          studentName: { $first: '$studentName' },
          studentIdNumber: { $first: '$studentIdNumber' },
          totalAttempts: { $sum: '$userInitiatedAttempts' },
          totalFailures: { $sum: '$failedPlaybacks' }
        }
      },
      { $match: { totalFailures: { $gt: 2 } } },
      { $sort: { totalFailures: -1 } },
      { $limit: 20 }
    ]);

    res.status(200).json({
      success: true,
      data: {
        overview: stats[0] || {
          totalViews: 0,
          successfulPlaybacks: 0,
          failedPlaybacks: 0,
          totalWatchDuration: 0,
          uniqueStudents: 0,
          uniqueLessons: 0
        },
        mostViewedCourses,
        studentsWithFailures
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==================== ADMIN VIDEO MONITORING ====================

// @desc    Get overall video statistics for admin
// @route   GET /api/super-admin/videos/statistics
// @access  Private (Admin)
export const getAdminVideoStatistics = async (req, res) => {
  try {
    const stats = await VideoAccessTracking.aggregate([
      {
        $group: {
          _id: null,
          totalViews: { $sum: '$userInitiatedAttempts' },
          successfulPlaybacks: { $sum: '$successfulPlaybacks' },
          failedPlaybacks: { $sum: '$failedPlaybacks' },
          totalWatchDuration: { $sum: '$totalWatchDuration' },
          uniqueStudents: { $addToSet: '$studentId' },
          uniqueLessons: { $addToSet: '$lessonId' },
          uniqueCourses: { $addToSet: '$courseId' }
        }
      },
      {
        $project: {
          totalViews: 1,
          successfulPlaybacks: 1,
          failedPlaybacks: 1,
          totalWatchDuration: 1,
          uniqueStudents: { $size: '$uniqueStudents' },
          uniqueLessons: { $size: '$uniqueLessons' },
          uniqueCourses: { $size: '$uniqueCourses' }
        }
      }
    ]);

    // Get active sessions count
    const activeSessions = await VideoSession.countDocuments({
      isActive: true,
      tokenExpiresAt: { $gt: new Date() }
    });

    // Get most viewed courses
    const mostViewedCourses = await VideoAccessTracking.aggregate([
      {
        $group: {
          _id: '$courseId',
          courseName: { $first: '$courseName' },
          views: { $sum: '$userInitiatedAttempts' },
          uniqueStudents: { $addToSet: '$studentId' }
        }
      },
      {
        $project: {
          courseId: '$_id',
          courseName: 1,
          views: 1,
          uniqueStudents: { $size: '$uniqueStudents' }
        }
      },
      { $sort: { views: -1 } },
      { $limit: 10 }
    ]);

    // Get students with repeated failures
    const studentsWithFailures = await VideoAccessTracking.aggregate([
      { $match: { failedPlaybacks: { $gt: 0 } } },
      {
        $group: {
          _id: '$studentId',
          studentName: { $first: '$studentName' },
          studentIdNumber: { $first: '$studentIdNumber' },
          totalAttempts: { $sum: '$userInitiatedAttempts' },
          totalFailures: { $sum: '$failedPlaybacks' }
        }
      },
      { $match: { totalFailures: { $gt: 2 } } },
      { $sort: { totalFailures: -1 } },
      { $limit: 20 }
    ]);

    // Get recent errors
    const recentErrors = await VideoAccessTracking.find({
      lastError: { $ne: '' }
    })
      .sort({ lastErrorAt: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      data: {
        overview: stats[0] || {
          totalViews: 0,
          successfulPlaybacks: 0,
          failedPlaybacks: 0,
          totalWatchDuration: 0,
          uniqueStudents: 0,
          uniqueLessons: 0,
          uniqueCourses: 0
        },
        activeSessions,
        mostViewedCourses,
        studentsWithFailures,
        recentErrors
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
