import Subject from '../models/Subject.js';
import GradeSubject from '../models/GradeSubject.js';
import Course from '../models/Course.js';
import '../models/Grade.js';
import '../models/Employee.js';

// ============================================================================
// Subjects a student may pick on the public registration form.
// A/L students pick a stream first and only see that stream's subjects; other
// grades see the subjects added for their grade. Under each subject they pick the
// class(es) they want; approval gives access to exactly those classes. A subject
// without a published class can still be picked, and the admin adds the class later.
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

// A class's monthly fee: its own, or its subject's when the class has none. 0 = not set.
export const classFee = (course) =>
  Number(course?.price) || Number(course?.subjectId?.monthlyFee || course?.subjectId?.price) || 0;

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

// Every published class, with its subject and teacher
const loadClasses = async () => {
  const courses = await Course.find({ status: 'published' })
    .select('title grade stream streams batchYear classCategory medium classType price subjectId teacherId')
    .populate('subjectId', 'name grade monthlyFee price')
    .populate('teacherId', 'name nameWeb')
    .sort({ title: 1 })
    .lean();
  return courses.map((c) => ({
    id: String(c._id),
    title: c.title,
    teacher: c.teacherId?.nameWeb || c.teacherId?.name || '',
    batchYear: c.batchYear || '',
    category: c.classCategory || '',
    medium: c.medium || '',
    classType: c.classType || '',
    fee: classFee(c),
    teacherId: String(c.teacherId?._id || ''),
    subjectId: c.subjectId?._id ? String(c.subjectId._id) : '',
    subjectName: c.subjectId?.name || '',
    grade: gradeKey(c.grade || c.subjectId?.grade),
    streams: streamsOf(c).map((k) => keyOf(findStream(k)?.value)).filter(Boolean)
  }));
};

// Length of the longest of these spellings found as whole words in a class title
// ("SFT 2028 Theory"), 0 when there is none
const titleMatchLength = (title, keys) => {
  const words = String(title || '').split(/[^\p{L}\p{M}\p{N}&]+/u).filter(Boolean);
  let best = 0;
  for (let i = 0; i < words.length; i += 1) {
    for (let j = i + 1; j <= words.length; j += 1) {
      const key = keyOf(words.slice(i, j).join(''));
      if (key.length > best && keys.includes(key)) best = key.length;
    }
  }
  return best;
};

const keysOf = (subject) => [...new Set([keyOf(subject.name), ...(subject.keys || [])])];

const FIXED_SUBJECT_KEYS = REGISTRATION_STREAMS.flatMap((st) => st.subjects || [])
  .map(({ label, aliases = [] }) => [label, ...aliases].map(keyOf));

// The classes of one subject in a list. Same rules as the home page: many classes have
// no subject set, only a title, and then the longest subject name in the title wins.
const classesOfSubject = (subject, list, { g, stream, classes }) => {
  const keys = keysOf(subject);
  const rivals = [...list.map(keysOf), ...(g === 'a/l' ? FIXED_SUBJECT_KEYS : [])];
  const inStream = (c) => g !== 'a/l' || !c.streams.length || c.streams.includes(keyOf(stream?.value))
    || REGISTRATION_STREAMS.some((st) => c.streams.includes(keyOf(st.value)) && st.subjects?.some((s) => s.label === subject.label));
  return classes.filter((c) => {
    if (c.grade && c.grade !== g) return false;
    if (c.subjectName) return keys.includes(keyOf(c.subjectName));
    const length = inStream(c) ? titleMatchLength(c.title, keys) : 0;
    return length > 0 && rivals.every((r) => titleMatchLength(c.title, r) <= length);
  });
};

// Which of a student's subjects a class belongs to, so its fee and access follow that
// subject. Falls back to the class's own subject name or title.
export const subjectNameOfClass = (course, studentSubjects) => {
  const own = course?.subjectId?.name || course?.title || '';
  const names = studentSubjects.filter(Boolean);
  if (names.some((n) => n.toLowerCase().trim() === own.toLowerCase().trim())) return own;
  const scored = names.map((name) => {
    const k = keyOf(name);
    const keys = [k, ...FIXED_SUBJECT_KEYS.filter((group) => group.includes(k)).flat()];
    if (course?.subjectId?.name) return { name, length: keys.includes(keyOf(own)) ? 1 : 0 };
    return { name, length: titleMatchLength(own, keys) };
  }).sort((a, b) => b.length - a.length);
  return scored[0]?.length > 0 ? scored[0].name : own;
};

// The same key for every accepted spelling of a subject ("SFT", "Science for Technology")
export const subjectKey = (name) => {
  const k = keyOf(name);
  return FIXED_SUBJECT_KEYS.find((group) => group.includes(k))?.[0] || k;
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
  const [offered, classes] = await Promise.all([loadOffered(), loadClasses()]);
  const withClasses = (list, g, stream) => list.map((s) => ({
    ...s,
    classes: classesOfSubject(s, list, { g, stream, classes })
      .map(({ id, title, teacher, batchYear, category, medium, classType, fee }) =>
        ({ id, title, teacher, batchYear, category, medium, classType, fee }))
  }));
  return {
    streams: REGISTRATION_STREAMS.map((s) => ({
      value: s.value,
      label: s.label,
      fixed: Boolean(s.subjects),
      subjects: withClasses(subjectsForStream(s, offered), 'a/l', s)
    })),
    grades: Object.fromEntries(
      grades.filter((g) => gradeKey(g) !== 'a/l').map((g) => [g, withClasses(eligibleSubjects(g, '', offered), gradeKey(g))])
    )
  };
};

// A Physical class is held at the institute, so Online students cannot pick it. Physical
// students can pick every class.
export const isClassOpenTo = (course, studentMode) => studentMode !== 'online' || course.classType !== 'Physical';

// The chosen subjects this student may pick, each with the teacher allocations offering
// it and its published classes
const pickSubjects = async ({ grade, stream, names, studentMode = '' }) => {
  const [offered, allClasses] = await Promise.all([loadOffered(), loadClasses()]);
  const classes = allClasses.filter((c) => isClassOpenTo(c, studentMode));
  const wanted = new Set(names.map(keyOf));
  const g = gradeKey(grade);
  const st = findStream(stream);
  const streamKey = keyOf(st?.value);
  const eligible = eligibleSubjects(grade, stream, offered);
  return eligible
    .map((s) => ({ ...s, keys: keysOf(s) }))
    .filter((s) => s.keys.some((k) => wanted.has(k)))
    .map((p) => ({
      ...p,
      classes: classesOfSubject(p, eligible, { g, stream: st, classes }),
      taught: offered.filter((s) =>
        s.teacherId && s.grade === g && p.keys.includes(s.key) &&
        (g !== 'a/l' || !s.streams.length || s.streams.includes(streamKey) || s.streams.includes('common')))
    }));
};

// Checks the subjects and classes sent by the form against what this student may pick.
// `withoutClass`: subjects that have classes, but none was chosen.
// `subjectIds`: the subject of each chosen class. For a subject without a class, only when
// exactly one teacher offers it; otherwise the admin decides which teacher's class to use.
export const resolveRegistrationSubjects = async ({ grade, stream, names, classIds = [], studentMode = '' }) => {
  const wanted = new Set(classIds.map(String));
  const picked = (await pickSubjects({ grade, stream, names, studentMode }))
    .map((p) => ({ ...p, chosen: p.classes.filter((c) => wanted.has(c.id)) }));
  const chosen = picked.flatMap((p) => p.chosen);
  const subjectIds = picked.flatMap((p) => {
    if (p.chosen.length) {
      return p.chosen.flatMap((c) => c.subjectId || p.taught.find((s) => s.teacherId === c.teacherId)?.id || []);
    }
    const taught = p.taught.filter((s) => s.key === keyOf(p.name));
    return taught.length === 1 ? [taught[0].id] : [];
  });
  return {
    // The chosen class's own spelling of the subject, so it is not saved twice
    names: picked.map((p) => p.chosen.find((c) => c.subjectName)?.subjectName || p.name),
    subjectIds: [...new Set(subjectIds)],
    classIds: [...new Set(chosen.map((c) => c.id))],
    teacherIds: [...new Set(chosen.map((c) => c.teacherId).filter(Boolean))],
    withoutClass: picked.filter((p) => p.classes.length && !p.chosen.length).map((p) => p.label)
  };
};

// Teachers of the chosen subjects: Map(teacherId -> subject labels), in the order shown on
// the form. Once a class is chosen for a subject, only the teacher of that class counts.
export const getTeachersOfSubjects = async ({ grade, stream, names, classIds = [] }) => {
  const teachers = new Map();
  (await pickSubjects({ grade, stream, names })).forEach((p) => {
    const chosen = p.classes.filter((c) => c.teacherId && classIds.includes(c.id));
    (chosen.length ? chosen : p.taught).forEach(({ teacherId }) => {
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
