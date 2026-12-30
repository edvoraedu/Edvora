import { AsyncLocalStorage } from 'async_hooks';
import mongoose from 'mongoose';
import AuditLog from '../models/AuditLog.js';
import { findAuditRule } from './auditActions.js';

// ============================================================================
// Audit log writer.
//
// `auditTrail` (middleware on /api) opens a notebook for every write request. While the request
// runs, the Mongoose plugin below writes into it what was created, changed and deleted, with old
// and new values. After the answer has been sent, one AuditLog entry is saved from it, so the
// person never waits for the log and a log problem never breaks the action.
//
// Passwords, codes, links and full account numbers never reach the log: see `clean`.
//
// This file must be imported before the models, because a Mongoose plugin only applies to
// models made after it.
// ============================================================================

const notebook = new AsyncLocalStorage();

// ---------------------------------------------------------------- what may be stored

const SECRET = /pass(word|code)|token|secret|otp|session|apikey|zoom|providerid|drm/i;
const PARTLY = /accountnumber|^nic$/i;
const FILE = /url$|image|thumbnail|photo|logo/i;
const NOISE = /^(_id|id|__v|createdAt|updatedAt|nameKey|lastAccessedAt|lastLoginAt|activeSession\w*|activeDeviceName|credentialsSmsSentAt|enrolledStudents|joinedStudents|joinCount)$/;
const MAX_TEXT = 300;
const MAX_FIELDS = 40;
const MAX_CHANGES = 30;

const cleanText = (text) => {
  const safe = String(text)
    .replace(/data:[^\s;]+;base64,\S+/g, '(file)')
    .replace(/https?:\/\/\S+/gi, '(link)')
    .replace(/\/uploads\/\S+/g, '(file)')
    .replace(/\b(pass(?:word|code)?|pwd|pin|otp)\b(\s*(?:is|[:=-])\s*)\S+/gi, '$1$2(hidden)');
  return safe.length > MAX_TEXT ? `${safe.slice(0, MAX_TEXT)}...` : safe;
};

const isId = (v) => v instanceof mongoose.Types.ObjectId;
const isEmpty = (v) => v === undefined || v === null || v === '' || v === false
  || (Array.isArray(v) && v.length === 0)
  || (typeof v === 'object' && !isId(v) && !(v instanceof Date) && !Array.isArray(v) && Object.values(v).every(isEmpty));

// A value as it may be stored: text, number, true/false, date, ObjectId (named later) or a list
const clean = (key, value) => {
  if (value === undefined || value === null || value === '') return '';
  if (SECRET.test(key)) return '(hidden)';
  if (PARTLY.test(key)) return `ends in ${String(value).slice(-4)}`;
  if (typeof value === 'number' || typeof value === 'boolean' || value instanceof Date || isId(value)) return value;
  // Parts of a Mongoose document point back to the whole document
  if (typeof value.toObject === 'function') return clean(key, value.toObject());
  if (FILE.test(key) && typeof value === 'string') return '(file or link)';
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => clean(key, v));
  if (typeof value === 'object') {
    const parts = {};
    for (const [k, v] of Object.entries(value)) {
      if (!NOISE.test(k) && !isEmpty(v)) parts[k] = clean(k, v);
    }
    return parts;
  }
  return cleanText(value);
};

// ---------------------------------------------------------------- old and new values

const snapshot = (doc) => doc.toObject({ depopulate: true, virtuals: false, getters: false, flattenMaps: true });
const isPlain = (v) => Boolean(v) && Object.getPrototypeOf(v) === Object.prototype;
const same = (a, b) => (isEmpty(a) && isEmpty(b)) || JSON.stringify(a) === JSON.stringify(b);

const compare = (before, after, prefix = '') => {
  const fields = [];
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const [a, b] = [before[key], after[key]];
    if (NOISE.test(key) || same(a, b)) continue;
    if (!prefix && (isPlain(a) || isPlain(b)) && !SECRET.test(key)) {
      fields.push(...compare(isPlain(a) ? a : {}, isPlain(b) ? b : {}, `${key}.`));
    } else {
      fields.push({ field: `${prefix}${key}`, from: clean(key, a), to: clean(key, b) });
    }
  }
  return fields;
};
const listOf = (doc, side) => compare({}, doc).map((f) => ({ field: f.field, [side]: f.to }));
// Values nobody chose: the ones the system fills in for every new record
const isDefault = (schema, { field, to }) => {
  const usual = schema.path(field)?.options?.default;
  return to === 0 || typeof usual === 'function' || (usual !== undefined && usual === to);
};

// The name a person knows the record by
const nameOf = (d) => {
  const name = d.name || d.title || d.label || '';
  const code = d.studentId && !isId(d.studentId) ? d.studentId : '';
  return cleanText([name, code && `(${code})`].filter(Boolean).join(' '));
};

// ---------------------------------------------------------------- the Mongoose plugin

// Made by the system itself, not by a person
const UNTRACKED = new Set(['AuditLog', 'VideoSession', 'VideoAccessTracking', 'LessonProgress']);

const note = (type, id, op, more = {}) => {
  const book = notebook.getStore();
  if (!book?.tracking || book.closed) return;
  const known = id && book.changes.find((c) => c.type === type && c.id === String(id));
  if (known) {
    // Saved more than once in one request: keep the first old value and the last new one
    if (op === 'deleted') Object.assign(known, { op, fields: more.fields?.length ? more.fields : known.fields });
    else {
      for (const f of more.fields || []) {
        const old = known.fields.find((x) => x.field === f.field);
        if (old) old.to = f.to;
        else known.fields.push(known.op === 'created' ? { field: f.field, to: f.to } : f);
      }
    }
    return;
  }
  if (book.changes.length >= MAX_CHANGES) book.moreChanges += 1;
  else book.changes.push({ type, id: id ? String(id) : '', op, fields: [], ...more });
};

const before = new WeakMap(); // document -> its values when it was read

// A mistake in the log must never stop the action it describes
const safely = (hook) => function safeHook(...args) {
  if (!notebook.getStore()) return;
  try {
    hook.apply(this, args);
  } catch (error) {
    console.error('Audit log could not read a change:', error.message);
  }
};

mongoose.plugin((schema) => {
  const tracked = (doc) => !doc.$isSubdocument && !UNTRACKED.has(doc.constructor.modelName);

  schema.post('init', safely((doc) => {
    if (!tracked(doc)) return;
    const values = snapshot(doc);
    before.set(doc, values);
    const book = notebook.getStore();
    book.names.set(String(doc._id), nameOf(values));
    book.read.push({ type: doc.constructor.modelName, id: String(doc._id), values });
  }));

  schema.pre('save', safely(function beforeSave() {
    if (tracked(this)) this.$locals.auditNew = this.isNew;
  }));

  schema.post('save', safely((doc) => {
    if (!tracked(doc)) return;
    const values = snapshot(doc);
    const type = doc.constructor.modelName;
    notebook.getStore().names.set(String(doc._id), nameOf(values));
    if (doc.$locals.auditNew) {
      note(type, doc._id, 'created', { fields: listOf(values, 'to').filter((f) => !isDefault(doc.constructor.schema, f)) });
    } else {
      const old = before.get(doc) || {};
      // A field that was not read has no known old value; a new password is the usual case
      const fields = compare(old, values);
      if (fields.length) note(type, doc._id, 'updated', { fields });
    }
    before.set(doc, values);
  }));

  schema.post('deleteOne', { document: true, query: false }, safely(function afterDelete(doc) {
    const gone = doc?.constructor?.modelName ? doc : this;
    if (tracked(gone)) note(gone.constructor.modelName, gone._id, 'deleted', { fields: listOf(before.get(gone) || snapshot(gone), 'from') });
  }));

  schema.post('findOneAndDelete', safely(function afterFindAndDelete(doc) {
    if (!doc || UNTRACKED.has(this.model.modelName)) return;
    const values = typeof doc.toObject === 'function' ? snapshot(doc) : doc;
    notebook.getStore().names.set(String(doc._id), nameOf(values));
    note(this.model.modelName, doc._id, 'deleted', { fields: listOf(values, 'from') });
  }));

  schema.post(['deleteOne', 'deleteMany'], { document: false, query: true }, safely(function afterQueryDelete(res) {
    if (!res?.deletedCount || UNTRACKED.has(this.model.modelName)) return;
    const id = this.getFilter()._id;
    if (isId(id) || typeof id === 'string') note(this.model.modelName, id, 'deleted');
    else note(this.model.modelName, '', 'deleted', { count: res.deletedCount });
  }));

  // Updates sent straight to the database: the new values are known, the old ones are not read
  // (that would be one more slow round trip), so controllers that need them use auditNote.
  schema.post(['updateOne', 'updateMany', 'findOneAndUpdate'], { document: false, query: true }, safely(function afterUpdate(res) {
    const type = this.model.modelName;
    const book = notebook.getStore();
    if (!book.tracking || UNTRACKED.has(type) || book.noted.has(type)) return;
    const many = this.op === 'updateMany';
    if (this.op !== 'findOneAndUpdate' && !(res?.modifiedCount || res?.upsertedCount)) return;
    const update = this.getUpdate() || {};
    const fields = [];
    for (const [op, values] of Object.entries(update)) {
      const set = op.startsWith('$') ? values : { [op]: values };
      if (op === '$setOnInsert') continue;
      for (const [field, value] of Object.entries(set || {})) {
        const key = field.split('.').pop();
        if (field.split('.').some((part) => NOISE.test(part))) continue;
        const side = op === '$pull' || op === '$pullAll' ? 'from' : 'to';
        fields.push({ field, [side]: clean(key, value) });
      }
    }
    if (!fields.length) return;
    const id = many ? '' : (this.getFilter()._id || res?._id || '');
    note(type, id, 'updated', { fields, ...(many ? { count: res.modifiedCount } : {}) });
  }));
});

// ---------------------------------------------------------------- for controllers

// Gives the entry of this request its exact action, target and details
export const logAudit = (req, { action, targetType = '', targetId = '', details = '' }) => {
  const book = req.auditBook;
  if (!book) return;
  Object.assign(book, { action, details });
  if (targetId) Object.assign(book, { targetType, targetId: String(targetId) });
};

// For a change made with one database command, when the controller has the old value at hand
export const auditNote = safely((type, id, oldValues, newValues) => {
  const fields = compare(oldValues, newValues);
  notebook.getStore().noted.add(type);
  if (fields.length) note(type, id, 'updated', { fields });
});

// Something the system did because of a person's action, often after the answer was sent
export const logSystemEvent = (entry) => {
  const book = notebook.getStore();
  if (!book) return;
  save({ ...book.who?.(), ip: book.ip, device: book.device, ...entry, details: cleanText(entry.details || '') });
};

// File uploads continue outside the request's context: this brings the notebook back
export const resumeAudit = (req, next) => (req.auditBook ? notebook.run(req.auditBook, next) : next());

// ---------------------------------------------------------------- who and from where

const deviceOf = (ua) => {
  const s = String(ua || '');
  const pick = (list) => list.find(([pattern]) => pattern.test(s))?.[1];
  const browser = pick([[/Edg/, 'Edge'], [/OPR\/|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung browser'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]);
  const os = pick([[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS X|Macintosh/, 'Mac'], [/Linux/, 'Linux']]);
  if (browser || os) return `${browser || 'Browser'} on ${os || 'unknown device'}`;
  return s ? `Not a browser (${s.slice(0, 40)})` : 'Unknown';
};

const VISITOR = { actorId: null, actorName: 'Not signed in', actorRole: 'visitor', actorCode: '' };
const person = (type, d) => ({
  actorId: d._id,
  actorName: d.name || 'No name',
  actorRole: type === 'Student' ? 'student'
    : type === 'Admin' ? d.role || 'admin'
      : /teacher|lecturer|tutor|instructor/i.test(d.role || '') ? 'teacher' : 'staff',
  actorCode: (type === 'Student' ? d.studentId : d.email) || ''
});

const ACCOUNTS = new Set(['Student', 'Admin', 'Employee']);

const whoDid = (req, book, ok) => {
  if (req.student) return person('Student', req.student);
  if (req.user) return person(req.userType === 'admin' ? 'Admin' : 'Employee', req.user);
  // Signing in or up: there is no signed-in user yet, but the answer says who it was
  const id = ok && String(book.answer?.data?.user?.id || book.answer?.data?._id || '');
  const read = id && book.read.find((r) => r.id === id && ACCOUNTS.has(r.type));
  if (read) return person(read.type, read.values);
  const made = ok && book.changes.find((c) => c.type === 'Student' && c.op === 'created');
  if (made) {
    const get = (f) => made.fields.find((x) => x.field === f)?.to || '';
    return person('Student', { _id: made.id, name: get('name'), studentId: get('studentId') });
  }
  return VISITOR;
};

// What was typed into the sign-in box. People sometimes type a password there by mistake, so
// anything that is not an email or a student ID is mostly hidden.
const typedLogin = (body) => {
  const typed = String(body?.email || body?.identifier || body?.studentId || '').trim();
  if (!typed) return '';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed) || /^EDV-?[A-Z]*-?\d+$/i.test(typed)) return typed.slice(0, 120);
  return `${typed.slice(0, 2)}${'*'.repeat(6)}`;
};

// A program that keeps guessing passwords must not fill the database: after 30 failed tries from
// one address in 10 minutes, the rest are counted and saved as one line.
const FLOOD_MS = 10 * 60 * 1000;
const FLOOD_MAX = 30;
const floods = new Map();
const isFlood = (ip, entry) => {
  let flood = floods.get(ip);
  if (!flood) {
    flood = { count: 0 };
    floods.set(ip, flood);
    setTimeout(() => {
      floods.delete(ip);
      const more = flood.count - FLOOD_MAX;
      if (more > 0) save({ ...flood.last, important: true, message: '', details: `${more} more failed tries from this address in 10 minutes, not listed one by one` });
    }, FLOOD_MS).unref();
  }
  flood.count += 1;
  flood.last = entry;
  return flood.count > FLOOD_MAX;
};

// ---------------------------------------------------------------- names for ids

const refOf = (model, field) => {
  const path = model?.schema.path(field);
  return path?.options?.ref || path?.caster?.options?.ref || path?.schema?.path?.('_id')?.options?.ref || '';
};

// Replaces every id in the changes with the name of that record
const fillNames = async (book) => {
  const wanted = new Map(); // model name -> ids
  const want = (ref, id) => {
    if (!ref || !id || !mongoose.models[ref] || !mongoose.isValidObjectId(id) || book.names.get(String(id))) return;
    if (!wanted.has(ref)) wanted.set(ref, new Set());
    wanted.get(ref).add(String(id));
  };
  // Every ObjectId inside a value, with the field it is in
  const eachId = (field, value, visit) => {
    if (isId(value)) visit(field, value);
    else if (Array.isArray(value)) value.forEach((v) => eachId(field, v, visit));
    else if (isPlain(value)) Object.entries(value).forEach(([k, v]) => eachId(`${field}.${k}`, v, visit));
  };
  for (const c of book.changes) {
    for (const f of c.fields) {
      for (const v of [f.from, f.to]) eachId(f.field, v, (path, id) => want(refOf(mongoose.models[c.type], path), id));
    }
  }
  // The record in the address was not read by the controller: read it here for its name
  if (book.targetId && !book.names.get(book.targetId) && !book.read.some((r) => r.id === book.targetId)
    && mongoose.models[book.targetType] && mongoose.isValidObjectId(book.targetId)) {
    const values = await mongoose.models[book.targetType].findById(book.targetId)
      .select('name title label year type price studentId courseId lessonId teacherId subjectName totalAmount').lean().catch(() => null);
    if (values) {
      book.names.set(book.targetId, nameOf(values));
      book.read.push({ type: book.targetType, id: book.targetId, values });
    }
  }
  // A changed request, payment or access right is named after its student and class
  for (const { type, id, values } of book.read) {
    if (id !== book.targetId && !book.changes.some((c) => c.id === id)) continue;
    if (nameOf(values)) continue;
    for (const f of LINKS) if (isId(values[f])) want(refOf(mongoose.models[type], f), values[f]);
  }
  await Promise.all([...wanted].map(async ([ref, ids]) => {
    const found = await mongoose.models[ref].find({ _id: { $in: [...ids].slice(0, 50) } })
      .select('name title studentId year courseId').lean().catch(() => []);
    for (const d of found) book.names.set(String(d._id), nameOf(d));
  }));
  const named = (v) => {
    if (isId(v)) return book.names.get(String(v)) || `#${String(v).slice(-6)}`;
    if (Array.isArray(v)) return v.map(named);
    return isPlain(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, named(x)])) : v;
  };
  for (const c of book.changes) {
    c.fields = c.fields.map((f) => ({ ...f, ...('from' in f ? { from: named(f.from) } : {}), ...('to' in f ? { to: named(f.to) } : {}) }));
  }
};

// Requests, payments and access rights have no name of their own: use the student and the class
const LINKS = ['studentId', 'courseId', 'lessonId', 'teacherId'];
const nameFromParts = (book, values, fields = []) => {
  const get = (f) => {
    const field = fields.find((x) => x.field === f);
    const now = field ? field.to || field.from : values[f];
    return isId(now) ? book.names.get(String(now)) || '' : now || '';
  };
  const amount = Number(get('totalAmount') || get('price') || get('amount')) || 0;
  return [get('studentId'), get('courseId') || get('lessonId') || get('subjectName') || get('type') || get('teacherId') || get('year'), amount && `LKR ${amount.toLocaleString('en-US')}`]
    .filter((v) => typeof v === 'string' && v).join(', ');
};

// ---------------------------------------------------------------- saving

const queue = [];
let saving = false;
const flush = async () => {
  if (saving) return;
  saving = true;
  try {
    while (queue.length) {
      const batch = queue.slice(0, 100);
      await AuditLog.insertMany(batch, { ordered: false });
      queue.splice(0, batch.length);
    }
  } catch (error) {
    if (error.writeErrors) {
      // The database answered: only the refused entries (already saved, mostly) are left out
      queue.splice(0, 100);
      setImmediate(flush);
      return;
    }
    console.error('Audit log not saved, trying again in 10 seconds:', error.message);
    if (queue.length > 5000) queue.splice(0, queue.length - 5000);
    setTimeout(flush, 10000).unref();
  } finally {
    saving = false;
  }
};

const save = (entry) => {
  // The id is given here, so an entry saved twice after a lost connection is refused
  queue.push({ _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...entry });
  flush();
};

const finish = async (req, res, book) => {
  const ok = res.statusCode < 400;
  const result = ok ? 'ok' : [401, 403].includes(res.statusCode) ? 'denied' : 'failed';
  const isLogin = book.rule.category === 'login';
  const who = whoDid(req, book, ok);
  // Expired sign-ins and robots trying addresses that do not exist
  if (who === VISITOR && !isLogin && [401, 404].includes(res.statusCode)) return;

  const entry = {
    action: ok ? book.action || book.rule.action : isLogin ? 'Failed sign-in' : book.rule.action,
    category: book.category,
    ...who,
    result,
    message: ok ? '' : cleanText(book.answer?.message || ''),
    details: cleanText(book.details || ''),
    method: req.method,
    path: book.path.slice(0, 200),
    ip: book.ip,
    device: book.device,
    createdAt: book.at,
    important: book.rule.important || (ok && book.changes.some((c) => c.op === 'deleted' && c.type === book.rule.model))
  };

  if (isLogin) {
    if (!ok) {
      const account = book.read.find((r) => ACCOUNTS.has(r.type));
      const typed = typedLogin(req.body);
      Object.assign(entry, {
        targetType: account?.type || '',
        targetId: account?.id || '',
        targetName: account ? nameOf(account.values) || typed : typed,
        details: typed ? `Typed: ${typed}` : '',
        // The message can repeat what was typed
        message: typed.includes('*') ? 'No account with that name' : entry.message
      });
      if (isFlood(req.ip, entry)) return;
    } else if (book.answer?.previousSessionRevoked) {
      entry.details = 'The previous device was signed out';
    }
    return save(entry);
  }

  for (const c of book.changes) c.fields = c.fields.slice(0, MAX_FIELDS);
  await fillNames(book);

  // In "POST /courses/:id/lessons" the id is the class, and the new lesson is what this is about
  const ofModel = book.changes.filter((c) => c.type === book.rule.model);
  const main = ofModel.find((c) => c.id === book.targetId) || ofModel.find((c) => c.op === 'created')
    || (book.targetId ? null : ofModel[0] || book.changes[0]) || null;
  const read = (id) => book.read.find((r) => r.id === id);
  const target = main || { id: book.targetId, type: book.targetType };
  entry.targetId = target.id;
  entry.targetType = target.type;
  for (const c of book.changes) {
    c.name = book.names.get(c.id) || nameFromParts(book, read(c.id)?.values || {}, c.fields);
  }
  entry.targetName = book.names.get(entry.targetId) || main?.name || '';
  if (!entry.targetName && read(entry.targetId)) entry.targetName = nameFromParts(book, read(entry.targetId).values);
  if (book.changes.length) entry.changes = book.changes;
  if (book.moreChanges) entry.details = `${entry.details} (${book.moreChanges} more records changed)`.trim();
  if (who === VISITOR && !ok && isFlood(req.ip, entry)) return;
  save(entry);
};

export const auditTrail = (req, res, next) => {
  const path = req.originalUrl.split('?')[0];
  const rule = ['HEAD', 'OPTIONS'].includes(req.method) ? null : findAuditRule(req.method, path);
  if (!rule) return next();

  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const book = {
    rule,
    path,
    at: new Date(),
    category: rule.category,
    // Several rules name the class or subject of a new record: that one is not the target
    targetType: rule.id && rule.model ? rule.model : '',
    targetId: rule.id && rule.model ? rule.id : '',
    tracking: req.method !== 'GET',
    changes: [],
    moreChanges: 0,
    names: new Map(),
    read: [],
    noted: new Set(),
    ip: (forwarded || req.ip || '').replace(/^::ffff:/, '').slice(0, 60),
    device: deviceOf(req.get('user-agent')),
    answer: null,
    closed: false
  };
  book.who = () => whoDid(req, book, true);
  req.auditBook = book;

  const sendJson = res.json.bind(res);
  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    book.closed = true;
    finish(req, res, book).catch((error) => console.error('Audit log entry failed:', error.message));
  };
  res.json = (body) => {
    book.answer = body;
    if (res.closed) setImmediate(end);
    return sendJson(body);
  };
  res.once('finish', end);
  // The person left before the answer: the work goes on, so wait for it
  res.once('close', () => { if (!done) setTimeout(end, 60000).unref(); });
  notebook.run(book, next);
};
