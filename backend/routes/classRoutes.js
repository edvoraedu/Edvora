import express from 'express';
import Class from '../models/Class.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get all classes
// @route   GET /api/classes
// @access  Public (for frontend student context)
export const getAllClasses = async (req, res) => {
  try {
    const { subjectId, teacherId, status } = req.query;
    const query = {};

    if (subjectId) query.subjectId = subjectId;
    if (teacherId) query.teacherId = teacherId;
    if (status) query.status = status;
    query.isDeleted = { $ne: true };

    const classes = await Class.find(query)
      .populate('subjectId', 'name grade')
      .populate('teacherId', 'name email')
      .sort({ date: -1, time: -1 });

    res.status(200).json({
      success: true,
      count: classes.length,
      data: classes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single class
// @route   GET /api/classes/:id
// @access  Public
export const getClass = async (req, res) => {
  try {
    const classData = await Class.findById(req.params.id)
      .populate('subjectId', 'name grade description')
      .populate('teacherId', 'name email phone');

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    res.status(200).json({
      success: true,
      data: classData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new class
// @route   POST /api/classes
// @access  Private (Admin/Teacher)
export const createClass = async (req, res) => {
  try {
    const { subjectId, teacherId, date, time, startTime, endTime, classType, onlineLink, topic, grade } = req.body;

    if (!subjectId || !teacherId || !date || !time) {
      return res.status(400).json({
        success: false,
        message: 'Subject, teacher, date, and time are required'
      });
    }

    const classData = await Class.create({
      subjectId,
      teacherId,
      date,
      time,
      startTime,
      endTime,
      classType: classType || 'Physical',
      onlineLink: onlineLink || '',
      topic: topic || '',
      grade: grade || ''
    });

    res.status(201).json({
      success: true,
      data: classData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update class
// @route   PUT /api/classes/:id
// @access  Private (Admin/Teacher)
export const updateClass = async (req, res) => {
  try {
    const classData = await Class.findById(req.params.id);

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const { date, time, startTime, endTime, classType, onlineLink, topic, grade, status, recording, recording_status } = req.body;

    if (date) classData.date = date;
    if (time) classData.time = time;
    if (startTime !== undefined) classData.startTime = startTime;
    if (endTime !== undefined) classData.endTime = endTime;
    if (classType) classData.classType = classType;
    if (onlineLink !== undefined) classData.onlineLink = onlineLink;
    if (topic !== undefined) classData.topic = topic;
    if (grade !== undefined) classData.grade = grade;
    if (status) classData.status = status;
    if (recording !== undefined) classData.recording = recording;
    if (recording_status) classData.recording_status = recording_status;

    await classData.save();

    res.status(200).json({
      success: true,
      data: classData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete class (soft delete)
// @route   DELETE /api/classes/:id
// @access  Private (Admin/Teacher)
export const deleteClass = async (req, res) => {
  try {
    const classData = await Class.findById(req.params.id);

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    classData.isDeleted = true;
    classData.deletedAt = new Date();
    await classData.save();

    res.status(200).json({
      success: true,
      message: 'Class deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Route definitions
router.get('/', getAllClasses);
router.get('/:id', getClass);
router.post('/', protect, createClass);
router.put('/:id', protect, updateClass);
router.delete('/:id', protect, deleteClass);

export default router;
