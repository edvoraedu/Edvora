import express from 'express';
import Subject from '../models/Subject.js';
import GradeSubject from '../models/GradeSubject.js';
import '../models/Grade.js';
import { protect } from '../middleware/authMiddleware.js';
import { catalogCache } from '../middleware/catalogCache.js';

const router = express.Router();

const normalizeStreams = (streamsInput, legacyStream = '') => {
  const raw = Array.isArray(streamsInput)
    ? streamsInput
    : String(streamsInput || legacyStream || '').split(',');
  return [...new Set(raw.map((s) => String(s || '').trim()).filter(Boolean))];
};

// @desc    Get all subjects
// @route   GET /api/subjects
// @access  Public (for frontend student context)
export const getAllSubjects = async (req, res) => {
  try {
    const query = {};
    if (req.query.grade && String(req.query.grade).trim()) {
      const g = String(req.query.grade).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.grade = { $regex: new RegExp(`^${g}$`, 'i') };
    }
    if (req.query.stream && String(req.query.stream).trim()) {
      const st = String(req.query.stream).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(`(^|,\\s*)${st}(\\s*,|$)`, 'i');
      query.$or = [
        { streams: { $regex: new RegExp(`^${st}$`, 'i') } },
        { stream: { $regex: rx } },
      ];
    }
    const [subjects, catalogItems] = await Promise.all([
      Subject.find(query)
        .populate('conductedBy', 'name email role')
        .sort({ createdAt: -1 })
        .lean(),
      GradeSubject.find({ status: { $ne: 'inactive' } })
        .populate('gradeId', 'name')
        .sort({ name: 1 })
        .lean()
        .catch(() => [])
    ]);

    // Also include GradeSubject catalog items (from Academic Management > Grades & Subjects)
    // that don't yet have a matching Subject allocation, so everything stays linked everywhere.
    const existingKeys = new Set(
      subjects.map((s) => `${String(s.grade || '').trim().toLowerCase()}__${String(s.name || '').trim().toLowerCase()}`)
    );

    const requestedGrade = String(req.query.grade || '').trim().toLowerCase();
    const requestedStream = String(req.query.stream || '').trim().toLowerCase();

    const merged = [...subjects];
    for (const cs of catalogItems) {
      const gradeName = String(cs.gradeId?.name || '').trim();
      const key = `${gradeName.toLowerCase()}__${String(cs.name || '').trim().toLowerCase()}`;
      if (existingKeys.has(key)) continue;
      if (requestedGrade && gradeName.toLowerCase() !== requestedGrade) continue;
      const csStreams = Array.isArray(cs.streams) ? cs.streams.filter(Boolean) : [];
      if (requestedStream) {
        const match = csStreams.some((st) => st.toLowerCase() === requestedStream || st.toLowerCase() === 'common');
        if (!match) continue;
      }
      merged.push({
        _id: cs._id,
        name: cs.name,
        grade: gradeName,
        streams: csStreams,
        stream: csStreams.join(', '),
        medium: 'Sinhala',
        conductedBy: null,
        monthlyFee: cs.monthlyFee || 0,
        price: cs.monthlyFee || 0,
        description: cs.description || '',
        status: cs.status || 'active',
        isCatalogOnly: true,
        gradeSubjectId: cs._id,
        gradeId: cs.gradeId?._id || cs.gradeId || null,
      });
    }

    res.status(200).json({
      success: true,
      count: merged.length,
      data: merged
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
    const { name, conductedBy, grade, stream, streams, medium, monthlyFee, price, image, description, status } = req.body;

    if (!name || !conductedBy) {
      return res.status(400).json({
        success: false,
        message: 'Subject name and teacher are required'
      });
    }

    const cleanGrade = String(grade || '').trim();
    const cleanStreams = cleanGrade === 'A/L' ? normalizeStreams(streams, stream) : [];
    const subject = await Subject.create({
      name: String(name).trim(),
      conductedBy,
      grade: cleanGrade,
      streams: cleanStreams,
      stream: cleanStreams.join(', '),
      medium: String(medium || 'Sinhala').trim(),
      monthlyFee: Number(monthlyFee) || 0,
      price: Number(price !== undefined ? price : monthlyFee) || 0,
      image: image || '',
      description: String(description || '').trim(),
      status: status === 'inactive' ? 'inactive' : 'active'
    });

    const populated = await Subject.findById(subject._id).populate('conductedBy', 'name email role');
    res.status(201).json({
      success: true,
      data: populated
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

    const { name, conductedBy, grade, stream, streams, medium, monthlyFee, price, image, description, status } = req.body;

    if (name !== undefined && String(name).trim()) subject.name = String(name).trim();
    if (conductedBy) subject.conductedBy = conductedBy;
    if (grade !== undefined) subject.grade = String(grade || '').trim();
    if (subject.grade === 'A/L') {
      if (streams !== undefined || stream !== undefined) {
        const cleanStreams = normalizeStreams(streams, stream);
        subject.streams = cleanStreams;
        subject.stream = cleanStreams.join(', ');
      }
    } else {
      subject.streams = [];
      subject.stream = '';
    }
    if (medium !== undefined) subject.medium = String(medium || 'Sinhala').trim();
    if (monthlyFee !== undefined) {
      subject.monthlyFee = Number(monthlyFee) || 0;
      if (price === undefined) subject.price = subject.monthlyFee;
    }
    if (price !== undefined) subject.price = Number(price) || 0;
    if (image !== undefined) subject.image = image;
    if (description !== undefined) subject.description = String(description || '').trim();
    if (status && ['active', 'inactive'].includes(status)) subject.status = status;

    await subject.save();

    const populated = await Subject.findById(subject._id).populate('conductedBy', 'name email role');
    res.status(200).json({
      success: true,
      data: populated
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
router.get('/', catalogCache, getAllSubjects);
router.get('/:id', getSubject);
router.post('/', protect, createSubject);
router.put('/:id', protect, updateSubject);
router.delete('/:id', protect, deleteSubject);

export default router;
