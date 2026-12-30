import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import useAnalytics from './useAnalytics';
import { DataTable, Empty, FeeBadge } from './parts';
import { FEE_STATES } from './states';
import { date, keyLabel, money, percent } from './format';

const ratio = (part, whole) => (whole ? `${part} / ${whole}` : '—');
const share = (part, whole) => (whole ? part / whole : null);
// "3 / 5" would be read as a date by Excel
const ratioCsv = (part, whole) => (whole ? `${part} of ${whole}` : '');

const STUDENT_COLUMNS = [
  { label: 'Student', value: (s) => s.name, show: (s) => <><div className="whitespace-nowrap font-semibold text-slate-900">{s.name}</div><div className="whitespace-nowrap text-slate-500">{s.studentId}</div></> },
  { label: 'Student ID', value: (s) => s.studentId, csvOnly: true },
  { label: 'Phone', value: (s) => s.phone },
  { label: 'Classes', value: (s) => s.classes.join(', '), show: (s) => <div className="min-w-[10rem]">{s.classes.join(', ')}</div> },
  { label: 'Joined', value: (s) => s.joinedAt || '', show: (s) => <span className="whitespace-nowrap">{date(s.joinedAt)}</span>, csv: (s) => date(s.joinedAt) },
  { label: 'Month fee', value: (s) => FEE_STATES[s.feeState]?.label || '', show: (s) => <FeeBadge state={s.feeState} /> },
  { label: 'Due', right: true, value: (s) => s.due, show: (s) => (s.due ? money(s.due) : '—') },
  { label: 'Paid so far', right: true, value: (s) => s.paidAllTime, show: (s) => money(s.paidAllTime) },
  { label: 'Videos opened', right: true, value: (s) => share(s.opened, s.videos), show: (s) => ratio(s.opened, s.videos), csv: (s) => ratioCsv(s.opened, s.videos) },
  { label: 'Watched to', right: true, value: (s) => s.watchedPct, show: (s) => percent(s.watchedPct) },
  { label: 'Live joined', right: true, value: (s) => share(s.attended, s.live), show: (s) => ratio(s.attended, s.live), csv: (s) => ratioCsv(s.attended, s.live) },
  { label: 'Assignments', right: true, value: (s) => share(s.handed, s.assignments), show: (s) => ratio(s.handed, s.assignments), csv: (s) => ratioCsv(s.handed, s.assignments) },
  { label: 'Avg mark', right: true, value: (s) => s.averageMark, show: (s) => percent(s.averageMark) },
  { label: 'Last video', value: (s) => s.lastWatchAt || '', show: (s) => <span className="whitespace-nowrap">{date(s.lastWatchAt)}</span>, csv: (s) => date(s.lastWatchAt) },
];

const FILTERS = [
  ['all', 'All', () => true],
  ['unpaid', 'Not paid', (s) => s.feeState === 'unpaid'],
  ['paid', 'Paid', (s) => s.feeState === 'paid'],
  ['never', 'Never watched a video', (s) => s.videos > 0 && s.opened === 0],
];

const ONE_CLASS_COLUMNS = STUDENT_COLUMNS.filter((c) => c.label !== 'Classes');

export function StudentsTable({ students, name, startWith = 'all', oneClass = false }) {
  const [filter, setFilter] = useState(startWith);
  const rows = useMemo(() => students.filter(FILTERS.find(([key]) => key === filter)[2]), [students, filter]);
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {FILTERS.map(([key, label, test]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${filter === key ? 'bg-violet-100 text-violet-800' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            {label} ({students.filter(test).length})
          </button>
        ))}
      </div>
      <DataTable columns={oneClass ? ONE_CLASS_COLUMNS : STUDENT_COLUMNS} rows={rows} name={name} sortDown={false} empty="No students here." />
    </div>
  );
}

// Every student of the class chosen in the filters
export function ClassStudents({ classId, query, startWith }) {
  const { data, error, stale } = useAnalytics(`/super-admin/analytics/classes/${classId}?${query}`);
  if (!data) return <Empty>{error || 'Loading...'}</Empty>;
  return (
    <div className={stale ? 'opacity-60' : ''}>
      {error && <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
      <StudentsTable students={data.students} name={data.class.title} startWith={startWith} oneClass />
    </div>
  );
}

// Opened from any class row: every student of that class with fee and progress
export function ClassDialog({ classId, query, month, startWith, onClose }) {
  const { data, error } = useAnalytics(`/super-admin/analytics/classes/${classId}?${query}`);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 !mt-0 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-8" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={data?.class.title || 'Class'} className="w-full max-w-6xl rounded-2xl bg-white p-4 shadow-xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">{data?.class.title || 'Loading...'}</h2>
            {data && <p className="text-xs text-slate-500">{data.class.teacher}, {data.class.students} students. Month fee is for {keyLabel(month, true)}.</p>}
          </div>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"><X className="h-4 w-4" /></button>
        </div>
        {error && <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
        {data && <StudentsTable students={data.students} name={data.class.title} startWith={startWith} oneClass />}
      </div>
    </div>
  );
}
