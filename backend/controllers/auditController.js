import mongoose from 'mongoose';
import AuditLog, { AUDIT_CATEGORIES } from '../models/AuditLog.js';

// Super Admin > Audit Log. Read only. Every screen uses the same filters, so the figures on top
// always belong to the entries below them.

const TIMEZONE = '+05:30'; // days and hours are Sri Lanka time wherever the server is
const PAGE_SIZE = 50;
const EXPORT_MAX = 20000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fail = (res, error) => res.status(500).json({ success: false, message: error.message });
const text = (v) => (typeof v === 'string' ? v.trim() : '');

const ROLES = {
  admin: ['super_admin', 'admin'],
  operator: ['site_operator'],
  teacher: ['teacher', 'Teacher'],
  staff: ['staff'],
  student: ['student'],
  visitor: ['visitor'],
  system: ['system']
};
// Entries from before Dec 31 2026 have no result: only finished actions were saved then
const RESULTS = { ok: { $nin: ['failed', 'denied'] }, failed: { $in: ['failed', 'denied'] } };

const filterOf = (query) => {
  const filter = {};
  const [from, to] = [text(query.from), text(query.to)];
  if (DAY.test(from)) filter.createdAt = { $gte: new Date(`${from}T00:00:00${TIMEZONE}`) };
  if (DAY.test(to)) filter.createdAt = { ...filter.createdAt, $lte: new Date(`${to}T23:59:59.999${TIMEZONE}`) };
  if (AUDIT_CATEGORIES.includes(query.category)) filter.category = query.category;
  if (Object.hasOwn(ROLES, text(query.role))) filter.actorRole = { $in: ROLES[query.role] };
  if (Object.hasOwn(RESULTS, text(query.result))) filter.result = RESULTS[query.result];
  if (query.important === '1') filter.important = true;
  if (text(query.action)) filter.action = text(query.action);
  if (text(query.ip)) filter.ip = text(query.ip);
  if (mongoose.isValidObjectId(text(query.person))) filter.actorId = new mongoose.Types.ObjectId(text(query.person));
  if (text(query.record)) filter.$or = [{ targetId: text(query.record) }, { 'changes.id': text(query.record) }];
  if (text(query.q)) {
    const pattern = new RegExp(escapeRegex(text(query.q).slice(0, 100)), 'i');
    filter.$and = [{
      $or: ['action', 'actorName', 'actorCode', 'targetName', 'details', 'message', 'ip', 'device', 'changes.name', 'changes.fields.to', 'changes.fields.from']
        .map((field) => ({ [field]: pattern }))
    }];
  }
  return filter;
};

// @route GET /api/super-admin/audit?from&to&category&role&result&important&action&person&record&ip&q&page
export const getAuditLog = async (req, res) => {
  try {
    const filter = filterOf(req.query);
    const page = Math.max(1, Math.min(10000, parseInt(req.query.page, 10) || 1));
    const [entries, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
      AuditLog.countDocuments(filter)
    ]);
    res.json({ success: true, data: { entries, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) } });
  } catch (error) {
    fail(res, error);
  }
};

const count = (test) => ({ $sum: { $cond: [test, 1, 0] } });
const isRole = (key) => ({ $in: ['$actorRole', ROLES[key]] });
const NOT_OK = { $in: ['$result', ['failed', 'denied']] };
const part = (format) => ({ $dateToString: { format, date: '$createdAt', timezone: TIMEZONE } });

// @route GET /api/super-admin/audit/summary (same filters)
export const getAuditSummary = async (req, res) => {
  try {
    const filter = filterOf(req.query);
    const failedLogin = { ...filter, action: 'Failed sign-in' };
    const noFailedLogins = Boolean(filter.action && filter.action !== failedLogin.action);
    const run = (match, ...steps) => AuditLog.aggregate([{ $match: match }, ...steps]);

    const [totals, days, hours, categories, actions, people, failedAccounts, failedAddresses, first] = await Promise.all([
      run(filter, { $group: {
        _id: null,
        total: { $sum: 1 },
        failed: count(NOT_OK),
        important: count({ $eq: ['$important', true] }),
        signIns: count({ $eq: ['$action', 'Signed in'] }),
        failedSignIns: count({ $eq: ['$action', 'Failed sign-in'] }),
        deleted: count({ $and: [{ $regexMatch: { input: '$action', regex: /^Deleted/ } }, { $not: [NOT_OK] }] })
      } }),
      run(filter, { $group: {
        _id: part('%Y-%m-%d'),
        staff: count({ $or: [isRole('admin'), isRole('operator'), isRole('staff'), isRole('system')] }),
        teachers: count(isRole('teacher')),
        students: count(isRole('student')),
        visitors: count(isRole('visitor'))
      } }, { $sort: { _id: 1 } }),
      run(filter, { $group: { _id: part('%H'), count: { $sum: 1 } } }),
      run(filter, { $group: { _id: '$category', count: { $sum: 1 }, failed: count(NOT_OK) } }, { $sort: { count: -1 } }),
      run(filter, { $group: { _id: '$action', count: { $sum: 1 }, failed: count(NOT_OK), last: { $max: '$createdAt' } } }, { $sort: { count: -1 } }),
      run({ $and: [filter, { actorId: { $ne: null } }] },
        { $sort: { createdAt: 1 } },
        { $group: {
          _id: '$actorId',
          name: { $last: '$actorName' },
          role: { $last: '$actorRole' },
          code: { $max: '$actorCode' },
          count: { $sum: 1 },
          failed: count(NOT_OK),
          important: count({ $eq: ['$important', true] }),
          signIns: count({ $eq: ['$action', 'Signed in'] }),
          first: { $min: '$createdAt' },
          last: { $max: '$createdAt' },
          devices: { $addToSet: '$device' },
          addresses: { $addToSet: '$ip' }
        } },
        { $sort: { count: -1 } },
        { $limit: 1000 }),
      noFailedLogins ? [] : run(failedLogin, { $group: {
        _id: { $ifNull: ['$targetName', ''] },
        record: { $max: '$targetId' }, type: { $max: '$targetType' },
        count: { $sum: 1 }, last: { $max: '$createdAt' }, addresses: { $addToSet: '$ip' }
      } }, { $sort: { count: -1 } }, { $limit: 200 }),
      noFailedLogins ? [] : run(failedLogin, { $group: {
        _id: '$ip', count: { $sum: 1 }, last: { $max: '$createdAt' }, accounts: { $addToSet: '$targetName' }
      } }, { $sort: { count: -1 } }, { $limit: 200 }),
      AuditLog.findOne({ method: { $nin: ['', null] } }).sort({ createdAt: 1 }).select('createdAt').lean()
    ]);

    const known = (list) => (list || []).filter(Boolean);
    const { _id, ...sum } = totals[0] || { total: 0, failed: 0, important: 0, signIns: 0, failedSignIns: 0, deleted: 0 };
    res.json({
      success: true,
      data: {
        ...sum,
        people: people.map(({ _id: id, devices, addresses, ...p }) => ({ id: String(id), ...p, devices: known(devices), addresses: known(addresses).length })),
        days: days.map(({ _id: key, ...d }) => ({ key, ...d })),
        hours: Array.from({ length: 24 }, (_, h) => hours.find((x) => Number(x._id) === h)?.count || 0),
        categories: categories.map((c) => ({ id: c._id, count: c.count, failed: c.failed })),
        actions: actions.map((a) => ({ id: a._id, count: a.count, failed: a.failed, last: a.last })),
        failedAccounts: failedAccounts.map((f) => ({ id: f._id || '-', name: f._id, record: f.record || '', type: f.type || '', count: f.count, last: f.last, addresses: known(f.addresses).length })),
        failedAddresses: failedAddresses.map((f) => ({ id: f._id || '-', count: f.count, last: f.last, accounts: known(f.accounts).length })),
        fullSince: first?.createdAt || null
      }
    });
  } catch (error) {
    fail(res, error);
  }
};

// @route GET /api/super-admin/audit/export (same filters). The download is itself recorded.
export const exportAuditLog = async (req, res) => {
  try {
    const filter = filterOf(req.query);
    const [entries, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1, _id: -1 }).limit(EXPORT_MAX).lean(),
      AuditLog.countDocuments(filter)
    ]);
    res.json({ success: true, data: { entries, total } });
  } catch (error) {
    fail(res, error);
  }
};
