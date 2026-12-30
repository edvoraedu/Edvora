import mongoose from 'mongoose';
import Grade from '../models/Grade.js';
import GradeSubject from '../models/GradeSubject.js';
import Subject from '../models/Subject.js';
import Employee from '../models/Employee.js';
import Course from '../models/Course.js';
import { saveImage } from '../services/imageStorageService.js';

// ============================================================================
// Academic Management: grades, subjects per grade, and teacher allocation.
// Super admin adds a grade, adds subjects under it, then allocates teachers.
// An allocation is a normal Subject document (name, grade, conductedBy), so
// teacher scope, public teacher pages and fees keep working as before.
// ============================================================================

const DEFAULT_GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];
// Sri Lankan A/L streams. "Common" = offered to every stream (e.g. General English).
export const AL_STREAMS = ['Physical Science', 'Biological Science', 'Commerce', 'Arts', 'Technology', 'Common'];
const TEACHER_ROLE = { role: { $regex: /^(teacher|lecturer|tutor)$/i } };
const ACTIVE = { status: { $ne: 'inactive' } };

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(String(id || ''));
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const clean = (v, max = 120) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max);
const keyOf = (v) => clean(v).toLowerCase();
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const money = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

const normalizeGrade = (raw) => {
  const s = clean(raw);
  if (!s) return '';
  if (/^grade\s*([6-9]|10)$/i.test(s)) return `grade ${s.match(/\d+/)[0]}`;
  if (/^([6-9]|10)$/.test(s)) return `grade ${s}`;
  if (/^(o\/l|ol|grade\s*11|11)$/i.test(s)) return 'o/l';
  if (/^(a\/l|al|grade\s*1[23]|1[23])$/i.test(s)) return 'a/l';
  return s.toLowerCase();
};

const isAdvancedLevel = (gradeName) => normalizeGrade(gradeName) === 'a/l';

const cleanStreams = (value) => {
  const list = Array.isArray(value) ? value : (value ? [value] : []);
  const wanted = new Set(list.map((v) => String(v || '').trim().toLowerCase()));
  return AL_STREAMS.filter((st) => wanted.has(st.toLowerCase()));
};

const ensureDefaultGrades = async () => {
  if (await Grade.estimatedDocumentCount() > 0) return;
  await Promise.all(DEFAULT_GRADES.map((name, i) =>
    Grade.updateOne({ nameKey: name.toLowerCase() }, { $setOnInsert: { name, nameKey: name.toLowerCase(), order: i + 1 } }, { upsert: true })
  ));
};

const shapeTeacher = (t) => t && ({
  _id: t._id,
  name: t.name,
  teacherCode: t.teacherCode || '',
  email: t.email || '',
  status: t.status || 'active'
});

// Link older Subject documents (made before this page existed) to the catalog,
// matching on subject name and grade, so their teachers show up here too.
const linkLegacySubjects = async (catalog, gradeById) => {
  const legacy = await Subject.find({ gradeSubjectId: null, ...ACTIVE }).select('name grade').lean();
  if (!legacy.length) return;
  const index = new Map();
  catalog.forEach((cs) => {
    const g = gradeById.get(String(cs.gradeId));
    if (g) index.set(`${cs.nameKey}__${normalizeGrade(g.name)}`, cs);
  });
  const ops = [];
  legacy.forEach((s) => {
    const cs = index.get(`${keyOf(s.name)}__${normalizeGrade(s.grade)}`);
    if (cs) ops.push({ updateOne: { filter: { _id: s._id }, update: { $set: { gradeSubjectId: cs._id, gradeId: cs.gradeId } } } });
  });
  if (ops.length) await Subject.bulkWrite(ops);
};

// A teacher creates lessons inside a course. Every subject the admin assigns to a
// teacher gets its own course automatically (e.g. "A/L Chemistry"), so the teacher
// can start adding lessons and videos straight away.
const ensureCourseForAllocation = async (allocation, teacherName = '') => {
  const existing = await Course.findOne({ teacherId: allocation.conductedBy, subjectId: allocation._id });
  if (existing) {
    let changed = false;
    if (existing.status === 'archived') {
      existing.status = 'published';
      changed = true;
    }
    if (!existing.thumbnail && allocation.image) {
      existing.thumbnail = allocation.image;
      changed = true;
    }
    if (changed) await existing.save();
    return existing;
  }
  return Course.create({
    title: `${allocation.grade} ${allocation.name}`.trim(),
    description: allocation.description || `${allocation.name} for ${allocation.grade}${teacherName ? ` by ${teacherName}` : ''}`,
    subjectId: allocation._id,
    teacherId: allocation.conductedBy,
    grade: allocation.grade || '',
    thumbnail: allocation.image || '',
    price: allocation.monthlyFee || 0,
    status: 'published'
  });
};

// Makes sure every active subject assigned to this teacher has a course
export const ensureTeacherCourses = async (teacherId) => {
  const [allocations, courses] = await Promise.all([
    Subject.find({ conductedBy: teacherId, gradeSubjectId: { $ne: null }, ...ACTIVE }),
    Course.find({ teacherId }).select('subjectId status thumbnail').lean()
  ]);
  // Usually every course is already there, so nothing has to be asked or saved one by one
  const missing = allocations.filter((a) => {
    const course = courses.find((c) => String(c.subjectId) === String(a._id));
    return !course || course.status === 'archived' || (!course.thumbnail && a.image);
  });
  for (const allocation of missing) {
    await ensureCourseForAllocation(allocation);
  }
};

// ---------------------------------------------------------------- Grades ----

export const listGrades = async (req, res) => {
  try {
    await ensureDefaultGrades();
    const [grades, counts] = await Promise.all([
      Grade.find().sort({ order: 1, name: 1 }).lean(),
      GradeSubject.aggregate([{ $group: { _id: '$gradeId', count: { $sum: 1 } } }])
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    res.json({ success: true, streams: AL_STREAMS, data: grades.map((g) => ({ ...g, isAdvancedLevel: isAdvancedLevel(g.name), subjectCount: countMap.get(String(g._id)) || 0 })) });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const createGrade = async (req, res) => {
  try {
    const name = clean(req.body?.name, 60);
    if (!name) return fail(res, 400, 'Grade name is required');
    const existing = await Grade.findOne({ nameKey: keyOf(name) }).lean();
    if (existing) return fail(res, 409, `${existing.name} already exists`);
    const last = await Grade.findOne().sort({ order: -1 }).select('order').lean();
    const grade = await Grade.create({
      name,
      description: clean(req.body?.description, 300),
      order: Number.isFinite(Number(req.body?.order)) && req.body?.order !== '' && req.body?.order != null ? Number(req.body.order) : (last?.order || 0) + 1
    });
    res.status(201).json({ success: true, message: 'Grade added', data: { ...grade.toObject(), subjectCount: 0 } });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const updateGrade = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid grade');
    const grade = await Grade.findById(req.params.id);
    if (!grade) return fail(res, 404, 'Grade not found');
    const oldName = grade.name;
    if (req.body?.name !== undefined) {
      const name = clean(req.body.name, 60);
      if (!name) return fail(res, 400, 'Grade name is required');
      const dup = await Grade.findOne({ nameKey: keyOf(name), _id: { $ne: grade._id } });
      if (dup) return fail(res, 409, `${name} already exists`);
      grade.name = name;
    }
    if (req.body?.description !== undefined) grade.description = clean(req.body.description, 300);
    if (req.body?.status && ['active', 'inactive'].includes(req.body.status)) grade.status = req.body.status;
    await grade.save();
    if (oldName !== grade.name) {
      await Subject.updateMany({ gradeId: grade._id }, { $set: { grade: grade.name } });
    }
    res.json({ success: true, message: 'Grade updated', data: grade });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const deleteGrade = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid grade');
    const subjects = await GradeSubject.countDocuments({ gradeId: req.params.id });
    if (subjects > 0) return fail(res, 409, 'Remove the subjects in this grade first');
    const deleted = await Grade.findByIdAndDelete(req.params.id);
    if (!deleted) return fail(res, 404, 'Grade not found');
    res.json({ success: true, message: 'Grade deleted' });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// -------------------------------------------------------------- Subjects ----

export const listGradeSubjects = async (req, res) => {
  try {
    await ensureDefaultGrades();
    const filter = {};
    if (req.query.gradeId) {
      if (!isObjectId(req.query.gradeId)) return fail(res, 400, 'Invalid grade');
      filter.gradeId = req.query.gradeId;
    }
    const [grades, allCatalog] = await Promise.all([
      Grade.find().lean(),
      GradeSubject.find().sort({ name: 1 }).lean()
    ]);
    const gradeById = new Map(grades.map((g) => [String(g._id), g]));
    await linkLegacySubjects(allCatalog, gradeById);

    const catalog = filter.gradeId ? allCatalog.filter((c) => String(c.gradeId) === String(filter.gradeId)) : allCatalog;
    const allocations = await Subject.find({ gradeSubjectId: { $in: catalog.map((c) => c._id) }, ...ACTIVE })
      .populate('conductedBy', 'name teacherCode email status')
      .select('gradeSubjectId conductedBy')
      .lean();
    const teachersBy = new Map();
    allocations.forEach((a) => {
      if (!a.conductedBy) return;
      const k = String(a.gradeSubjectId);
      if (!teachersBy.has(k)) teachersBy.set(k, []);
      if (!teachersBy.get(k).some((t) => String(t._id) === String(a.conductedBy._id))) {
        teachersBy.get(k).push(shapeTeacher(a.conductedBy));
      }
    });

    res.json({
      success: true,
      data: catalog.map((c) => ({
        ...c,
        gradeName: gradeById.get(String(c.gradeId))?.name || '',
        isAdvancedLevel: isAdvancedLevel(gradeById.get(String(c.gradeId))?.name),
        streams: c.streams || [],
        teachers: teachersBy.get(String(c._id)) || []
      }))
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const createGradeSubject = async (req, res) => {
  try {
    const { gradeId } = req.body || {};
    const name = clean(req.body?.name, 80);
    if (!isObjectId(gradeId)) return fail(res, 400, 'Select a grade first');
    if (!name) return fail(res, 400, 'Subject name is required');
    const grade = await Grade.findById(gradeId).lean();
    if (!grade) return fail(res, 404, 'Grade not found');
    if (await GradeSubject.findOne({ gradeId, nameKey: keyOf(name) })) {
      return fail(res, 409, `${name} is already added to ${grade.name}`);
    }
    const isAL = isAdvancedLevel(grade.name);
    const streams = isAL ? cleanStreams(req.body?.streams) : [];
    if (isAL && !streams.length) return fail(res, 400, 'Select the A/L stream for this subject');
    const subject = await GradeSubject.create({
      gradeId,
      name,
      description: clean(req.body?.description, 500),
      monthlyFee: money(req.body?.monthlyFee),
      streams
    });
    res.status(201).json({ success: true, message: 'Subject added', data: { ...subject.toObject(), gradeName: grade.name, isAdvancedLevel: isAL, teachers: [] } });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const updateGradeSubject = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid subject');
    const subject = await GradeSubject.findById(req.params.id);
    if (!subject) return fail(res, 404, 'Subject not found');
    const set = {};
    if (req.body?.name !== undefined) {
      const name = clean(req.body.name, 80);
      if (!name) return fail(res, 400, 'Subject name is required');
      const dup = await GradeSubject.findOne({ gradeId: subject.gradeId, nameKey: keyOf(name), _id: { $ne: subject._id } });
      if (dup) return fail(res, 409, `${name} already exists in this grade`);
      subject.name = name;
      set.name = name;
    }
    if (req.body?.description !== undefined) subject.description = clean(req.body.description, 500);
    if (req.body?.monthlyFee !== undefined) {
      subject.monthlyFee = money(req.body.monthlyFee);
      set.monthlyFee = subject.monthlyFee;
      set.price = subject.monthlyFee;
    }
    if (req.body?.streams !== undefined) {
      const grade = await Grade.findById(subject.gradeId).select('name').lean();
      const isAL = isAdvancedLevel(grade?.name);
      const streams = isAL ? cleanStreams(req.body.streams) : [];
      if (isAL && !streams.length) return fail(res, 400, 'Select the A/L stream for this subject');
      subject.streams = streams;
      set.streams = streams;
      set.stream = streams.join(', ');
    }
    if (req.body?.status && ['active', 'inactive'].includes(req.body.status)) subject.status = req.body.status;
    await subject.save();
    if (Object.keys(set).length) await Subject.updateMany({ gradeSubjectId: subject._id }, { $set: set });
    res.json({ success: true, message: 'Subject updated', data: subject });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const uploadGradeSubjectCover = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid subject');
    if (!req.file) return fail(res, 400, 'Please select a cover image');
    const subject = await GradeSubject.findById(req.params.id);
    if (!subject) return fail(res, 404, 'Subject not found');

    const imageUrl = await saveImage(req.file);
    subject.thumbnail = imageUrl;
    await subject.save();

    const allocations = await Subject.find({ gradeSubjectId: subject._id }).select('_id').lean();
    const subjectIds = allocations.map((a) => a._id);
    await Subject.updateMany({ gradeSubjectId: subject._id }, { $set: { image: imageUrl } });
    if (subjectIds.length) {
      await Course.updateMany({ subjectId: { $in: subjectIds } }, { $set: { thumbnail: imageUrl } });
    }

    res.json({ success: true, message: 'Cover photo updated', data: { thumbnail: imageUrl, subject } });
  } catch (error) {
    fail(res, error.status || 500, error.message);
  }
};

export const deleteGradeSubject = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) return fail(res, 400, 'Invalid subject');
    const allocated = await Subject.countDocuments({ gradeSubjectId: req.params.id, ...ACTIVE });
    if (allocated > 0) return fail(res, 409, 'Remove the teachers from this subject first');
    const deleted = await GradeSubject.findByIdAndDelete(req.params.id);
    if (!deleted) return fail(res, 404, 'Subject not found');
    res.json({ success: true, message: 'Subject deleted' });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ------------------------------------------------------------ Allocation ----

export const listAllocatableTeachers = async (req, res) => {
  try {
    const teachers = await Employee.find(TEACHER_ROLE)
      .select('name teacherCode email status subjects grades')
      .sort({ name: 1 })
      .lean();
    res.json({ success: true, data: teachers.map((t) => ({ ...shapeTeacher(t), subjects: t.subjects || [], grades: t.grades || [] })) });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const assignTeacherToSubject = async (req, res) => {
  try {
    const { id } = req.params;
    const { teacherId } = req.body || {};
    if (!isObjectId(id) || !isObjectId(teacherId)) return fail(res, 400, 'Select a subject and a teacher');
    const [catalog, teacher] = await Promise.all([
      GradeSubject.findById(id).lean(),
      Employee.findOne({ _id: teacherId, ...TEACHER_ROLE }).select('name teacherCode email status').lean()
    ]);
    if (!catalog) return fail(res, 404, 'Subject not found');
    if (!teacher) return fail(res, 404, 'Teacher not found');
    const grade = await Grade.findById(catalog.gradeId).lean();
    if (!grade) return fail(res, 404, 'Grade not found');

    let allocation = await Subject.findOne({ gradeSubjectId: catalog._id, conductedBy: teacher._id });
    if (!allocation) {
      // An older subject for the same teacher, name and grade: reuse it
      const legacy = await Subject.find({
        gradeSubjectId: null,
        conductedBy: teacher._id,
        name: { $regex: `^${escapeRegex(catalog.name)}$`, $options: 'i' }
      });
      allocation = legacy.find((s) => normalizeGrade(s.grade) === normalizeGrade(grade.name)) || null;
    }
    const catalogStreams = Array.isArray(catalog.streams) ? catalog.streams.filter(Boolean) : [];
    if (allocation) {
      allocation.status = 'active';
      allocation.gradeSubjectId = catalog._id;
      allocation.gradeId = grade._id;
      allocation.name = catalog.name;
      allocation.grade = grade.name;
      allocation.streams = catalogStreams;
      allocation.stream = catalogStreams.join(', ');
      if (catalog.monthlyFee) {
        allocation.monthlyFee = catalog.monthlyFee;
        allocation.price = catalog.monthlyFee;
      }
      await allocation.save();
    } else {
      allocation = await Subject.create({
        name: catalog.name,
        conductedBy: teacher._id,
        grade: grade.name,
        gradeId: grade._id,
        gradeSubjectId: catalog._id,
        streams: catalogStreams,
        stream: catalogStreams.join(', '),
        monthlyFee: catalog.monthlyFee || 0,
        price: catalog.monthlyFee || 0,
        description: catalog.description || `${catalog.name} for ${grade.name}`,
        status: 'active'
      });
    }

    // Keep Employee.subjects, Employee.grades, and Employee.teachingAssignments in sync
    const emp = await Employee.findById(teacher._id);
    if (emp) {
      emp.subjects = [...new Set([...(emp.subjects || []), catalog.name])];
      emp.grades = [...new Set([...(emp.grades || []), grade.name])];
      if (!Array.isArray(emp.teachingAssignments)) emp.teachingAssignments = [];
      const existing = emp.teachingAssignments.find((a) => normalizeGrade(a.grade) === normalizeGrade(grade.name));
      if (existing) {
        existing.subjects = [...new Set([...(existing.subjects || []), catalog.name])];
        if (catalogStreams.length) {
          existing.streams = [...new Set([...(existing.streams || []), ...catalogStreams])];
        }
      } else {
        emp.teachingAssignments.push({
          grade: grade.name,
          streams: catalogStreams,
          subjects: [catalog.name],
        });
      }
      if (catalogStreams.length) {
        const curStreams = String(emp.subjectStream || '').split(',').map((s) => s.trim()).filter(Boolean);
        emp.subjectStream = [...new Set([...curStreams, ...catalogStreams])].join(', ');
      }
      await emp.save();
    }
    await ensureCourseForAllocation(allocation, teacher.name);

    res.json({
      success: true,
      message: `${teacher.name} assigned to ${grade.name} ${catalog.name}`,
      data: { allocationId: allocation._id, teacher: shapeTeacher(teacher) }
    });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const removeTeacherFromSubject = async (req, res) => {
  try {
    const { id, teacherId } = req.params;
    if (!isObjectId(id) || !isObjectId(teacherId)) return fail(res, 400, 'Invalid request');
    const removed = await Subject.find({ gradeSubjectId: id, conductedBy: teacherId, ...ACTIVE }).select('_id').lean();
    if (!removed.length) return fail(res, 404, 'This teacher is not assigned to this subject');
    await Subject.updateMany({ _id: { $in: removed.map((r) => r._id) } }, { $set: { status: 'inactive' } });
    // Hide the auto-created course; its lessons are kept and come back if the teacher is assigned again
    await Course.updateMany({ teacherId, subjectId: { $in: removed.map((r) => r._id) } }, { $set: { status: 'archived' } });

    // Keep the teacher's subject/grade labels in step with what is still allocated
    const catalog = await GradeSubject.findById(id).lean();
    const grade = catalog ? await Grade.findById(catalog.gradeId).lean() : null;
    const remaining = await Subject.find({ conductedBy: teacherId, ...ACTIVE }).select('name grade').lean();
    const pull = {};
    if (catalog && !remaining.some((s) => keyOf(s.name) === catalog.nameKey)) pull.subjects = catalog.name;
    if (grade && !remaining.some((s) => normalizeGrade(s.grade) === normalizeGrade(grade.name))) pull.grades = grade.name;
    if (Object.keys(pull).length) await Employee.updateOne({ _id: teacherId }, { $pull: pull });

    res.json({ success: true, message: 'Teacher removed from subject' });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// --------------------------------------------------------- Teacher view ----

export const getMyAllocatedSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find({ conductedBy: req.user._id, ...ACTIVE })
      .select('name grade gradeId gradeSubjectId monthlyFee description createdAt')
      .populate('gradeSubjectId', 'streams')
      .sort({ grade: 1, name: 1 })
      .lean();
    subjects.forEach((s) => {
      s.streams = s.gradeSubjectId?.streams || [];
      s.gradeSubjectId = s.gradeSubjectId?._id || null;
    });
    const gradeIds = subjects.map((s) => s.gradeId).filter(Boolean);
    const grades = gradeIds.length ? await Grade.find({ _id: { $in: gradeIds } }).select('order').lean() : [];
    const orderOf = new Map(grades.map((g) => [String(g._id), g.order || 0]));
    subjects.sort((a, b) => (orderOf.get(String(a.gradeId)) ?? 99) - (orderOf.get(String(b.gradeId)) ?? 99) || a.name.localeCompare(b.name));
    res.json({ success: true, data: subjects });
  } catch (error) {
    fail(res, 500, error.message);
  }
};
