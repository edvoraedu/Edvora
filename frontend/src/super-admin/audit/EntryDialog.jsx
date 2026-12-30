import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { CATEGORIES, OPS, dateTime, fieldName, resultOf, roleName, typeName, valueText } from './words';

const Row = ({ label, children }) => (children
  ? <><dt className="text-slate-500">{label}</dt><dd className="min-w-0 break-words font-medium text-slate-900">{children}</dd></>
  : null);

function Change({ change }) {
  const [before, after] = [change.op !== 'created', change.op !== 'deleted'];
  return (
    <div className="rounded-xl border border-slate-200">
      <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
        {OPS[change.op]}: {typeName(change.type)}{change.name ? `, ${change.name}` : ''}{change.count ? ` (${change.count} records)` : ''}
      </div>
      {change.fields.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[0.6875rem] text-slate-500">
              <tr>
                <th className="w-1/4 px-3 py-1.5 font-semibold">Field</th>
                {before && <th className="px-3 py-1.5 font-semibold">{after ? 'Before' : 'Was'}</th>}
                {after && <th className="px-3 py-1.5 font-semibold">{before ? 'After' : 'Value'}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {change.fields.map((f) => (
                <tr key={f.field} className="align-top">
                  <td className="px-3 py-1.5 text-slate-600">{fieldName(f.field)}</td>
                  {before && <td className="break-words px-3 py-1.5 text-slate-500">{valueText(f.from) || (after && !('from' in f) ? 'Not known' : 'Empty')}</td>}
                  {after && <td className="break-words px-3 py-1.5 font-medium text-slate-900">{valueText(f.to) || 'Empty'}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function EntryDialog({ entry, onClose, onFilter }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const result = resultOf(entry);
  const link = (label, filter) => (
    <button type="button" onClick={() => onFilter(filter)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-50">{label}</button>
  );
  return (
    <div className="fixed inset-0 z-50 !mt-0 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-8" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={entry.action} className="w-full max-w-3xl space-y-4 rounded-2xl bg-white p-4 shadow-xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">{entry.action}</h2>
            <p className="text-xs text-slate-500">{dateTime(entry.createdAt)}</p>
          </div>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"><X className="h-4 w-4" /></button>
        </div>
        <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-1.5 text-xs">
          <Row label="Who">{entry.actorName}{entry.actorCode ? ` (${entry.actorCode})` : ''}</Row>
          <Row label="Role">{roleName(entry.actorRole)}</Row>
          <Row label="Record">{entry.targetName && `${entry.targetName}${entry.targetType ? `, ${typeName(entry.targetType).toLowerCase()}` : ''}`}</Row>
          <Row label="Part">{CATEGORIES[entry.category] || entry.category}</Row>
          <Row label="Result">{result.label}{entry.message ? `: ${entry.message}` : ''}</Row>
          <Row label="Details">{entry.details}</Row>
          <Row label="Device">{entry.device}</Row>
          <Row label="IP address">{entry.ip}</Row>
        </dl>
        {(entry.changes || []).map((c, i) => <Change key={`${c.type}-${c.id}-${i}`} change={c} />)}
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {entry.actorId && link('Everything by this person', { person: entry.actorId })}
          {entry.targetId && link('Full history of this record', { record: entry.targetId, period: 'all' })}
          {entry.ip && link('Everything from this address', { ip: entry.ip })}
        </div>
      </div>
    </div>
  );
}
