import React from 'react';

// Friendly empty state used where a teacher page has no data yet
// (instead of crashing on an empty list). Written with React.createElement on purpose.
export default function noDataNotice(text) {
  return React.createElement('div', { className: 'bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center text-xs text-slate-500' }, text);
}
