import express from 'express';
import Subject from '../models/Subject.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get all subjects
// @route   GET /api/subjects
// @access  Public (for frontend student context)
export const getAllSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find()
      .populate('conductedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: subjects.length,
      data: subjects
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single subject
// @route   GET /api/subjects/:id
// @access  Public
export const getSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id)
      .populate('conductedBy', 'name email role');

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    res.status(200).json({
      success: true,
      data: subject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new subject
// @route   POST /api/subjects
// @access  Private (Admin only)
export const createSubject = async (req, res) => {
  try {
    const { name, conductedBy, grade, monthlyFee, price, image, description } = req.body;

    if (!name || !conductedBy) {
      return res.status(400).json({
        success: false,
        message: 'Name and teacher are required'
      });
    }

    const subject = await Subject.create({
      name,
      conductedBy,
      grade,
      monthlyFee,
      price,
      image,
      description
    });

    res.status(201).json({
      success: true,
      data: subject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update subject
// @route   PUT /api/subjects/:id
// @access  Private (Admin only)
export const updateSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    const { name, conductedBy, grade, monthlyFee, price, image, description, status } = req.body;

    if (name) subject.name = name;
    if (conductedBy) subject.conductedBy = conductedBy;
    if (grade !== undefined) subject.grade = grade;
    if (monthlyFee !== undefined) subject.monthlyFee = monthlyFee;
    if (price !== undefined) subject.price = price;
    if (image !== undefined) subject.image = image;
    if (description !== undefined) subject.description = description;
    if (status) subject.status = status;

    await subject.save();

    res.status(200).json({
      success: true,
      data: subject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete subject
// @route   DELETE /api/subjects/:id
// @access  Private (Admin only)
export const deleteSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    await subject.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Subject deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Route definitions
router.get('/', getAllSubjects);
router.get('/:id', getSubject);
router.post('/', protect, createSubject);
router.put('/:id', protect, updateSubject);
router.delete('/:id', protect, deleteSubject);

export default router;
