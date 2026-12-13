// Copies every collection from MongoDB (Atlas) into the MySQL database defined by prisma/schema.prisma.
//
// Usage (from backend/):
//   MONGO_URI="mongodb+srv://..." DATABASE_URL="mysql://user:pass@host:3306/db" \
//     node scripts/migrateMongoToMysql.js [--wipe] [--dry-run]
//
// - Read-only on MongoDB. Never deletes anything there.
// - ObjectIds become their 24-char hex string, so every id and reference stays the same.
// - Sub-documents / arrays go into JSON columns (nested ObjectIds -> strings, Dates -> ISO strings).
// - Fields that exist in Mongo but not in the SQL schema are reported, not copied.
// - --wipe empties the MySQL tables first so the script can be re-run.
import 'dotenv/config';
import { MongoClient, ObjectId } from 'mongodb';
import { PrismaClient, Prisma } from '@prisma/client';

const args = new Set(process.argv.slice(2));
const WIPE = args.has('--wipe');
const DRY = args.has('--dry-run');
const BATCH = 500;

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error('MONGO_URI is not set');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

const prisma = new PrismaClient();

const isOid = (v) => v instanceof ObjectId || v?._bsontype === 'ObjectId' || v?._bsontype === 'ObjectID';

// Deep-convert a value for a JSON column.
function toJson(v) {
  if (v === null || v === undefined) return v ?? null;
  if (isOid(v)) return v.toHexString();
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(toJson);
  if (v?._bsontype === 'Decimal128' || v?._bsontype === 'Long' || v?._bsontype === 'Double' || v?._bsontype === 'Int32') return Number(v.toString());
  if (Buffer.isBuffer(v) || v?._bsontype === 'Binary') return null;
  if (typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) {
      if (k === '__v') continue;
      o[k] = toJson(x);
    }
    return o;
  }
  return v;
}

function toScalar(field, v) {
  if (v === undefined || v === null) return null;
  switch (field.type) {
    case 'String':
      if (isOid(v)) return v.toHexString();
      if (Array.isArray(v) || typeof v === 'object') {
        if (v instanceof Date) return v.toISOString();
        return JSON.stringify(toJson(v));
      }
      return String(v);
    case 'Float':
    case 'Int': {
      const n = Number(v?.toString?.() ?? v);
      return Number.isFinite(n) ? n : null;
    }
    case 'Boolean':
      if (typeof v === 'boolean') return v;
      if (v === 'true' || v === 1) return true;
      if (v === 'false' || v === 0) return false;
      return null;
    case 'DateTime': {
      const d = v instanceof Date ? v : new Date(v);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    case 'Json':
      return toJson(v);
    default:
      return v;
  }
}

async function main() {
  const mongo = new MongoClient(MONGO_URI);
  await mongo.connect();
  const db = mongo.db();
  const existing = new Set((await db.listCollections().toArray()).map((c) => c.name));
  console.log(`MongoDB database: ${db.databaseName} (${existing.size} collections)`);

  const models = Prisma.dmmf.datamodel.models;
  const covered = new Set();
  const summary = [];

  if (WIPE && !DRY) {
    for (const m of models) await prisma[delegateName(m.name)].deleteMany({});
    console.log('MySQL tables emptied (--wipe).');
  }

  for (const m of models) {
    const collection = m.dbName || m.name;
    covered.add(collection);
    if (!existing.has(collection)) {
      summary.push({ model: m.name, collection, mongo: 0, copied: 0, note: 'no collection' });
      continue;
    }
    const fields = Object.fromEntries(m.fields.filter((f) => f.kind === 'scalar').map((f) => [f.name, f]));
    const unknown = new Map();
    const delegate = prisma[delegateName(m.name)];
    const total = await db.collection(collection).countDocuments();
    let copied = 0;
    let failed = 0;
    let batch = [];

    const flush = async () => {
      if (!batch.length || DRY) {
        copied += DRY ? batch.length : 0;
        batch = [];
        return;
      }
      try {
        const r = await delegate.createMany({ data: batch, skipDuplicates: true });
        copied += r.count;
      } catch (e) {
        // fall back to row by row so one bad row does not stop the rest
        for (const row of batch) {
          try {
            await delegate.create({ data: row });
            copied += 1;
          } catch (err) {
            failed += 1;
            console.warn(`  ! ${m.name} ${row.id}: ${err.message.split('\n').slice(-1)[0]}`);
          }
        }
      }
      batch = [];
    };

    for await (const doc of db.collection(collection).find({})) {
      const row = {};
      for (const [k, v] of Object.entries(doc)) {
        if (k === '__v') continue;
        const key = k === '_id' ? 'id' : k;
        const f = fields[key];
        if (!f) {
          unknown.set(k, (unknown.get(k) || 0) + 1);
          continue;
        }
        const val = toScalar(f, v);
        if (val === null && f.isRequired) continue; // let the column default apply
        row[key] = val === null && f.type === 'Json' ? Prisma.DbNull : val;
      }
      batch.push(row);
      if (batch.length >= BATCH) await flush();
    }
    await flush();
    summary.push({
      model: m.name,
      collection,
      mongo: total,
      copied,
      failed,
      note: unknown.size ? `not copied: ${[...unknown.keys()].join(', ')}` : '',
    });
  }

  const leftover = [...existing].filter((c) => !covered.has(c) && !c.startsWith('system.'));
  console.table(summary);
  if (leftover.length) console.log('Collections with no SQL table (not copied):', leftover.join(', '));
  const bad = summary.filter((s) => s.failed || (!DRY && s.copied < s.mongo));
  console.log(bad.length ? `\nCheck these: ${bad.map((b) => b.model).join(', ')}` : '\nAll rows copied.');
  await mongo.close();
  await prisma.$disconnect();
}

function delegateName(name) {
  return name.charAt(0).toLowerCase() + name.slice(1);
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
