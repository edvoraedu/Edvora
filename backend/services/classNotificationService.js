import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import Lesson from '../models/Lesson.js';
import LiveClass from '../models/LiveClass.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import { sendSMS, isSmsConfigured } from './smsService.js';

const ALLOWED_ENROLLMENT = ['approved', 'active', 'Approved', 'Active'];
const escapeRegex = (s) => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Clean & sanitize an uploaded materials array coming from client requests.
 */
export const sanitizeMaterials = (raw) => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((m) => ({
      name: String(m?.name || 'Material').trim().slice(0, 180),
      url: String(m?.url || '').trim().slice(0, 1000),
      mimetype: String(m?.mimetype || '').trim().slice(0, 120),
      size: Math.max(0, Number(m?.size) || 0),
      uploadedAt: m?.uploadedAt ? new Date(m.uploadedAt) : new Date(),
    }))
    .filter((m) => m.url && (m.url.startsWith('/') || /^https?:\/\//i.test(m.url)));
};

/**
 * Returns deduplicated, sorted Main Topics created ONLY by the given teacher
 * across their Video Lessons and Live Classes.
 */
export const getTeacherMainTopicsList = async (teacherId) => {
  const courses = await Course.find({ teacherId }).select('_id').lean();
  const courseIds = courses.map((c) => c._id);
  const [lessonTopics, liveTopics] = await Promise.all([
    courseIds.length ? Lesson.distinct('topic', { courseId: { $in: courseIds }, topic: { $nin: ['', null] } }) : [],
    LiveClass.distinct('topic', { teacherId, topic: { $nin: ['', null] } }),
  ]);
  const map = new Map();
  [...lessonTopics, ...liveTopics].forEach((t) => {
    const clean = String(t || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!map.has(key)) map.set(key, clean);
  });
  return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
};

/**
 * Find all students enrolled in a course (via CourseEnrollment OR matching Subject selection)
 * and send them an SMS notification. Safe/non-throwing — never blocks the teacher's action.
 */
export const notifyCourseStudentsBySms = async (courseId, message) => {
  if (!courseId || !message) return { targeted: 0, sent: 0, failed: 0, configured: isSmsConfigured() };
  try {
    const course = await Course.findById(courseId).select('title subjectId').lean();
    if (!course) return { targeted: 0, sent: 0, failed: 0, configured: isSmsConfigured() };

    const enrollments = await CourseEnrollment.find({
      courseId: course._id,
      status: { $in: ALLOWED_ENROLLMENT },
    }).select('studentId').lean();

    const orClauses = [{ _id: { $in: enrollments.map((e) => e.studentId) } }];
    if (course.subjectId) {
      orClauses.push({ subjects: course.subjectId });
      orClauses.push({ 'enrolledSubjects.subjectId': course.subjectId });
    }
    const subDoc = course.subjectId
      ? await Subject.findById(course.subjectId).select('name').lean().catch(() => null)
      : null;
    const subName = String(subDoc?.name || '').trim()
      || String(course.title || '').replace(/^(grade\s*\d+|o\/l|a\/l)\s+/i, '').trim();
    if (subName) {
      orClauses.push({ subject: new RegExp(`(^|,\\s*)${escapeRegex(subName)}(\\s*,|$)`, 'i') });
      orClauses.push({ 'enrolledSubjects.subjectName': new RegExp(`^${escapeRegex(subName)}$`, 'i') });
    }

    const students = await Student.find({ $or: orClauses })
      .select('mobile whatsappNumber name')
      .lean();

    const phones = [...new Set(
      students
        .map((s) => String(s.mobile || s.whatsappNumber || '').trim())
        .filter((p) => p.replace(/\D/g, '').length >= 9)
    )];

    if (!isSmsConfigured() || phones.length === 0) {
      return { targeted: phones.length, sent: 0, failed: 0, configured: isSmsConfigured() };
    }

    let sent = 0;
    let failed = 0;
    // Send sequentially in background-safe manner (capped to avoid runaway loops)
    for (const phone of phones.slice(0, 200)) {
      try {
        const res = await sendSMS(phone, message);
        if (res?.success) sent += 1;
        else failed += 1;
      } catch {
        failed += 1;
      }
    }
    console.log(`[SMS Notify] course="${course.title}" targeted=${phones.length} sent=${sent} failed=${failed}`);
    return { targeted: phones.length, sent, failed, configured: true };
  } catch (err) {
    console.error('[SMS Notify] error:', err.message);
    return { targeted: 0, sent: 0, failed: 0, configured: isSmsConfigured(), error: err.message };
  }
};
