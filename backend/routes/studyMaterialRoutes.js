import express from 'express';
import StudyMaterial from '../models/StudyMaterial.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get all study materials
// @route   GET /api/study-materials
// @access  Public
export const getAllStudyMaterials = async (req, res) => {
  try {
    const { subject, grade, materialType, status } = req.query;
    const query = {};

    if (subject) query.subject = subject;
    if (grade) query.grade = grade;
    if (materialType) query.materialType = materialType;
    if (status) query.status = status;
    else query.status = 'Published';

    const materials = await StudyMaterial.find(query)
      .populate('subjectId', 'name grade')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: materials.length,
      data: materials
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single study material
// @route   GET /api/study-materials/:id
// @access  Public
export const getStudyMaterial = async (req, res) => {
  try {
    const material = await StudyMaterial.findById(req.params.id)
      .populate('subjectId', 'name grade');

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Study material not found'
      });
    }

    // Increment download count
    material.downloadCount = (material.downloadCount || 0) + 1;
    await material.save();

    res.status(200).json({
      success: true,
      data: material
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new study material
// @route   POST /api/study-materials
// @access  Private (Admin/Teacher)
export const createStudyMaterial = async (req, res) => {
  try {
    const { title, subject, subjectId, teacherName, materialType, grade, lessonTopic, description, fileUrl, fileName, fileSize, fileType, status } = req.body;

    if (!title || !subject) {
      return res.status(400).json({
        success: false,
        message: 'Title and subject are required'
      });
    }

    const material = await StudyMaterial.create({
      title,
      subject,
      subjectId,
      teacherName: teacherName || 'Teacher',
      materialType: materialType || 'Tute',
      grade: grade || 'All',
      lessonTopic: lessonTopic || '',
      description: description || '',
      fileUrl: fileUrl || '',
      fileName: fileName || '',
      fileSize: fileSize || '1.2 MB',
      fileType: fileType || 'pdf',
      status: status || 'Published',
      uploadedBy: req.user?.name || 'Admin'
    });

    res.status(201).json({
      success: true,
      data: material
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update study material
// @route   PUT /api/study-materials/:id
// @access  Private (Admin/Teacher)
export const updateStudyMaterial = async (req, res) => {
  try {
    const material = await StudyMaterial.findById(req.params.id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Study material not found'
      });
    }

    const { title, subject, subjectId, teacherName, materialType, grade, lessonTopic, description, fileUrl, fileName, fileSize, fileType, status } = req.body;

    if (title) material.title = title;
    if (subject) material.subject = subject;
    if (subjectId) material.subjectId = subjectId;
    if (teacherName) material.teacherName = teacherName;
    if (materialType) material.materialType = materialType;
    if (grade !== undefined) material.grade = grade;
    if (lessonTopic !== undefined) material.lessonTopic = lessonTopic;
    if (description !== undefined) material.description = description;
    if (fileUrl !== undefined) material.fileUrl = fileUrl;
    if (fileName !== undefined) material.fileName = fileName;
    if (fileSize !== undefined) material.fileSize = fileSize;
    if (fileType !== undefined) material.fileType = fileType;
    if (status) material.status = status;

    await material.save();

    res.status(200).json({
      success: true,
      data: material
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete study material
// @route   DELETE /api/study-materials/:id
// @access  Private (Admin/Teacher)
export const deleteStudyMaterial = async (req, res) => {
  try {
    const material = await StudyMaterial.findById(req.params.id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Study material not found'
      });
    }

    await material.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Study material deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Route definitions
router.get('/', getAllStudyMaterials);
router.get('/:id', getStudyMaterial);
router.post('/', protect, createStudyMaterial);
router.put('/:id', protect, updateStudyMaterial);
router.delete('/:id', protect, deleteStudyMaterial);

export default router;
