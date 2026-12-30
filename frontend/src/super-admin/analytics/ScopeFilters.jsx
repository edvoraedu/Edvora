import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

// The teacher, class and class type filters above every analytics tab. The arrows go through
// the list one by one; the first step is "All".

const field = 'h-8 min-w-0 flex-1 border border-slate-200 px-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-inset focus:ring-violet-300 sm:w-52 sm:flex-none';
const arrow = 'flex h-8 w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-default disabled:bg-slate-50 disabled:text-slate-300';

function Picker({ label, all, value, options, onChange }) {
  const keys = ['', ...options.map((o) => o.id)];
  const at = keys.indexOf(value);
  return (
    <div className="flex w-full items-center gap-2 sm:w-auto">
      <span className="w-20 shrink-0 text-xs text-slate-600 sm:w-auto">{label}</span>
      <div className="flex min-w-0 flex-1 sm:flex-none">
        <button type="button" aria-label={`Previous ${label.toLowerCase()}`} disabled={at < 1} onClick={() => onChange(keys[at - 1])} className={`${arrow} rounded-l-lg border-r-0`}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <select aria-label={label} value={at < 0 ? '' : value} onChange={(e) => onChange(e.target.value)} className={`${field} ${value ? 'bg-violet-50 text-violet-800' : 'bg-white text-slate-700'}`}>
          <option value="">{all}</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <button type="button" aria-label={`Next ${label.toLowerCase()}`} disabled={at >= keys.length - 1} onClick={() => onChange(keys[at + 1])} className={`${arrow} rounded-r-lg border-l-0`}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

const TYPES = [{ id: 'Online', name: 'Online' }, { id: 'Physical', name: 'Physical' }, { id: 'Both', name: 'Both (online and physical)' }];

// value: { teacher, class, type }, '' = all
export default function ScopeFilters({ options, value, onChange }) {
  const { teachers, classes } = options;
  const fits = (c, v) => (!v.teacher || c.teacherId === v.teacher) && (!v.type || c.type === v.type);
  // A class that does not fit the new teacher or type is let go
  const set = (change) => {
    const next = { ...value, ...change };
    const chosen = classes.find((c) => c.id === next.class);
    onChange(chosen && fits(chosen, next) ? next : { ...next, class: '' });
  };
  const names = new Map();
  classes.forEach((c) => names.set(c.title, (names.get(c.title) || 0) + 1));
  const classOptions = classes.filter((c) => fits(c, value))
    .map((c) => ({ id: c.id, name: value.teacher && names.get(c.title) === 1 ? c.title : `${c.title} (${c.teacher})` }));
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Picker label="Teacher" all="All teachers" value={value.teacher} options={teachers} onChange={(teacher) => set({ teacher })} />
      <Picker label="Class type" all="All types" value={value.type} options={TYPES} onChange={(type) => set({ type })} />
      <Picker label="Class" all={`All classes (${classOptions.length})`} value={value.class} options={classOptions} onChange={(id) => onChange({ ...value, class: id })} />
      {(value.teacher || value.class || value.type) && (
        <button type="button" onClick={() => onChange({ teacher: '', class: '', type: '' })} className="inline-flex h-8 items-center gap-1 text-xs font-semibold text-violet-700 hover:underline">
          <X className="h-3.5 w-3.5" /> Clear filters
        </button>
      )}
    </div>
  );
}
