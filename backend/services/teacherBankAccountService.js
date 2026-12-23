import Employee from '../models/Employee.js';
import TeacherBankAccount from '../models/TeacherBankAccount.js';

// The bank accounts students may see, from Map(teacherId -> subject names).
// Blocked teachers and teachers without an account are left out, and no ids are returned.
export const listBankAccounts = async (subjectsByTeacher) => {
  const ids = [...subjectsByTeacher.keys()];
  if (!ids.length) return [];
  const [teachers, bankDocs] = await Promise.all([
    Employee.find({ _id: { $in: ids }, status: 'active' }).select('name').lean(),
    TeacherBankAccount.find({ teacherId: { $in: ids } }).lean()
  ]);
  const nameById = new Map(teachers.map((t) => [String(t._id), t.name]));
  const accountsById = new Map(bankDocs.map((d) => [String(d.teacherId), d.accounts || []]));
  return ids
    .filter((id) => nameById.has(id) && accountsById.get(id)?.length)
    .map((id) => ({
      teacher: nameById.get(id),
      subjects: subjectsByTeacher.get(id),
      accounts: accountsById.get(id).map(({ bankName, branchName, accountName, accountNumber }) =>
        ({ bankName, branchName: branchName || '', accountName, accountNumber }))
    }));
};
