import React, { useEffect, useState } from 'react';
import { BookOpen, Layers } from 'lucide-react';
import { staffApi } from '../../../utils/videoApi';

// Teacher > Workspace > My Subjects: the grades and subjects the super admin
// allocated to this teacher. Written with React.createElement (h) on purpose.
const h = React.createElement;

export default function TeacherMySubjectsView() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    staffApi('/teacher/my-subjects')
      .then((res) => setSubjects(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return h('div', { className: 'text-xs text-slate-400' }, 'Loading...');
  if (error) return h('div', { className: 'p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs' }, error);
  if (!subjects.length) {
    return h('div', { className: 'bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500' },
      'No subjects are assigned to you yet. The institute admin assigns subjects to teachers.');
  }

  const byGrade = new Map();
  subjects.forEach((s) => {
    const g = s.grade || 'Other';
    if (!byGrade.has(g)) byGrade.set(g, []);
    byGrade.get(g).push(s);
  });

  return h('div', { className: 'space-y-4' },
    Array.from(byGrade.entries()).map(([grade, list]) => h('div', { key: grade, className: 'bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3' },
      h('div', { className: 'text-xs font-bold text-slate-700 flex items-center gap-1.5' }, h(Layers, { className: 'w-4 h-4 text-indigo-600' }), grade),
      h('div', { className: 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3' },
        list.map((s) => h('div', { key: s._id, className: 'p-3 rounded-lg border border-slate-200 bg-slate-50' },
          h('div', { className: 'text-sm font-semibold text-slate-900 flex items-center gap-2' }, h(BookOpen, { className: 'w-4 h-4 text-indigo-600' }), s.name),
          s.streams && s.streams.length ? h('div', { className: 'text-[0.75rem] text-amber-700 font-semibold mt-1' }, `Stream: ${s.streams.join(', ')}`) : null,
          h('div', { className: 'text-[0.75rem] text-slate-500 mt-1' },
            Number(s.monthlyFee) > 0 ? `Monthly fee: Rs. ${Number(s.monthlyFee).toLocaleString()}` : 'Monthly fee not set'),
          s.description ? h('div', { className: 'text-[0.75rem] text-slate-400 mt-0.5' }, s.description) : null))))));
}
