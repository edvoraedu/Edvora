// Create a super admin, or set a new password on an existing one.
// Run from the backend folder: npm run create-admin
// It uses the database in backend/.env, asks before changing anything and
// checks the saved password at the end.
import readline from 'readline';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Admin from '../models/Admin.js';
import Employee from '../models/Employee.js';
import AuditLog from '../models/AuditLog.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: Boolean(process.stdin.isTTY) });
let hidden = false;
const write = rl._writeToOutput?.bind(rl);
if (write) rl._writeToOutput = (text) => { if (!hidden) write(text); };

const lines = [];
const waiting = [];
let closed = false;
rl.on('line', (line) => (waiting.length ? waiting.shift()(line) : lines.push(line)));
rl.on('close', () => {
  closed = true;
  waiting.splice(0).forEach((resolve) => resolve(''));
});
const nextLine = () => {
  if (lines.length) return Promise.resolve(lines.shift());
  return closed ? Promise.resolve('') : new Promise((resolve) => waiting.push(resolve));
};
const ask = async (question, hide = false) => {
  process.stdout.write(question);
  hidden = hide;
  const answer = await nextLine();
  hidden = false;
  if (hide) process.stdout.write('\n');
  return answer;
};

const run = async () => {
  if (!(await connectDB())) throw new Error('Could not connect to the database. Nothing was changed.');

  const email = (await ask('Super admin email: ')).trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('That is not a valid email. Nothing was changed.');
  if (await Employee.exists({ email })) {
    throw new Error('A teacher or staff account already uses this email. Use another email. Nothing was changed.');
  }

  let admin = await Admin.findOne({ email }).select('+password');
  console.log(admin
    ? `Found "${admin.name}" (${admin.role}, ${admin.status}). It will get a new password and become an active super admin.`
    : 'No account has this email. A new super admin will be created.');

  const isNew = !admin;
  const password = await ask('New password (at least 8 characters, not shown): ', true);
  if (password.length < 8) throw new Error('The password must be at least 8 characters. Nothing was changed.');
  if (password !== (await ask('Type it again: ', true))) throw new Error('The passwords do not match. Nothing was changed.');
  if ((await ask('Type YES to save: ')).trim() !== 'YES') throw new Error('Cancelled. Nothing was changed.');

  if (!admin) admin = new Admin({ name: 'Super Admin', email });
  admin.password = password; // hashed by the Admin pre-save hook
  admin.role = 'super_admin';
  admin.status = 'active';
  await admin.save();
  await AuditLog.create({
    action: isNew ? 'Created super_admin account' : 'Set a super admin password',
    category: 'admin',
    actorRole: 'system',
    actorName: 'Server command (create-admin)',
    targetType: 'Admin',
    targetId: String(admin._id),
    targetName: admin.name,
    details: admin.email,
    important: true
  }).catch((err) => console.error('Not added to the audit log:', err.message));

  const saved = await Admin.findOne({ email }).select('+password');
  if (!saved || !(await saved.comparePassword(password))) throw new Error('Saved, but the password check failed. Do not rely on this account.');
  console.log(`Done. ${email} is an active super admin and the password was checked.`);
};

let exitCode = 0;
try {
  await run();
} catch (err) {
  console.error(err.message);
  exitCode = 1;
}
rl.close();
await mongoose.disconnect().catch(() => {});
process.exit(exitCode);
