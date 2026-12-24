import { parseClassMaterials } from '../utils/classMaterials.js';
import mongoose from 'mongoose';
import Admin from '../models/Admin.js';
import Employee from '../models/Employee.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import Class from '../models/Class.js';
import Payment from '../models/Payment.js';
import Expense from '../models/Expense.js';
import ExtraIncome from '../models/ExtraIncome.js';
import LeaveRequest from '../models/LeaveRequest.js';
import Advance from '../models/Advance.js';
import Settings from '../models/Settings.js';
import { deleteImage, saveImage } from '../services/imageStorageService.js';
import AuditLog from '../models/AuditLog.js';
import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import crypto from 'crypto';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const logAudit = async (req, { action, category = 'admin', targetType = '', targetId = '', details = '' }) => {
  try {
    await AuditLog.create({
      action,
      category,
      actorId: req.user?._id || null,
      actorName: req.user?.name || 'Super Admin',
      actorRole: req.user?.role || 'super_admin',
      targetType,
      targetId: targetId ? String(targetId) : '',
      details
    });
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
};

export const getSuperAdminOverview = async (req, res) => {
  try {
    const [
      payments,
      extraIncomes,
      expenses,
      students,
      employees,
      subjects,
      classes,
      admins,
      pendingLeaves,
      pendingExpenses,
      pendingAdvances,
      rawPendingEnrollments,
      recentAudits,
      settingsDoc
    ] = await Promise.all([
      Payment.find().lean(),
      ExtraIncome.find().lean(),
      Expense.find().lean(),
      Student.find().select('name studentId email mobile whatsappNumber grade school promoCode cardType paymentStatus registrationStatus totalPrice subjects idCardTotalPaid createdAt').lean(),
      Employee.find().select('name role status salary email').lean(),
      Subject.find().populate('conductedBy', 'name email').lean(),
      Class.find({ isDeleted: { $ne: true } }).populate('subjectId', 'name').populate('teacherId', 'name').lean(),
      Admin.find().sort({ createdAt: -1 }).lean(),
      LeaveRequest.find({ status: 'Pending' }).sort({ createdAt: -1 }).lean(),
      Expense.find({ paymentStatus: 'Pending' }).sort({ createdAt: -1 }).lean(),
      Advance.find({ status: 'Pending' }).populate('employeeId', 'name role').sort({ createdAt: -1 }).lean(),
      CourseEnrollment.find({ status: { $regex: /^pending$/i } })
        .populate('studentId', 'name studentId email mobile whatsappNumber grade registrationStatus')
        .populate('courseId', 'title grade')
        .sort({ createdAt: -1 })
        .lean(),
      AuditLog.find().sort({ createdAt: -1 }).limit(30).lean(),
      Settings.findOne().lean()
    ]);

    const classPaymentsTotal = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const extraIncomeTotal = extraIncomes.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const idCardFeesTotal = students.reduce((sum, s) => sum + Number(s.idCardTotalPaid || 0), 0);
    const totalRevenue = classPaymentsTotal + extraIncomeTotal + idCardFeesTotal;
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.price || 0), 0);
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? Number(((netProfit / totalRevenue) * 100).toFixed(1)) : 0;

    const unpaidStudents = students.filter((s) => s.paymentStatus === 'Pending');
    const unpaidAmount = unpaidStudents.reduce((sum, s) => sum + Number(s.totalPrice || 0), 0);

    const now = new Date();
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const mIdx = d.getMonth();
      const mName = MONTHS[mIdx];

      const revFromPayments = payments
        .filter((p) => {
          const pd = p.paymentDate ? new Date(p.paymentDate) : new Date(p.createdAt);
          return !isNaN(pd.getTime()) && pd.getFullYear() === y && pd.getMonth() === mIdx;
        })
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);

      const revFromExtra = extraIncomes
        .filter((e) => {
          const ed = e.date ? new Date(e.date) : new Date(e.createdAt);
          return !isNaN(ed.getTime()) && ed.getFullYear() === y && ed.getMonth() === mIdx;
        })
        .reduce((sum, e) => sum + Number(e.amount || 0), 0);

      const expMonth = expenses
        .filter((e) => {
          if (e.year && e.month) {
            return String(e.year) === String(y) && (e.month === mName || String(e.month) === String(mIdx + 1));
          }
          const ed = e.paymentDate ? new Date(e.paymentDate) : new Date(e.createdAt);
          return !isNaN(ed.getTime()) && ed.getFullYear() === y && ed.getMonth() === mIdx;
        })
        .reduce((sum, e) => sum + Number(e.price || 0), 0);

      monthlyTrend.push({
        label: `${SHORT_MONTHS[mIdx]} ${String(y).slice(-2)}`,
        revenue: revFromPayments + revFromExtra,
        expenses: expMonth
      });
    }

    const revenueBreakdown = [
      { label: 'Class & Tuition Fees', amount: classPaymentsTotal, color: '#6D28D9' },
      { label: 'Extra Income & Admission', amount: extraIncomeTotal, color: '#6366F1' },
      { label: 'Student ID Card Fees', amount: idCardFeesTotal, color: '#A78BFA' }
    ];

    const teacherStatsMap = new Map();
    employees
      .filter((e) => /teacher|lecturer|tutor/i.test(e.role || '') || subjects.some((s) => String(s.conductedBy?._id) === String(e._id)))
      .forEach((t) => {
        teacherStatsMap.set(String(t._id), {
          id: String(t._id),
          name: t.name,
          role: t.role || 'Teacher',
          status: t.status || 'active',
          subjects: [],
          classCount: 0,
          studentCount: 0,
          estimatedRevenue: 0
        });
      });

    subjects.forEach((subj) => {
      const tid = subj.conductedBy?._id ? String(subj.conductedBy._id) : null;
      if (!tid) return;
      if (!teacherStatsMap.has(tid)) {
        teacherStatsMap.set(tid, {
          id: tid,
          name: subj.conductedBy.name || 'Teacher',
          role: 'Teacher',
          status: 'active',
          subjects: [],
          classCount: 0,
          studentCount: 0,
          estimatedRevenue: 0
        });
      }
      const entry = teacherStatsMap.get(tid);
      entry.subjects.push(subj.name);

      const enrolledCount = students.filter(
        (st) => Array.isArray(st.subjects) && st.subjects.some((sid) => String(sid) === String(subj._id))
      ).length;
      entry.studentCount += enrolledCount;
      entry.estimatedRevenue += enrolledCount * Number(subj.monthlyFee || subj.price || 0);
    });

    classes.forEach((cls) => {
      const tid = cls.teacherId?._id ? String(cls.teacherId._id) : null;
      if (tid && teacherStatsMap.has(tid)) {
        teacherStatsMap.get(tid).classCount += 1;
      }
    });

    const teacherPerformance = Array.from(teacherStatsMap.values())
      .sort((a, b) => b.estimatedRevenue - a.estimatedRevenue || b.studentCount - a.studentCount)
      .slice(0, 10);

    const topSubjects = subjects
      .map((subj) => {
        const count = students.filter(
          (st) => Array.isArray(st.subjects) && st.subjects.some((sid) => String(sid) === String(subj._id))
        ).length;
        const fee = Number(subj.monthlyFee || subj.price || 0);
        return {
          id: String(subj._id),
          name: subj.name,
          grade: subj.grade || 'All Grades',
          teacherName: subj.conductedBy?.name || 'Unassigned',
          enrollments: count,
          revenue: count * fee
        };
      })
      .sort((a, b) => b.enrollments - a.enrollments || b.revenue - a.revenue)
      .slice(0, 6);

    const gradeCounts = {};
    students.forEach((s) => {
      const g = s.grade || 'Unassigned';
      gradeCounts[g] = (gradeCounts[g] || 0) + 1;
    });
    const gradeDistribution = Object.entries(gradeCounts)
      .map(([grade, count]) => ({ grade, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const specialCardStudents = students
      .filter((s) => s.cardType === 'Free Card' || s.cardType === 'Half Card')
      .slice(0, 20);

    const pendingStudents = students
      .filter((s) => s.registrationStatus === 'Pending')
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    const pendingEnrollments = (rawPendingEnrollments || []).filter((e) => e.studentId && e.courseId);

    res.status(200).json({
      success: true,
      data: {
        kpis: {
          totalRevenue,
          totalExpenses,
          netProfit,
          profitMargin,
          totalStudents: students.length,
          activeStudents: students.filter((s) => s.registrationStatus === 'Active').length,
          pendingStudentsCount: pendingStudents.length,
          pendingEnrollmentsCount: pendingEnrollments.length,
          unpaidStudentsCount: unpaidStudents.length,
          unpaidAmount,
          totalEmployees: employees.length,
          activeSubjects: subjects.filter((s) => s.status !== 'inactive').length,
          totalClasses: classes.length,
          totalAdmins: admins.length,
          pendingApprovalsCount:
            pendingStudents.length + pendingLeaves.length + pendingExpenses.length + pendingAdvances.length
        },
        monthlyTrend,
        revenueBreakdown,
        teacherPerformance,
        topSubjects,
        gradeDistribution,
        approvals: {
          students: pendingStudents,
          enrollments: pendingEnrollments,
          leaves: pendingLeaves,
          expenses: pendingExpenses,
          advances: pendingAdvances,
          specialCards: specialCardStudents
        },
        admins,
        auditLogs: recentAudits,
        settings: settingsDoc || { instituteName: 'EDUPRIME', instituteLogo: '', landingPageConfig: {}, themeConfig: {} }
      }
    });
  } catch (error) {
    console.error('Error in getSuperAdminOverview:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to load Super Admin overview'
    });
  }
};

export const createAdminAccount = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await Admin.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An admin with this email already exists.' });
    }

    const admin = await Admin.create({
      name: name.trim(),
      email: cleanEmail,
      password,
      role: ['super_admin', 'site_operator', 'admin'].includes(role) ? role : 'admin',
      phone: phone?.trim() || ''
    });

    await logAudit(req, {
      action: `Created ${admin.role} account`,
      category: 'admin',
      targetType: 'Admin',
      targetId: admin._id,
      details: `${admin.name} (${admin.email})`
    });

    res.status(201).json({ success: true, message: 'Admin account created.', data: admin });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAdminAccount = async (req, res) => {
  try {
    const { name, role, status, phone, password } = req.body;
    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found.' });
    }

    if (name?.trim()) admin.name = name.trim();
    if (role && ['admin', 'super_admin', 'site_operator'].includes(role)) admin.role = role;
    if (status && ['active', 'inactive'].includes(status)) admin.status = status;
    if (phone !== undefined) admin.phone = phone.trim();
    if (password && password.length >= 6) {
      admin.password = password; // hashed by the Admin pre-save hook
    }

    await admin.save();

    await logAudit(req, {
      action: 'Updated admin account',
      category: 'admin',
      targetType: 'Admin',
      targetId: admin._id,
      details: `${admin.name} • role: ${admin.role}, status: ${admin.status}`
    });

    res.status(200).json({ success: true, message: 'Admin account updated.', data: admin });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAdminAccount = async (req, res) => {
  try {
    if (String(req.user?._id) === String(req.params.id)) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own active account.' });
    }

    const admin = await Admin.findByIdAndDelete(req.params.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found.' });
    }

    await logAudit(req, {
      action: 'Deleted admin account',
      category: 'security',
      targetType: 'Admin',
      targetId: admin._id,
      details: `${admin.name} (${admin.email})`
    });

    res.status(200).json({ success: true, message: 'Admin account deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const actionLeaveApproval = async (req, res) => {
  try {
    const { decision, comments } = req.body;
    if (!['Approved', 'Rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Invalid decision. Use Approved or Rejected.' });
    }

    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    leave.status = decision;
    leave.actionedBy = {
      name: req.user?.name || 'Super Admin',
      userId: req.user?._id || null,
      date: new Date(),
      comments: comments || ''
    };
    await leave.save();

    await logAudit(req, {
      action: `${decision} leave request`,
      category: 'approval',
      targetType: 'LeaveRequest',
      targetId: leave._id,
      details: `${leave.userName} (${leave.leaveType}, ${leave.totalDays} day(s))`
    });

    res.status(200).json({ success: true, message: `Leave request ${decision.toLowerCase()}.`, data: leave });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const actionExpenseApproval = async (req, res) => {
  try {
    const { decision } = req.body;
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found.' });
    }

    if (decision === 'Approved') {
      expense.paymentStatus = 'Paid';
      await expense.save();
    } else if (decision === 'Rejected') {
      await Expense.findByIdAndDelete(req.params.id);
    } else {
      return res.status(400).json({ success: false, message: 'Invalid decision.' });
    }

    await logAudit(req, {
      action: `${decision} expense`,
      category: 'finance',
      targetType: 'Expense',
      targetId: expense._id,
      details: `${expense.type} — LKR ${Number(expense.price || 0).toLocaleString()}`
    });

    res.status(200).json({ success: true, message: `Expense ${decision.toLowerCase()}.` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const actionAdvanceApproval = async (req, res) => {
  try {
    const { decision } = req.body;
    if (!['Approved', 'Rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Invalid decision.' });
    }

    const advance = await Advance.findById(req.params.id).populate('employeeId', 'name');
    if (!advance) {
      return res.status(404).json({ success: false, message: 'Advance request not found.' });
    }

    advance.status = decision;
    await advance.save();

    await logAudit(req, {
      action: `${decision} salary advance`,
      category: 'finance',
      targetType: 'Advance',
      targetId: advance._id,
      details: `${advance.employeeId?.name || 'Employee'} — LKR ${Number(advance.amount || 0).toLocaleString()}`
    });

    res.status(200).json({ success: true, message: `Salary advance ${decision.toLowerCase()}.`, data: advance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateInstitutePolicies = async (req, res) => {
  try {
    const { instituteName, contactEmail, contactPhone, address, admissionFee, idCardFee, deliveryFee, latePaymentNote, registrationFeeEnabled } = req.body;
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }

    if (instituteName?.trim()) settings.instituteName = instituteName.trim();
    settings.landingPageConfig = {
      ...(settings.landingPageConfig || {}),
      contactEmail: contactEmail ?? settings.landingPageConfig?.contactEmail ?? '',
      contactPhone: contactPhone ?? settings.landingPageConfig?.contactPhone ?? '',
      address: address ?? settings.landingPageConfig?.address ?? ''
    };
    settings.themeConfig = {
      ...(settings.themeConfig || {}),
      admissionFee: Number(admissionFee ?? settings.themeConfig?.admissionFee ?? 0),
      idCardFee: Number(idCardFee ?? settings.themeConfig?.idCardFee ?? 500),
      deliveryFee: Number(deliveryFee ?? settings.themeConfig?.deliveryFee ?? 150),
      latePaymentNote: latePaymentNote ?? settings.themeConfig?.latePaymentNote ?? '',
      registrationFeeEnabled: typeof registrationFeeEnabled === 'boolean'
        ? registrationFeeEnabled
        : settings.themeConfig?.registrationFeeEnabled !== false
    };

    await settings.save();

    await logAudit(req, {
      action: 'Updated institute policies & settings',
      category: 'settings',
      targetType: 'Settings',
      targetId: settings._id,
      details: `Institute: ${settings.instituteName}${typeof registrationFeeEnabled === 'boolean' ? `, registration fee ${registrationFeeEnabled ? 'on' : 'off'}` : ''}`
    });

    res.status(200).json({ success: true, message: 'Institute settings updated.', data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const changeInstituteLogo = async (req, res, getLogo) => {
  try {
    const logo = await getLogo();
    const settings = (await Settings.findOne()) || new Settings();
    const oldLogo = settings.instituteLogo;
    settings.instituteLogo = logo;
    await settings.save();
    await deleteImage(oldLogo);
    await logAudit(req, {
      action: logo ? 'Changed institute logo' : 'Removed institute logo',
      category: 'settings',
      targetType: 'Settings',
      targetId: settings._id
    });
    res.status(200).json({ success: true, message: 'Logo updated.', data: { instituteLogo: logo } });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
};

// @desc    Upload the logo shown on every page and as the browser tab icon
// @route   POST /api/super-admin/settings/logo
// @access  Private (Full admin)
export const uploadInstituteLogo = (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'Please select a logo image' });
  return changeInstituteLogo(req, res, () => saveImage(req.file));
};

// @desc    Go back to the default logo
// @route   DELETE /api/super-admin/settings/logo
// @access  Private (Full admin)
export const removeInstituteLogo = (req, res) => changeInstituteLogo(req, res, async () => '');

// ==================== ENROLLMENT MANAGEMENT ====================

// @desc    Get all pending enrollments
// @route   GET /api/super-admin/enrollments/pending
// @access  Private (Admin)
export const getPendingEnrollments = async (req, res) => {
  try {
    const { status } = req.query;
    // Status is stored lowercase ('pending') by the CourseEnrollment schema, but match
    // case-insensitively so records written as 'Pending'/'PENDING' by older code still show.
    const wanted = String(status || 'pending').trim();
    const escaped = wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const query = { status: { $regex: new RegExp(`^${escaped}$`, 'i') } };

    const enrollments = await CourseEnrollment.find(query)
      .populate('studentId', 'name firstName lastName studentId email grade mobile whatsappNumber registrationStatus studentMode')
      .populate({
        path: 'courseId',
        select: 'title grade subjectId',
        populate: { path: 'subjectId', select: 'name' }
      })
      .sort({ createdAt: -1 });

    // Skip orphan records whose student or course was deleted (they can't be approved)
    const valid = enrollments.filter((e) => e.studentId && e.courseId);

    console.log('[ENROLL-DEBUG] admin pending-enrollment query executed:',
      JSON.stringify({ status: wanted }), 'collection =', CourseEnrollment.collection.collectionName,
      '| matched =', enrollments.length, '| returned =', valid.length,
      '| orphaned =', enrollments.length - valid.length);

    res.status(200).json({
      success: true,
      count: valid.length,
      data: valid
    });
  } catch (error) {
    console.error('[ENROLL-DEBUG] admin pending-enrollment query FAILED:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve enrollment
// @route   PUT /api/super-admin/enrollments/:id/approve
// @access  Private (Admin)
export const approveEnrollment = async (req, res) => {
  try {
    const body = req.body || {};
    const overrideStudentId = typeof body.studentId === 'string' ? body.studentId : '';
    const overridePassword = typeof body.password === 'string' ? body.password : '';

    const enrollment = await CourseEnrollment.findById(req.params.id)
      .populate('studentId', 'name studentId email grade mobile registrationStatus isRegistered password')
      .populate('courseId', 'title grade');

    if (!enrollment) {
      return res.status(404).json({ success: false, message: 'Enrollment not found' });
    }

    if (String(enrollment.status || '').toLowerCase() !== 'pending') {
      return res.status(400).json({ success: false, message: 'Enrollment is not in pending status' });
    }

    if (!enrollment.studentId || !enrollment.courseId) {
      return res.status(404).json({ success: false, message: 'The student or course for this enrollment no longer exists' });
    }

    // Without the password here, an existing student would be given a new one and lose their login
    const student = await Student.findById(enrollment.studentId._id).select('+password');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Generate or use provided Student ID
    let finalStudentId = student.studentId;
    if (overrideStudentId && overrideStudentId.trim()) {
      // Check if the provided student ID is unique
      const existingStudent = await Student.findOne({ studentId: overrideStudentId.trim() });
      if (existingStudent && String(existingStudent._id) !== String(student._id)) {
        return res.status(400).json({ success: false, message: 'Student ID already in use' });
      }
      finalStudentId = overrideStudentId.trim();
    }

    // Generate or use provided password
    let generatedPassword = null;
    if (overridePassword && overridePassword.trim()) {
      student.password = overridePassword.trim();
      generatedPassword = overridePassword.trim();
    } else if (!student.password) {
      // Generate a secure random password if none exists
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
      generatedPassword = Array.from(crypto.randomBytes(12), (byte) => chars[byte % chars.length]).join('');
      student.password = generatedPassword;
    } else {
      // Password already exists, will return it in response for admin to copy
      generatedPassword = 'TEMP-PASSWORD-SET-DURING-REGISTRATION';
    }

    // Update student
    student.studentId = finalStudentId;
    student.registrationStatus = 'Active';
    student.isRegistered = true;
    await student.save();

    // Update enrollment
    enrollment.status = 'approved';
    enrollment.approvedBy = req.user._id;
    enrollment.approvedAt = new Date();
    await enrollment.save();
    console.log('[ENROLL-DEBUG] enrollment approved', String(enrollment._id));

    // Add student to course
    const course = await Course.findById(enrollment.courseId._id);
    if (course && !course.enrolledStudents.includes(enrollment.studentId._id)) {
      course.enrolledStudents.push(enrollment.studentId._id);
      await course.save();
    }

    await logAudit(req, {
      action: 'Approved course enrollment',
      category: 'approval',
      targetType: 'CourseEnrollment',
      targetId: enrollment._id,
      details: `${enrollment.studentId.name} (${finalStudentId}) enrolled in ${enrollment.courseId.title}`
    });

    // Return credentials for display
    res.status(200).json({
      success: true,
      message: 'Enrollment approved successfully',
      data: {
        enrollment,
        credentials: {
          studentId: finalStudentId,
          password: generatedPassword,
          studentName: student.name,
          courseName: enrollment.courseId.title,
          loginUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/student/login`
        }
      }
    });
  } catch (error) {
    console.error('Error approving enrollment:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Classes a Site Operator can add students to (names only, no teacher data)
// @route   GET /api/super-admin/operator/classes
// @access  Private (Admin, Site Operator)
export const listClassesForEnrollment = async (req, res) => {
  try {
    const courses = await Course.find({ status: { $ne: 'archived' } })
      .select('title grade stream streams medium classType status subjectId teacherId batchYear enrolledStudents enrollmentLimit')
      .populate('subjectId', 'name')
      .populate('teacherId', 'name')
      .sort({ grade: 1, title: 1 });

    res.status(200).json({
      success: true,
      data: courses.map((c) => ({
        _id: c._id,
        title: c.title,
        grade: c.grade,
        stream: c.stream || '',
        streams: c.streams || [],
        medium: c.medium || '',
        classType: c.classType || '',
        status: c.status,
        subject: c.subjectId?.name || '',
        teacher: c.teacherId?.name || '',
        batchYear: c.batchYear || '',
        enrolledCount: (c.enrolledStudents || []).length,
        enrollmentLimit: c.enrollmentLimit || null
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add a student to a class directly (approved enrollment)
// @route   POST /api/super-admin/enrollments/manual
// @access  Private (Admin, Site Operator)
export const addStudentToClass = async (req, res) => {
  try {
    const { studentId, courseId } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(studentId) || !mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Pick a student and a class' });
    }

    const [student, course] = await Promise.all([
      Student.findById(studentId),
      Course.findById(courseId)
    ]);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    if (!course) return res.status(404).json({ success: false, message: 'Class not found' });

    const alreadyIn = course.enrolledStudents.some((id) => String(id) === String(student._id));
    if (!alreadyIn && course.enrollmentLimit && course.enrolledStudents.length >= course.enrollmentLimit) {
      return res.status(400).json({ success: false, message: 'This class is full' });
    }

    let enrollment = await CourseEnrollment.findOne({ studentId: student._id, courseId: course._id });
    const activeStatuses = ['approved', 'active', 'completed'];
    if (enrollment && activeStatuses.includes(String(enrollment.status).toLowerCase()) && alreadyIn) {
      return res.status(400).json({ success: false, message: `${student.name} is already in this class` });
    }

    if (enrollment) {
      enrollment.status = 'approved';
      enrollment.rejectionReason = '';
    } else {
      enrollment = new CourseEnrollment({
        studentId: student._id,
        courseId: course._id,
        enrollmentType: 'admin',
        status: 'approved',
        totalLessons: course.totalLessons || 0,
        enrolledAt: new Date()
      });
    }
    enrollment.enrolledBy = req.user._id;
    enrollment.approvedBy = req.user._id;
    enrollment.approvedAt = new Date();
    await enrollment.save();

    if (!alreadyIn) {
      course.enrolledStudents.push(student._id);
      await course.save();
    }

    await logAudit(req, {
      action: 'Added student to class',
      category: 'approval',
      targetType: 'CourseEnrollment',
      targetId: enrollment._id,
      details: `${student.name} (${student.studentId || 'no ID'}) added to ${course.title}`
    });

    res.status(201).json({
      success: true,
      message: `${student.name} added to ${course.title}`,
      data: enrollment
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reject enrollment
// @route   PUT /api/super-admin/enrollments/:id/reject
// @access  Private (Admin)
export const rejectEnrollment = async (req, res) => {
  try {
    const { reason } = req.body;
    const enrollment = await CourseEnrollment.findById(req.params.id)
      .populate('studentId', 'name studentId')
      .populate('courseId', 'title');

    if (!enrollment) {
      return res.status(404).json({ success: false, message: 'Enrollment not found' });
    }

    if (String(enrollment.status || '').toLowerCase() !== 'pending') {
      return res.status(400).json({ success: false, message: 'Enrollment is not in pending status' });
    }

    if (!enrollment.studentId || !enrollment.courseId) {
      return res.status(404).json({ success: false, message: 'The student or course for this enrollment no longer exists' });
    }

    enrollment.status = 'rejected';
    enrollment.rejectionReason = reason || 'Enrollment rejected by admin';
    enrollment.approvedBy = req.user._id;
    enrollment.approvedAt = new Date();

    await enrollment.save();
    console.log('[ENROLL-DEBUG] enrollment rejected', String(enrollment._id));

    await logAudit(req, {
      action: 'Rejected course enrollment',
      category: 'approval',
      targetType: 'CourseEnrollment',
      targetId: enrollment._id,
      details: `${enrollment.studentId.name} (${enrollment.studentId.studentId}) rejected from ${enrollment.courseId.title}. Reason: ${reason || 'Not specified'}`
    });

    res.status(200).json({
      success: true,
      message: 'Enrollment rejected',
      data: enrollment
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== COURSE MANAGEMENT ====================

// @desc    Get all courses (Admin view)
// @route   GET /api/super-admin/courses
// @access  Private (Admin)
export const getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find()
      .select('+materials')
      .populate('subjectId', 'name grade')
      .populate('teacherId', 'name email')
      .populate('enrolledStudents', 'name studentId email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const cleanStreams = (streams) => (Array.isArray(streams)
  ? [...new Set(streams.map((s) => String(s || '').trim()).filter(Boolean))]
  : []);

// The subject must be one this teacher conducts; no subject is allowed
const isSubjectOfTeacher = async (subjectId, teacherId) => mongoose.Types.ObjectId.isValid(subjectId)
  && Boolean(await Subject.exists({ _id: subjectId, conductedBy: teacherId }));

// @desc    Create a class for a teacher
// @route   POST /api/super-admin/courses
// @access  Private (Admin)
export const createCourseAdmin = async (req, res) => {
  try {
    const { title, description, teacherId, subjectId, grade, streams, batchYear, classCategory, medium, classType, price, status } = req.body || {};
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) return res.status(400).json({ success: false, message: 'Please enter a class title.' });
    if (!String(grade || '').trim()) return res.status(400).json({ success: false, message: 'Please select a grade.' });

    const teacher = mongoose.Types.ObjectId.isValid(teacherId)
      ? await Employee.findOne({ _id: teacherId, role: { $regex: /^(teacher|lecturer|tutor)$/i } }).select('name')
      : null;
    if (!teacher) return res.status(400).json({ success: false, message: 'Please select a teacher.' });
    if (subjectId && !(await isSubjectOfTeacher(subjectId, teacher._id))) {
      return res.status(400).json({ success: false, message: 'This subject is not assigned to the selected teacher.' });
    }

    const { materials, error: materialsError } = parseClassMaterials(req.body.materials);
    if (materialsError) return res.status(400).json({ success: false, message: materialsError });

    const streamList = cleanStreams(streams);
    const course = await Course.create({
      title: cleanTitle,
      description: String(description || '').trim() || cleanTitle,
      teacherId: teacher._id,
      subjectId: subjectId || null,
      grade: String(grade).trim(),
      stream: streamList[0] || '',
      streams: streamList,
      batchYear: batchYear || '',
      classCategory: classCategory || 'Theory',
      medium: medium || 'English',
      classType: classType || 'Physical',
      price: Math.max(0, Number(price) || 0),
      status: status === 'draft' ? 'draft' : 'published',
      materials
    });

    await logAudit(req, {
      action: 'Created course',
      category: 'course',
      targetType: 'Course',
      targetId: course._id,
      details: `Created ${course.classType} class ${course.title} for ${teacher.name}`
    });

    res.status(201).json({ success: true, message: 'Class created.', data: course });
  } catch (error) {
    res.status(error.name === 'ValidationError' ? 400 : 500).json({ success: false, message: error.message });
  }
};

// @desc    Get single course (Admin view)
// @route   GET /api/super-admin/courses/:id
// @access  Private (Admin)
export const getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('subjectId', 'name grade description')
      .populate('teacherId', 'name email role')
      .populate('enrolledStudents', 'name studentId email grade');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    res.status(200).json({
      success: true,
      data: course
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update course (Admin)
// @route   PUT /api/super-admin/courses/:id
// @access  Private (Admin)
export const updateCourseAdmin = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    const { title, description, subjectId, grade, streams, batchYear, classCategory, medium, classType, thumbnail, duration, status, enrollmentLimit, price, syllabus } = req.body;

    if (subjectId !== undefined && String(subjectId || '') !== String(course.subjectId || '')) {
      if (subjectId && !(await isSubjectOfTeacher(subjectId, course.teacherId))) {
        return res.status(400).json({ success: false, message: 'This subject is not assigned to the teacher of this class.' });
      }
      course.subjectId = subjectId || null;
    }
    if (req.body.materials !== undefined) {
      const { materials, error: materialsError } = parseClassMaterials(req.body.materials);
      if (materialsError) return res.status(400).json({ success: false, message: materialsError });
      course.materials = materials;
    }
    if (streams !== undefined) {
      course.streams = cleanStreams(streams);
      course.stream = course.streams[0] || '';
    }
    if (batchYear !== undefined) course.batchYear = batchYear;
    if (classCategory) course.classCategory = classCategory;
    if (title) course.title = title;
    if (description) course.description = description;
    if (grade !== undefined) course.grade = grade;
    if (medium) course.medium = medium;
    if (classType) course.classType = classType;
    if (thumbnail !== undefined) course.thumbnail = thumbnail;
    if (duration !== undefined) course.duration = duration;
    if (status) course.status = status;
    if (enrollmentLimit !== undefined) course.enrollmentLimit = enrollmentLimit;
    if (price !== undefined) course.price = price;
    if (syllabus !== undefined) course.syllabus = syllabus;

    await course.save();

    await logAudit(req, {
      action: 'Updated course',
      category: 'course',
      targetType: 'Course',
      targetId: course._id,
      details: `Updated course: ${course.title}`
    });

    res.status(200).json({
      success: true,
      data: course
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete course (Admin)
// @route   DELETE /api/super-admin/courses/:id
// @access  Private (Admin)
export const deleteCourseAdmin = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    const courseTitle = course.title;

    // Delete associated enrollments
    await CourseEnrollment.deleteMany({ courseId: course._id });

    // Delete course
    await Course.findByIdAndDelete(req.params.id);

    await logAudit(req, {
      action: 'Deleted course',
      category: 'course',
      targetType: 'Course',
      targetId: course._id,
      details: `Deleted course: ${courseTitle}`
    });

    res.status(200).json({
      success: true,
      message: 'Course deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
