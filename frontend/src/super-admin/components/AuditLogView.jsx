import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Download, RefreshCw, Search, X } from 'lucide-react';
import useAnalytics from '../analytics/useAnalytics';
import { Card, ColumnChart, DataTable, Empty, Tile, Tiles } from '../analytics/parts';
import { COLORS } from '../analytics/states';
import { downloadCsv, num } from '../analytics/format';
import { staffApi } from '../../utils/videoApi';
import EntryDialog from '../audit/EntryDialog';
import { CATEGORIES, EXPORT_COLUMNS, WHO, dateTime, resultOf, roleName, summaryOf, timeOnly, typeName } from '../audit/words';

// Super Admin > Audit Log: who did what and when. The filters are kept in the address, are the
// same on every tab, and are applied by the server (backend/controllers/auditController.js).

const TABS = [['overview', 'Overview'], ['activity', 'All activity'], ['people', 'People'], ['signins', 'Failed sign-ins']];
const FILTERS = ['category', 'role', 'result', 'important', 'action', 'person', 'record', 'ip', 'q'];

// Dates are Sri Lanka dates wherever the browser is
const today = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
const PERIODS = {
  today: ['Today', (t) => [t, t]],
  yesterday: ['Yesterday', (t) => [shift(t, -1), shift(t, -1)]],
  last7: ['Last 7 days', (t) => [shift(t, -6), t]],
  last30: ['Last 30 days', (t) => [shift(t, -29), t]],
  last90: ['Last 90 days', (t) => [shift(t, -89), t]],
  all: ['All time', () => ['', '']],
  custom: ['Choose dates', null],
};

const SERIES = [
  { key: 'staff', label: 'Admins and operators', color: COLORS.violet },
  { key: 'teachers', label: 'Teachers', color: COLORS.orange },
  { key: 'students', label: 'Students', color: COLORS.aqua },
  { key: 'visitors', label: 'Not signed in', color: '#64748b' },
];

// Every day of the period, or every month when that would be too many columns
const chartRows = (days, from, to) => {
  if (!days.length) return [];
  const first = from || days[0].key;
  const last = to || today();
  const byMonth = Date.parse(last) - Date.parse(first) > 92 * 86400000;
  const rows = new Map();
  for (let d = first; d <= last; d = shift(d, 1)) {
    const key = byMonth ? d.slice(0, 7) : d;
    if (!rows.has(key)) rows.set(key, { key, staff: 0, teachers: 0, students: 0, visitors: 0 });
  }
  for (const day of days) {
    const row = rows.get(byMonth ? day.key.slice(0, 7) : day.key);
    if (row) SERIES.forEach((s) => { row[s.key] += day[s.key]; });
  }
  return [...rows.values()];
};

const hourName = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;

function Hours({ hours }) {
  const max = Math.max(...hours);
  if (!max) return <Empty />;
  return (
    <div>
      <div className="flex h-32 items-end gap-0.5 border-b border-slate-300">
        {hours.map((count, h) => (
          <div key={h} role="img" tabIndex={0} aria-label={`${hourName(h)}: ${count}`} className="group relative flex h-full flex-1 items-end outline-none focus:bg-violet-50 hover:bg-violet-50">
            <div className="w-full rounded-t" style={{ height: `${(count / max) * 100}%`, minHeight: count ? 2 : 0, background: COLORS.violet }} />
            <span className={`pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-lg group-hover:block group-focus:block ${h < 12 ? 'left-full' : 'right-full'}`}>
              <b className="text-slate-900">{num(count)}</b> from {hourName(h)} to {hourName((h + 1) % 24)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[0.6875rem] text-slate-500" aria-hidden="true"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span></div>
    </div>
  );
}

// Ranked bars that open the entries behind them
function Rank({ rows, onPick, limit = 8 }) {
  const [all, setAll] = useState(false);
  const max = Math.max(0, ...rows.map((r) => r.count));
  if (!max) return <Empty />;
  return (
    <div>
      <ul className="space-y-1">
        {(all ? rows : rows.slice(0, limit)).map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onPick(r.id)} className="w-full rounded-lg px-2 py-1 text-left text-xs hover:bg-violet-50">
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-slate-700">{r.name}</span>
                <span className="shrink-0 tabular-nums text-slate-500">
                  {r.failed > 0 && <span className="mr-2 text-rose-700">{num(r.failed)} not done</span>}
                  <b className="text-slate-900">{num(r.count)}</b>
                </span>
              </span>
              <span className="mt-1 block h-2 rounded-r bg-slate-100"><span className="block h-2 rounded-r" style={{ width: `${(r.count / max) * 100}%`, background: COLORS.violet }} /></span>
            </button>
          </li>
        ))}
      </ul>
      {rows.length > limit && <button type="button" onClick={() => setAll(!all)} className="mt-2 px-2 text-xs font-semibold text-violet-700 hover:underline">{all ? 'Show fewer' : `Show all ${rows.length}`}</button>}
    </div>
  );
}

// Things worth a look, worked out from the figures of this period
const warningsOf = (d) => [
  ...d.failedAccounts.filter((f) => f.count >= 5 && f.name).map((f) => ({
    key: `a-${f.id}`, text: `${num(f.count)} failed sign-ins to ${f.name}, from ${f.addresses} address${f.addresses === 1 ? '' : 'es'}`,
    filter: f.record ? { record: f.record, action: 'Failed sign-in' } : { q: f.name, action: 'Failed sign-in' },
  })),
  ...d.failedAddresses.filter((f) => f.accounts >= 4 && f.id !== '-').map((f) => ({
    key: `i-${f.id}`, text: `Address ${f.id} tried ${f.accounts} different accounts without success`, filter: { ip: f.id },
  })),
  ...d.people.filter((p) => p.role === 'student' && p.devices.length >= 4).map((p) => ({
    key: `d-${p.id}`, text: `${p.name} (${p.code}) used ${p.devices.length} kinds of devices. The login may be shared.`, filter: { person: p.id },
  })),
];

function Overview({ d, from, to, go }) {
  const warnings = warningsOf(d);
  const rows = useMemo(() => chartRows(d.days, from, to), [d.days, from, to]);
  return (
    <>
      <Tiles>
        <Tile label="Actions" value={num(d.total)} note={`By ${num(d.people.length)} ${d.people.length === 1 ? 'person' : 'people'}`} />
        <Tile label="Important actions" value={num(d.important)} note="Money, accounts, settings and deleting" />
        <Tile label="Deleted" value={num(d.deleted)} note="Records removed" />
        <Tile label="Not allowed or did not work" value={num(d.failed)} note={`${num(d.failedSignIns)} of them failed sign-ins, ${num(d.signIns)} sign-ins worked`} />
      </Tiles>
      {warnings.length > 0 && (
        <Card title="Worth a look">
          <ul className="space-y-1.5">
            {warnings.slice(0, 8).map((w) => (
              <li key={w.key}>
                <button type="button" onClick={() => go({ ...w.filter, tab: 'activity' })} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-800 hover:bg-amber-50">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" /> {w.text}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card title="Activity over time"><ColumnChart rows={rows} series={SERIES} label="Actions" /></Card>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="By part of the system" note="Press one to see its entries"><Rank rows={d.categories.map((c) => ({ ...c, name: CATEGORIES[c.id] || c.id }))} onPick={(category) => go({ category, tab: 'activity' })} /></Card>
        <Card title="What was done" note="Press one to see its entries"><Rank rows={d.actions.map((a) => ({ ...a, name: a.id }))} onPick={(action) => go({ action, tab: 'activity' })} /></Card>
        <Card title="Most active people" note="Press a person to see everything about them"><Rank rows={d.people.map((p) => ({ id: p.id, count: p.count, name: `${p.name}, ${roleName(p.role).toLowerCase()}` }))} onPick={(person) => go({ person, tab: 'overview' })} /></Card>
        <Card title="Time of day" note="Sri Lanka time"><Hours hours={d.hours} /></Card>
      </div>
      {d.fullSince && <p className="text-xs text-slate-500">Every action is recorded since {dateTime(d.fullSince)}. Before that, only some approvals and account changes were saved. Nobody can edit or delete an entry from this system.</p>}
    </>
  );
}

const when = (label, key) => ({ label, value: (r) => r[key], show: (r) => <span className="whitespace-nowrap">{dateTime(r[key])}</span>, csv: (r) => dateTime(r[key]) });
const n = (label, key) => ({ label, right: true, value: (r) => r[key] });
const PEOPLE_COLUMNS = [
  { label: 'Person', value: (p) => p.name },
  { label: 'Email or student ID', value: (p) => p.code },
  { label: 'Role', value: (p) => roleName(p.role), show: (p) => <span className="whitespace-nowrap">{roleName(p.role)}</span> },
  n('Actions', 'count'), n('Sign-ins', 'signIns'), n('Important', 'important'), n('Not done', 'failed'),
  { label: 'Devices', value: (p) => p.devices.join(', '), show: (p) => <div className="min-w-[11rem]">{p.devices.join(', ') || '—'}</div> },
  n('Addresses', 'addresses'), when('First', 'first'), when('Last', 'last'),
];
const ACCOUNT_COLUMNS = [
  { label: 'Account tried', value: (f) => f.name || 'Nothing typed' },
  { label: 'Is it an account here?', value: (f) => (f.type ? typeName(f.type) : 'No') },
  n('Failed sign-ins', 'count'), n('Addresses', 'addresses'), when('Last', 'last'),
];
const ADDRESS_COLUMNS = [{ label: 'IP address', value: (f) => f.id }, n('Failed sign-ins', 'count'), n('Accounts tried', 'accounts'), when('Last', 'last')];

function EntryTable({ entries, onOpen }) {
  let day = '';
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-slate-200 text-[0.6875rem] text-slate-500">
          <tr>{['Time', 'Who', 'What', 'Record', 'More'].map((h) => <th key={h} className="px-2.5 py-2 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {entries.map((e) => {
            const thisDay = dateTime(e.createdAt).split(',')[0];
            const newDay = thisDay !== day;
            day = thisDay;
            const result = resultOf(e);
            return (
              <React.Fragment key={e._id}>
                {newDay && <tr><td colSpan={5} className="bg-slate-50 px-2.5 py-1.5 text-[0.6875rem] font-semibold text-slate-600">{thisDay}</td></tr>}
                <tr onClick={() => onOpen(e)} className="cursor-pointer align-top hover:bg-violet-50/60">
                  <td className="whitespace-nowrap px-2.5 py-2.5 tabular-nums text-slate-500">{timeOnly(e.createdAt)}</td>
                  <td className="px-2.5 py-2.5"><div className="font-semibold text-slate-900">{e.actorName}</div><div className="text-slate-500">{roleName(e.actorRole)}</div></td>
                  <td className="px-2.5 py-2.5">
                    <button type="button" className="text-left font-semibold text-violet-700 hover:underline">{e.action}</button>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {e.result && e.result !== 'ok' && <span className={`rounded-md border px-1.5 text-[0.6875rem] font-semibold ${result.badge}`}>{result.label}</span>}
                      {e.important && <span className="rounded-md border border-violet-200 bg-violet-50 px-1.5 text-[0.6875rem] font-semibold text-violet-800">Important</span>}
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5">{e.targetName || (e.targetType ? typeName(e.targetType) : '—')}</td>
                  <td className="min-w-[12rem] max-w-md break-words px-2.5 py-2.5 text-slate-500">{summaryOf(e) || e.device || '—'}</td>
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const field = 'rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-200';

export default function AuditLogView() {
  const [params, setParams] = useSearchParams();
  const get = (key) => params.get(key) || '';
  const tab = TABS.some(([key]) => key === get('tab')) ? get('tab') : 'overview';
  const period = PERIODS[get('period')] ? get('period') : 'last7';
  const now = today();
  const [from, to] = period === 'custom' ? [get('from') || now, get('to') || now] : PERIODS[period][1](now);
  const page = Math.max(1, Number(get('page')) || 1);

  // Changes some filters and keeps the others; an empty value removes one
  const go = (changes) => {
    const next = new URLSearchParams(params);
    if (!('page' in changes)) next.delete('page');
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
  };

  const [typed, setTyped] = useState(get('q'));
  const q = get('q');
  useEffect(() => setTyped(q), [q]);
  useEffect(() => {
    if (typed.trim() === q) return undefined;
    const timer = setTimeout(() => go({ q: typed.trim() }), 500);
    return () => clearTimeout(timer);
  });

  const query = new URLSearchParams({ from, to });
  FILTERS.forEach((key) => { if (get(key)) query.set(key, get(key)); });
  const summary = useAnalytics(tab === 'activity' ? null : `/super-admin/audit/summary?${query}`);
  const list = useAnalytics(tab === 'activity' ? `/super-admin/audit?${query}&page=${page}` : null);
  const { data, updatedAt, error, loading, stale, reload } = tab === 'activity' ? list : summary;
  const ready = data && !stale;

  const [open, setOpen] = useState(null);
  const [saving, setSaving] = useState('');
  const download = async () => {
    setSaving('Preparing...');
    try {
      const res = await staffApi(`/super-admin/audit/export?${query}`);
      downloadCsv(`audit log ${from || 'start'} to ${to || now}`, EXPORT_COLUMNS, res.data.entries);
      setSaving(res.data.total > res.data.entries.length ? `Only the newest ${num(res.data.entries.length)} of ${num(res.data.total)} entries fit in one file. Choose a shorter period for the rest.` : '');
    } catch (e) {
      setSaving(e.message || 'The file could not be made.');
    }
  };

  // Names for the filters that hold an id: remembered from the figures already loaded
  const [names, setNames] = useState({});
  const nameFor = (id) => names[id] || summary.data?.people?.find((p) => p.id === id)?.name
    || list.data?.entries?.find((e) => e.actorId === id)?.actorName || list.data?.entries?.find((e) => e.targetId === id)?.targetName;
  const filterFrom = (filter) => {
    if (filter.person) setNames((s) => ({ ...s, [filter.person]: open.actorName }));
    if (filter.record) setNames((s) => ({ ...s, [filter.record]: open.targetName }));
    const clear = Object.fromEntries(FILTERS.map((key) => [key, '']));
    setOpen(null);
    go({ ...clear, tab: 'activity', ...filter });
  };
  const chips = [
    ['person', 'Person', nameFor(get('person')) || 'one person'],
    ['record', 'Record', nameFor(get('record')) || 'one record'],
    ['action', 'Action', get('action')],
    ['ip', 'IP address', get('ip')],
  ].filter(([key]) => get(key));
  const filtered = FILTERS.some((key) => get(key));
  const picker = (key, label, options) => (
    <select value={get(key)} onChange={(e) => go({ [key]: e.target.value })} className={field} aria-label={label}>
      <option value="">{label}</option>
      {Object.entries(options).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
    </select>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Audit Log</h1>
          <p className="mt-0.5 text-xs text-slate-500">Who did what, and when. This page updates by itself every 20 seconds.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className={`h-2 w-2 rounded-full ${error ? 'bg-rose-500' : 'bg-emerald-500'}`} />
          {updatedAt ? `Updated ${updatedAt.toLocaleTimeString()}` : 'Loading...'}
          <button type="button" onClick={reload} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
          <button type="button" onClick={download} disabled={saving === 'Preparing...'} className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1.5 font-semibold text-white hover:bg-violet-700 disabled:opacity-60"><Download className="h-3.5 w-3.5" /> Excel (CSV)</button>
        </div>
      </div>
      {saving && <p role="status" className="text-xs text-slate-600">{saving}</p>}

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => go({ tab: key })} className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${tab === key ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>{label}</button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Name, ID, action, value..." aria-label="Search the audit log" className={`${field} w-56 pl-8`} />
        </label>
        <select value={period} aria-label="Period" className={field} onChange={(e) => go({ period: e.target.value, from: e.target.value === 'custom' ? from || now : '', to: e.target.value === 'custom' ? to || now : '' })}>
          {Object.entries(PERIODS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
        </select>
        {period === 'custom' && (
          <>
            <input type="date" aria-label="From" className={field} value={from} max={to} onChange={(e) => e.target.value && go({ from: e.target.value })} />
            <input type="date" aria-label="To" className={field} value={to} min={from} max={now} onChange={(e) => e.target.value && go({ to: e.target.value })} />
          </>
        )}
        {picker('category', 'All parts', CATEGORIES)}
        {picker('role', 'Everyone', WHO)}
        {picker('result', 'All results', { ok: 'Done', failed: 'Not allowed or did not work' })}
        <label className={`${field} flex cursor-pointer items-center gap-1.5`}>
          <input type="checkbox" checked={get('important') === '1'} onChange={(e) => go({ important: e.target.checked ? '1' : '' })} /> Important only
        </label>
        {chips.map(([key, label, name]) => (
          <span key={key} className="inline-flex items-center gap-1 rounded-lg bg-violet-100 px-2.5 py-1.5 text-xs font-semibold text-violet-800">
            {label}: {name}
            <button type="button" aria-label={`Remove ${label} filter`} onClick={() => go({ [key]: '' })}><X className="h-3.5 w-3.5" /></button>
          </span>
        ))}
        {filtered && <button type="button" onClick={() => go(Object.fromEntries(FILTERS.map((key) => [key, ''])))} className="px-1 text-xs font-semibold text-violet-700 hover:underline">Clear filters</button>}
      </div>

      {error && <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
      {!data && !error && <p className="py-16 text-center text-xs text-slate-500">Loading...</p>}

      {data && (
        <div className={`space-y-5 transition-opacity ${ready ? '' : 'opacity-50'}`}>
          {tab === 'overview' && (data.total ? <Overview d={data} from={from} to={to} go={go} /> : <Card><Empty>Nothing was recorded for this choice.</Empty></Card>)}
          {tab === 'activity' && (
            <Card title={`${num(data.total)} ${data.total === 1 ? 'entry' : 'entries'}`} note="Newest first. Press one to see exactly what changed.">
              {data.entries.length ? <EntryTable entries={data.entries} onOpen={setOpen} /> : <Empty>Nothing was recorded for this choice.</Empty>}
              {data.pages > 1 && (
                <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
                  <button type="button" disabled={page <= 1} onClick={() => go({ page: String(page - 1) })} className={`${field} disabled:opacity-40`}>Newer</button>
                  <span>Page {num(page)} of {num(data.pages)}</span>
                  <button type="button" disabled={page >= data.pages} onClick={() => go({ page: String(page + 1) })} className={`${field} disabled:opacity-40`}>Older</button>
                </div>
              )}
            </Card>
          )}
          {tab === 'people' && (
            <Card title="People" note="Everyone who did something in this period. Press a person to see all their activity.">
              <DataTable columns={PEOPLE_COLUMNS} rows={data.people} name="audit log people" sortBy={10} onRow={(p) => { setNames((s) => ({ ...s, [p.id]: p.name })); go({ person: p.id, tab: 'overview' }); }} empty="Nobody did anything in this period." />
            </Card>
          )}
          {tab === 'signins' && (
            <>
              <Card title="Accounts someone could not sign in to" note="Press one to see every try. Names that are not an email or a student ID are partly hidden, because people sometimes type a password there.">
                <DataTable columns={ACCOUNT_COLUMNS} rows={data.failedAccounts} name="failed sign-ins by account" sortBy={2} onRow={(f) => { if (f.record) setNames((s) => ({ ...s, [f.record]: f.name })); go({ ...(f.record ? { record: f.record } : { q: f.name }), action: 'Failed sign-in', tab: 'activity' }); }} empty="No failed sign-ins in this period." />
              </Card>
              <Card title="Where the tries came from" note="Many accounts tried from one address can mean someone is guessing. A school or a phone company can also share one address.">
                <DataTable columns={ADDRESS_COLUMNS} rows={data.failedAddresses} name="failed sign-ins by address" sortBy={1} onRow={(f) => go({ ip: f.id === '-' ? '' : f.id, action: 'Failed sign-in', tab: 'activity' })} empty="No failed sign-ins in this period." />
              </Card>
            </>
          )}
        </div>
      )}

      {open && <EntryDialog entry={open} onClose={() => setOpen(null)} onFilter={filterFrom} />}
    </div>
  );
}
