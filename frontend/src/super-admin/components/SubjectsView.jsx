import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Search, Edit, Trash2, X, RefreshCw, CheckCircle2, AlertCircle, User } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const GRADE_OPTIONS = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];
const DEFAULT_AL_STREAMS = ['Physical Science', 'Biological Science', 'Commerce', 'Arts', 'Technology', 'Common'];
const MEDIUM_OPTIONS = ['Sinhala', 'English', 'Tamil'];

const getSubjectStreams = (s) => {
  if (Array.isArray(s?.streams) && s.streams.length > 0) return s.streams.filter(Boolean);
  if (s?.stream) return String(s.stream).split(',').map((x) => x.trim()).filter(Boolean);
  return [];
};

const EMPTY_FORM = {
  name: '',
  grade: 'A/L',
  streams: ['Commerce'],
  medium: 'Sinhala',
  conductedBy: '',
  monthlyFee: '',
  description: '',
  status: 'active',
};

export default function SubjectsView() {
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [streamFilter, setStreamFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [customStream, setCustomStream] = useState('');

  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [subRes, tchRes] = await Promise.all([
        fetch(`${API_CONFIG.API_URL}/subjects`),
        authenticatedFetch(`${API_CONFIG.API_URL}/super-admin/teacher-accounts`, { noRedirect: true }).catch(() => null),
      ]);
      const subJson = await subRes.json().catch(() => ({}));
      if (subRes.ok && Array.isArray(subJson.data)) {
        setSubjects(subJson.data);
      }
      if (tchRes && tchRes.ok) {
        const tchJson = await tchRes.json().catch(() => ({}));
        if (Array.isArray(tchJson.data)) {
          setTeachers(tchJson.data);
        }
      }
    } catch {
      setErrorMsg('Unable to load subjects from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const allStreams = useMemo(() => {
    const s = new Set(DEFAULT_AL_STREAMS);
    subjects.forEach((item) => {
      getSubjectStreams(item).forEach((st) => s.add(st));
    });
    (form.streams || []).forEach((st) => {
      if (st && st.trim()) s.add(st.trim());
    });
    return Array.from(s);
  }, [subjects, form.streams]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      streams: ['Commerce'],
      conductedBy: teachers[0]?._id || teachers[0]?.id || '',
    });
    setCustomStream('');
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item._id);
    const existingStreams = getSubjectStreams(item);
    setForm({
      name: item.name || '',
      grade: item.grade || 'Grade 10',
      streams: existingStreams.length ? existingStreams : [],
      medium: item.medium || 'Sinhala',
      conductedBy: item.conductedBy?._id || item.conductedBy || '',
      monthlyFee: item.monthlyFee || item.price || '',
      description: item.description || '',
      status: item.status || 'active',
    });
    setCustomStream('');
    setErrorMsg('');
    setModalOpen(true);
  };

  const toggleStream = (st) => {
    setForm((prev) => {
      const has = prev.streams.includes(st);
      return {
        ...prev,
        streams: has ? prev.streams.filter((x) => x !== st) : [...prev.streams, st],
      };
    });
  };

  const addCustomStream = () => {
    const val = customStream.trim();
    if (!val) return;
    setForm((prev) => ({
      ...prev,
      streams: prev.streams.includes(val) ? prev.streams : [...prev.streams, val],
    }));
    setCustomStream('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!form.name.trim()) {
      setErrorMsg('Subject name is required.');
      return;
    }
    if (!form.conductedBy) {
      setErrorMsg('Please assign a teacher to this subject.');
      return;
    }
    const extraCustom = customStream.trim();
    const finalStreams = form.grade === 'A/L'
      ? [...new Set([...(form.streams || []), ...(extraCustom ? [extraCustom] : [])])]
      : [];
    if (form.grade === 'A/L' && finalStreams.length === 0) {
      setErrorMsg('Please select at least one A/L subject stream.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        grade: form.grade,
        streams: finalStreams,
        stream: finalStreams.join(', '),
        medium: form.medium,
        conductedBy: form.conductedBy,
        monthlyFee: Number(form.monthlyFee) || 0,
        price: Number(form.monthlyFee) || 0,
        description: form.description.trim(),
        status: form.status,
      };
      const url = editingId
        ? `${API_CONFIG.API_URL}/subjects/${editingId}`
        : `${API_CONFIG.API_URL}/subjects`;
      const res = await authenticatedFetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        noRedirect: true,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setErrorMsg(json.message || 'Failed to save subject.');
        return;
      }
      setNotice(editingId ? `Updated "${payload.name}".` : `Created "${payload.name}" (${payload.grade}${payload.stream ? ` · ${payload.stream}` : ''}).`);
      setTimeout(() => setNotice(''), 3500);
      setModalOpen(false);
      loadData();
    } catch {
      setErrorMsg('Connection error while saving subject.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete subject "${item.name}" (${item.grade || '—'})?`)) return;
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/subjects/${item._id}`, {
        method: 'DELETE',
        noRedirect: true,
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setNotice(`Deleted "${item.name}".`);
        setTimeout(() => setNotice(''), 3000);
        loadData();
      } else {
        setErrorMsg(json.message || 'Failed to delete subject.');
      }
    } catch {
      setErrorMsg('Connection error while deleting subject.');
    }
  };

  const filtered = subjects.filter((s) => {
    if (gradeFilter !== 'All' && s.grade !== gradeFilter) return false;
    if (streamFilter !== 'All') {
      const list = getSubjectStreams(s);
      if (!list.some((st) => st.toLowerCase() === streamFilter.toLowerCase())) return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (![s.name, s.grade, getSubjectStreams(s).join(' '), s.medium, s.conductedBy?.name, s.description]
        .some((v) => String(v || '').toLowerCase().includes(q))) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Academic Management › Subjects &amp; A/L Streams
          </h1>
          <p className="text-xs text-slate-500">
            Create, edit, and delete subjects for Grades 6–10, O/L, and A/L streams, and assign teachers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Add Subject
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && !modalOpen && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr_1fr] gap-2.5 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, stream, teacher..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <select
            value={gradeFilter}
            onChange={(e) => {
              setGradeFilter(e.target.value);
              if (e.target.value !== 'A/L' && e.target.value !== 'All') setStreamFilter('All');
            }}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 font-semibold text-slate-700"
          >
            <option value="All">All Grades</option>
            {GRADE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <select
            value={streamFilter}
            onChange={(e) => setStreamFilter(e.target.value)}
            disabled={gradeFilter !== 'A/L' && gradeFilter !== 'All'}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 font-semibold text-slate-700 disabled:opacity-50"
          >
            <option value="All">All A/L Streams</option>
            {allStreams.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[0.75rem]">
          <button
            type="button"
            onClick={() => { setGradeFilter('All'); setStreamFilter('All'); }}
            className={`px-2.5 py-1 rounded-full border font-semibold ${gradeFilter === 'All' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}
          >
            All ({subjects.length})
          </button>
          {GRADE_OPTIONS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => { setGradeFilter(g); if (g !== 'A/L') setStreamFilter('All'); }}
              className={`px-2.5 py-1 rounded-full border font-semibold ${gradeFilter === g ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200'}`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Subject</th>
                <th className="p-3.5">Grade / Stream</th>
                <th className="p-3.5">Assigned Teacher</th>
                <th className="p-3.5">Medium</th>
                <th className="p-3.5">Fee (LKR)</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">Loading subjects...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">No subjects found. Click &ldquo;+ Add Subject&rdquo; to create one.</td></tr>
              ) : filtered.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{s.name}</div>
                    {s.description && <div className="text-[0.75rem] text-slate-500 line-clamp-1">{s.description}</div>}
                  </td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap gap-1 items-center">
                      <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 font-semibold text-[0.75rem]">
                        {s.grade || '—'}
                      </span>
                      {getSubjectStreams(s).map((st) => (
                        <span key={st} className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold text-[0.75rem]">
                          {st}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-3.5 font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {s.conductedBy?.name || 'Unassigned'}
                    </span>
                  </td>
                  <td className="p-3.5">{s.medium || 'Sinhala'}</td>
                  <td className="p-3.5 font-semibold">{Number(s.monthlyFee || s.price || 0) > 0 ? `Rs. ${Number(s.monthlyFee || s.price).toLocaleString()}` : 'Free'}</td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded-full font-semibold text-[0.6875rem] capitalize ${
                      s.status === 'inactive' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      {s.status || 'active'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                        title="Edit"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(s)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Subject' : 'Add Subject'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Subject Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Accounting, Combined Maths, Science"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Grade *</label>
                <select
                  value={form.grade}
                  onChange={(e) => setForm((p) => ({ ...p, grade: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold"
                >
                  {GRADE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Medium</label>
                <select
                  value={form.medium}
                  onChange={(e) => setForm((p) => ({ ...p, medium: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  {MEDIUM_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>

            {form.grade === 'A/L' && (
              <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-semibold text-blue-900">
                    A/L Subject Stream(s) * <span className="font-normal text-[0.75rem] text-blue-700">(select one or more)</span>
                  </label>
                  <div className="flex items-center gap-2 text-[0.75rem]">
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, streams: [...allStreams] }))}
                      className="text-blue-700 hover:underline font-semibold cursor-pointer"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, streams: [] }))}
                      className="text-slate-500 hover:underline font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {allStreams.map((st) => {
                    const selected = form.streams.includes(st);
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => toggleStream(st)}
                        className={`px-2.5 py-1 rounded-full text-[0.75rem] font-semibold border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-blue-900 border-blue-200 hover:bg-blue-100'
                        }`}
                      >
                        {selected ? '✓ ' : ''}{st}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={customStream}
                    onChange={(e) => setCustomStream(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomStream();
                      }
                    }}
                    placeholder="Add custom stream (e.g. Bio Systems Tech)"
                    className="flex-1 bg-white border border-blue-200 rounded-lg px-3 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={addCustomStream}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Assign Teacher *</label>
              <select
                required
                value={form.conductedBy}
                onChange={(e) => setForm((p) => ({ ...p, conductedBy: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold"
              >
                <option value="">Select Teacher</option>
                {teachers.map((t) => {
                  const tid = t._id || t.id;
                  return (
                    <option key={tid} value={tid}>
                      {t.name} ({t.email})
                    </option>
                  );
                })}
              </select>
              {teachers.length === 0 && (
                <p className="text-[0.75rem] text-amber-700 mt-1">No teachers found. Create a teacher under User Management › Teacher Management first.</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Monthly Fee (LKR)</label>
                <input
                  type="number"
                  min="0"
                  value={form.monthlyFee}
                  onChange={(e) => setForm((p) => ({ ...p, monthlyFee: e.target.value }))}
                  placeholder="0"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Description (Optional)</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Brief subject overview..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setModalOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold disabled:opacity-50">
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Subject'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
