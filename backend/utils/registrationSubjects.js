import Subject from '../models/Subject.js';
import GradeSubject from '../models/GradeSubject.js';
import '../models/Grade.js';

// ============================================================================
// Subjects a student may pick on the public registration form.
// A/L students pick a stream first and only see that stream's subjects; other
// grades see the subjects added for their grade. No teacher is chosen there:
// the admin adds the student to a class after approval.
// ============================================================================

const PHYSICS = { label: 'Physics' };
const CHEMISTRY = { label: 'Chemistry' };

// `value` is the stream name used in Grades & Subjects, `label` is what students see.
// Streams with `subjects` show exactly that list, in that order. `aliases` are other
// spellings the same subject may have been given in Grades & Subjects.
// Streams without `subjects` show whatever was added for them there.
const REGISTRATION_STREAMS = [
  {
    value: 'Biological Science',
    label: 'Biology',
    subjects: [{ label: 'Biology', aliases: ['Bio'] }, PHYSICS, CHEMISTRY]
  },
  {
    value: 'Physical Science',
    label: 'Maths',
    subjects: [
      { label: 'Combined Maths', aliases: ['Combined Mathematics', 'Combined Math', 'Maths', 'Mathematics'] },
      PHYSICS,
      CHEMISTRY
    ]
  },
  {
    value: 'Technology',
    label: 'Technology',
    subjects: [
      { label: 'Science for Technology', aliases: ['SFT', 'Science for Technology (SFT)'] },
      { label: 'Engineering Technology', aliases: ['ET', 'Engineering Tech'] },
      {
        label: 'Bio System Technology',
        aliases: ['BST', 'Bio Systems Technology', 'Bio System Tech', 'Bio Systems Tech']
      },
      {
        label: 'IT',
        aliases: ['ICT', 'Information Technology', 'Information and Communication Technology']
      },
      { label: 'Agriculture', aliases: ['Agri', 'Agricultural Science'] }
    ]
  },
  { value: 'Commerce', label: 'Commerce' },
  { value: 'Arts', label: 'Arts' }
];

const keyOf = (v) => String(v || '').toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{M}\p{N}]/gu, '');

const gradeKey = (raw) => {
  const s = String(raw || '').trim().toLowerCase();
  if (/^(o\/l|ol|grade\s*11|11)$/.test(s)) return 'o/l';
  if (/^(a\/l|al|grade\s*1[23]|1[23])$/.test(s)) return 'a/l';
  return s.replace(/^grade\s*/, '');
};

const findStream = (raw) => {
  const k = keyOf(raw);
  return REGISTRATION_STREAMS.find((s) => keyOf(s.value) === k || keyOf(s.label) === k) || null;
};

const streamsOf = (doc) => {
  const list = Array.isArray(doc.streams) && doc.streams.length ? doc.streams : String(doc.stream || '').split(',');
  return list.map(keyOf).filter(Boolean);
};

// Every active subject: catalog entries (Grades & Subjects) and teacher allocations
const loadOffered = async () => {
  const active = { status: { $ne: 'inactive' } };
  const [catalog, allocations] = await Promise.all([
    GradeSubject.find(active).populate('gradeId', 'name').sort({ name: 1 }).lean(),
    Subject.find(active).select('name grade stream streams monthlyFee price conductedBy').sort({ name: 1 }).lean()
  ]);
  const shape = (doc, grade, teacherId) => ({
    id: String(doc._id),
    name: String(doc.name || '').trim(),
    key: keyOf(doc.name),
    grade: gradeKey(grade),
    streams: streamsOf(doc),
    fee: Number(doc.monthlyFee || doc.price || 0),
    teacherId
  });
  return [
    ...catalog.map((c) => shape(c, c.gradeId?.name, '')),
    ...allocations.map((s) => shape(s, s.grade, String(s.conductedBy || '')))
  ].filter((s) => s.name && s.grade);
};

const uniqueByName = (items) => {
  const seen = new Map();
  items.forEach((s) => { if (!seen.has(s.key)) seen.set(s.key, { name: s.name, label: s.name }); });
  return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label));
};

// `name` is saved on the student. It is the admin's own spelling when the subject exists
// in Grades & Subjects, because classes are matched to students by subject name.
const subjectsForStream = (stream, offered) => {
  const al = offered.filter((s) => s.grade === 'a/l');
  if (!stream.subjects) {
    const wanted = [keyOf(stream.value), 'common'];
    return uniqueByName(al.filter((s) => s.streams.some((st) => wanted.includes(st))));
  }
  return stream.subjects.map(({ label, aliases = [] }) => {
    // The label itself wins over an alias when both exist
    const match = [label, ...aliases].map((n) => al.find((s) => s.key === keyOf(n))).find(Boolean);
    // keys: every accepted spelling, so the home page can find this subject's classes
    return { name: match?.name || label, label, keys: [label, ...aliases].map(keyOf) };
  });
};

const eligibleSubjects = (grade, stream, offered) => {
  const g = gradeKey(grade);
  if (g !== 'a/l') return uniqueByName(offered.filter((s) => s.grade === g));
  const st = findStream(stream);
  return st ? subjectsForStream(st, offered) : [];
};

// What the registration form shows. The home page uses the `fixed` streams too, so a
// stream lists the same subjects in both places.
export const getRegistrationOptions = async (grades) => {
  const offered = await loadOffered();
  return {
    streams: REGISTRATION_STREAMS.map((s) => ({
      value: s.value,
      label: s.label,
      fixed: Boolean(s.subjects),
      subjects: subjectsForStream(s, offered)
    })),
    grades: Object.fromEntries(
      grades.filter((g) => gradeKey(g) !== 'a/l').map((g) => [g, eligibleSubjects(g, '', offered)])
    )
  };
};

// The chosen subjects this student may pick, each with the teacher allocations offering it
const pickSubjects = async ({ grade, stream, names }) => {
  const offered = await loadOffered();
  const wanted = new Set(names.map(keyOf));
  const g = gradeKey(grade);
  const streamKey = keyOf(findStream(stream)?.value);
  return eligibleSubjects(grade, stream, offered)
    .map((s) => ({ ...s, keys: [keyOf(s.name), ...(s.keys || [])] }))
    .filter((s) => s.keys.some((k) => wanted.has(k)))
    .map((p) => ({
      ...p,
      taught: offered.filter((s) =>
        s.teacherId && s.grade === g && p.keys.includes(s.key) &&
        (g !== 'a/l' || !s.streams.length || s.streams.includes(streamKey) || s.streams.includes('common')))
    }));
};

// Checks the names sent by the form against what this student may pick.
// `subjectIds` holds a subject only when exactly one teacher offers it, so there is
// nothing to choose; otherwise the admin decides which teacher's class to use.
export const resolveRegistrationSubjects = async ({ grade, stream, names }) => {
  const picked = await pickSubjects({ grade, stream, names });
  return {
    names: picked.map((p) => p.name),
    subjectIds: picked
      .map((p) => p.taught.filter((s) => s.key === keyOf(p.name)))
      .filter((taught) => taught.length === 1)
      .map(([only]) => only.id)
  };
};

// Teachers of the chosen subjects: Map(teacherId -> subject labels), in the order shown on the form
export const getTeachersOfSubjects = async ({ grade, stream, names }) => {
  const teachers = new Map();
  (await pickSubjects({ grade, stream, names })).forEach((p) => {
    p.taught.forEach(({ teacherId }) => {
      const labels = teachers.get(teacherId) || [];
      if (!labels.includes(p.label)) teachers.set(teacherId, [...labels, p.label]);
    });
  });
  return teachers;
};

export const canonicalStream = (raw) => findStream(raw)?.value || String(raw || '').trim();

// Monthly fee per subject name (lowercase) for a grade. Used for students whose teacher
// is not decided yet, so their fee still shows. Left out when teachers charge differently.
export const getMonthlyFeesByName = async (grade) => {
  const g = gradeKey(grade);
  const byName = new Map();
  (await loadOffered()).filter((s) => s.grade === g && s.fee > 0).forEach((s) => {
    const k = s.name.toLowerCase();
    if (!byName.has(k)) byName.set(k, new Set());
    byName.get(k).add(s.fee);
  });
  return new Map([...byName].filter(([, fees]) => fees.size === 1).map(([k, fees]) => [k, [...fees][0]]));
};
