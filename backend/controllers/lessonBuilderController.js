import mongoose from 'mongoose';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Student from '../models/Student.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import VideoAccessTracking from '../models/VideoAccessTracking.js';
import VideoAccessGrant from '../models/VideoAccessGrant.js';
import { sanitizeMaterials, notifyCourseStudentsBySms } from '../services/classNotificationService.js';
import { extractYouTubeId, youTubeThumbnailUrl } from '../utils/youtube.js';
import { ensureTeacherCourses } from './academicController.js';

// ============================================================================
// Teacher > Learning Content > Create New Lessons
// Real lesson builder: save as draft or publish, list drafts, set the viewing
// window and view limit per lesson, and give one student special access
// (extra views / extra time). Only the teacher's own courses are reachable.
// ============================================================================

const ALLOWED_ENROLLMENT = ['approved', 'active'];
const isObjectId = (id) => mongoose.Types.ObjectId.isValid(String(id || ''));
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

class InputError extends Error {}

const ownCourse = async (teacherId, courseId) => {
  if (!isObjectId(courseId)) return null;
  return Course.findOne({ _id: courseId, teacherId, status: { $ne: 'archived' } }).select('title grade status');
};

const ownLesson = async (teacherId, lessonId) => {
  if (!isObjectId(lessonId)) return {};
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) return {};
  const course = await ownCourse(teacherId, lesson.courseId);
  return course ? { lesson, course } : {};
};

const parseDate = (v, label) => {
  if (v === null || v === undefined || v === '') return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new InputError(`Invalid ${label}`);
  return d;
};

const applyFields = (lesson, body) => {
  if (body.title !== undefined) {
    const title = String(body.title || '').trim().slice(0, 200);
    if (!title) throw new InputError('Lesson title is required');
    lesson.title = title;
  }
  if (body.description !== undefined) lesson.description = String(body.description || '').slice(0, 5000);
  if (body.topic !== undefined) lesson.topic = String(body.topic || '').trim().slice(0, 120);
  if (body.materials !== undefined) lesson.materials = sanitizeMaterials(body.materials);
  if (body.youtubeUrl !== undefined) {
    const raw = String(body.youtubeUrl || '').trim();
    if (!raw) {
      lesson.videoProvider = 'none';
      lesson.videoType = 'none';
      lesson.videoProviderId = '';
      lesson.originalVideoUrl = '';
    } else {
      const id = extractYouTubeId(raw);
      if (!id) throw new InputError('Please enter a valid YouTube link');
      if (id !== lesson.videoProviderId) lesson.videoDurationSeconds = 0;
      lesson.videoProvider = 'youtube';
      lesson.videoType = 'youtube';
      lesson.videoProviderId = id;
      lesson.originalVideoUrl = `https://www.youtube.com/watch?v=${id}`;
      lesson.videoUrl = '';
    }
  }
  if (body.durationMinutes !== undefined && body.durationMinutes !== '') {
    const mins = Math.max(0, Math.min(24 * 60, Number(body.durationMinutes) || 0));
    lesson.duration = mins;
    if (mins) lesson.videoDurationSeconds = Math.round(mins * 60);
  }
  if (body.accessStartAt !== undefined) lesson.accessStartAt = parseDate(body.accessStartAt, 'start time');
  if (body.accessEndAt !== undefined) lesson.accessEndAt = parseDate(body.accessEndAt, 'end time');
  if (lesson.accessStartAt && lesson.accessEndAt && lesson.accessEndAt <= lesson.accessStartAt) {
    throw new InputError('The end time must be after the start time');
  }
  if (body.maxViewsPerStudent !== undefined && body.maxViewsPerStudent !== '') {
    lesson.maxViewsPerStudent = Math.round(Math.max(0, Math.min(1000, Number(body.maxViewsPerStudent) || 0)));
  }
  if (body.status !== undefined) {
    if (!['draft', 'published'].includes(body.status)) throw new InputError('Invalid status');
    lesson.status = body.status;
  }
  lesson.watermarkEnabled = true;
  lesson.downloadProtected = true;
};

const view = (lesson, course, extra = {}) => ({
  _id: lesson._id,
  order: lesson.order || 0,
  parentLessonId: lesson.parentLessonId || null,
  lessonNumber: lesson.lessonNumber || `Lesson ${String(lesson.order || 1).padStart(2, '0')}`,
  courseId: lesson.courseId,
  courseTitle: course?.title || '',
  title: lesson.title,
  description: lesson.description || '',
  topic: lesson.topic || '',
  materials: Array.isArray(lesson.materials) ? lesson.materials : [],
  status: lesson.status,
  youtubeUrl: lesson.originalVideoUrl || '',
  thumbnail: lesson.videoThumbnail || (lesson.videoProviderId ? youTubeThumbnailUrl(lesson.videoProviderId) : ''),
  durationMinutes: lesson.duration || 0,
  accessStartAt: lesson.accessStartAt || null,
  accessEndAt: lesson.accessEndAt || null,
  maxViewsPerStudent: lesson.maxViewsPerStudent || 0,
  updatedAt: lesson.updatedAt,
  createdAt: lesson.createdAt,
  ...extra
});

const handle = (res, error) => {
  if (error instanceof InputError || error.name === 'ValidationError') return fail(res, 400, error.message);
  console.error('[lesson-builder]', error);
  return fail(res, 500, 'Something went wrong on the server');
};

const touchCourseCount = async (courseId) => {
  await Course.updateOne({ _id: courseId }, { $set: { totalLessons: await Lesson.countDocuments({ courseId }) } });
};

// GET /api/teacher/lesson-builder
export const getLessonBuilder = async (req, res) => {
  try {
    await ensureTeacherCourses(req.user._id);
    const courses = await Course.find({ teacherId: req.user._id, status: { $ne: 'archived' } }).select('title grade status').sort({ title: 1 }).lean();
    const courseMap = new Map(courses.map((c) => [String(c._id), c]));
    const lessons = await Lesson.find({ courseId: { $in: courses.map((c) => c._id) } }).sort({ updatedAt: -1 });
    const ids = lessons.map((l) => l._id);
    const now = new Date();
    const [viewStats, grants] = await Promise.all([
      VideoAccessTracking.aggregate([
        { $match: { lessonId: { $in: ids } } },
        { $group: { _id: '$lessonId', students: { $sum: 1 }, views: { $sum: '$userInitiatedAttempts' } } }
      ]),
      VideoAccessGrant.aggregate([
        { $match: { lessonId: { $in: ids }, revokedAt: null, endsAt: { $gte: now } } },
        { $group: { _id: '$lessonId', count: { $sum: 1 } } }
      ])
    ]);
    const statMap = new Map(viewStats.map((s) => [String(s._id), s]));
    const grantMap = new Map(grants.map((g) => [String(g._id), g.count]));
    res.json({
      success: true,
      data: {
        courses: courses.map((c) => ({ _id: c._id, title: c.title, grade: c.grade || '', status: c.status })),
        lessons: lessons.map((l) => view(l, courseMap.get(String(l.courseId)), {
          totalViews: statMap.get(String(l._id))?.views || 0,
          viewers: statMap.get(String(l._id))?.students || 0,
          activeSpecialAccess: grantMap.get(String(l._id)) || 0
        }))
      }
    });
  } catch (error) {
    handle(res, error);
  }
};

// POST /api/teacher/lesson-builder
export const createBuilderLesson = async (req, res) => {
  try {
    const body = req.body || {};
    const course = await ownCourse(req.user._id, body.courseId);
    if (!course) return fail(res, 403, 'Select one of your own courses');
    let parent = null;
    if (body.parentLessonId) {
      parent = await Lesson.findOne({ _id: body.parentLessonId, courseId: course._id }).select('_id order lessonNumber');
      if (!parent) return fail(res, 400, 'Selected parent lesson was not found in this course');
    }
    const orderQuery = parent
      ? { courseId: course._id, parentLessonId: parent._id }
      : { courseId: course._id, $or: [{ parentLessonId: null }, { parentLessonId: { $exists: false } }] };
    const last = await Lesson.findOne(orderQuery).sort({ order: -1 }).select('order');
    const nextOrder = last ? (last.order || 0) + 1 : 1;
    const lessonNumber = parent
      ? `Lesson ${parent.order || 1}.${nextOrder}`
      : `Lesson ${String(nextOrder).padStart(2, '0')}`;
    const lesson = new Lesson({
      courseId: course._id,
      title: 'Untitled',
      order: nextOrder,
      parentLessonId: parent ? parent._id : null,
      lessonNumber,
      status: 'draft'
    });
    applyFields(lesson, { ...body, title: body.title ?? '' });
    await lesson.save();
    await touchCourseCount(course._id);
    let sms = null;
    if (lesson.status === 'published') {
      const topicPart = lesson.topic ? `${lesson.topic} - ` : '';
      const smsMsg = `Edvora New Lesson: ${topicPart}${lesson.title} (${course.title}) is now available in your Student Portal.`;
      sms = await notifyCourseStudentsBySms(course._id, smsMsg);
    }
    res.status(201).json({
      success: true,
      message: lesson.status === 'published' ? 'Lesson published' : 'Draft saved',
      data: view(lesson, course),
      sms
    });
  } catch (error) {
    handle(res, error);
  }
};

// PUT /api/teacher/lesson-builder/:id
export const updateBuilderLesson = async (req, res) => {
  try {
    const { lesson, course: oldCourse } = await ownLesson(req.user._id, req.params.id);
    if (!lesson) return fail(res, 404, 'Lesson not found');
    const body = req.body || {};
    let course = oldCourse;
    if (body.courseId && String(body.courseId) !== String(lesson.courseId)) {
      course = await ownCourse(req.user._id, body.courseId);
      if (!course) return fail(res, 403, 'Select one of your own courses');
      lesson.courseId = course._id;
    }
    const wasPublished = lesson.status === 'published';
    applyFields(lesson, body);
    await lesson.save();
    if (course !== oldCourse) await Promise.all([touchCourseCount(oldCourse._id), touchCourseCount(course._id)]);
    if (body.title !== undefined) {
      await VideoAccessTracking.updateMany({ lessonId: lesson._id }, { $set: { lessonTitle: lesson.title } });
    }
    let sms = null;
    if (!wasPublished && lesson.status === 'published') {
      const topicPart = lesson.topic ? `${lesson.topic} - ` : '';
      const smsMsg = `Edvora New Lesson: ${topicPart}${lesson.title} (${course.title}) is now available in your Student Portal.`;
      sms = await notifyCourseStudentsBySms(course._id, smsMsg);
    }
    res.json({
      success: true,
      message: lesson.status === 'published' ? 'Lesson saved and published' : 'Draft saved',
      data: view(lesson, course),
      sms
    });
  } catch (error) {
    handle(res, error);
  }
};

// DELETE /api/teacher/lesson-builder/:id  (drafts only; published lessons are unpublished first)
export const deleteBuilderLesson = async (req, res) => {
  try {
    const { lesson, course } = await ownLesson(req.user._id, req.params.id);
    if (!lesson) return fail(res, 404, 'Lesson not found');
    if (lesson.status !== 'draft') return fail(res, 409, 'Move the lesson back to draft before deleting it');
    const watched = await VideoAccessTracking.countDocuments({ lessonId: lesson._id });
    if (watched > 0) return fail(res, 409, 'Students have already watched this lesson, so it is kept as a draft');
    await Lesson.deleteOne({ _id: lesson._id });
    await VideoAccessGrant.updateMany({ lessonId: lesson._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    await touchCourseCount(course._id);
    res.json({ success: true, message: 'Draft deleted' });
  } catch (error) {
    handle(res, error);
  }
};

// GET /api/teacher/lesson-builder/:id/students?search=
// Students enrolled in the lesson's course, with their views and any special access
export const getLessonStudents = async (req, res) => {
  try {
    const { lesson, course } = await ownLesson(req.user._id, req.params.id);
    if (!lesson) return fail(res, 404, 'Lesson not found');
    const enrollments = await CourseEnrollment.find({ courseId: lesson.courseId, status: { $in: ALLOWED_ENROLLMENT } }).select('studentId').lean();
    const enrolledIds = enrollments.map((e) => e.studentId);

    // Also include students who selected this course's subject via My Subjects / Courses / Registration
    const orClauses = [{ _id: { $in: enrolledIds } }];
    if (course?.subjectId) {
      orClauses.push({ subjects: course.subjectId });
      orClauses.push({ 'enrolledSubjects.subjectId': course.subjectId });
    }
    const cleanTitle = String(course?.title || '').trim();
    const subDoc = course?.subjectId
      ? await (await import('../models/Subject.js')).default.findById(course.subjectId).select('name').lean().catch(() => null)
      : null;
    const subName = String(subDoc?.name || '').trim() || cleanTitle.replace(/^(grade\s*\d+|o\/l|a\/l)\s+/i, '').trim();
    if (subName) {
      const rx = new RegExp(`(^|,\\s*)${escapeRegex(subName)}(\\s*,|$)`, 'i');
      orClauses.push({ subject: rx });
      orClauses.push({ 'enrolledSubjects.subjectName': new RegExp(`^${escapeRegex(subName)}$`, 'i') });
    }

    const term = String(req.query.search || '').trim();
    const studentFilter = { $and: [{ $or: orClauses }] };
    if (term) {
      const rx = new RegExp(escapeRegex(term), 'i');
      studentFilter.$and.push({ $or: [{ name: rx }, { studentId: rx }, { mobile: rx }] });
    }
    const students = await Student.find(studentFilter).select('name studentId mobile').sort({ name: 1 }).limit(200).lean();
    const sIds = students.map((s) => s._id);
    const now = new Date();
    const [tracks, grants] = await Promise.all([
      VideoAccessTracking.find({ lessonId: lesson._id, studentId: { $in: sIds } }).select('studentId userInitiatedAttempts completionPercentage lastAccessedAt updatedAt').lean(),
      VideoAccessGrant.find({ lessonId: lesson._id, studentId: { $in: sIds }, revokedAt: null, endsAt: { $gte: now } }).sort({ endsAt: -1 }).lean()
    ]);
    const trackMap = new Map(tracks.map((t) => [String(t.studentId), t]));
    const grantMap = new Map();
    grants.forEach((g) => { if (!grantMap.has(String(g.studentId))) grantMap.set(String(g.studentId), g); });
    const max = lesson.maxViewsPerStudent || 0;
    res.json({
      success: true,
      data: students.map((s) => {
        const t = trackMap.get(String(s._id));
        const g = grantMap.get(String(s._id));
        const used = t?.userInitiatedAttempts || 0;
        return {
          _id: s._id,
          name: s.name,
          studentId: s.studentId,
          mobile: s.mobile || '',
          viewsUsed: used,
          viewsLeft: max > 0 ? Math.max(0, max - used) : null,
          completion: t?.completionPercentage || 0,
          lastWatchedAt: t?.lastAccessedAt || t?.updatedAt || null,
          specialAccess: g ? { _id: g._id, startsAt: g.startsAt, endsAt: g.endsAt, extraViews: g.extraViews, reason: g.reason } : null
        };
      })
    });
  } catch (error) {
    handle(res, error);
  }
};

// GET /api/teacher/lesson-builder/:id/grants
export const getLessonGrants = async (req, res) => {
  try {
    const { lesson } = await ownLesson(req.user._id, req.params.id);
    if (!lesson) return fail(res, 404, 'Lesson not found');
    const grants = await VideoAccessGrant.find({ lessonId: lesson._id }).populate('studentId', 'name studentId').sort({ createdAt: -1 }).limit(200).lean();
    const now = new Date();
    res.json({
      success: true,
      data: grants.map((g) => ({
        _id: g._id,
        student: g.studentId ? { _id: g.studentId._id, name: g.studentId.name, studentId: g.studentId.studentId } : null,
        startsAt: g.startsAt,
        endsAt: g.endsAt,
        extraViews: g.extraViews,
        reason: g.reason,
        grantedByName: g.grantedByName,
        createdAt: g.createdAt,
        state: g.revokedAt ? 'revoked' : (new Date(g.endsAt) < now ? 'expired' : (new Date(g.startsAt) > now ? 'scheduled' : 'active'))
      }))
    });
  } catch (error) {
    handle(res, error);
  }
};

// POST /api/teacher/lesson-builder/:id/grants  { studentId, startsAt?, endsAt, extraViews?, reason? }
export const createLessonGrant = async (req, res) => {
  try {
    const { lesson } = await ownLesson(req.user._id, req.params.id);
    if (!lesson) return fail(res, 404, 'Lesson not found');
    const { studentId, startsAt, endsAt, extraViews, reason } = req.body || {};
    if (!isObjectId(studentId)) return fail(res, 400, 'Select a student');
    const start = startsAt ? new Date(startsAt) : new Date();
    const end = new Date(endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return fail(res, 400, 'Choose until when the student can watch');
    if (end <= start) return fail(res, 400, 'The end time must be after the start time');
    if (end - start > 366 * 24 * 3600 * 1000) return fail(res, 400, 'Special access can be at most one year');
    const enrolled = await CourseEnrollment.findOne({ studentId, courseId: lesson.courseId, status: { $in: ALLOWED_ENROLLMENT } }).select('_id');
    if (!enrolled) return fail(res, 400, 'This student is not enrolled in this course');
    const student = await Student.findById(studentId).select('name studentId').lean();
    if (!student) return fail(res, 404, 'Student not found');
    const grant = await VideoAccessGrant.create({
      studentId,
      lessonId: lesson._id,
      courseId: lesson.courseId,
      startsAt: start,
      endsAt: end,
      extraViews: Math.max(0, Math.min(100, parseInt(extraViews, 10) || 0)),
      reason: String(reason || '').trim().slice(0, 500),
      grantedBy: req.user._id,
      grantedByName: `${req.user.name || 'Teacher'} (Teacher)`
    });
    res.status(201).json({ success: true, message: `Special access given to ${student.name}`, data: grant });
  } catch (error) {
    handle(res, error);
  }
};

// DELETE /api/teacher/lesson-builder/grants/:grantId
export const revokeLessonGrant = async (req, res) => {
  try {
    if (!isObjectId(req.params.grantId)) return fail(res, 400, 'Invalid request');
    const grant = await VideoAccessGrant.findById(req.params.grantId);
    if (!grant) return fail(res, 404, 'Not found');
    const course = await ownCourse(req.user._id, grant.courseId);
    if (!course) return fail(res, 403, 'You can only change access to your own lessons');
    if (!grant.revokedAt) {
      grant.revokedAt = new Date();
      await grant.save();
    }
    res.json({ success: true, message: 'Special access removed' });
  } catch (error) {
    handle(res, error);
  }
};
