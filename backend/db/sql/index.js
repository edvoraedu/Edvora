// Plugs the MySQL tables into Mongoose, so every existing Mongoose model, controller and
// route keeps working unchanged while the data lives in MySQL (via Prisma).
import { PrismaClient, Prisma } from '@prisma/client';
import { SqlCollection } from './collection.js';

let prisma = null;

export function getPrisma() {
  if (!prisma) prisma = new PrismaClient({ log: process.env.PRISMA_LOG ? ['query', 'warn', 'error'] : ['warn'] });
  return prisma;
}

function buildModelIndex() {
  const index = new Map();
  for (const m of Prisma.dmmf.datamodel.models) {
    const fields = new Map();
    for (const f of m.fields) {
      if (f.kind !== 'scalar') continue;
      fields.set(f.name, { type: f.type, isRequired: f.isRequired, isUpdatedAt: !!f.isUpdatedAt });
    }
    index.set(m.dbName || m.name, {
      delegate: m.name.charAt(0).toLowerCase() + m.name.slice(1),
      fields,
      DbNull: Prisma.DbNull,
    });
  }
  return index;
}

class SqlDb {
  constructor(client, databaseName) {
    this.client = client;
    this.databaseName = databaseName;
    this.models = buildModelIndex();
    this.collections = new Map();
  }
  collection(name) {
    if (!this.collections.has(name)) {
      this.collections.set(name, new SqlCollection({ name, prisma: this.client, modelInfo: this.models.get(name) }));
    }
    return this.collections.get(name);
  }
  async listCollections() { return { toArray: async () => [...this.models.keys()].map((name) => ({ name, type: 'collection' })) }; }
  async createCollection(name) { return this.collection(name); }
  async dropDatabase() { throw new Error('dropDatabase is disabled on MySQL'); }
  admin() { return { ping: async () => ({ ok: 1 }), command: async () => ({ ok: 1 }) }; }
  async command() { return { ok: 1 }; }
}

export async function connectMySQL(mongoose) {
  const client = getPrisma();
  await client.$connect();
  const [{ v }] = await client.$queryRawUnsafe('SELECT VERSION() AS v');

  // Tables/indexes come from prisma/schema.prisma, never from Mongoose.
  mongoose.set('autoIndex', false);
  mongoose.set('autoCreate', false);

  const conn = mongoose.connection;
  const db = new SqlDb(client, 'edvora');
  conn.db = db;
  conn.client = { db: () => db, close: async () => client.$disconnect(), s: { options: {} } };
  conn.name = 'edvora';
  conn.host = 'mysql';
  conn.onOpen();
  return { version: v };
}
