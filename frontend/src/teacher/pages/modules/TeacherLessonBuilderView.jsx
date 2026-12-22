import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Save, Send, Edit, Trash2, Users, X, Search, Clock, Eye, Unlock, RefreshCw, FileText, Upload, Paperclip, ExternalLink, ChevronRight, ChevronDown } from 'lucide-react';
import { staffApi } from '../../../utils/videoApi';
import API_CONFIG from '../../../config/api';
import { getImageUrl } from '../../../utils/imageUtils';

// Teacher > Learning Content > Create New Lessons
// Save as draft or publish, see drafts, set the viewing window and view limit,
// and give one student special access. Written with React.createElement (h) on purpose.
const h = React.createElement;

const card = 'bg-white rounded-xl border border-slate-200 shadow-sm';
const input = 'w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-violet-500';
const label = 'block text-[0.75rem] font-semibold text-slate-600 mb-1';
const btn = 'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold disabled:opacity-40';
const btnPrimary = `${btn} bg-violet-600 hover:bg-violet-700 text-white`;
const btnLight = `${btn} bg-white border border-slate-200 hover:bg-slate-50 text-slate-700`;
const iconBtn = 'p-1.5 rounded-md hover:bg-slate-100 text-slate-500 disabled:opacity-40';

const EMPTY = { courseId: '', parentLessonId: '', title: '', topic: '', youtubeUrl: '', durationMinutes: '', description: '', accessStartAt: '', accessEndAt: '', maxViewsPerStudent: '', materials: [] };

const toLocalInput = (d) => {
  if (!d) return '';
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`;
};
const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null);
const fmt = (d) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
const inDays = (n) => toLocalInput(new Date(Date.now() + n * 24 * 3600 * 1000));

function Field({ title, children, hint }) {
  return h('div', null, h('label', { className: label }, title), children, hint ? h('div', { className: 'text-[0.6875rem] text-slate-400 mt-1' }, hint) : null);
}

function Banner({ notice, onClose }) {
  if (!notice) return null;
  const tone = notice.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700';
  return h('div', { className: `p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${tone}` },
    h('span', null, notice.text),
    h('button', { type: 'button', onClick: onClose }, h(X, { className: 'w-3.5 h-3.5' })));
}

function accessSummary(l) {
  const parts = [];
  if (l.accessStartAt || l.accessEndAt) parts.push(`${l.accessStartAt ? fmt(l.accessStartAt) : 'Now'} to ${l.accessEndAt ? fmt(l.accessEndAt) : 'no end'}`);
  else parts.push('Any time');
  parts.push(l.maxViewsPerStudent ? `${l.maxViewsPerStudent} views per student` : 'Unlimited views');
  return parts.join(' \u00B7 ');
}

function StudentAccessPanel({ lesson, onClose, onChanged }) {
  const [students, setStudents] = useState([]);
  const [grants, setGrants] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [target, setTarget] = useState(null);
  const [form, setForm] = useState({ startsAt: '', endsAt: inDays(3), extraViews: '2', reason: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (term = '') => {
    setLoading(true);
    try {
      const [s, g] = await Promise.all([
        staffApi(`/teacher/lesson-builder/${lesson._id}/students${term ? `?search=${encodeURIComponent(term)}` : ''}`),
        staffApi(`/teacher/lesson-builder/${lesson._id}/grants`)
      ]);
      setStudents(s.data || []);
      setGrants(g.data || []);
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [lesson._id]);

  useEffect(() => { load(); }, [load]);

  const give = async (e) => {
    e.preventDefault();
    if (!target) return;
    setBusy(true);
    try {
      const res = await staffApi(`/teacher/lesson-builder/${lesson._id}/grants`, {
        method: 'POST',
        body: { studentId: target._id, startsAt: fromLocalInput(form.startsAt), endsAt: fromLocalInput(form.endsAt), extraViews: form.extraViews, reason: form.reason }
      });
      setNotice({ type: 'ok', text: res.message || 'Special access given' });
      setTarget(null);
      await load(search);
      onChanged?.();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (grantId) => {
    if (!window.confirm('Remove this special access?')) return;
    try {
      const res = await staffApi(`/teacher/lesson-builder/grants/${grantId}`, { method: 'DELETE' });
      setNotice({ type: 'ok', text: res.message || 'Removed' });
      await load(search);
      onChanged?.();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  return h('div', { className: 'fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4' },
    h('div', { className: 'bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl' },
      h('div', { className: 'p-4 border-b border-slate-100 flex items-start justify-between gap-3' },
        h('div', null,
          h('div', { className: 'text-sm font-bold text-slate-900' }, `Students and special access: ${lesson.title}`),
          h('div', { className: 'text-[0.75rem] text-slate-500' }, `${lesson.courseTitle} \u00B7 ${accessSummary(lesson)}`)),
        h('button', { type: 'button', className: iconBtn, onClick: onClose }, h(X, { className: 'w-4 h-4' }))),
      h('div', { className: 'p-4 space-y-3 overflow-y-auto' },
        h(Banner, { notice, onClose: () => setNotice(null) }),
        h('form', { className: 'flex gap-2', onSubmit: (e) => { e.preventDefault(); load(search); } },
          h('div', { className: 'relative flex-1' },
            h(Search, { className: 'w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5' }),
            h('input', { className: `${input} pl-8`, value: search, placeholder: 'Search by name, Student ID or phone', onChange: (e) => setSearch(e.target.value) })),
          h('button', { type: 'submit', className: btnLight }, 'Search')),
        target ? h('form', { onSubmit: give, className: 'p-3 rounded-xl border border-violet-200 bg-violet-50/60 space-y-2' },
          h('div', { className: 'text-xs font-bold text-violet-800' }, `Give special access to ${target.name} (${target.studentId || ''})`),
          h('div', { className: 'grid grid-cols-1 sm:grid-cols-3 gap-2' },
            h(Field, { title: 'From (empty = now)' }, h('input', { type: 'datetime-local', className: input, value: form.startsAt, onChange: (e) => setForm({ ...form, startsAt: e.target.value }) })),
            h(Field, { title: 'Until' }, h('input', { type: 'datetime-local', required: true, className: input, value: form.endsAt, onChange: (e) => setForm({ ...form, endsAt: e.target.value }) })),
            h(Field, { title: 'Extra views (0 = unlimited)' }, h('input', { type: 'number', min: 0, max: 100, className: input, value: form.extraViews, onChange: (e) => setForm({ ...form, extraViews: e.target.value }) }))),
          h('input', { className: input, value: form.reason, placeholder: 'Reason (optional), e.g. was sick on the class day', onChange: (e) => setForm({ ...form, reason: e.target.value }) }),
          h('div', { className: 'text-[0.6875rem] text-slate-500' }, 'During this time the student can watch even if the lesson time window is closed or their normal views are used up.'),
          h('div', { className: 'flex gap-2' },
            h('button', { type: 'submit', className: btnPrimary, disabled: busy }, h(Unlock, { className: 'w-3.5 h-3.5' }), 'Give Access'),
            h('button', { type: 'button', className: btnLight, onClick: () => setTarget(null) }, 'Cancel'))) : null,
        h('div', { className: 'border border-slate-200 rounded-xl overflow-hidden' },
          h('table', { className: 'w-full text-left text-xs' },
            h('thead', { className: 'bg-slate-50 text-slate-500 font-semibold' },
              h('tr', null,
                h('th', { className: 'p-2.5' }, 'Student'),
                h('th', { className: 'p-2.5' }, 'Views used'),
                h('th', { className: 'p-2.5' }, 'Watched'),
                h('th', { className: 'p-2.5' }, 'Special access'),
                h('th', { className: 'p-2.5 text-right' }, ''))),
            h('tbody', { className: 'divide-y divide-slate-100' },
              loading ? h('tr', null, h('td', { colSpan: 5, className: 'p-4 text-center text-slate-400' }, 'Loading...')) : null,
              !loading && students.length === 0 ? h('tr', null, h('td', { colSpan: 5, className: 'p-4 text-center text-slate-400' }, 'No enrolled students found for this course.')) : null,
              students.map((s) => h('tr', { key: s._id, className: 'hover:bg-slate-50' },
                h('td', { className: 'p-2.5' }, h('div', { className: 'font-semibold text-slate-900' }, s.name), h('div', { className: 'text-[0.6875rem] text-slate-400' }, s.studentId)),
                h('td', { className: 'p-2.5' }, `${s.viewsUsed}${lesson.maxViewsPerStudent ? ` / ${lesson.maxViewsPerStudent}` : ''}`,
                  s.viewsLeft === 0 ? h('span', { className: 'ml-1.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[0.6875rem] font-semibold' }, 'Limit reached') : null),
                h('td', { className: 'p-2.5 text-slate-500' }, `${s.completion || 0}%`),
                h('td', { className: 'p-2.5' }, s.specialAccess
                  ? h('span', { className: 'inline-flex items-center gap-1.5' },
                    h('span', { className: 'px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[0.6875rem] font-semibold' },
                      `Until ${fmt(s.specialAccess.endsAt)}${s.specialAccess.extraViews ? `, ${s.specialAccess.extraViews} views` : ''}`),
                    h('button', { type: 'button', title: 'Remove special access', className: 'text-rose-500 hover:text-rose-700', onClick: () => revoke(s.specialAccess._id) }, h(X, { className: 'w-3.5 h-3.5' })))
                  : h('span', { className: 'text-slate-300' }, 'None')),
                h('td', { className: 'p-2.5 text-right' },
                  h('button', { type: 'button', className: 'px-2.5 py-1 rounded-md bg-violet-50 hover:bg-violet-100 text-violet-700 font-semibold text-[0.75rem] inline-flex items-center gap-1',
                    onClick: () => { setTarget(s); setForm({ startsAt: '', endsAt: inDays(3), extraViews: '2', reason: '' }); } },
                  h(Unlock, { className: 'w-3 h-3' }), 'Special access'))))))),
        grants.length ? h('div', { className: 'space-y-1.5' },
          h('div', { className: 'text-[0.75rem] font-bold text-slate-500 uppercase tracking-wider' }, 'Special access history'),
          grants.slice(0, 30).map((g) => h('div', { key: g._id, className: 'flex items-center justify-between gap-2 text-[0.75rem] p-2 rounded-lg bg-slate-50' },
            h('span', null, h('b', null, g.student?.name || 'Student'), ` \u00B7 ${fmt(g.startsAt)} to ${fmt(g.endsAt)}${g.extraViews ? ` \u00B7 ${g.extraViews} views` : ''}${g.reason ? ` \u00B7 ${g.reason}` : ''} \u00B7 by ${g.grantedByName || ''}`),
            h('span', { className: `px-1.5 py-0.5 rounded font-semibold ${g.state === 'active' ? 'bg-emerald-50 text-emerald-700' : g.state === 'scheduled' ? 'bg-amber-50 text-amber-700' : 'bg-slate-200 text-slate-500'}` }, g.state)))) : null)));
}

export default function TeacherLessonBuilderView({ defaultCourseId = '' } = {}) {
  const [courses, setCourses] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [topics, setTopics] = useState([]);
  const [uploadingMat, setUploadingMat] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [editingLessonNumber, setEditingLessonNumber] = useState('');
  const [editingStatus, setEditingStatus] = useState('draft');
  const [lessonMode, setLessonMode] = useState('main');
  const [expandedLessonId, setExpandedLessonId] = useState(null);
  const [tab, setTab] = useState('draft');
  const [courseFilter, setCourseFilter] = useState(defaultCourseId);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [accessLesson, setAccessLesson] = useState(null);

  const loadTopics = useCallback(() => {
    staffApi('/teacher/topics').then((r) => setTopics(r.data || [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await staffApi('/teacher/lesson-builder');
      setCourses(res.data?.courses || []);
      setLessons(res.data?.lessons || []);
      setForm((f) => (f.courseId ? f : { ...f, courseId: defaultCourseId || res.data?.courses?.[0]?._id || '' }));
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [defaultCourseId]);

  useEffect(() => {
    if (defaultCourseId) {
      setCourseFilter(defaultCourseId);
      setForm((f) => (f.courseId === defaultCourseId ? f : { ...f, courseId: defaultCourseId }));
    }
  }, [defaultCourseId]);

  useEffect(() => { load(); loadTopics(); }, [load, loadTopics]);

  const uploadMaterial = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingMat(true);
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
      setNotice({ type: 'error', text: err.message || 'Upload failed' });
    } finally {
      setUploadingMat(false);
    }
  };

  const removeMaterial = (idx) => {
    setForm((f) => ({ ...f, materials: (f.materials || []).filter((_, i) => i !== idx) }));
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const startNew = () => {
    setEditingId(null);
    setEditingOrder(null);
    setEditingLessonNumber('');
    setEditingStatus('draft');
    setLessonMode('main');
    setForm({ ...EMPTY, courseId: defaultCourseId || courses[0]?._id || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const edit = (l) => {
    setEditingId(l._id);
    setEditingOrder(l.order || null);
    setEditingLessonNumber(l.lessonNumber || '');
    setEditingStatus(l.status);
    setLessonMode(l.parentLessonId ? 'sub' : 'main');
    setForm({
      courseId: String(l.courseId),
      parentLessonId: l.parentLessonId ? String(l.parentLessonId) : '',
      title: l.title, topic: l.topic, youtubeUrl: l.youtubeUrl,
      durationMinutes: l.durationMinutes || '', description: l.description,
      accessStartAt: toLocalInput(l.accessStartAt), accessEndAt: toLocalInput(l.accessEndAt),
      maxViewsPerStudent: l.maxViewsPerStudent || '',
      materials: Array.isArray(l.materials) ? l.materials : []
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async (status) => {
    if (!form.courseId) return setNotice({ type: 'error', text: 'Select a course first' });
    if (lessonMode === 'sub' && !form.parentLessonId) return setNotice({ type: 'error', text: 'Select a parent lesson for this sub-module' });
    if (!form.title.trim()) return setNotice({ type: 'error', text: 'Enter a lesson title' });
    setBusy(true);
    const body = {
      ...form,
      parentLessonId: lessonMode === 'sub' && form.parentLessonId ? form.parentLessonId : null,
      status,
      accessStartAt: fromLocalInput(form.accessStartAt),
      accessEndAt: fromLocalInput(form.accessEndAt),
      maxViewsPerStudent: form.maxViewsPerStudent === '' ? 0 : form.maxViewsPerStudent
    };
    try {
      const res = editingId
        ? await staffApi(`/teacher/lesson-builder/${editingId}`, { method: 'PUT', body })
        : await staffApi('/teacher/lesson-builder', { method: 'POST', body });
      const smsNote = (res?.sms?.sent ? ` SMS sent to ${res.sms.sent} student(s).` : '')
        + (res?.sms?.failed ? ` SMS failed for ${res.sms.failed} student(s).` : '');
      setNotice({ type: 'ok', text: `${res.message || 'Saved'}${smsNote}` });
      setEditingId(res.data._id);
      setEditingOrder(res.data.order || null);
      setEditingLessonNumber(res.data.lessonNumber || '');
      setEditingStatus(res.data.status);
      setTab(res.data.status);
      await load();
      loadTopics();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const quick = async (l, body, okText) => {
    try {
      const res = await staffApi(`/teacher/lesson-builder/${l._id}`, { method: 'PUT', body });
      setNotice({ type: 'ok', text: okText || res.message });
      if (editingId === l._id) setEditingStatus(res.data.status);
      await load();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const remove = async (l) => {
    if (!window.confirm(`Delete the draft "${l.title}"?`)) return;
    try {
      const res = await staffApi(`/teacher/lesson-builder/${l._id}`, { method: 'DELETE' });
      setNotice({ type: 'ok', text: res.message || 'Deleted' });
      if (editingId === l._id) startNew();
      await load();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const mainLessonsForCourse = useMemo(() => (
    lessons
      .filter((l) => String(l.courseId) === String(form.courseId) && !l.parentLessonId)
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
  ), [lessons, form.courseId]);

  const lessonNoText = useMemo(() => {
    if (editingId) {
      return editingLessonNumber || `Lesson ${String(editingOrder || 1).padStart(2, '0')}`;
    }
    if (lessonMode === 'sub' && form.parentLessonId) {
      const parent = mainLessonsForCourse.find((p) => String(p._id) === String(form.parentLessonId));
      const subLessons = lessons.filter((l) => String(l.parentLessonId) === String(form.parentLessonId));
      const maxSub = subLessons.reduce((max, l) => Math.max(max, Number(l.order) || 0), 0);
      return `Lesson ${parent?.order || 1}.${maxSub + 1}`;
    }
    const maxMain = mainLessonsForCourse.reduce((max, l) => Math.max(max, Number(l.order) || 0), 0);
    const nextMain = maxMain > 0 ? maxMain + 1 : mainLessonsForCourse.length + 1;
    return `Lesson ${String(nextMain).padStart(2, '0')}`;
  }, [editingId, editingLessonNumber, editingOrder, lessonMode, form.parentLessonId, mainLessonsForCourse, lessons]);

  const shown = useMemo(() => {
    const filtered = lessons.filter((l) => l.status === tab && (!courseFilter || String(l.courseId) === courseFilter));
    const parentOrderMap = new Map(lessons.map((l) => [String(l._id), Number(l.order) || 0]));
    return [...filtered].sort((a, b) => {
      const aGroup = a.parentLessonId ? (parentOrderMap.get(String(a.parentLessonId)) ?? 9999) : (Number(a.order) || 0);
      const bGroup = b.parentLessonId ? (parentOrderMap.get(String(b.parentLessonId)) ?? 9999) : (Number(b.order) || 0);
      if (aGroup !== bGroup) return aGroup - bGroup;
      const aSub = a.parentLessonId ? (Number(a.order) || 0) : 0;
      const bSub = b.parentLessonId ? (Number(b.order) || 0) : 0;
      return aSub - bSub;
    });
  }, [lessons, tab, courseFilter]);
  const counts = useMemo(() => ({
    draft: lessons.filter((l) => l.status === 'draft').length,
    published: lessons.filter((l) => l.status === 'published').length
  }), [lessons]);

  if (!loading && courses.length === 0) {
    return h('div', { className: `${card} p-6 text-center text-xs text-slate-500 space-y-2` },
      h(FileText, { className: 'w-8 h-8 mx-auto text-violet-500' }),
      h('div', { className: 'font-semibold text-slate-800' }, 'You have no courses yet'),
      h('div', null, 'A lesson belongs to a course. Ask the institute admin to assign a course to you, or create one under Dashboard, My Courses, then come back here.'));
  }

  const formCard = h('div', { className: `${card} p-5 space-y-4` },
    h('div', { className: 'flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100' },
      h('div', null,
        h('div', { className: 'text-sm font-bold text-slate-900' }, editingId ? `Edit lesson (${editingStatus === 'published' ? 'Published' : 'Draft'})` : 'Create New Lesson'),
        h('div', { className: 'text-[0.75rem] text-slate-500' }, 'Save as a draft any time, or publish directly with notes/materials even without a video.')),
      h('button', { type: 'button', className: btnPrimary, onClick: startNew }, h(Plus, { className: 'w-3.5 h-3.5' }), 'Create New Lesson')),
    h('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-3' },
      h(Field, { title: 'Course' }, h('select', { className: input, value: form.courseId, onChange: set('courseId') },
        courses.map((c) => h('option', { key: c._id, value: c._id }, `${c.title}${c.grade ? ` (${c.grade})` : ''}`)))),
      h(Field, { title: 'Lesson No (Auto-generated)' },
        h('div', { className: 'space-y-2' },
          h('input', { className: `${input} bg-violet-50/70 font-bold text-violet-700 cursor-default`, value: lessonNoText, readOnly: true }),
          !editingId ? h('div', { className: 'flex flex-wrap gap-1.5' },
            h('button', {
              type: 'button',
              onClick: () => { setLessonMode('main'); setForm((f) => ({ ...f, parentLessonId: '' })); },
              className: `px-2.5 py-1 rounded-md text-[0.75rem] font-semibold transition-colors ${lessonMode === 'main' ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`
            }, 'New Main Lesson'),
            h('button', {
              type: 'button',
              disabled: mainLessonsForCourse.length === 0,
              onClick: () => {
                setLessonMode('sub');
                setForm((f) => ({ ...f, parentLessonId: f.parentLessonId || mainLessonsForCourse[mainLessonsForCourse.length - 1]?._id || '' }));
              },
              className: `px-2.5 py-1 rounded-md text-[0.75rem] font-semibold transition-colors disabled:opacity-40 ${lessonMode === 'sub' ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`
            }, 'Sub-module (2.1, 2.2)')) : null)),
      !editingId && lessonMode === 'sub' ? h(Field, { title: 'Parent Lesson (for Sub-module)' },
        h('select', { className: input, value: form.parentLessonId, onChange: set('parentLessonId') },
          mainLessonsForCourse.map((p) => h('option', { key: p._id, value: p._id }, `${p.lessonNumber || `Lesson ${String(p.order || 1).padStart(2, '0')}`} — ${p.title}`)))) : null,
      h(Field, { title: 'Lesson title' }, h('input', { className: input, value: form.title, placeholder: 'e.g. 1.3 Quadratic Equations', onChange: set('title') })),
      h(Field, { title: 'Main Topic (auto-suggested from your topics)' },
        h('div', null,
          h('input', { list: 'teacher-lesson-main-topics', className: input, value: form.topic, placeholder: 'e.g. Database Systems', onChange: set('topic') }),
          h('datalist', { id: 'teacher-lesson-main-topics' }, topics.map((t) => h('option', { key: t, value: t }))))),
      h(Field, { title: 'YouTube video link (optional)' }, h('input', { className: input, value: form.youtubeUrl, placeholder: 'https://youtu.be/...', onChange: set('youtubeUrl') })),
      h(Field, { title: 'Video length in minutes (optional)' }, h('input', { type: 'number', min: 0, className: input, value: form.durationMinutes, onChange: set('durationMinutes') })),
      h(Field, { title: 'Views allowed per student', hint: 'How many times one student can press Play. Empty or 0 = unlimited.' },
        h('input', { type: 'number', min: 0, max: 1000, className: input, value: form.maxViewsPerStudent, placeholder: 'Unlimited', onChange: set('maxViewsPerStudent') })),
      h(Field, { title: 'Students can watch from', hint: 'Empty = from now.' }, h('input', { type: 'datetime-local', className: input, value: form.accessStartAt, onChange: set('accessStartAt') })),
      h(Field, { title: 'Students can watch until', hint: 'Empty = no end date.' }, h('input', { type: 'datetime-local', className: input, value: form.accessEndAt, onChange: set('accessEndAt') }))),
    h(Field, { title: 'Description / notes for students (optional)' },
      h('textarea', { rows: 3, className: input, value: form.description, placeholder: 'Add instructions or a summary for students...', onChange: set('description') })),
    h('div', { className: 'p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2' },
      h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
        h('span', { className: 'text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5' },
          h(Paperclip, { className: 'w-3.5 h-3.5 text-violet-600' }), 'Lesson Materials (PDF, Images, Slides, Docs)'),
        h('label', { className: 'inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-violet-50 rounded-lg text-xs font-semibold cursor-pointer text-violet-700' },
          h(Upload, { className: 'w-3.5 h-3.5' }), uploadingMat ? 'Uploading...' : 'Upload Material',
          h('input', { type: 'file', className: 'hidden', disabled: uploadingMat, onChange: uploadMaterial }))),
      (form.materials || []).length > 0
        ? h('div', { className: 'flex flex-wrap gap-1.5' },
          form.materials.map((m, idx) => h('span', { key: `${m.url}-${idx}`, className: 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[0.75rem]' },
            h('a', { href: getImageUrl(m.url), target: '_blank', rel: 'noreferrer', className: 'text-violet-700 hover:underline inline-flex items-center gap-1 font-medium' },
              m.name, h(ExternalLink, { className: 'w-3 h-3' })),
            h('button', { type: 'button', onClick: () => removeMaterial(idx), className: 'text-rose-500 hover:text-rose-700' }, h(X, { className: 'w-3 h-3' })))))
        : null),
    h('div', { className: 'flex flex-wrap justify-end gap-2 pt-1' },
      editingId && editingStatus === 'published'
        ? h('button', { type: 'button', className: btnLight, disabled: busy, onClick: () => save('draft') }, h(Save, { className: 'w-3.5 h-3.5' }), 'Move to Draft')
        : h('button', { type: 'button', className: btnLight, disabled: busy, onClick: () => save('draft') }, h(Save, { className: 'w-3.5 h-3.5' }), 'Save Draft'),
      h('button', { type: 'button', className: btnPrimary, disabled: busy, onClick: () => save('published') }, h(Send, { className: 'w-3.5 h-3.5' }), editingId && editingStatus === 'published' ? 'Save Changes' : 'Publish')));

  const listCard = h('div', { className: `${card} p-4 space-y-3` },
    h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
      h('div', { className: 'flex gap-1.5' },
        [['draft', `Drafts (${counts.draft})`], ['published', `Published (${counts.published})`]].map(([k, t]) => h('button', {
          key: k, type: 'button', onClick: () => setTab(k),
          className: `px-3 py-1.5 rounded-lg text-xs font-semibold ${tab === k ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`
        }, t))),
      h('div', { className: 'flex gap-2 items-center' },
        h('select', { className: `${input} w-48`, value: courseFilter, onChange: (e) => setCourseFilter(e.target.value) },
          h('option', { value: '' }, 'All courses'),
          courses.map((c) => h('option', { key: c._id, value: c._id }, c.title))),
        h('button', { type: 'button', className: iconBtn, title: 'Refresh', onClick: load }, h(RefreshCw, { className: `w-4 h-4 ${loading ? 'animate-spin' : ''}` })))),
    loading && !lessons.length ? h('div', { className: 'p-4 text-center text-xs text-slate-400' }, 'Loading...') : null,
    !loading && shown.length === 0 ? h('div', { className: 'p-6 text-center text-xs text-slate-400' }, tab === 'draft' ? 'No drafts. Lessons you save with Save Draft appear here.' : 'No published lessons yet.') : null,
    h('div', { className: 'space-y-1.5' },
      (() => {
        const shownIds = new Set(shown.map((x) => String(x._id)));
        const subsByParent = new Map();
        const topItems = [];
        shown.forEach((item) => {
          if (item.parentLessonId && shownIds.has(String(item.parentLessonId))) {
            const pid = String(item.parentLessonId);
            if (!subsByParent.has(pid)) subsByParent.set(pid, []);
            subsByParent.get(pid).push(item);
          } else {
            topItems.push(item);
          }
        });

        const renderExpandedDetails = (l, isSub = false) => h('div', {
          key: `${l._id}-detail`,
          className: `p-3 flex flex-wrap items-center justify-between gap-3 ${isSub ? 'bg-slate-50/70 border-t border-slate-100 pl-6' : 'bg-slate-50/60 border-t border-slate-100'}`
        },
          h('div', { className: 'flex items-center gap-3 min-w-0' },
            l.thumbnail
              ? h('img', { src: l.thumbnail, alt: '', className: 'w-20 h-12 rounded-md object-cover bg-slate-100 shrink-0' })
              : h('div', { className: 'w-20 h-12 rounded-md bg-slate-100 flex items-center justify-center shrink-0' }, h(FileText, { className: 'w-5 h-5 text-slate-400' })),
            h('div', { className: 'min-w-0' },
              isSub ? h('div', { className: 'flex items-center gap-2 min-w-0 mb-0.5' },
                h('span', { className: 'inline-flex items-center px-2 py-0.5 rounded-md text-[0.6875rem] font-bold shrink-0 bg-indigo-50 text-indigo-700 border border-indigo-200' },
                  l.lessonNumber || `Lesson ${String(l.order || 1).padStart(2, '0')}`),
                h('span', { className: 'text-xs font-bold text-slate-900 truncate' }, l.title)) : null,
              h('div', { className: 'text-[0.75rem] text-slate-500' }, `${l.courseTitle}${l.topic ? ` \u00B7 ${l.topic}` : ''} \u00B7 ${l.youtubeUrl ? 'Video added' : 'No video yet'}`),
              h('div', { className: 'text-[0.75rem] text-slate-400 flex items-center gap-1' }, h(Clock, { className: 'w-3 h-3' }), accessSummary(l)),
              l.status === 'published' ? h('div', { className: 'text-[0.75rem] text-slate-400 flex items-center gap-1' }, h(Eye, { className: 'w-3 h-3' }),
                `${l.totalViews} plays by ${l.viewers} students${l.activeSpecialAccess ? ` \u00B7 ${l.activeSpecialAccess} special access active` : ''}`) : null)),
          h('div', { className: 'flex flex-wrap items-center gap-1.5' },
            h('button', { type: 'button', className: btnLight, onClick: () => edit(l) }, h(Edit, { className: 'w-3.5 h-3.5' }), 'Edit'),
            l.status === 'draft'
              ? h('button', { type: 'button', className: btnPrimary, onClick: () => quick(l, { status: 'published' }, 'Lesson published') }, h(Send, { className: 'w-3.5 h-3.5' }), 'Publish')
              : h('button', { type: 'button', className: btnPrimary, onClick: () => setAccessLesson(l) }, h(Users, { className: 'w-3.5 h-3.5' }), 'Students and Access'),
            l.status === 'draft'
              ? h('button', { type: 'button', className: iconBtn, title: 'Delete draft', onClick: () => remove(l) }, h(Trash2, { className: 'w-4 h-4 text-rose-500' }))
              : h('button', { type: 'button', className: iconBtn, title: 'Move back to draft (students stop seeing it)', onClick: () => quick(l, { status: 'draft' }, 'Moved to drafts') }, h(Save, { className: 'w-4 h-4' }))));

        return topItems.map((l) => {
          const isOpen = expandedLessonId === l._id;
          const subs = subsByParent.get(String(l._id)) || [];
          return h('div', {
            key: l._id,
            className: `rounded-xl border transition-colors overflow-hidden ${isOpen ? 'border-violet-300 shadow-xs' : 'border-slate-200'} ${editingId === l._id ? 'ring-2 ring-violet-400/50' : ''}`
          },
            h('div', {
              onClick: () => setExpandedLessonId(isOpen ? null : l._id),
              className: 'px-3.5 py-2.5 bg-white hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-2'
            },
              h('div', { className: 'flex items-center gap-2 min-w-0' },
                isOpen
                  ? h(ChevronDown, { className: 'w-4 h-4 text-violet-600 shrink-0' })
                  : h(ChevronRight, { className: 'w-4 h-4 text-slate-400 shrink-0' }),
                h('span', { className: `inline-flex items-center px-2 py-0.5 rounded-md text-[0.6875rem] font-bold shrink-0 ${l.parentLessonId ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-violet-100 text-violet-700'}` },
                  l.lessonNumber || `Lesson ${String(l.order || 1).padStart(2, '0')}`),
                h('span', { className: 'text-xs font-bold text-slate-900 truncate' }, l.title),
                subs.length > 0 ? h('span', { className: 'rounded-full bg-slate-100 px-2 py-0.5 text-[0.6875rem] font-semibold text-slate-600 shrink-0' },
                  `${subs.length} sub-module${subs.length > 1 ? 's' : ''}`) : null),
              h('div', { className: 'flex items-center gap-2 shrink-0' },
                h('span', { className: `text-[0.6875rem] font-semibold px-2 py-0.5 rounded-full ${l.youtubeUrl ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}` },
                  l.youtubeUrl ? 'Video' : 'No video'),
                h('button', {
                  type: 'button',
                  onClick: (e) => { e.stopPropagation(); edit(l); },
                  className: 'p-1 rounded-md text-slate-400 hover:text-violet-700 hover:bg-violet-50',
                  title: 'Edit lesson'
                }, h(Edit, { className: 'w-3.5 h-3.5' })))),
            isOpen ? h('div', null,
              renderExpandedDetails(l, false),
              subs.map((sub) => renderExpandedDetails(sub, true))) : null);
        });
      })()));

  return h('div', { className: 'space-y-4' },
    h(Banner, { notice, onClose: () => setNotice(null) }),
    listCard,
    formCard,
    accessLesson ? h(StudentAccessPanel, { lesson: accessLesson, onClose: () => setAccessLesson(null), onChanged: load }) : null);
}
