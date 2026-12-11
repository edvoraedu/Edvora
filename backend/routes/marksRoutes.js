import express from 'express';
import Marks from '../models/Marks.js';
import Student from '../models/Student.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get marks by student identifier
// @route   GET /api/marks/student/:identifier
// @access  Public (with optional auth)
export const getMarksByStudent = async (req, res) => {
  try {
    const { identifier } = req.params;

    // Find student by studentId, email, or _id
    const student = await Student.findOne({
      $or: [
        { studentId: identifier },
        { email: identifier.toLowerCase() },
        { _id: identifier }
      ]
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const marks = await Marks.find({ studentId: student._id })
      .populate('studentId', 'name studentId email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: marks.length,
      data: marks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get marks by class/subject
// @route   GET /api/marks/class/:classId
// @access  Private (Admin/Teacher)
export const getMarksByClass = async (req, res) => {
  try {
    const { classId } = req.params;
    const { examType } = req.query;

    const query = { classId };
    if (examType) query.examType = examType;

    const marks = await Marks.find(query)
      .populate('studentId', 'name studentId email grade')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: marks.length,
      data: marks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new marks record
// @route   POST /api/marks
// @access  Private (Admin/Teacher)
export const createMarks = async (req, res) => {
  try {
    const { studentId, classId, examType, subjects, examDate, examName } = req.body;

    if (!studentId || !classId || !examType) {
      return res.status(400).json({
        success: false,
        message: 'Student, class, and exam type are required'
      });
    }

    const marks = await Marks.create({
      studentId,
      classId,
      examType,
      subjects: subjects || [],
      examDate: examDate || new Date(),
      examName: examName || examType
    });

    res.status(201).json({
      success: true,
      data: marks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update marks
// @route   PUT /api/marks/:id
// @access  Private (Admin/Teacher)
export const updateMarks = async (req, res) => {
  try {
    const marks = await Marks.findById(req.params.id);

    if (!marks) {
      return res.status(404).json({
        success: false,
        message: 'Marks record not found'
      });
    }

    const { subjects, examType, examDate, examName } = req.body;

    if (subjects) marks.subjects = subjects;
    if (examType) marks.examType = examType;
    if (examDate) marks.examDate = examDate;
    if (examName) marks.examName = examName;

    await marks.save();

    res.status(200).json({
      success: true,
      data: marks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete marks
// @route   DELETE /api/marks/:id
// @access  Private (Admin/Teacher)
export const deleteMarks = async (req, res) => {
  try {
    const marks = await Marks.findById(req.params.id);

    if (!marks) {
      return res.status(404).json({
        success: false,
        message: 'Marks record not found'
      });
    }

    await marks.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Marks deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Route definitions
router.get('/student/:identifier', getMarksByStudent);
router.get('/class/:classId', protect, getMarksByClass);
router.post('/', protect, createMarks);
router.put('/:id', protect, updateMarks);
router.delete('/:id', protect, deleteMarks);

export default router;
