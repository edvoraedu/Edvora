import mongoose from 'mongoose';
import Employee from '../models/Employee.js';
import TeacherBankAccount from '../models/TeacherBankAccount.js';
import AuditLog from '../models/AuditLog.js';

// ============================================================================
// Super admin: bank accounts of each teacher. Students see them on the
// registration form for the subjects they pick (publicRoutes.js). Account numbers
// are never written to the audit log or the server log.
// ============================================================================

const MAX_ACCOUNTS = 10;
const TEACHER_ROLE = { role: { $regex: /^(teacher|lecturer|tutor)$/i } };
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const text = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();

const shape = (doc) => (doc?.accounts || []).map((a) => ({
  bankName: a.bankName,
  branchName: a.branchName || '',
  accountName: a.accountName,
  accountNumber: a.accountNumber
}));

// Returns { accounts } or { error }
const cleanAccounts = (raw) => {
  if (!Array.isArray(raw)) return { error: 'Bank accounts are missing' };
  if (raw.length > MAX_ACCOUNTS) return { error: `A teacher can have up to ${MAX_ACCOUNTS} bank accounts` };
  const accounts = [];
  const seen = new Set();
  for (const [i, item] of raw.entries()) {
    const label = `Account ${i + 1}`;
    const account = {
      bankName: text(item?.bankName),
      branchName: text(item?.branchName),
      accountName: text(item?.accountName),
      accountNumber: String(item?.accountNumber ?? '').replace(/[\s-]/g, '')
    };
    if (!account.bankName) return { error: `${label}: bank is required` };
    if (!account.accountName) return { error: `${label}: account name is required` };
    if (!/^\d{5,20}$/.test(account.accountNumber)) return { error: `${label}: account number must be 5 to 20 digits` };
    if ([account.bankName, account.branchName, account.accountName].some((v) => v.length > 120)) {
      return { error: `${label}: a field is too long` };
    }
    const key = `${account.bankName.toLowerCase()}|${account.accountNumber}`;
    if (seen.has(key)) return { error: `${label}: this account is already in the list` };
    seen.add(key);
    accounts.push(account);
  }
  return { accounts };
};

const findTeacher = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ''))) {
    fail(res, 400, 'Invalid teacher');
    return null;
  }
  const teacher = await Employee.findOne({ _id: req.params.id, ...TEACHER_ROLE }).select('name');
  if (!teacher) fail(res, 404, 'Teacher not found');
  return teacher;
};

// @route GET /api/super-admin/teacher-accounts/:id/bank-accounts
export const getTeacherBankAccounts = async (req, res) => {
  try {
    const teacher = await findTeacher(req, res);
    if (!teacher) return;
    const doc = await TeacherBankAccount.findOne({ teacherId: teacher._id }).lean();
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: shape(doc) });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// @route PUT /api/super-admin/teacher-accounts/:id/bank-accounts
// Replaces the teacher's whole list with the one sent.
export const saveTeacherBankAccounts = async (req, res) => {
  try {
    const teacher = await findTeacher(req, res);
    if (!teacher) return;
    const { accounts, error } = cleanAccounts(req.body?.accounts);
    if (error) return fail(res, 400, error);

    const doc = await TeacherBankAccount.findOneAndUpdate(
      { teacherId: teacher._id },
      { $set: { accounts } },
      { upsert: true, new: true, runValidators: true }
    ).lean();

    await AuditLog.create({
      action: 'Updated teacher bank accounts',
      category: 'finance',
      actorId: req.user?._id || null,
      actorName: req.user?.name || 'Super Admin',
      actorRole: req.user?.role || 'super_admin',
      targetType: 'Employee',
      targetId: String(teacher._id),
      details: `${teacher.name}: ${accounts.length} account(s)`
    }).catch(() => {}); // audit must never block the action

    res.set('Cache-Control', 'no-store');
    res.json({ success: true, message: 'Bank accounts saved', data: shape(doc) });
  } catch (error) {
    fail(res, 500, error.message);
  }
};
