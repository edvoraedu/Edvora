import crypto from 'crypto';
import mongoose from 'mongoose';
import LiveClass from '../models/LiveClass.js';
import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import { sanitizeMaterials, notifyCourseStudentsBySms } from '../services/classNotificationService.js';

// ============================================================================
// Live (Zoom) classes
//
// Teachers save the Zoom link once. Students never receive it in any list or
// API response: they press "Join" in the LMS, get a single-use ticket that
// lives for 60 seconds, and the server redirects that ticket to Zoom.
// Honest limit: once Zoom opens, the meeting id is visible inside the Zoom
// app/page itself. Hiding that fully needs the Zoom Meeting SDK (embedded
// client), which needs Zoom SDK credentials.
// ============================================================================

const ALLOWED_ENROLLMENT = ['approved', 'active'];
const TICKET_TTL_MS = 60 * 1000;
const tickets = new Map(); // ticket -> { liveClassId, studentId, expiresAt }

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(String(id || ''));
const fail = (res, status, message, code) => res.status(status).json({ success: false, message, code });

const cleanupTickets = () => {
  const now = Date.now();
  for (const [k, v] of tickets) if (v.expiresAt < now) tickets.delete(k);
};

const isZoomUrl = (u) => {
  try {
    const url = new URL(u);
    return url.protocol === 'https:' && /(^|\.)zoom\.(us|com)$/i.test(url.hostname);
  } catch {
    return false;
  }
};

const joinWindow = (lc) => {
  const start = new Date(lc.startAt).getTime();
  const opens = start - (lc.joinOpensMinutesBefore ?? 15) * 60000;
  const ends = start + (lc.durationMinutes || 60) * 60000;
  return { opens, ends };
};

const liveState = (lc, now = Date.now()) => {
  if (lc.status === 'cancelled') return 'cancelled';
  const { opens, ends } = joinWindow(lc);
  if (now < opens) return 'upcoming';
  if (now <= ends) return 'live';
  return 'ended';
};

const applyFields = (lc, body, { creating = false } = {}) => {
  const { title, description, topic, startAt, durationMinutes, joinOpensMinutesBefore, zoomJoinUrl, zoomMeetingId, zoomPasscode, status } = body || {};
  if (title !== undefined || creating) {
    if (!String(title || '').trim()) throw Object.assign(new Error('Title is required'), { status: 400 });
    lc.title = String(title).trim().slice(0, 200);
  }
  if (description !== undefined) lc.description = String(description || '').slice(0, 2000);
  if (topic !== undefined) lc.topic = String(topic || '').trim().slice(0, 120);
  if (body?.materials !== undefined) lc.materials = sanitizeMaterials(body.materials);
  if (startAt !== undefined || creating) {
    const d = new Date(startAt);
    if (Number.isNaN(d.getTime())) throw Object.assign(new Error('Valid start date and time is required'), { status: 400 });
    lc.startAt = d;
  }
  if (durationMinutes !== undefined && durationMinutes !== '') lc.durationMinutes = Math.min(600, Math.max(5, Number(durationMinutes) || 60));
  if (joinOpensMinutesBefore !== undefined && joinOpensMinutesBefore !== '') lc.joinOpensMinutesBefore = Math.min(120, Math.max(0, Number(joinOpensMinutesBefore) || 0));
  if (zoomJoinUrl !== undefined || creating) {
    const url = String(zoomJoinUrl || '').trim();
    if (!isZoomUrl(url)) throw Object.assign(new Error('Please enter a valid Zoom meeting link (https://...zoom.us/j/...)'), { status: 400 });
    lc.zoomJoinUrl = url;
  }
  if (zoomMeetingId !== undefined) lc.zoomMeetingId = String(zoomMeetingId || '').trim().slice(0, 40);
  if (zoomPasscode !== undefined) lc.zoomPasscode = String(zoomPasscode || '').trim().slice(0, 40);
  if (status !== undefined && ['scheduled', 'cancelled', 'completed'].includes(status)) lc.status = status;
};

const teacherView = (lc, courseTitle) => ({
  _id: lc._id,
  courseId: lc.courseId,
  courseTitle: courseTitle || '',
  title: lc.title,
  description: lc.description,
  topic: lc.topic,
  materials: Array.isArray(lc.materials) ? lc.materials : [],
  startAt: lc.startAt,
  durationMinutes: lc.durationMinutes,
  joinOpensMinutesBefore: lc.joinOpensMinutesBefore,
  zoomJoinUrl: lc.zoomJoinUrl,
  zoomMeetingId: lc.zoomMeetingId,
  zoomPasscode: lc.zoomPasscode,
  status: lc.status,
  state: liveState(lc),
  joinCount: lc.joinCount || 0,
  uniqueStudents: (lc.joinedStudents || []).length
});

// ==================== TEACHER ====================

// @route GET /api/teacher/live-classes
export const getTeacherLiveClasses = async (req, res) => {
  try {
    const courses = await Course.find({ teacherId: req.user._id }).select('title');
    const titles = new Map(courses.map((c) => [String(c._id), c.title]));
    const list = await LiveClass.find({ teacherId: req.user._id })
      .select('+zoomJoinUrl +zoomMeetingId +zoomPasscode')
      .sort({ startAt: -1 }).limit(300);
    res.json({ success: true, data: list.map((l) => teacherView(l, titles.get(String(l.courseId)))) });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route POST /api/teacher/live-classes
export const createLiveClass = async (req, res) => {
  try {
    const { courseId } = req.body || {};
    if (!isObjectId(courseId)) return fail(res, 400, 'Select a course');
    const course = await Course.findOne({ _id: courseId, teacherId: req.user._id }).select('title');
    if (!course) return fail(res, 403, 'You can only schedule live classes for your own courses');
    const lc = new LiveClass({ teacherId: req.user._id, courseId: course._id });
    applyFields(lc, req.body, { creating: true });
    await lc.save();
    const when = new Date(lc.startAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Colombo' });
    const topicPart = lc.topic ? `${lc.topic} - ` : '';
    const smsMsg = `Edvora Live Class: ${topicPart}${lc.title} (${course.title}) on ${when}. Join inside your Student Portal.`;
    const sms = await notifyCourseStudentsBySms(course._id, smsMsg);
    res.status(201).json({ success: true, data: teacherView(lc, course.title), sms });
  } catch (error) {
    fail(res, error.status || 500, error.message);
  }
};

// @route PUT /api/teacher/live-classes/:id
export const updateLiveClass = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid live class');
    const lc = await LiveClass.findOne({ _id: req.params.id, teacherId: req.user._id })
      .select('+zoomJoinUrl +zoomMeetingId +zoomPasscode');
    if (!lc) return fail(res, 404, 'Live class not found');
    if (req.body?.zoomJoinUrl === '') delete req.body.zoomJoinUrl;
    applyFields(lc, req.body);
    await lc.save();
    const course = await Course.findById(lc.courseId).select('title');
    res.json({ success: true, data: teacherView(lc, course?.title) });
  } catch (error) {
    fail(res, error.status || 500, error.message);
  }
};

// @route DELETE /api/teacher/live-classes/:id
export const deleteLiveClass = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid live class');
    const r = await LiveClass.deleteOne({ _id: req.params.id, teacherId: req.user._id });
    if (!r.deletedCount) return fail(res, 404, 'Live class not found');
    res.json({ success: true });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ==================== STUDENT ====================

const studentCourseIds = async (studentId) => {
  const enrollments = await CourseEnrollment.find({ studentId, status: { $in: ALLOWED_ENROLLMENT } }).select('courseId').lean();
  const idSet = new Set(enrollments.map((e) => String(e.courseId)));

  // Also include published courses matching student's selected subjects
  const student = await Student.findById(studentId).select('subjects enrolledSubjects subject').lean();
  if (student) {
    const subIds = Array.isArray(student.subjects) ? student.subjects : [];
    const subNames = [
      ...(student.enrolledSubjects || []).map((es) => es?.subjectName),
      ...String(student.subject || '').split(','),
    ].map((x) => String(x || '').trim()).filter(Boolean);
    const or = [];
    if (subIds.length) or.push({ subjectId: { $in: subIds } });
    if (subNames.length) {
      const matchedSubs = await Subject.find({
        name: { $in: subNames.map((n) => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')) }
      }).select('_id').lean();
      if (matchedSubs.length) or.push({ subjectId: { $in: matchedSubs.map((s) => s._id) } });
      // Whole words only, so a short name like "IT" does not match "Literature"
      subNames.forEach((n) => or.push({ title: new RegExp(`(^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i') }));
    }
    if (or.length) {
      const extraCourses = await Course.find({ $or: or, status: { $ne: 'archived' } }).select('_id').lean();
      extraCourses.forEach((c) => idSet.add(String(c._id)));
    }
  }
  return Array.from(idSet);
};

// @route GET /api/students/live-classes
// Upcoming, live and last 14 days' classes of the student's teachers. No links.
export const getStudentLiveClasses = async (req, res) => {
  try {
    const courseIds = await studentCourseIds(req.student._id);
    const since = new Date(Date.now() - 14 * 24 * 3600 * 1000);
    const list = await LiveClass.find({ courseId: { $in: courseIds }, startAt: { $gte: since } })
      .populate({ path: 'courseId', select: 'title subjectId', populate: { path: 'subjectId', select: 'name' } })
      .populate('teacherId', 'name nameSinhala profileImage')
      .sort({ startAt: 1 });
    res.json({
      success: true,
      data: list.map((l) => ({
        _id: l._id,
        title: l.title,
        description: l.description,
        topic: l.topic,
        materials: Array.isArray(l.materials) ? l.materials : [],
        courseTitle: l.courseId?.title || '',
        subject: l.courseId?.subjectId?.name || '',
        teacher: l.teacherId ? { name: l.teacherId.name, nameSinhala: l.teacherId.nameSinhala || '', profileImage: l.teacherId.profileImage || '' } : null,
        startAt: l.startAt,
        durationMinutes: l.durationMinutes,
        joinOpensAt: new Date(joinWindow(l).opens),
        state: liveState(l)
      }))
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route POST /api/students/live-classes/:id/join
// Returns a single-use ticket; the browser then opens /api/live/go/:ticket
export const joinLiveClass = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid live class');
    const lc = await LiveClass.findById(req.params.id);
    if (!lc) return fail(res, 404, 'Live class not found');

    const enrolled = await CourseEnrollment.findOne({
      studentId: req.student._id, courseId: lc.courseId, status: { $in: ALLOWED_ENROLLMENT }
    }).select('_id');
    if (!enrolled) return fail(res, 403, 'ඔබ මෙම පන්තියට ලියාපදිංචි වී නැත.', 'NOT_ENROLLED');

    const state = liveState(lc);
    if (state === 'upcoming') return fail(res, 409, 'This class has not started yet.', 'NOT_STARTED');
    if (state === 'ended') return fail(res, 409, 'This class has ended.', 'ENDED');
    if (state === 'cancelled') return fail(res, 409, 'This class has been cancelled.', 'CANCELLED');

    cleanupTickets();
    const ticket = crypto.randomBytes(24).toString('hex');
    tickets.set(ticket, { liveClassId: String(lc._id), studentId: String(req.student._id), expiresAt: Date.now() + TICKET_TTL_MS });

    const now = new Date();
    const updated = await LiveClass.updateOne(
      { _id: lc._id, 'joinedStudents.studentId': req.student._id },
      { $inc: { joinCount: 1, 'joinedStudents.$.joins': 1 }, $set: { 'joinedStudents.$.lastJoinedAt': now } }
    );
    if (!updated.modifiedCount) {
      await LiveClass.updateOne(
        { _id: lc._id },
        { $inc: { joinCount: 1 }, $push: { joinedStudents: { studentId: req.student._id, firstJoinedAt: now, lastJoinedAt: now, joins: 1 } } }
      );
    }

    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: { ticket, path: `/api/live/go/${ticket}` } });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route GET /api/live/go/:ticket   (opened by the browser, no auth header)
export const redirectLiveTicket = async (req, res) => {
  try {
    const t = tickets.get(String(req.params.ticket || ''));
    tickets.delete(String(req.params.ticket || ''));
    if (!t || t.expiresAt < Date.now()) {
      return res.status(410).send('<!doctype html><meta charset="utf-8"><title>Edvora</title><p style="font-family:sans-serif">මෙම සබැඳිය කල් ඉකුත් වී ඇත. කරුණාකර LMS එකෙන් නැවත "Join" ඔබන්න.</p>');
    }
    const lc = await LiveClass.findById(t.liveClassId).select('+zoomJoinUrl');
    if (!lc || !lc.zoomJoinUrl) return res.status(404).send('Not found');
    res.set('Cache-Control', 'no-store');
    res.set('Referrer-Policy', 'no-referrer');
    res.redirect(302, lc.zoomJoinUrl);
  } catch (error) {
    res.status(500).send('Error');
  }
};
