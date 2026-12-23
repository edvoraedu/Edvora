import Payment from '../models/Payment.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import { readSlip, saveSlip } from '../services/imageStorageService.js';
import {
  currentBillingMonth,
  monthNameFromKey,
  getStudentPaymentAccess,
} from '../services/paymentAccessService.js';

// ==================== STUDENT: MY PAYMENTS & SLIP UPLOAD ====================

// @desc    Get student's registration fee status, monthly subject fees cycle, and slip history
// @route   GET /api/students/payments/my-status
// @access  Private (Student)
export const getMyPaymentStatus = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    const status = await getStudentPaymentAccess(student);
    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Student uploads a payment slip (image or PDF) for Registration Fee or Monthly Subject Fee
// @route   POST /api/students/payments/upload-slip
// @access  Private (Student)
export const uploadStudentPaymentSlip = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach your payment slip (Image or PDF).'
      });
    }

    const student = await Student.findById(req.student._id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    if (student.studentMode === 'physical') {
      return res.status(400).json({
        success: false,
        message: 'Physical students\' admission and class fees are managed offline at the institute, not through the online portal.'
      });
    }

    const {
      paymentType = 'Monthly Fee',
      amount,
      subjectId = '',
      subjectName = '',
      billingMonth = '',
      notes = '',
      reference = ''
    } = req.body || {};

    const allowedType = paymentType === 'Registration Fee' ? 'Registration Fee' : 'Monthly Fee';
    if (allowedType === 'Registration Fee' && (await getStudentPaymentAccess(student)).registrationFree) {
      return res.status(400).json({ success: false, message: 'Your registration is free, so there is no registration fee to pay.' });
    }
    const numericAmount = Number(amount) || 0;
    if (numericAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Please enter a valid payment amount.' });
    }

    const finalBillingMonth = allowedType === 'Monthly Fee'
      ? (/^\d{4}-\d{2}$/.test(String(billingMonth).trim()) ? String(billingMonth).trim() : currentBillingMonth())
      : currentBillingMonth();

    let resolvedSubjectIds = [];
    let resolvedSubjectName = String(subjectName || '').trim();
    if (allowedType === 'Monthly Fee') {
      if (subjectId && /^[a-f\d]{24}$/i.test(String(subjectId))) {
        const subDoc = await Subject.findById(subjectId).select('name');
        if (subDoc) {
          resolvedSubjectIds = [subDoc._id];
          if (!resolvedSubjectName) resolvedSubjectName = subDoc.name;
        }
      }
      if (!resolvedSubjectName) {
        return res.status(400).json({
          success: false,
          message: 'Please select which subject this monthly payment is for.'
        });
      }
    }

    const slipUrl = await saveSlip(req.file);
    const receiptNumber = `SLIP-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;

    const payment = await Payment.create({
      studentId: student._id,
      studentIdNumber: student.studentId,
      subjects: resolvedSubjectIds,
      subjectName: resolvedSubjectName,
      billingMonth: finalBillingMonth,
      month: monthNameFromKey(finalBillingMonth),
      totalAmount: numericAmount,
      admissionFee: allowedType === 'Registration Fee' ? numericAmount : 0,
      monthlyFee: allowedType === 'Monthly Fee' ? numericAmount : 0,
      paymentType: allowedType,
      purpose: allowedType === 'Registration Fee'
        ? 'One-Time Registration Fee'
        : `Monthly Fee - ${resolvedSubjectName} (${finalBillingMonth})`,
      receiptNumber,
      paymentStatus: 'Pending',
      approvalStatus: 'Pending',
      paymentMethod: 'Bank Transfer',
      paymentDate: new Date(),
      slipUrl,
      slipOriginalName: req.file.originalname || '',
      cardType: student.cardType || 'Full Card',
      notes: [reference ? `Ref: ${reference}` : '', notes].filter(Boolean).join(' • '),
    });

    res.status(201).json({
      success: true,
      message: 'Payment slip uploaded! Waiting for Super Admin approval.',
      data: payment,
    });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
};

const sendSlip = async (res, query) => {
  try {
    const payment = await Payment.findOne(query).select('slipUrl').lean();
    if (!payment?.slipUrl) {
      return res.status(404).json({ success: false, message: 'Payment slip not found' });
    }
    const { buffer, contentType } = await readSlip(payment.slipUrl);
    res.set({ 'Content-Type': contentType, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    res.send(buffer);
  } catch (error) {
    if (!error.status) console.error('Slip view error:', error.message);
    res.status(error.status || 500).json({ success: false, message: error.status ? error.message : 'The slip could not be opened.' });
  }
};

// @desc    Student opens one of their own slips
// @route   GET /api/students/payments/:id/slip
// @access  Private (Student)
export const viewMyPaymentSlip = (req, res) => sendSlip(res, { _id: req.params.id, studentId: req.student._id });

// @desc    Admin or site operator opens a slip
// @route   GET /api/students/finance/slips/:id/file
// @access  Private (Admin)
export const viewPaymentSlipAdmin = (req, res) => {
  if (req.userType !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  return sendSlip(res, { _id: req.params.id });
};

// ==================== SUPER ADMIN: PAYMENT SLIP APPROVAL QUEUE ====================

// @desc    List student-uploaded payment slips for Super Admin approval
// @route   GET /api/students/finance/slips?status=Pending|Approved|Rejected|All
// @access  Private (Admin)
export const listPaymentSlipsAdmin = async (req, res) => {
  try {
    const status = String(req.query.status || 'Pending').trim();
    const query = { slipUrl: { $nin: ['', null] } };
    if (status && status.toLowerCase() !== 'all') {
      query.approvalStatus = status;
    }

    const [slips, pendingCount, approvedCount, rejectedCount] = await Promise.all([
      Payment.find(query)
        .populate('studentId', 'name studentId grade stream email mobile whatsappNumber')
        .sort({ createdAt: -1 })
        .lean(),
      Payment.countDocuments({ slipUrl: { $nin: ['', null] }, approvalStatus: 'Pending' }),
      Payment.countDocuments({ slipUrl: { $nin: ['', null] }, approvalStatus: 'Approved' }),
      Payment.countDocuments({ slipUrl: { $nin: ['', null] }, approvalStatus: 'Rejected' }),
    ]);

    res.status(200).json({
      success: true,
      counts: { Pending: pendingCount, Approved: approvedCount, Rejected: rejectedCount },
      data: slips,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve a student-uploaded payment slip (unlocks LMS or monthly subject videos)
// @route   PUT /api/students/finance/slips/:id/approve
// @access  Private (Admin)
export const approvePaymentSlipAdmin = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment slip not found' });
    }

    payment.approvalStatus = 'Approved';
    payment.paymentStatus = 'Paid';
    payment.rejectionReason = '';
    payment.approvedBy = req.user?._id || null;
    payment.approvedAt = new Date();
    await payment.save();

    if (payment.paymentType === 'Registration Fee' || payment.paymentType === 'Admission Fee') {
      await Student.updateOne({ _id: payment.studentId }, { $set: { paymentStatus: 'Paid' } });
    }

    res.status(200).json({
      success: true,
      message: payment.paymentType === 'Registration Fee'
        ? 'Registration fee approved! Student now has full LMS access.'
        : `Monthly fee approved for ${payment.subjectName || 'subject'} (${payment.billingMonth}). Videos are now unlocked.`,
      data: payment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reject a student-uploaded payment slip
// @route   PUT /api/students/finance/slips/:id/reject
// @access  Private (Admin)
export const rejectPaymentSlipAdmin = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment slip not found' });
    }

    const reason = String(req.body?.reason || '').trim().slice(0, 400) || 'Invalid or unclear payment slip.';
    payment.approvalStatus = 'Rejected';
    payment.paymentStatus = 'Unpaid';
    payment.rejectionReason = reason;
    payment.approvedBy = req.user?._id || null;
    payment.approvedAt = new Date();
    await payment.save();

    res.status(200).json({
      success: true,
      message: 'Payment slip rejected.',
      data: payment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
