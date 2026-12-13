// MySQL-backed stand-in for a MongoDB collection.
//
// Mongoose talks to this object exactly like it talks to a native MongoDB collection
// (find, insertOne, updateOne, aggregate, ...). Rows live in the MySQL tables defined in
// prisma/schema.prisma. Simple filters run in SQL; every result is then checked again
// in memory with mingo so Mongo query semantics ($regex, $elemMatch, array fields, ...)
// stay exactly the same as before.
import 'mingo/init/system';
import { Query, Aggregator } from 'mingo';
import { update as applyUpdate } from 'mingo/updater';
import { randomBytes } from 'node:crypto';
import { Readable } from 'node:stream';

const MINGO_OPTS = { idKey: '_id', useStrictMode: false, scriptEnabled: false };

const isOid = (v) => v != null && typeof v === 'object' && (v._bsontype === 'ObjectId' || v._bsontype === 'ObjectID');
const isPlainObject = (v) => v != null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) && !isOid(v) && !Buffer.isBuffer(v);

export const newObjectIdHex = () => Math.floor(Date.now() / 1000).toString(16).padStart(8, '0') + randomBytes(8).toString('hex');

// ObjectIds -> hex strings, everywhere (filters, updates, documents).
export function normalize(v) {
  if (v == null) return v;
  if (isOid(v)) return v.toHexString();
  if (v instanceof Date || v instanceof RegExp) return v;
  if (Buffer.isBuffer(v)) return v;
  if (v?._bsontype === 'Decimal128' || v?._bsontype === 'Long' || v?._bsontype === 'Double' || v?._bsontype === 'Int32') return Number(v.toString());
  if (Array.isArray(v)) return Array.from(v, normalize);
  if (typeof v === 'object') {
    if (typeof v.toObject === 'function' && v.$__ !== undefined) v = v.toObject({ depopulate: true, virtuals: false, getters: false, transform: false });
    const o = {};
    for (const [k, x] of Object.entries(v)) if (x !== undefined) o[k] = normalize(x);
    return o;
  }
  return v;
}

// For JSON columns: Dates become ISO strings (Mongoose casts them back by schema on read).
function toJsonValue(v) {
  if (v == null) return v;
  if (v instanceof Date) return v.toISOString();
  if (v instanceof RegExp) return v.toString();
  if (Array.isArray(v)) return Array.from(v, toJsonValue);
  if (typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) if (x !== undefined) o[k] = toJsonValue(x);
    return o;
  }
  return v;
}

export function duplicateKeyError(err, collection) {
  const e = new Error(`E11000 duplicate key error collection: ${collection} ${err?.meta?.target ? 'index: ' + err.meta.target : ''}`.trim());
  e.code = 11000;
  e.name = 'MongoServerError';
  e.keyPattern = Array.isArray(err?.meta?.target) ? Object.fromEntries(err.meta.target.map((k) => [k, 1])) : undefined;
  e.cause = err;
  return e;
}

class ArrayCursor {
  constructor(producer) {
    this._producer = producer;
    this._docs = null;
  }
  async _load() {
    if (!this._docs) this._docs = await this._producer();
    return this._docs;
  }
  toArray() { return this._load(); }
  async next() { const d = await this._load(); return d.length ? d.shift() : null; }
  async hasNext() { const d = await this._load(); return d.length > 0; }
  async close() { this._docs = []; }
  async explain() { return { sql: true }; }
  async *[Symbol.asyncIterator]() { for (const d of await this._load()) yield d; }
  stream() {
    const self = this;
    return Readable.from((async function* gen() { for (const d of await self._load()) yield d; })(), { objectMode: true });
  }
  // chainable no-ops used by some callers
  batchSize() { return this; }
  maxTimeMS() { return this; }
}

export class SqlCollection {
  constructor({ name, prisma, modelInfo }) {
    this.collectionName = name;
    this.name = name;
    this.namespace = `edvora.${name}`;
    this.prisma = prisma;
    this.info = modelInfo; // { delegate, fields: Map(name -> {type, isRequired, hasDefault}) }
    this._warned = new Set();
  }

  get delegate() {
    if (!this.info) {
      throw new Error(`MySQL table for collection "${this.collectionName}" does not exist. Add the model to prisma/schema.prisma.`);
    }
    return this.prisma[this.info.delegate];
  }

  // ---------- row <-> document ----------
  toRow(doc) {
    const row = {};
    for (const [k, raw] of Object.entries(doc)) {
      if (k === '__v' || raw === undefined) continue;
      const key = k === '_id' ? 'id' : k;
      const f = this.info.fields.get(key);
      if (!f) {
        if (!this._warned.has(k)) {
          this._warned.add(k);
          console.warn(`[sql] ${this.collectionName}: field "${k}" has no column, not saved`);
        }
        continue;
      }
      row[key] = this.castColumn(f, raw);
    }
    return row;
  }

  castColumn(f, raw) {
    const v = normalize(raw);
    if (v === null) return f.type === 'Json' ? this.info.DbNull : null;
    switch (f.type) {
      case 'Json': return toJsonValue(v);
      case 'String':
        if (typeof v === 'string') return v;
        if (v instanceof Date) return v.toISOString();
        if (typeof v === 'object') return JSON.stringify(toJsonValue(v));
        return String(v);
      case 'Float':
      case 'Int':
      case 'Decimal': {
        const n = typeof v === 'number' ? v : Number(v);
        return Number.isFinite(n) ? n : null;
      }
      case 'Boolean': return Boolean(v);
      case 'DateTime': {
        const d = v instanceof Date ? v : new Date(v);
        return Number.isNaN(d.getTime()) ? null : d;
      }
      default: return v;
    }
  }

  fromRow(row) {
    if (!row) return row;
    const doc = { _id: row.id };
    for (const [k, v] of Object.entries(row)) {
      if (k === 'id' || v === null || v === undefined) continue;
      doc[k] = v;
    }
    return doc;
  }

  // ---------- filter push-down (best effort, always a superset) ----------
  // Returns { where, exact } where exact=true means SQL alone gives the exact Mongo result.
  pushdown(filter) {
    const where = {};
    let exact = true;
    for (const [key, cond] of Object.entries(filter || {})) {
      if (key === '$and' && Array.isArray(cond)) {
        const parts = cond.map((c) => this.pushdown(c));
        where.AND = parts.map((p) => p.where);
        if (parts.some((p) => !p.exact)) exact = false;
        continue;
      }
      if (key === '$or' && Array.isArray(cond)) {
        const parts = cond.map((c) => this.pushdown(c));
        if (parts.every((p) => p.exact)) where.OR = parts.map((p) => p.where);
        else exact = false;
        continue;
      }
      if (key.startsWith('$')) { exact = false; continue; }
      const col = key === '_id' ? 'id' : key;
      const f = this.info?.fields.get(col);
      if (!f || f.type === 'Json' || key.includes('.')) { exact = false; continue; }
      const t = this.translateCondition(f, cond);
      if (t === undefined) { exact = false; continue; }
      where[col] = t.value;
      if (!t.exact) exact = false;
    }
    return { where, exact };
  }

  translateCondition(f, cond) {
    const scalarOk = (v) => v === null || ['string', 'number', 'boolean'].includes(typeof v) || v instanceof Date;
    const cast = (v) => (v === null ? null : this.castColumn(f, v));
    // String equality in MySQL is case-insensitive with the default collation -> superset only.
    const eqExact = f.type !== 'String';
    if (cond instanceof RegExp) return undefined;
    if (scalarOk(cond)) {
      if (cond === null) return undefined; // Mongo null also matches "missing"; let mingo decide
      return { value: { equals: cast(cond) }, exact: eqExact };
    }
    if (!isPlainObject(cond)) return undefined;
    const out = {};
    let exact = eqExact;
    for (const [op, v] of Object.entries(cond)) {
      switch (op) {
        case '$eq': if (!scalarOk(v) || v === null) return undefined; out.equals = cast(v); break;
        case '$in':
          if (!Array.isArray(v) || !v.every((x) => scalarOk(x) && x !== null)) return undefined;
          out.in = v.map(cast);
          break;
        case '$gt': case '$gte': case '$lt': case '$lte':
          if (!scalarOk(v) || v === null) return undefined;
          out[op.slice(1)] = cast(v);
          if (f.type === 'String') exact = false;
          break;
        default:
          // $ne, $nin, $exists, $regex, $not, ... -> in memory
          exact = false;
      }
    }
    if (!Object.keys(out).length) return undefined;
    return { value: out, exact };
  }

  orderBy(sort) {
    if (!sort) return undefined;
    const entries = Array.isArray(sort) ? sort.map((s) => (Array.isArray(s) ? s : [s, 1])) : Object.entries(sort);
    const out = [];
    for (const [k, dir] of entries) {
      const col = k === '_id' ? 'id' : k;
      const f = this.info.fields.get(col);
      if (!f || f.type === 'Json') return null; // can't sort in SQL
      const d = dir === -1 || dir === 'desc' || dir === 'descending' ? 'desc' : 'asc';
      out.push({ [col]: d });
    }
    return out;
  }

  // ---------- core read ----------
  async select(filter = {}, options = {}) {
    const f = normalize(filter) || {};
    const { where, exact } = this.pushdown(f);
    const orderBy = this.orderBy(options.sort);
    const sqlPage = exact && orderBy !== null;
    const args = { where };
    if (sqlPage) {
      if (orderBy) args.orderBy = orderBy;
      if (options.skip) args.skip = options.skip;
      if (options.limit) args.take = options.limit;
    }
    const rows = await this.delegate.findMany(args);
    let docs = rows.map((r) => this.fromRow(r));
    if (!exact) docs = new Query(f, MINGO_OPTS).find(docs).all();
    if (!sqlPage) {
      if (options.sort) docs = sortDocs(docs, options.sort);
      if (options.skip) docs = docs.slice(options.skip);
      if (options.limit) docs = docs.slice(0, options.limit);
    }
    return docs;
  }

  project(docs, projection) {
    if (!projection || !Object.keys(projection).length) return docs;
    return new Query({}, MINGO_OPTS).find(docs, projection).all();
  }

  find(filter = {}, options = {}) {
    return new ArrayCursor(async () => this.project(await this.select(filter, options), options.projection));
  }

  async findOne(filter = {}, options = {}) {
    const docs = await this.select(filter, { ...options, limit: 1 });
    return docs.length ? this.project(docs, options.projection)[0] : null;
  }

  async countDocuments(filter = {}, options = {}) {
    const f = normalize(filter) || {};
    const { where, exact } = this.pushdown(f);
    if (exact && !options.skip && !options.limit) return this.delegate.count({ where });
    return (await this.select(f, options)).length;
  }

  async estimatedDocumentCount() { return this.delegate.count(); }

  async distinct(field, filter = {}) {
    const docs = await this.select(filter);
    const seen = new Map();
    for (const d of docs) {
      let v = getPath(d, field);
      const vals = Array.isArray(v) ? v : [v];
      for (const x of vals) {
        if (x === undefined) continue;
        const k = x instanceof Date ? `d:${x.getTime()}` : JSON.stringify(x);
        if (!seen.has(k)) seen.set(k, x);
      }
    }
    return [...seen.values()];
  }

  aggregate(pipeline = [], options = {}) {
    return new ArrayCursor(async () => {
      let stages = normalize(pipeline);
      let base = {};
      if (stages[0]?.$match) {
        base = stages[0].$match;
        stages = stages.slice(1);
      }
      const docs = await this.select(base);
      return new Aggregator(stages, MINGO_OPTS).run(docs);
    });
  }

  // ---------- writes ----------
  async insertOne(doc) {
    const d = normalize(doc);
    if (!d._id) d._id = newObjectIdHex();
    try {
      await this.delegate.create({ data: this.toRow(d) });
    } catch (err) {
      if (err?.code === 'P2002') throw duplicateKeyError(err, this.collectionName);
      throw err;
    }
    return { acknowledged: true, insertedId: doc._id ?? d._id };
  }

  async insertMany(docs, options = {}) {
    const insertedIds = {};
    let i = 0;
    for (const doc of docs) {
      try {
        const r = await this.insertOne(doc);
        insertedIds[i] = r.insertedId;
      } catch (err) {
        if (options.ordered !== false) throw err;
      }
      i += 1;
    }
    return { acknowledged: true, insertedCount: Object.keys(insertedIds).length, insertedIds };
  }

  async _writeDoc(before, after) {
    const data = {};
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const k of keys) {
      if (k === '_id') continue;
      const a = after[k];
      if (sameValue(before[k], a)) continue;
      const f = this.info.fields.get(k);
      if (!f) { this.toRow({ [k]: a }); continue; } // warns once
      data[k] = a === undefined ? (f.type === 'Json' ? this.info.DbNull : null) : this.castColumn(f, a);
    }
    if (!Object.keys(data).length) return false;
    if (this.info.fields.has('updatedAt') && !('updatedAt' in data) && this.info.fields.get('updatedAt').isUpdatedAt) data.updatedAt = new Date();
    try {
      await this.delegate.update({ where: { id: String(before._id) }, data });
    } catch (err) {
      if (err?.code === 'P2002') throw duplicateKeyError(err, this.collectionName);
      throw err;
    }
    return true;
  }

  _upsertSeed(filter, update) {
    const seed = {};
    for (const [k, v] of Object.entries(normalize(filter) || {})) {
      if (k.startsWith('$')) continue;
      if (isPlainObject(v) && Object.keys(v).some((x) => x.startsWith('$'))) {
        if ('$eq' in v) setPath(seed, k, v.$eq);
        continue;
      }
      setPath(seed, k, v);
    }
    return seed;
  }

  async _update(filter, updateExpr, options, many) {
    const expr = normalize(updateExpr);
    const isPipeline = Array.isArray(expr);
    const isOperator = !isPipeline && Object.keys(expr || {}).some((k) => k.startsWith('$'));
    const docs = await this.select(filter, many ? {} : { limit: 1, sort: options.sort });
    let modified = 0;
    const results = [];
    for (const doc of docs) {
      const before = structuredClone(doc);
      let after;
      if (isPipeline) after = new Aggregator(expr, MINGO_OPTS).run([doc])[0];
      else if (isOperator) {
        const { $setOnInsert, ...rest } = expr;
        after = doc;
        applyOps(after, rest, options.arrayFilters);
      } else after = { ...expr, _id: doc._id };
      if (await this._writeDoc(before, after)) modified += 1;
      results.push({ before, after });
    }
    let upsertedId = null;
    if (!docs.length && options.upsert) {
      let seed = this._upsertSeed(filter, expr);
      if (isOperator) {
        const { $setOnInsert, ...rest } = expr;
        applyOps(seed, rest, options.arrayFilters);
        if ($setOnInsert) applyOps(seed, { $set: $setOnInsert });
      } else if (!isPipeline) seed = { ...seed, ...expr };
      if (!seed._id) seed._id = newObjectIdHex();
      await this.insertOne(seed);
      upsertedId = seed._id;
      results.push({ before: null, after: seed });
    }
    return { matched: docs.length, modified, upsertedId, results };
  }

  async updateOne(filter, update, options = {}) {
    const r = await this._update(filter, update, options, false);
    return { acknowledged: true, matchedCount: r.matched, modifiedCount: r.modified, upsertedCount: r.upsertedId ? 1 : 0, upsertedId: r.upsertedId };
  }

  async updateMany(filter, update, options = {}) {
    const r = await this._update(filter, update, options, true);
    return { acknowledged: true, matchedCount: r.matched, modifiedCount: r.modified, upsertedCount: r.upsertedId ? 1 : 0, upsertedId: r.upsertedId };
  }

  async replaceOne(filter, replacement, options = {}) {
    return this.updateOne(filter, replacement, options);
  }

  async findOneAndUpdate(filter, update, options = {}) {
    const r = await this._update(filter, update, options, false);
    const hit = r.results[0];
    let value = null;
    if (hit) {
      const after = options.returnDocument === 'after' || options.returnOriginal === false;
      value = after ? hit.after : hit.before;
      if (value) value = this.project([value], options.projection)[0];
    }
    if (options.includeResultMetadata) {
      return { value, ok: 1, lastErrorObject: { n: hit ? 1 : 0, updatedExisting: r.matched > 0, upserted: r.upsertedId || undefined } };
    }
    return value;
  }

  async findOneAndReplace(filter, replacement, options = {}) {
    return this.findOneAndUpdate(filter, replacement, options);
  }

  async findOneAndDelete(filter, options = {}) {
    const doc = await this.findOne(filter, { sort: options.sort });
    if (doc) await this.delegate.delete({ where: { id: String(doc._id) } });
    const value = doc ? this.project([doc], options.projection)[0] : null;
    return options.includeResultMetadata ? { value, ok: 1 } : value;
  }

  async deleteOne(filter = {}) {
    const doc = await this.findOne(filter);
    if (!doc) return { acknowledged: true, deletedCount: 0 };
    await this.delegate.delete({ where: { id: String(doc._id) } });
    return { acknowledged: true, deletedCount: 1 };
  }

  async deleteMany(filter = {}) {
    const f = normalize(filter) || {};
    const { where, exact } = this.pushdown(f);
    if (exact) {
      const r = await this.delegate.deleteMany({ where });
      return { acknowledged: true, deletedCount: r.count };
    }
    const ids = (await this.select(f)).map((d) => String(d._id));
    if (!ids.length) return { acknowledged: true, deletedCount: 0 };
    const r = await this.delegate.deleteMany({ where: { id: { in: ids } } });
    return { acknowledged: true, deletedCount: r.count };
  }

  async bulkWrite(ops = [], options = {}) {
    const res = { insertedCount: 0, matchedCount: 0, modifiedCount: 0, deletedCount: 0, upsertedCount: 0, insertedIds: {}, upsertedIds: {} };
    let i = 0;
    for (const op of ops) {
      try {
        if (op.insertOne) { const r = await this.insertOne(op.insertOne.document); res.insertedCount += 1; res.insertedIds[i] = r.insertedId; }
        else if (op.updateOne) { const r = await this.updateOne(op.updateOne.filter, op.updateOne.update, op.updateOne); res.matchedCount += r.matchedCount; res.modifiedCount += r.modifiedCount; if (r.upsertedId) { res.upsertedCount += 1; res.upsertedIds[i] = r.upsertedId; } }
        else if (op.updateMany) { const r = await this.updateMany(op.updateMany.filter, op.updateMany.update, op.updateMany); res.matchedCount += r.matchedCount; res.modifiedCount += r.modifiedCount; }
        else if (op.replaceOne) { const r = await this.replaceOne(op.replaceOne.filter, op.replaceOne.replacement, op.replaceOne); res.matchedCount += r.matchedCount; res.modifiedCount += r.modifiedCount; }
        else if (op.deleteOne) { const r = await this.deleteOne(op.deleteOne.filter); res.deletedCount += r.deletedCount; }
        else if (op.deleteMany) { const r = await this.deleteMany(op.deleteMany.filter); res.deletedCount += r.deletedCount; }
      } catch (err) {
        if (options.ordered !== false) throw err;
      }
      i += 1;
    }
    return { ...res, isOk: () => true, ok: 1, getWriteErrors: () => [] };
  }

  // ---------- index / admin no-ops (the schema is managed by Prisma) ----------
  async createIndex() { return 'sql'; }
  async createIndexes() { return []; }
  async dropIndex() { return {}; }
  async dropIndexes() { return true; }
  listIndexes() { return new ArrayCursor(async () => []); }
  async indexes() { return []; }
  async indexInformation() { return {}; }
  async drop() { await this.delegate.deleteMany({}); return true; }
  watch() { throw new Error('Change streams are not supported on MySQL'); }
}

function applyOps(doc, expr, arrayFilters) {
  for (const [op, val] of Object.entries(expr || {})) {
    if (val == null || (typeof val === 'object' && !Object.keys(val).length)) continue;
    applyUpdate(doc, { [op]: val }, arrayFilters, undefined, { cloneMode: 'none' });
  }
  return doc;
}
function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function setPath(obj, path, value) {
  const parts = path.split('.');
  let o = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (!isPlainObject(o[parts[i]])) o[parts[i]] = {};
    o = o[parts[i]];
  }
  o[parts[parts.length - 1]] = value;
}
function sameValue(a, b) {
  if (a === b) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (a == null || b == null) return a == b; // eslint-disable-line eqeqeq
  if (typeof a === 'object' || typeof b === 'object') {
    try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
  }
  return false;
}
function cmp(a, b) {
  if (a === b) return 0;
  if (a === undefined || a === null) return -1;
  if (b === undefined || b === null) return 1;
  if (a instanceof Date) a = a.getTime();
  if (b instanceof Date) b = b.getTime();
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
}
function sortDocs(docs, sort) {
  const entries = Array.isArray(sort) ? sort.map((s) => (Array.isArray(s) ? s : [s, 1])) : Object.entries(sort);
  const spec = entries.map(([k, d]) => [k, d === -1 || d === 'desc' || d === 'descending' ? -1 : 1]);
  return [...docs].sort((x, y) => {
    for (const [k, d] of spec) {
      const c = cmp(getPath(x, k), getPath(y, k));
      if (c) return c * d;
    }
    return 0;
  });
}
