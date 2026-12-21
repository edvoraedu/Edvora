import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { staffApi } from '../../utils/videoApi';

// Class & Batch > Teacher Allocation
// Uses the real grades, subjects and teacher accounts from Academic Management.
// Written with React.createElement (h) on purpose.
const h = React.createElement;

const select = 'bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-semibold text-slate-800';

export default function TeacherAllocationView() {
  const [grades, setGrades] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [gradeId, setGradeId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [picked, setPicked] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [g, s, t] = await Promise.all([
        staffApi('/super-admin/academic/grades'),
        staffApi('/super-admin/academic/subjects'),
        staffApi('/super-admin/academic/teachers')
      ]);
      setGrades(g.data || []);
      setSubjects(s.data || []);
      setTeachers(t.data || []);
      setGradeId((cur) => cur || g.data?.[0]?._id || '');
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const gradeSubjects = useMemo(() => subjects.filter((s) => String(s.gradeId) === String(gradeId)), [subjects, gradeId]);
  useEffect(() => {
    if (!gradeSubjects.some((s) => s._id === subjectId)) setSubjectId(gradeSubjects[0]?._id || '');
  }, [gradeSubjects, subjectId]);

  const subject = gradeSubjects.find((s) => s._id === subjectId);
  const grade = grades.find((g) => g._id === gradeId);
  const assigned = subject?.teachers || [];
  const assignedIds = new Set(assigned.map((t) => String(t._id)));
  const available = teachers.filter((t) => !assignedIds.has(String(t._id)));

  const act = async (fn) => {
    setBusy(true);
    try {
      const res = await fn();
      setNotice({ type: 'ok', text: res?.message || 'Saved' });
      setPicked('');
      await load();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const assign = () => {
    const teacherId = picked || available[0]?._id;
    if (!subject || !teacherId) return;
    act(() => staffApi(`/super-admin/academic/subjects/${subject._id}/teachers`, { method: 'POST', body: { teacherId } }));
  };
  const remove = (t) => act(() => staffApi(`/super-admin/academic/subjects/${subject._id}/teachers/${t._id}`, { method: 'DELETE' }));

  const label = (t) => `${t.name}${t.teacherCode ? ` (${t.teacherCode})` : ''}`;

  return h('div', { className: 'space-y-5' },
    h('div', null,
      h('h1', { className: 'text-xl font-bold text-slate-900' }, 'Class & Batch \u203A Teacher Allocation'),
      h('p', { className: 'text-xs text-slate-500' }, 'Assign or remove teachers for each grade and subject. Grades and subjects are managed in Academic Management \u203A Grades & Subjects.')),
    notice ? h('div', {
      className: `p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${notice.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`
    }, h(notice.type === 'error' ? AlertCircle : CheckCircle2, { className: 'w-4 h-4 shrink-0' }), h('span', null, notice.text)) : null,
    h('div', { className: 'bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4 text-xs' },
      h('div', { className: 'flex items-center gap-2' },
        h('label', { className: 'font-bold text-slate-700' }, 'Grade:'),
        h('select', { className: select, value: gradeId, onChange: (e) => { setGradeId(e.target.value); setPicked(''); } },
          grades.map((g) => h('option', { key: g._id, value: g._id }, g.name)))),
      h('div', { className: 'flex items-center gap-2' },
        h('label', { className: 'font-bold text-slate-700' }, 'Subject:'),
        h('select', { className: select, value: subjectId, disabled: gradeSubjects.length === 0, onChange: (e) => { setSubjectId(e.target.value); setPicked(''); } },
          gradeSubjects.length === 0 ? h('option', { value: '' }, 'No subjects in this grade') : null,
          gradeSubjects.map((s) => h('option', { key: s._id, value: s._id }, s.streams && s.streams.length ? `${s.name} (${s.streams.join(', ')})` : s.name))))),
    loading && !subjects.length ? h('div', { className: 'text-xs text-slate-400' }, 'Loading...') : null,
    !loading && gradeSubjects.length === 0
      ? h('div', { className: 'p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs' },
        `${grade?.name || 'This grade'} has no subjects yet. Add them in Academic Management \u203A Grades & Subjects.`)
      : null,
    subject ? h('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-5' },
      h('div', { className: 'bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4' },
        h('div', { className: 'space-y-3' },
          h('div', { className: 'text-xs font-bold text-slate-500 uppercase tracking-wider' }, `Available Teachers (${available.length})`),
          h('div', { className: 'divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs max-h-[50vh] overflow-y-auto' },
            available.map((t) => h('label', {
              key: t._id, className: `p-3 flex items-center justify-between cursor-pointer hover:bg-slate-50 ${picked === t._id ? 'bg-indigo-50/70' : ''}`
            },
            h('span', { className: 'flex items-center gap-2.5 font-semibold text-slate-800' },
              h('input', { type: 'radio', name: 'availTeacher', checked: picked === t._id, onChange: () => setPicked(t._id) }), label(t)),
            h('span', { className: 'text-[0.75rem] text-slate-400' }, (t.subjects || []).slice(0, 3).join(', ')))),
            available.length === 0 ? h('div', { className: 'p-4 text-center text-slate-400' },
              teachers.length ? 'All teachers assigned.' : 'No teachers yet. Create them in User Management \u203A Teacher Management.') : null)),
        h('button', { type: 'button', disabled: available.length === 0 || busy, onClick: assign, className: 'w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5' },
          'Assign', h(ArrowRight, { className: 'w-3.5 h-3.5' }))),
      h('div', { className: 'bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3' },
        h('div', { className: 'text-xs font-bold text-slate-500 uppercase tracking-wider' }, `Assigned Teachers (${assigned.length})`),
        h('div', { className: 'divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs' },
          assigned.map((t) => h('div', { key: t._id, className: 'p-3 flex items-center justify-between' },
            h('span', { className: 'flex items-center gap-2 font-semibold text-slate-900' }, h('span', { className: 'w-2 h-2 rounded-full bg-emerald-500' }), label(t)),
            h('button', { type: 'button', disabled: busy, onClick: () => remove(t), className: 'px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-md font-semibold inline-flex items-center gap-1 text-[0.75rem]' },
              h(ArrowLeft, { className: 'w-3 h-3' }), 'Remove'))),
          assigned.length === 0 ? h('div', { className: 'p-4 text-center text-slate-400' }, `No teachers assigned to ${grade?.name || ''} ${subject.name} yet.`) : null))) : null);
}
