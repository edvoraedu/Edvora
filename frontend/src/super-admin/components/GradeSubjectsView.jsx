import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Edit, Check, X, UserPlus, Layers, BookOpen, Users, RefreshCw, Image as ImageIcon, Upload } from 'lucide-react';
import { staffApi } from '../../utils/videoApi';
import API_CONFIG from '../../config/api';

const resolveCoverUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  return `${API_CONFIG.BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

// Academic Management > Grades & Subjects
// 1) add a grade, 2) add subjects under it, 3) assign teachers to each subject.
// Written with React.createElement (h) on purpose.
const h = React.createElement;

const card = 'bg-white rounded-xl border border-slate-200 shadow-sm';
const input = 'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200';
const btn = 'inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold disabled:opacity-40';
const btnPrimary = `${btn} bg-indigo-600 hover:bg-indigo-700 text-white`;
const btnGhost = `${btn} bg-slate-100 hover:bg-slate-200 text-slate-700`;
const iconBtn = 'p-1.5 rounded-md hover:bg-slate-100 text-slate-500';

const formatFee = (n) => (Number(n) > 0 ? `Rs. ${Number(n).toLocaleString()}` : 'No fee set');

// A/L only: pick one or more streams for a subject
function StreamPicker({ streams, value, onChange }) {
  const toggle = (st) => onChange(value.includes(st) ? value.filter((x) => x !== st) : [...value, st]);
  return h('div', null,
    h('div', { className: 'text-[0.75rem] font-semibold text-slate-600 mb-1' }, 'A/L stream (select one or more)'),
    h('div', { className: 'flex flex-wrap gap-1.5' }, streams.map((st) => h('button', {
      key: st, type: 'button', onClick: () => toggle(st),
      className: `px-2.5 py-1 rounded-full border text-[0.75rem] font-semibold ${value.includes(st) ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'}`
    }, st))));
}

const StreamChips = ({ streams }) => (streams && streams.length
  ? h('div', { className: 'flex flex-wrap gap-1 mt-1' }, streams.map((st) => h('span', { key: st, className: 'px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[0.6875rem] font-semibold' }, st)))
  : null);

function Notice({ notice, onClose }) {
  if (!notice) return null;
  const tone = notice.type === 'error'
    ? 'bg-rose-50 border-rose-200 text-rose-700'
    : 'bg-emerald-50 border-emerald-200 text-emerald-700';
  return h('div', { className: `p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${tone}` },
    h('span', null, notice.text),
    h('button', { type: 'button', onClick: onClose, className: 'opacity-70 hover:opacity-100' }, h(X, { className: 'w-3.5 h-3.5' })));
}

function GradeRow({ grade, active, onSelect, onRename, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(grade.name);
  useEffect(() => setName(grade.name), [grade.name]);

  if (editing) {
    return h('div', { className: 'p-2 flex items-center gap-1.5 bg-indigo-50/60' },
      h('input', { className: input, value: name, autoFocus: true, onChange: (e) => setName(e.target.value),
        onKeyDown: (e) => { if (e.key === 'Enter') { onRename(grade, name); setEditing(false); } if (e.key === 'Escape') setEditing(false); } }),
      h('button', { type: 'button', title: 'Save', className: iconBtn, onClick: () => { onRename(grade, name); setEditing(false); } }, h(Check, { className: 'w-4 h-4 text-emerald-600' })),
      h('button', { type: 'button', title: 'Cancel', className: iconBtn, onClick: () => { setName(grade.name); setEditing(false); } }, h(X, { className: 'w-4 h-4' })));
  }

  return h('div', {
    onClick: () => onSelect(grade._id),
    className: `px-3 py-2.5 flex items-center justify-between cursor-pointer text-xs ${active ? 'bg-indigo-50 border-l-4 border-indigo-600' : 'hover:bg-slate-50 border-l-4 border-transparent'}`
  },
  h('div', null,
    h('div', { className: 'font-semibold text-slate-900' }, grade.name),
    h('div', { className: 'text-[0.75rem] text-slate-400' }, `${grade.subjectCount || 0} subject${grade.subjectCount === 1 ? '' : 's'}`)),
  h('div', { className: 'flex items-center gap-0.5', onClick: (e) => e.stopPropagation() },
    h('button', { type: 'button', title: 'Rename', className: iconBtn, onClick: () => setEditing(true) }, h(Edit, { className: 'w-3.5 h-3.5' })),
    h('button', { type: 'button', title: 'Delete', className: iconBtn, onClick: () => onDelete(grade) }, h(Trash2, { className: 'w-3.5 h-3.5 text-rose-500' }))));
}

function SubjectCard({ subject, teachers, streams, onAssign, onRemoveTeacher, onSave, onDelete, onUploadCover, busy }) {
  const [pick, setPick] = useState('');
  const [editing, setEditing] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [form, setForm] = useState({ name: subject.name, monthlyFee: subject.monthlyFee || '', description: subject.description || '', streams: subject.streams || [] });
  useEffect(() => setForm({ name: subject.name, monthlyFee: subject.monthlyFee || '', description: subject.description || '', streams: subject.streams || [] }), [subject]);

  const handleCoverPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCover(true);
    try {
      await onUploadCover(subject, file);
    } finally {
      setUploadingCover(false);
    }
  };

  const assignedIds = new Set(subject.teachers.map((t) => String(t._id)));
  const available = teachers.filter((t) => !assignedIds.has(String(t._id)));

  const header = editing
    ? h('div', { className: 'space-y-2' },
      h('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-2' },
        h('input', { className: input, value: form.name, placeholder: 'Subject name', onChange: (e) => setForm({ ...form, name: e.target.value }) }),
        h('input', { className: input, type: 'number', min: 0, value: form.monthlyFee, placeholder: 'Monthly fee (Rs.)', onChange: (e) => setForm({ ...form, monthlyFee: e.target.value }) })),
      h('input', { className: input, value: form.description, placeholder: 'Short description (optional)', onChange: (e) => setForm({ ...form, description: e.target.value }) }),
      subject.isAdvancedLevel ? h(StreamPicker, { streams, value: form.streams, onChange: (v) => setForm({ ...form, streams: v }) }) : null,
      h('div', { className: 'flex gap-2' },
        h('button', { type: 'button', className: btnPrimary, disabled: busy, onClick: async () => { if (await onSave(subject, subject.isAdvancedLevel ? form : { name: form.name, monthlyFee: form.monthlyFee, description: form.description })) setEditing(false); } }, h(Check, { className: 'w-3.5 h-3.5' }), 'Save'),
        h('button', { type: 'button', className: btnGhost, onClick: () => setEditing(false) }, 'Cancel')))
    : h('div', { className: 'flex items-start justify-between gap-3' },
      h('div', { className: 'flex items-start gap-3 min-w-0' },
        h('label', { title: 'Upload subject cover photo', className: 'relative w-16 h-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0 cursor-pointer group' },
          subject.thumbnail
            ? h('img', { src: resolveCoverUrl(subject.thumbnail), alt: subject.name, className: 'w-full h-full object-cover' })
            : h('div', { className: 'w-full h-full flex flex-col items-center justify-center text-slate-400' }, h(ImageIcon, { className: 'w-4 h-4' }), h('span', { className: 'text-[0.6875rem] font-semibold mt-0.5' }, 'Cover')),
          h('div', { className: 'absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white' },
            h(Upload, { className: `w-3.5 h-3.5 ${uploadingCover ? 'animate-pulse' : ''}` })),
          h('input', { type: 'file', accept: 'image/*', className: 'hidden', disabled: busy || uploadingCover, onChange: handleCoverPick })),
        h('div', { className: 'min-w-0' },
          h('div', { className: 'text-sm font-bold text-slate-900 flex items-center gap-2' }, h(BookOpen, { className: 'w-4 h-4 text-indigo-600 shrink-0' }), h('span', { className: 'truncate' }, subject.name)),
          h('div', { className: 'text-[0.75rem] text-slate-500 mt-0.5' }, formatFee(subject.monthlyFee), subject.description ? ` \u00B7 ${subject.description}` : ''),
          h(StreamChips, { streams: subject.streams }))),
      h('div', { className: 'flex items-center gap-0.5 shrink-0' },
        h('label', { title: 'Upload cover photo', className: `${iconBtn} cursor-pointer` },
          h(Upload, { className: `w-3.5 h-3.5 text-indigo-600 ${uploadingCover ? 'animate-pulse' : ''}` }),
          h('input', { type: 'file', accept: 'image/*', className: 'hidden', disabled: busy || uploadingCover, onChange: handleCoverPick })),
        h('button', { type: 'button', title: 'Edit subject', className: iconBtn, onClick: () => setEditing(true) }, h(Edit, { className: 'w-3.5 h-3.5' })),
        h('button', { type: 'button', title: 'Delete subject', className: iconBtn, onClick: () => onDelete(subject) }, h(Trash2, { className: 'w-3.5 h-3.5 text-rose-500' }))));

  return h('div', { className: `${card} p-4 space-y-3` },
    header,
    h('div', null,
      h('div', { className: 'text-[0.75rem] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5' }, h(Users, { className: 'w-3.5 h-3.5' }), `Teachers (${subject.teachers.length})`),
      subject.teachers.length === 0
        ? h('div', { className: 'text-xs text-slate-400' }, 'No teacher assigned yet.')
        : h('div', { className: 'flex flex-wrap gap-1.5' }, subject.teachers.map((t) => h('span', {
          key: t._id, className: 'inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[0.75rem] font-semibold'
        }, t.name, t.teacherCode ? h('span', { className: 'text-emerald-600/70 font-normal' }, t.teacherCode) : null,
        h('button', { type: 'button', title: 'Remove teacher', disabled: busy, className: 'p-0.5 rounded-full hover:bg-emerald-100', onClick: () => onRemoveTeacher(subject, t) }, h(X, { className: 'w-3 h-3' })))))),
    h('div', { className: 'flex gap-2' },
      h('select', { className: input, value: pick, onChange: (e) => setPick(e.target.value) },
        h('option', { value: '' }, available.length ? 'Select a teacher to assign' : 'All teachers are assigned'),
        available.map((t) => h('option', { key: t._id, value: t._id }, `${t.name}${t.teacherCode ? ` (${t.teacherCode})` : ''}${t.status && t.status !== 'active' ? ` - ${t.status}` : ''}`))),
      h('button', { type: 'button', className: `${btnPrimary} shrink-0`, disabled: !pick || busy, onClick: async () => { if (await onAssign(subject, pick)) setPick(''); } },
        h(UserPlus, { className: 'w-3.5 h-3.5' }), 'Assign')));
}

export default function GradeSubjectsView() {
  const [grades, setGrades] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [streams, setStreams] = useState([]);
  const [streamFilter, setStreamFilter] = useState('');
  const [selectedGradeId, setSelectedGradeId] = useState('');
  const [newGrade, setNewGrade] = useState('');
  const [newSubject, setNewSubject] = useState({ name: '', monthlyFee: '', description: '', streams: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const say = (text, type = 'ok') => setNotice({ text, type });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [g, s, t] = await Promise.all([
        staffApi('/super-admin/academic/grades'),
        staffApi('/super-admin/academic/subjects'),
        staffApi('/super-admin/academic/teachers')
      ]);
      setGrades(g.data || []);
      setStreams(g.streams || []);
      setSubjects(s.data || []);
      setTeachers(t.data || []);
      setSelectedGradeId((cur) => (cur && (g.data || []).some((x) => x._id === cur) ? cur : (g.data?.[0]?._id || '')));
    } catch (err) {
      say(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const run = async (fn, okText) => {
    setBusy(true);
    try {
      const res = await fn();
      say(res?.message || okText);
      await load();
      return true;
    } catch (err) {
      say(err.message, 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const selectedGrade = grades.find((g) => g._id === selectedGradeId);
  const isAL = !!selectedGrade?.isAdvancedLevel;
  const gradeSubjects = useMemo(() => subjects.filter((s) => String(s.gradeId) === String(selectedGradeId)
    && (!isAL || !streamFilter || (s.streams || []).includes(streamFilter))), [subjects, selectedGradeId, isAL, streamFilter]);

  const addGrade = async (e) => {
    e.preventDefault();
    if (!newGrade.trim()) return;
    if (await run(() => staffApi('/super-admin/academic/grades', { method: 'POST', body: { name: newGrade } }), 'Grade added')) setNewGrade('');
  };
  const renameGrade = (grade, name) => {
    if (!name.trim() || name.trim() === grade.name) return;
    run(() => staffApi(`/super-admin/academic/grades/${grade._id}`, { method: 'PUT', body: { name } }), 'Grade updated');
  };
  const deleteGrade = (grade) => {
    if (!window.confirm(`Delete ${grade.name}?`)) return;
    run(() => staffApi(`/super-admin/academic/grades/${grade._id}`, { method: 'DELETE' }), 'Grade deleted');
  };
  const addSubject = async (e) => {
    e.preventDefault();
    if (!selectedGradeId || !newSubject.name.trim()) return;
    if (isAL && !newSubject.streams.length) { say('Select the A/L stream for this subject', 'error'); return; }
    if (await run(() => staffApi('/super-admin/academic/subjects', { method: 'POST', body: { ...newSubject, gradeId: selectedGradeId } }), 'Subject added')) {
      setNewSubject({ name: '', monthlyFee: '', description: '', streams: [] });
    }
  };
  const saveSubject = (subject, form) => run(() => staffApi(`/super-admin/academic/subjects/${subject._id}`, { method: 'PUT', body: form }), 'Subject updated');
  const deleteSubject = (subject) => {
    if (!window.confirm(`Delete ${subject.name} from ${selectedGrade?.name || 'this grade'}?`)) return;
    run(() => staffApi(`/super-admin/academic/subjects/${subject._id}`, { method: 'DELETE' }), 'Subject deleted');
  };
  const assign = (subject, teacherId) => run(() => staffApi(`/super-admin/academic/subjects/${subject._id}/teachers`, { method: 'POST', body: { teacherId } }), 'Teacher assigned');
  const removeTeacher = (subject, teacher) => {
    if (!window.confirm(`Remove ${teacher.name} from ${subject.name}?`)) return;
    run(() => staffApi(`/super-admin/academic/subjects/${subject._id}/teachers/${teacher._id}`, { method: 'DELETE' }), 'Teacher removed');
  };
  const uploadCover = (subject, file) => run(async () => {
    const fd = new FormData();
    fd.append('image', file);
    const token = localStorage.getItem('adminToken') || localStorage.getItem('token') || '';
    const res = await fetch(`${API_CONFIG.API_URL}/super-admin/academic/subjects/${subject._id}/cover`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Cover upload failed');
    return data;
  }, 'Cover photo updated');

  return h('div', { className: 'space-y-5' },
    h('div', { className: 'flex items-start justify-between gap-3' },
      h('div', null,
        h('h1', { className: 'text-xl font-bold text-slate-900' }, 'Academic Management \u203A Grades & Subjects'),
        h('p', { className: 'text-xs text-slate-500' }, 'Add a grade, add its subjects, then assign teachers to each subject. Assigned teachers see the subject in their portal.')),
      h('button', { type: 'button', className: btnGhost, onClick: load, disabled: loading }, h(RefreshCw, { className: `w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}` }), 'Refresh')),
    h(Notice, { notice, onClose: () => setNotice(null) }),
    h('div', { className: 'grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5 items-start' },
      h('div', { className: `${card} overflow-hidden` },
        h('div', { className: 'px-3 py-2.5 border-b border-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5' }, h(Layers, { className: 'w-4 h-4 text-indigo-600' }), `Grades (${grades.length})`),
        h('form', { onSubmit: addGrade, className: 'p-2 flex gap-1.5 border-b border-slate-100' },
          h('input', { className: input, value: newGrade, placeholder: 'New grade, e.g. Grade 11', onChange: (e) => setNewGrade(e.target.value) }),
          h('button', { type: 'submit', title: 'Add grade', className: `${btnPrimary} px-2.5`, disabled: busy || !newGrade.trim() }, h(Plus, { className: 'w-4 h-4' }))),
        h('div', { className: 'divide-y divide-slate-100 max-h-[60vh] overflow-y-auto' },
          loading && grades.length === 0 ? h('div', { className: 'p-4 text-xs text-slate-400 text-center' }, 'Loading...') : null,
          grades.map((g) => h(GradeRow, { key: g._id, grade: g, active: g._id === selectedGradeId, onSelect: (id) => { setSelectedGradeId(id); setStreamFilter(''); }, onRename: renameGrade, onDelete: deleteGrade })))),
      h('div', { className: 'space-y-4' },
        selectedGrade
          ? h('form', { onSubmit: addSubject, className: `${card} p-4 space-y-2` },
            h('div', { className: 'text-xs font-bold text-slate-700' }, `Add a subject to ${selectedGrade.name}`),
            h('div', { className: 'grid grid-cols-1 sm:grid-cols-[1fr_160px] gap-2' },
              h('input', { className: input, value: newSubject.name, placeholder: 'Subject name, e.g. Mathematics', onChange: (e) => setNewSubject({ ...newSubject, name: e.target.value }) }),
              h('input', { className: input, type: 'number', min: 0, value: newSubject.monthlyFee, placeholder: 'Monthly fee (Rs.)', onChange: (e) => setNewSubject({ ...newSubject, monthlyFee: e.target.value }) })),
            isAL ? h(StreamPicker, { streams, value: newSubject.streams, onChange: (v) => setNewSubject({ ...newSubject, streams: v }) }) : null,
            h('div', { className: 'flex gap-2' },
              h('input', { className: input, value: newSubject.description, placeholder: 'Short description (optional)', onChange: (e) => setNewSubject({ ...newSubject, description: e.target.value }) }),
              h('button', { type: 'submit', className: `${btnPrimary} shrink-0`, disabled: busy || !newSubject.name.trim() }, h(Plus, { className: 'w-3.5 h-3.5' }), 'Add Subject')))
          : h('div', { className: `${card} p-6 text-center text-xs text-slate-400` }, loading ? 'Loading...' : 'Add a grade first.'),
        isAL ? h('div', { className: 'flex flex-wrap items-center gap-1.5 text-xs' },
          h('span', { className: 'font-semibold text-slate-600 mr-1' }, 'Stream:'),
          ['', ...streams].map((st) => h('button', {
            key: st || 'all', type: 'button', onClick: () => setStreamFilter(st),
            className: `px-2.5 py-1 rounded-full text-[0.75rem] font-semibold ${streamFilter === st ? 'bg-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`
          }, st || 'All streams'))) : null,
        selectedGrade && gradeSubjects.length === 0 && !loading
          ? h('div', { className: `${card} p-6 text-center text-xs text-slate-400` }, `No subjects in ${selectedGrade.name} yet.`)
          : null,
        teachers.length === 0 && !loading
          ? h('div', { className: 'p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs' }, 'No teachers yet. Create teacher logins in User Management \u203A Teacher Management, then assign them here.')
          : null,
        h('div', { className: 'grid grid-cols-1 xl:grid-cols-2 gap-4' },
          gradeSubjects.map((s) => h(SubjectCard, {
            key: s._id, subject: s, teachers, streams, busy,
            onAssign: assign, onRemoveTeacher: removeTeacher, onSave: saveSubject, onDelete: deleteSubject, onUploadCover: uploadCover
          }))))));
}
