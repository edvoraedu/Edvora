import React, { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, X, Trash2, Edit, Radio, ShieldCheck, AlertTriangle, Upload, Paperclip, ExternalLink } from 'lucide-react';
import { staffApi } from '../../../utils/videoApi';
import API_CONFIG from '../../../config/api';
import { getImageUrl } from '../../../utils/imageUtils';

// Teacher: schedule live Zoom classes for a course. Students of that course
// see the class in the LMS grouped by Main Topic, with downloadable materials,
// and join with a "Join" button (the Zoom link is never exposed directly).

const EMPTY = {
  courseId: '', title: '', description: '', topic: '', startAt: '', durationMinutes: '60',
  joinOpensMinutesBefore: '15', zoomJoinUrl: '', zoomMeetingId: '', zoomPasscode: '', status: 'scheduled',
  materials: [],
};

const toLocalInput = (d) => {
  if (!d) return '';
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
};

const STATE = {
  upcoming: ['Upcoming', 'bg-blue-50 text-blue-700 border-blue-200'],
  live: ['Live now', 'bg-emerald-50 text-emerald-700 border-emerald-200'],
  ended: ['Ended', 'bg-slate-50 text-slate-500 border-slate-200'],
  cancelled: ['Cancelled', 'bg-rose-50 text-rose-700 border-rose-200'],
};

export default function TeacherLiveClassesView({ defaultCourseId = '' } = {}) {
  const [courses, setCourses] = useState([]);
  const [list, setList] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingMat, setUploadingMat] = useState(false);

  const loadTopics = useCallback(() => {
    staffApi('/teacher/topics').then((r) => setTopics(r.data || [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await staffApi('/teacher/live-classes');
      setList(r.data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    staffApi('/teacher/courses').then((r) => setCourses(r.data || [])).catch(() => {});
    load();
    loadTopics();
  }, [load, loadTopics]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const uploadMaterial = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingMat(true);
    setFormError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token') || '';
      const res = await fetch(`${API_CONFIG.API_URL}/teacher/materials/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Upload failed');
      setForm((f) => ({ ...f, materials: [...(f.materials || []), json.data] }));
    } catch (err) {
      setFormError(err.message || 'Could not upload material.');
    } finally {
      setUploadingMat(false);
    }
  };

  const removeMaterial = (idx) => {
    setForm((f) => ({ ...f, materials: (f.materials || []).filter((_, i) => i !== idx) }));
  };

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY, courseId: defaultCourseId || courses[0]?._id || '', materials: [] });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (l) => {
    setEditing(l);
    setForm({
      courseId: String(l.courseId), title: l.title, description: l.description || '', topic: l.topic || '',
      startAt: toLocalInput(l.startAt), durationMinutes: String(l.durationMinutes || 60),
      joinOpensMinutesBefore: String(l.joinOpensMinutesBefore ?? 15), zoomJoinUrl: l.zoomJoinUrl || '',
      zoomMeetingId: l.zoomMeetingId || '', zoomPasscode: l.zoomPasscode || '', status: l.status,
      materials: Array.isArray(l.materials) ? l.materials : [],
    });
    setFormError('');
    setFormOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.courseId) return setFormError('Choose a course.');
    if (!form.title.trim()) return setFormError('Enter a title.');
    if (!form.startAt) return setFormError('Choose the date and time.');
    if (!/^https:\/\/([a-z0-9-]+\.)*zoom\.(us|com)\//i.test(form.zoomJoinUrl.trim())) return setFormError('Paste the Zoom meeting invite link (https://...zoom.us/j/...).');
    setSaving(true);
    try {
      const body = { ...form, startAt: new Date(form.startAt).toISOString() };
      if (editing) {
        await staffApi(`/teacher/live-classes/${editing._id}`, { method: 'PUT', body });
        setNotice('Live class updated.');
      } else {
        const res = await staffApi('/teacher/live-classes', { method: 'POST', body });
        const smsNote = res?.sms?.sent
          ? ` SMS sent to ${res.sms.sent} student(s).`
          : (res?.sms?.targeted ? ` (${res.sms.targeted} student(s) targeted for SMS.)` : '');
        setNotice(`Live class scheduled! Students of this course will see it in their portal.${smsNote}`);
      }
      setFormOpen(false);
      load();
      loadTopics();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const cancelClass = async (l) => {
    if (!window.confirm(`Cancel "${l.title}"? Students will see it as cancelled.`)) return;
    try {
      await staffApi(`/teacher/live-classes/${l._id}`, { method: 'PUT', body: { status: 'cancelled' } });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (l) => {
    if (!window.confirm(`Delete "${l.title}" permanently?`)) return;
    try {
      await staffApi(`/teacher/live-classes/${l._id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex gap-2">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          Create the meeting in Zoom, then paste its invite link here. Students only see a <b>Join</b> button in Edvora, active from
          a few minutes before the start time until the class ends. The link itself is never shown in the LMS.
          Note: once Zoom opens, the meeting ID is visible inside Zoom itself, so keep the Zoom waiting room on.
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button type="button" onClick={load} className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5" /> Refresh</button>
        <button type="button" onClick={openNew} disabled={!courses.length} className="ml-auto px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-50">
          <Plus className="w-3.5 h-3.5" /> Schedule live class
        </button>
      </div>

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg p-3 flex justify-between"><span>{notice}</span><button type="button" onClick={() => setNotice('')}><X className="w-3.5 h-3.5" /></button></div>}
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3">{error}</div>}

      {formOpen && (
        <form onSubmit={save} className="bg-white p-5 rounded-xl border border-violet-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">{editing ? 'Edit live class' : 'Schedule a live class'}</h3>
            <button type="button" onClick={() => setFormOpen(false)}><X className="w-4 h-4 text-slate-500" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block"><span className="block font-semibold text-slate-600 mb-1">Course *</span>
              <select value={form.courseId} disabled={!!editing} onChange={set('courseId')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2">
                <option value="">Choose a course</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
              </select>
            </label>
            <label className="block"><span className="block font-semibold text-slate-600 mb-1">Title *</span>
              <input value={form.title} onChange={set('title')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" placeholder="e.g. Week 5 theory class" />
            </label>
            <label className="block"><span className="block font-semibold text-slate-600 mb-1">Date and time *</span>
              <input type="datetime-local" value={form.startAt} onChange={set('startAt')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
            </label>
            <label className="block"><span className="block font-semibold text-slate-600 mb-1">Duration (minutes)</span>
              <input type="number" min="5" max="600" value={form.durationMinutes} onChange={set('durationMinutes')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
            </label>
            <label className="block md:col-span-2"><span className="block font-semibold text-slate-600 mb-1">Zoom invite link *</span>
              <input value={form.zoomJoinUrl} onChange={set('zoomJoinUrl')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" placeholder="https://us06web.zoom.us/j/123456789?pwd=..." />
            </label>
            <label className="block"><span className="block font-semibold text-slate-600 mb-1">Meeting ID (optional, for your reference)</span>
              <input value={form.zoomMeetingId} onChange={set('zoomMeetingId')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
            </label>
            <label className="block"><span className="block font-semibold text-slate-600 mb-1">Passcode (optional)</span>
              <input value={form.zoomPasscode} onChange={set('zoomPasscode')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
            </label>
            <label className="block"><span className="block font-semibold text-slate-600 mb-1">Main Topic (auto-suggested from your topics)</span>
              <input
                list="teacher-live-main-topics"
                value={form.topic}
                onChange={set('topic')}
                className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
                placeholder="e.g. Database Systems"
              />
              <datalist id="teacher-live-main-topics">
                {topics.map((t) => <option key={t} value={t} />)}
              </datalist>
            </label>
            <label className="block"><span className="block font-semibold text-slate-600 mb-1">Students can join (minutes before start)</span>
              <input type="number" min="0" max="120" value={form.joinOpensMinutesBefore} onChange={set('joinOpensMinutesBefore')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
            </label>
            <div className="md:col-span-2 p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-violet-600" /> Class Materials (PDF, Images, Slides, Docs)
                </span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-violet-50 hover:border-violet-300 rounded-lg font-semibold cursor-pointer text-violet-700">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingMat ? 'Uploading...' : 'Upload Material'}
                  <input type="file" className="hidden" disabled={uploadingMat} onChange={uploadMaterial} />
                </label>
              </div>
              {(form.materials || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.materials.map((m, idx) => (
                    <span key={`${m.url}-${idx}`} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[0.75rem]">
                      <a href={getImageUrl(m.url)} target="_blank" rel="noreferrer" className="text-violet-700 hover:underline inline-flex items-center gap-1 font-medium">
                        {m.name} <ExternalLink className="w-3 h-3" />
                      </a>
                      <button type="button" onClick={() => removeMaterial(idx)} className="text-rose-500 hover:text-rose-700"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <label className="block md:col-span-2"><span className="block font-semibold text-slate-600 mb-1">Notes for students</span>
              <textarea rows={2} value={form.description} onChange={set('description')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
            </label>
          </div>
          {formError && <div className="text-rose-600 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> {formError}</div>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="px-3.5 py-2 bg-violet-600 text-white rounded-lg font-semibold disabled:opacity-50">{saving ? 'Saving...' : editing ? 'Save changes' : 'Schedule'}</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
            <tr><th className="p-3">Class</th><th className="p-3">Course</th><th className="p-3">Starts</th><th className="p-3">Duration</th><th className="p-3">Status</th><th className="p-3 text-center">Joins</th><th className="p-3 text-center">Students</th><th className="p-3" /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? <tr><td colSpan={8} className="p-6 text-center text-slate-500">Loading...</td></tr>
              : !(defaultCourseId ? list.filter((l) => String(l.courseId) === String(defaultCourseId)) : list).length ? <tr><td colSpan={8} className="p-6 text-center text-slate-500">No live classes yet.</td></tr>
                : (defaultCourseId ? list.filter((l) => String(l.courseId) === String(defaultCourseId)) : list).map((l) => {
                  const [label, cls] = STATE[l.state] || STATE.upcoming;
                  return (
                    <tr key={l._id}>
                      <td className="p-3 font-semibold text-slate-900">
                        <span className="inline-flex items-center gap-1.5"><Radio className="w-3.5 h-3.5 text-rose-500" />{l.title}</span>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          {l.topic && <span className="px-2 py-0.5 rounded bg-violet-50 text-violet-700 text-[0.6875rem] font-semibold">{l.topic}</span>}
                          {(l.materials || []).length > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[0.6875rem] font-semibold">
                              <Paperclip className="w-2.5 h-2.5" /> {l.materials.length} file{l.materials.length === 1 ? '' : 's'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">{l.courseTitle}</td>
                      <td className="p-3 whitespace-nowrap">{new Date(l.startAt).toLocaleString()}</td>
                      <td className="p-3">{l.durationMinutes} min</td>
                      <td className="p-3"><span className={`px-2 py-0.5 rounded-full border font-semibold ${cls}`}>{label}</span></td>
                      <td className="p-3 text-center">{l.joinCount}</td>
                      <td className="p-3 text-center">{l.uniqueStudents}</td>
                      <td className="p-3 whitespace-nowrap text-right">
                        <button type="button" onClick={() => openEdit(l)} className="p-1.5 text-slate-600" title="Edit"><Edit className="w-3.5 h-3.5" /></button>
                        {l.status !== 'cancelled' && l.state !== 'ended' && <button type="button" onClick={() => cancelClass(l)} className="p-1.5 text-amber-600" title="Cancel"><X className="w-3.5 h-3.5" /></button>}
                        <button type="button" onClick={() => remove(l)} className="p-1.5 text-rose-600" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
