// Generates a Prisma (MySQL) schema from the Mongoose models.
// Usage (from backend/): npm run db:schema   (= node scripts/sql/genSchema.mjs models > prisma/schema.prisma)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';

const modelsDir = path.resolve(process.argv[2]);
const files = fs.readdirSync(modelsDir).filter((f) => f.endsWith('.js')).sort();
for (const f of files) await import(pathToFileURL(path.join(modelsDir, f)).href);

// Long free-text fields -> TEXT
const TEXT_FIELDS = new Set([
  'description', 'content', 'bio', 'bioSinhala', 'classDescription', 'classDescriptionSinhala',
  'subjectIntroduction', 'subjectIntroductionSinhala', 'instructions', 'message', 'details', 'notes',
  'syllabus', 'reason', 'feedback', 'textSubmission', 'userAgent', 'lastError', 'address',
  'guardianAddress', 'qualifications', 'specialNeedsDetails', 'rejectionReason', 'idCardRequestNotes',
  'questionText', 'answer', 'comments', 'recording', 'onlineLink', 'videoUrl', 'originalVideoUrl',
  'videoHlsUrl', 'videoDashUrl', 'fileUrl', 'profileImage', 'thumbnail', 'image', 'classLogo',
  'recording_thumbnail', 'videoThumbnail', 'zoomJoinUrl', 'attachment', 'instituteLogo',
]);

const out = [];
out.push(`// Generated from the Mongoose models by scripts/sql/genSchema.mjs (npm run db:schema).
// ids are strings so existing MongoDB ObjectIds (24 hex chars) carry over unchanged.
// Embedded arrays / sub-documents are stored as JSON columns.

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider     = "mysql"
  url          = env("DATABASE_URL")
  relationMode = "prisma"
}
`);

const report = [];
for (const name of mongoose.modelNames().sort()) {
  const model = mongoose.model(name);
  const schema = model.schema;
  const lines = [];
  const indexes = [];
  const seenTop = new Set();
  lines.push(`  id String @id @default(cuid()) @db.VarChar(36)`);
  const jsonCols = [];

  for (const [p, st] of Object.entries(schema.paths)) {
    if (p === '_id' || p === '__v') continue;
    const top = p.split('.')[0];
    if (p.includes('.')) {
      // nested object (e.g. permissions.Dashboard) -> one JSON column for the top key
      if (!seenTop.has(top)) {
        seenTop.add(top);
        lines.push(`  ${top} Json?`);
        jsonCols.push(top);
      }
      continue;
    }
    seenTop.add(top);
    const inst = st.instance;
    const required = !!st.isRequired;
    const def = st.defaultValue;
    let type;
    let attrs = [];
    if (inst === 'Array' || inst === 'DocumentArray' || inst === 'Mixed' || inst === 'Embedded' || inst === 'Map') {
      lines.push(`  ${p} Json?`);
      jsonCols.push(p);
      continue;
    }
    if (inst === 'String') {
      type = 'String';
      attrs.push(TEXT_FIELDS.has(p) ? '@db.Text' : '@db.VarChar(255)');
      if (typeof def === 'string' && !TEXT_FIELDS.has(p)) attrs.unshift(`@default(${JSON.stringify(def)})`);
    } else if (inst === 'ObjectId') {
      type = 'String';
      attrs.push('@db.VarChar(36)');
    } else if (inst === 'Number') {
      type = 'Float';
      if (typeof def === 'number') attrs.unshift(`@default(${def})`);
    } else if (inst === 'Boolean') {
      type = 'Boolean';
      if (typeof def === 'boolean') attrs.unshift(`@default(${def})`);
    } else if (inst === 'Date') {
      type = 'DateTime';
      if (def === Date.now || (p === 'createdAt')) attrs.unshift('@default(now())');
      if (p === 'updatedAt') attrs = ['@updatedAt'];
      attrs.push('@db.DateTime(3)');
    } else {
      report.push(`${name}.${p}: unhandled ${inst}`);
      lines.push(`  ${p} Json?`);
      continue;
    }
    // Everything optional except id: Mongo data is loose; validation stays in the app.
    const hasDefault = attrs.some((a) => a.startsWith('@default') || a === '@updatedAt');
    const opt = required && hasDefault ? '' : '?';
    lines.push(`  ${p} ${type}${opt} ${attrs.join(' ')}`.trimEnd());
  }
  if (schema.options.timestamps) {
    if (!seenTop.has('createdAt')) lines.push(`  createdAt DateTime @default(now()) @db.DateTime(3)`);
    if (!seenTop.has('updatedAt')) lines.push(`  updatedAt DateTime @updatedAt @db.DateTime(3)`);
  }
  // fix timestamp fields to non-null
  for (let i = 0; i < lines.length; i++) {
    lines[i] = lines[i].replace(/^  (createdAt) DateTime\? /, '  $1 DateTime ').replace(/^  (updatedAt) DateTime\? /, '  $1 DateTime ');
  }
  for (const [fields, opts] of schema.indexes()) {
    const keys = Object.keys(fields);
    if (Object.values(fields).includes('text')) continue; // full-text: handled with LIKE
    if (keys.some((k) => jsonCols.includes(k.split('.')[0]))) continue;
    const kind = opts?.unique && !opts.partialFilterExpression ? '@@unique' : '@@index';
    indexes.push(`  ${kind}([${keys.join(', ')}])`);
  }
  // single-field `index: true`
  for (const [p, st] of Object.entries(schema.paths)) {
    if (st.options?.index === true && !p.includes('.')) indexes.push(`  @@index([${p}])`);
  }
  const table = model.collection.collectionName;
  out.push(`model ${name} {\n${lines.join('\n')}\n${[...new Set(indexes)].join('\n')}${indexes.length ? '\n' : ''}\n  @@map("${table}")\n}\n`);
}
process.stdout.write(out.join('\n'));
if (report.length) console.error(report.join('\n'));
