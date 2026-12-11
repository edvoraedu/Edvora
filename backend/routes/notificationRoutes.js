import express from 'express';
import Notification from '../models/Notification.js';
import Student from '../models/Student.js';
import { protect, protectStudent } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get all notifications (public for grade/classType filtering)
// @route   GET /api/notifications
// @access  Public (with optional auth for student-specific)
export const getAllNotifications = async (req, res) => {
  try {
    const { targetAudience, targetGrade, targetSubject, limit = 20 } = req.query;
    const query = {};

    if (targetAudience) query.targetAudience = targetAudience;
    if (targetGrade) query.targetGrade = targetGrade;
    if (targetSubject) query.targetSubject = targetSubject;

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get notifications for logged-in student
// @route   GET /api/notifications/my
// @access  Private (Student)
export const getMyNotifications = async (req, res) => {
  try {
    const studentId = req.student._id;

    const notifications = await Notification.find({
      $or: [
        { recipient: studentId },
        { targetAudience: 'all' },
        { targetAudience: 'student' }
      ]
    })
    .sort({ createdAt: -1 })
    .limit(50);

    // Mark notifications as read for this student
    await Notification.updateMany(
      { recipient: studentId, readBy: { $ne: studentId } },
      { $push: { readBy: studentId } }
    );

    res.status(200).json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single notification
// @route   GET /api/notifications/:id
// @access  Public
export const getNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id)
      .populate('recipient', 'name studentId email');

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.status(200).json({
      success: true,
      data: notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new notification
// @route   POST /api/notifications
// @access  Private (Admin/Teacher)
export const createNotification = async (req, res) => {
  try {
    const { recipient, targetAudience, targetGrade, targetSubject, targetSubjectId, title, message, type, relatedId, relatedModel } = req.body;

    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Title and message are required'
      });
    }

    const notification = await Notification.create({
      recipient: recipient || null,
      targetAudience: targetAudience || 'student',
      targetGrade: targetGrade || '',
      targetSubject: targetSubject || '',
      targetSubjectId: targetSubjectId || null,
      title,
      message,
      type: type || 'system',
      relatedId: relatedId || null,
      relatedModel: relatedModel || null
    });

    res.status(201).json({
      success: true,
      data: notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update notification
// @route   PUT /api/notifications/:id
// @access  Private (Admin/Teacher)
export const updateNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    const { title, message, type, relatedId, relatedModel } = req.body;

    if (title) notification.title = title;
    if (message) notification.message = message;
    if (type) notification.type = type;
    if (relatedId) notification.relatedId = relatedId;
    if (relatedModel) notification.relatedModel = relatedModel;

    await notification.save();

    res.status(200).json({
      success: true,
      data: notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private (Admin/Teacher)
export const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    await notification.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private (Student)
export const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    const studentId = req.student._id;

    if (!notification.readBy.includes(studentId)) {
      notification.readBy.push(studentId);
      await notification.save();
    }

    res.status(200).json({
      success: true,
      data: notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Route definitions
router.get('/', getAllNotifications);
router.get('/my', protectStudent, getMyNotifications);
router.get('/:id', getNotification);
router.post('/', protect, createNotification);
router.put('/:id', protect, updateNotification);
router.delete('/:id', protect, deleteNotification);
router.put('/:id/read', protectStudent, markAsRead);

export default router;
