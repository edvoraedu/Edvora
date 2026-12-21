import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Eye, Edit, Trash2, RefreshCw, X } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const INITIAL_CLASSES = [];

const STORAGE_KEY = 'edvora_all_classes';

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
  const [form, setForm] = useState({
    className: '10',
    subject: 'Maths',
    teacher: '',
    type: 'Physical',
    room: '',
    schedule: '',
  });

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

  const openAdd = () => {
    setEditingId(null);
    setForm({ className: '10', subject: 'Maths', teacher: '', type: 'Physical', room: '', schedule: '' });
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      className: item.className,
      subject: item.subject,
      teacher: item.teacher,
      type: item.type,
      room: item.room || '',
      schedule: item.schedule || '',
    });
    setFormOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.className.trim() || !form.subject.trim()) return;
    if (editingId) {
      persist(classes.map((c) => (c.id === editingId ? { ...c, ...form } : c)));
    } else {
      persist([...classes, { id: `${Date.now()}`, ...form }]);
    }
    setFormOpen(false);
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
            Includes classes created by teachers in their portals and scheduled institute classes.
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
                    No classes found. Click &quot;Add Class&quot; to schedule your first academic class.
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
                        {c.isTeacherCourse ? c.title : `Grade ${c.className}`}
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
                          {c.type}
                        </span>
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
                        {!c.isTeacherCourse && (
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                            title="Edit"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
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
                Grade {viewItem.cls.className} · {viewItem.cls.subject}
              </h2>
              <button type="button" onClick={() => setViewItem(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div><strong>Teacher:</strong> {viewItem.cls.teacher} · <strong>Type:</strong> {viewItem.cls.type}</div>
            <div><strong>Room / Link:</strong> {viewItem.cls.room || '—'} · <strong>Schedule:</strong> {viewItem.cls.schedule || '—'}</div>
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
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">{editingId ? 'Edit Class' : 'Add Class'}</h2>
              <button type="button" onClick={() => setFormOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Class (Grade)</label>
                <input type="text" required value={form.className} onChange={(e) => setForm((p) => ({ ...p, className: e.target.value }))} placeholder="e.g. 10" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Subject</label>
                <input type="text" required value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} placeholder="e.g. Maths" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Teacher</label>
                <input type="text" value={form.teacher} onChange={(e) => setForm((p) => ({ ...p, teacher: e.target.value }))} placeholder="e.g. Mr. Perera" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Type</label>
                <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <option value="Physical">Physical</option>
                  <option value="Online">Online</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Room / Link</label>
                <input type="text" value={form.room} onChange={(e) => setForm((p) => ({ ...p, room: e.target.value }))} placeholder="Room 3 / Zoom" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Schedule</label>
                <input type="text" value={form.schedule} onChange={(e) => setForm((p) => ({ ...p, schedule: e.target.value }))} placeholder="Mon/Wed 08:00" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFormOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
