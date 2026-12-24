import ClassMaterialsField from '../../components/ClassMaterialsField';
import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Eye, Edit, Trash2, RefreshCw, X } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';
import { staffApi } from '../../utils/videoApi';
import { CLASS_TYPES, classTypeLabel } from '../../utils/classType';

// Classes added here before they were saved to the database. They only exist in this browser.
const STORAGE_KEY = 'edvora_all_classes';

const GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];
const AL_STREAMS = ['Maths', 'Biology', 'Technology', 'Arts', 'Commerce'];
const STREAM_LABELS = { 'Physical Science': 'Maths', 'Biological Science': 'Biology' };

const EMPTY_FORM = {
  title: '',
  teacherId: '',
  subjectId: '',
  type: 'Physical',
  grade: 'A/L',
  streams: [],
  batchYear: String(new Date().getFullYear() + 1),
  classCategory: 'Theory',
  medium: 'Sinhala',
  price: '',
  description: '',
  materials: [],
  published: true,
};

const toGrade = (raw) => {
  const text = String(raw || '').trim();
  if (/^(a\/l|al|(grade\s*)?1[23])$/i.test(text)) return 'A/L';
  if (/^(o\/l|ol|(grade\s*)?11)$/i.test(text)) return 'O/L';
  const number = text.match(/\d+/)?.[0];
  return GRADES.find((g) => g === `Grade ${number}`) || text;
};

const toStreams = (list) => [...new Set((list || []).map((x) => STREAM_LABELS[x] || x))].filter((x) => AL_STREAMS.includes(x));

const normalizeNum = (val) => String(val || '').match(/\d+/)?.[0] || String(val || '').trim().toLowerCase();

const studentMatchesClass = (student, cls) => {
  const stuGrade = normalizeNum(student.grade);
  const clsGrade = normalizeNum(cls.className);
  if (!stuGrade || stuGrade !== clsGrade) return false;

  const targetSub = cls.subject.trim().toLowerCase();
  if (!targetSub) return true;

  const enrolled = (student.enrolledSubjects || []).map((x) => (x.subjectName || '').toLowerCase());
  const subjectStr = String(student.subject || '').toLowerCase();
  return enrolled.some((s) => s.includes(targetSub)) || subjectStr.includes(targetSub);
};

export default function AllClassesView() {
  const [classes, setClasses] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [teacherCourses, setTeacherCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [typeFilter, setTypeFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [viewItem, setViewItem] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const persist = (next) => {
    setClasses(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const fetchRegisteredStudents = useCallback(async () => {
    setLoadingStudents(true);
    try {
      const [stuRes, coursesRes] = await Promise.all([
        authenticatedFetch(`${API_CONFIG.API_URL}/students/manage`, { noRedirect: true }),
        authenticatedFetch(`${API_CONFIG.API_URL}/super-admin/courses`, { noRedirect: true }),
      ]);
      const stuData = await stuRes.json().catch(() => ({}));
      if (stuRes.ok && stuData.success) {
        setStudents(stuData.data || []);
      }
      const courseData = await coursesRes.json().catch(() => ({}));
      if (coursesRes.ok && courseData.success) {
        const mapped = (courseData.data || []).map((c) => ({
          id: c._id,
          isTeacherCourse: true,
          title: c.title || 'Untitled Class',
          className: c.grade || '—',
          subject: c.subjectId?.name || c.title || '—',
          teacher: c.teacherId?.name || '—',
          type: c.classType || 'Online',
          teacherId: c.teacherId?._id || '',
          subjectId: c.subjectId?._id || '',
          streams: c.streams?.length ? c.streams : [c.stream].filter(Boolean),
          batchYear: c.batchYear || '',
          classCategory: c.classCategory || 'Theory',
          materials: c.materials || [],
          status: c.status || 'draft',
          medium: c.medium || 'English',
          price: c.price || 0,
          totalLessons: c.totalLessons || 0,
          enrolledCount: Array.isArray(c.enrolledStudents) ? c.enrolledStudents.length : 0,
          description: c.description || '',
        }));
        setTeacherCourses(mapped);
      }
    } catch {
      // ignore offline
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  useEffect(() => {
    fetchRegisteredStudents();
  }, [fetchRegisteredStudents]);

  // Teachers and the subjects assigned to them, for the Add Class form
  useEffect(() => {
    Promise.all([staffApi('/super-admin/academic/teachers'), staffApi('/subjects')])
      .then(([teacherRes, subjectRes]) => {
        setTeachers((teacherRes.data || []).filter((t) => t.status === 'active'));
        setSubjects((subjectRes.data || []).filter((x) => x.conductedBy?._id && x.status !== 'inactive'));
      })
      .catch((err) => setFormError(err.message || 'Teachers could not be loaded.'));
  }, []);

  const teacherSubjects = subjects.filter((x) => x.conductedBy._id === form.teacherId);
  const isAL = form.grade === 'A/L';

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm(item.isTeacherCourse
      ? {
          title: item.title,
          teacherId: item.teacherId,
          subjectId: item.subjectId,
          type: item.type,
          grade: toGrade(item.className === '—' ? '' : item.className),
          streams: toStreams(item.streams),
          batchYear: item.batchYear,
          classCategory: item.classCategory,
          medium: item.medium,
          price: String(item.price || ''),
          description: item.description,
          materials: item.materials,
          published: item.status === 'published',
        }
      : {
          ...EMPTY_FORM,
          title: `${item.subject} ${toGrade(item.className)}`.trim(),
          type: item.type,
          grade: toGrade(item.className),
        });
    setFormError('');
    setFormOpen(true);
  };

  const handleSubjectChange = (subjectId) => {
    const subject = subjects.find((x) => x._id === subjectId);
    setForm((p) => {
      if (!subject) return { ...p, subjectId: '' };
      const grade = toGrade(subject.grade) || p.grade;
      const streams = toStreams(subject.streams?.length ? subject.streams : String(subject.stream || '').split(',').map((x) => x.trim()));
      return {
        ...p,
        subjectId,
        grade,
        streams: streams.length ? streams : p.streams,
        price: p.price || String(subject.monthlyFee || subject.price || ''),
      };
    });
  };

  const editingCourse = teacherCourses.find((c) => c.id === editingId);

  const handleSave = async (e) => {
    e.preventDefault();
    if (isAL && !/^\d{4}$/.test(form.batchYear)) {
      setFormError('Please enter the A/L exam year, like 2027.');
      return;
    }
    if (isAL && form.streams.length === 0) {
      setFormError('Please select at least one A/L stream.');
      return;
    }
    setSaving(true);
    setFormError('');
    const body = {
      title: form.title.trim(),
      description: form.description.trim(),
      subjectId: form.subjectId,
      grade: form.grade,
      streams: isAL ? form.streams : [],
      batchYear: form.batchYear,
      classCategory: isAL ? form.classCategory : 'Theory',
      medium: form.medium,
      classType: form.type,
      price: Number(form.price) || 0,
      materials: form.materials,
      status: form.published ? 'published' : 'draft',
    };
    try {
      if (editingCourse) {
        await staffApi(`/super-admin/courses/${editingId}`, { method: 'PUT', body });
      } else {
        await staffApi('/super-admin/courses', { method: 'POST', body: { ...body, teacherId: form.teacherId } });
        // A class that was only in this browser is now saved for everyone
        if (editingId) persist(classes.filter((c) => c.id !== editingId));
      }
      setNotice(`${body.title} ${editingCourse ? 'updated' : 'created'}.`);
      setFormOpen(false);
      fetchRegisteredStudents();
    } catch (err) {
      setFormError(err.message || 'The class could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (item?.isTeacherCourse) {
      if (!window.confirm(`Delete teacher class "${item.title}"?`)) return;
      try {
        await authenticatedFetch(`${API_CONFIG.API_URL}/super-admin/courses/${item.id}`, {
          method: 'DELETE',
          noRedirect: true,
        });
        fetchRegisteredStudents();
      } catch {
        // ignore
      }
      return;
    }
    const id = typeof item === 'string' ? item : item?.id;
    persist(classes.filter((c) => c.id !== id));
  };

  const allItems = [...teacherCourses, ...classes];
  const filtered = allItems.filter((c) => {
    if (typeFilter !== 'All' && c.type !== typeFilter) return false;
    if (
      search.trim() &&
      !(c.title || '').toLowerCase().includes(search.toLowerCase()) &&
      !c.className.toLowerCase().includes(search.toLowerCase()) &&
      !c.subject.toLowerCase().includes(search.toLowerCase()) &&
      !c.teacher.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            All Classes &amp; Courses
          </h1>
          <p className="text-xs text-slate-500">
            Classes added here and classes created by teachers. Published classes show on the registration form.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchRegisteredStudents}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh student counts"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStudents ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Add Class
          </button>
        </div>
      </div>

      {notice && (
        <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
          {notice}
        </div>
      )}

      {/* Filters & Search */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-lg px-2.5 py-1.5 font-semibold w-fit"
        >
          <option value="All">Type: All</option>
          <option value="Physical">Physical</option>
          <option value="Online">Online</option>
          <option value="Hybrid">Both</option>
        </select>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search class, subject, teacher..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Class</th>
                <th className="p-3.5">Subject</th>
                <th className="p-3.5">Teacher</th>
                <th className="p-3.5">Students</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No classes found. Click &quot;Add Class&quot; to add your first class.
                  </td>
                </tr>
              ) : filtered.map((c) => {
                const matchedStudents = students.filter((s) => studentMatchesClass(s, c));
                const studentCount = c.isTeacherCourse
                  ? Math.max(c.enrolledCount || 0, matchedStudents.length)
                  : matchedStudents.length;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">
                        {c.isTeacherCourse ? c.title : `${c.subject} ${toGrade(c.className)}`}
                      </div>
                      {c.isTeacherCourse && (
                        <div className="text-[0.75rem] text-slate-500">
                          {c.className} · {c.medium} · {c.totalLessons} lessons
                          {Number(c.price) > 0 ? ` · Rs. ${Number(c.price).toLocaleString()}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 font-semibold">{c.subject}</td>
                    <td className="p-3.5">{c.teacher || '—'}</td>
                    <td className="p-3.5 font-bold text-indigo-700">{studentCount}</td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold text-[0.75rem] ${
                            c.type === 'Online'
                              ? 'bg-sky-100 text-sky-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {classTypeLabel(c.type)}
                        </span>
                        {!c.isTeacherCourse && (
                          <span
                            title="This class is only in this browser. Press Edit and save it so students can see it."
                            className="px-2 py-0.5 rounded-full font-semibold text-[0.75rem] bg-rose-50 text-rose-700"
                          >
                            Not saved
                          </span>
                        )}
                        {c.isTeacherCourse && (
                          <span
                            className={`px-2 py-0.5 rounded-full font-semibold text-[0.75rem] ${
                              c.status === 'published'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {c.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewItem({ cls: c, matchedStudents })}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                          title="View Class & Students"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Modal */}
      {viewItem && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">
                {viewItem.cls.title || viewItem.cls.subject} · {toGrade(viewItem.cls.className)}
              </h2>
              <button type="button" onClick={() => setViewItem(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div><strong>Teacher:</strong> {viewItem.cls.teacher} · <strong>Type:</strong> {classTypeLabel(viewItem.cls.type)}</div>
            {!viewItem.cls.isTeacherCourse && (
              <div><strong>Room / Link:</strong> {viewItem.cls.room || '—'} · <strong>Schedule:</strong> {viewItem.cls.schedule || '—'}</div>
            )}
            <div className="pt-2">
              <div className="font-bold text-slate-700 mb-1">Registered Students ({viewItem.matchedStudents.length})</div>
              {viewItem.matchedStudents.length > 0 ? (
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {viewItem.matchedStudents.map((s) => (
                    <div key={s._id} className="px-3 py-2 flex justify-between">
                      <span className="font-semibold">{s.name}</span>
                      <span className="font-mono text-indigo-700">{s.studentId}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-slate-400">No students currently registered for this grade &amp; subject.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {formOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-3 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">{editingCourse ? 'Edit Class' : 'Add Class'}</h2>
              <button type="button" onClick={() => setFormOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <span className="block font-semibold text-slate-700 mb-1">Class Type</span>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Class type">
                  {CLASS_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={form.type === t.value}
                      onClick={() => setForm((p) => ({ ...p, type: t.value }))}
                      className={`rounded-lg border px-2 py-2 font-semibold ${
                        form.type === t.value ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {t.value === 'Hybrid' ? 'Both' : t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="class-teacher" className="block font-semibold text-slate-700 mb-1">Teacher</label>
                <select id="class-teacher" required disabled={Boolean(editingCourse)} value={form.teacherId} onChange={(e) => setForm((p) => ({ ...p, teacherId: e.target.value, subjectId: '' }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 disabled:opacity-60">
                  <option value="">Select a teacher</option>
                  {editingCourse && !teachers.some((t) => t._id === form.teacherId) && (
                    <option value={form.teacherId}>{editingCourse.teacher}</option>
                  )}
                  {teachers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="class-subject" className="block font-semibold text-slate-700 mb-1">Subject</label>
                <select id="class-subject" value={form.subjectId} onChange={(e) => handleSubjectChange(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <option value="">Not set</option>
                  {teacherSubjects.map((x) => <option key={x._id} value={x._id}>{x.name} ({x.grade})</option>)}
                </select>
              </div>
              {!form.subjectId && (
                <p className="col-span-2 text-slate-500">
                  Without a subject, put the subject name in the class title so students find it, like Chemistry 2027 Theory.
                </p>
              )}
              <div className="col-span-2">
                <label htmlFor="class-title" className="block font-semibold text-slate-700 mb-1">Class Title</label>
                <input id="class-title" type="text" required value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. Chemistry 2027 Theory" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label htmlFor="class-grade" className="block font-semibold text-slate-700 mb-1">Grade</label>
                <select id="class-grade" required value={form.grade} onChange={(e) => setForm((p) => ({ ...p, grade: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {!GRADES.includes(form.grade) && <option value={form.grade}>{form.grade || 'Select a grade'}</option>}
                  {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="class-year" className="block font-semibold text-slate-700 mb-1">{isAL ? 'A/L Exam Year' : 'Batch / Year'}</label>
                <input id="class-year" type="text" value={form.batchYear} onChange={(e) => setForm((p) => ({ ...p, batchYear: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              {isAL && (
                <div className="col-span-2">
                  <span className="block font-semibold text-slate-700 mb-1">A/L Streams</span>
                  <div className="flex flex-wrap gap-1.5">
                    {AL_STREAMS.map((st) => (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={form.streams.includes(st)}
                        onClick={() => setForm((p) => ({
                          ...p,
                          streams: p.streams.includes(st) ? p.streams.filter((x) => x !== st) : [...p.streams, st],
                        }))}
                        className={`rounded-lg border px-3 py-1.5 font-semibold ${
                          form.streams.includes(st) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {isAL && (
                <div>
                  <label htmlFor="class-category" className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select id="class-category" value={form.classCategory} onChange={(e) => setForm((p) => ({ ...p, classCategory: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                    {['Theory', 'Revision', 'Paper Class'].map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label htmlFor="class-medium" className="block font-semibold text-slate-700 mb-1">Medium</label>
                <select id="class-medium" value={form.medium} onChange={(e) => setForm((p) => ({ ...p, medium: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {['Sinhala', 'English', 'Tamil'].map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="class-price" className="block font-semibold text-slate-700 mb-1">Monthly Fee (LKR)</label>
                <input id="class-price" type="number" min="0" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div className="col-span-2">
                <label htmlFor="class-description" className="block font-semibold text-slate-700 mb-1">Description (optional)</label>
                <textarea id="class-description" rows={2} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div className="col-span-2">
                <ClassMaterialsField value={form.materials} onChange={(materials) => setForm((p) => ({ ...p, materials }))} />
              </div>
              <label className="col-span-2 inline-flex items-center gap-2 font-semibold text-slate-700">
                <input type="checkbox" checked={form.published} onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))} />
                Publish now, so students can pick it
              </label>
            </div>
            {formError && (
              <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">{formError}</div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFormOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold disabled:opacity-60">{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
