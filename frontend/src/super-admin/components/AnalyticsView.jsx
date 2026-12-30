import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import TeacherAnalyticsView from './TeacherAnalyticsView';
import useAnalytics from '../analytics/useAnalytics';
import { Bars, Card, ColumnChart, DataTable, Empty, Split, Tile, Tiles } from '../analytics/parts';
import { COLORS, feeParts } from '../analytics/states';
import { CLASS_COLUMNS, LESSON_COLUMNS } from '../analytics/columns';
import { ClassDialog, ClassStudents } from '../analytics/tables';
import ScopeFilters from '../analytics/ScopeFilters';
import { date, keyLabel, money, num, percent, watchTime } from '../analytics/format';

// Super Admin > Analytics. All figures come from the database through
// /api/super-admin/analytics and refresh by themselves (see useAnalytics).

const TABS = [
  ['overview', 'Overview'], ['teachers', 'Teachers'], ['income', 'Income'], ['fees', 'Fees'], ['classes', 'Classes'],
  ['registrations', 'Registrations'], ['places', 'Where students are'], ['videos', 'Videos'], ['promo', 'Promo codes'],
];

// Dates are Sri Lanka dates wherever the browser is
const today = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
const PERIODS = {
  today: ['Today', (t) => [t, t]],
  last7: ['Last 7 days', (t) => [shift(t, -6), t]],
  last30: ['Last 30 days', (t) => [shift(t, -29), t]],
  month: ['This month', (t) => [`${t.slice(0, 7)}-01`, t]],
  lastMonth: ['Last month', (t) => { const end = shift(`${t.slice(0, 7)}-01`, -1); return [`${end.slice(0, 7)}-01`, end]; }],
  last90: ['Last 90 days', (t) => [shift(t, -89), t]],
  year: ['This year', (t) => [`${t.slice(0, 4)}-01-01`, t]],
  all: ['All time', (t) => ['', t]],
  custom: ['Choose dates', null],
};

const lastMonths = (t) => {
  const [y, m] = t.split('-').map(Number);
  return Array.from({ length: 18 }, (_, i) => new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 7));
};

const INCOME_SERIES = [
  { key: 'monthly', label: 'Monthly class fees', color: COLORS.violet },
  { key: 'registration', label: 'Registration fees', color: COLORS.orange },
  { key: 'other', label: 'ID cards', color: COLORS.aqua },
];
const SIGNUP_SERIES = [
  { key: 'approved', label: 'Approved', color: COLORS.good },
  { key: 'pending', label: 'Waiting', color: COLORS.warning },
  { key: 'rejected', label: 'Rejected or inactive', color: COLORS.critical },
];

const right = (label, key, show) => ({ label, right: true, value: (r) => r[key], ...(show ? { show: (r) => show(r[key]) } : {}) });
const PROMO_COLUMNS = [
  { label: 'Code', value: (p) => p.code },
  right('Students', 'students'), right('New in period', 'newStudents'), right('Approved', 'approved'), right('Waiting', 'pending'),
  right('Rejected', 'rejected'), right('Income in period', 'income', money), right('Income all time', 'incomeAllTime', money),
  { label: 'Last used', value: (p) => p.lastUsedAt || '', show: (p) => <span className="whitespace-nowrap">{date(p.lastUsedAt)}</span>, csv: (p) => date(p.lastUsedAt) },
];

const best = (rows, key) => rows.map((r) => ({ name: r.title || r.name, value: r[key], note: r.teacher })).sort((a, b) => b.value - a.value);
const places = (rows) => rows.map((r) => ({ name: r.name, value: r.count, note: `${r.active} approved`, muted: r.blank }));

const NotLinked = ({ payments, amount, children }) => (payments > 0
  ? <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">{money(amount)} from {payments} payment{payments === 1 ? '' : 's'} {children}</p>
  : null);

// With a teacher, class or class type chosen, `d.scope` says which and every figure is only for
// those classes. Money is then class fees, and sign-ups are requests to join those classes.
const joined = (d) => (d.scope
  ? { title: 'Requests to join', of: 'requests', who: 'Students who asked to join in this period' }
  : { title: 'Sign-ups', of: 'sign-ups', who: 'Students who signed up in this period' });
const incomeSeries = (d) => (d.scope ? INCOME_SERIES.slice(0, 1) : INCOME_SERIES);

const ScopedOverview = ({ d }) => (
  <>
    <Tiles>
      <Tile label="Class fee income" value={money(d.kpis.income)} now={d.kpis.income} before={d.kpis.incomeBefore} note={`${money(d.summary.incomeAllTime)} all time`} />
      <Tile label="Requests to join" value={num(d.kpis.signups)} now={d.kpis.signups} before={d.kpis.signupsBefore} note={`${d.registrations.approved} approved`} />
      <Tile label="Students" value={num(d.kpis.activeStudents)} note={`${num(d.kpis.pendingStudents)} waiting for approval`} />
      <Tile label={`Still due for ${keyLabel(d.filters.month)}`} value={money(d.fees.outstanding)} note={`${d.fees.unpaid} not paid`} />
      <Tile label="Watch time" value={watchTime(d.kpis.watchSeconds)} note={`${num(d.kpis.plays)} plays, ${d.summary.neverWatched} students never watched`} />
      <Tile label="Videos opened" value={percent(d.summary.openedPct)} note={`${d.summary.videos} videos`} />
      <Tile label="Live classes joined" value={percent(d.summary.attendancePct)} note={`${d.summary.liveHeld} held in this period, ${d.summary.liveUpcoming} upcoming`} />
      <Tile label="Slips to check" value={num(d.kpis.waitingSlips)} note={`${money(d.kpis.waitingAmount)} not counted as income yet`} />
    </Tiles>
    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="Class fee income"><ColumnChart rows={d.income.trend} series={incomeSeries(d)} format={money} label="Class fee income" /></Card>
      <Card title="Requests to join"><ColumnChart rows={d.registrations.trend} series={SIGNUP_SERIES} label="Requests to join" /></Card>
      {!d.scope.classId && <Card title="Classes with the most students"><Bars rows={best(d.classes, 'students')} limit={6} /></Card>}
      {!d.scope.classId && <Card title="Classes by income"><Bars rows={best(d.classes, 'income')} format={money} limit={6} /></Card>}
    </div>
    <Card title={`Fees for ${keyLabel(d.filters.month, true)}`} note="One count per student per class"><Split parts={feeParts(d.fees)} /></Card>
  </>
);

const Overview = ({ d }) => (d.scope ? <ScopedOverview d={d} /> : (
  <>
    <Tiles>
      <Tile label="Income" value={money(d.kpis.income)} now={d.kpis.income} before={d.kpis.incomeBefore} note={`${num(d.income.payments)} payments`} />
      <Tile label="Sign-ups" value={num(d.kpis.signups)} now={d.kpis.signups} before={d.kpis.signupsBefore} note={`${d.registrations.approved} approved`} />
      <Tile label="Active students" value={num(d.kpis.activeStudents)} note={`${num(d.kpis.studentsInClasses)} are in a class`} />
      <Tile label="Watch time" value={watchTime(d.kpis.watchSeconds)} note={`${num(d.kpis.plays)} video plays`} />
      <Tile label="Students to approve" value={num(d.kpis.pendingStudents)} note="Waiting now" />
      <Tile label="Slips to check" value={num(d.kpis.waitingSlips)} note={`${money(d.kpis.waitingAmount)} not counted as income yet`} />
      <Tile label={`Still due for ${keyLabel(d.filters.month)}`} value={money(d.fees.outstanding)} note={`${d.fees.unpaid} not paid`} />
      <Tile label="Classes and teachers" value={`${d.kpis.classes} / ${d.kpis.teachers}`} note="Published classes / active teachers" />
    </Tiles>
    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="Income"><ColumnChart rows={d.income.trend} series={INCOME_SERIES} format={money} label="Income" /></Card>
      <Card title="Sign-ups"><ColumnChart rows={d.registrations.trend} series={SIGNUP_SERIES} label="Sign-ups" /></Card>
      <Card title="Classes with the most students"><Bars rows={best(d.classes, 'students')} limit={6} /></Card>
      <Card title="Teachers by income"><Bars rows={best(d.teachers, 'income')} format={money} limit={6} /></Card>
    </div>
  </>
));

const Income = ({ d, openClass }) => (
  <>
    <Tiles>
      <Tile label={d.scope ? 'Class fee income' : 'Total income'} value={money(d.kpis.income)} now={d.kpis.income} before={d.kpis.incomeBefore} note={`${num(d.income.payments)} payments`} />
      {d.scope ? (
        <>
          <Tile label="Students who paid" value={num(d.income.payers)} note={`${num(d.kpis.activeStudents)} in class now`} />
          <Tile label="Income all time" value={money(d.summary.incomeAllTime)} />
          <Tile label="Slips to check" value={num(d.kpis.waitingSlips)} note={`${money(d.kpis.waitingAmount)} not counted yet`} />
        </>
      ) : (
        <>
          <Tile label="Monthly class fees" value={money(d.income.monthly)} />
          <Tile label="Registration fees" value={money(d.income.registration)} />
          <Tile label="ID cards" value={money(d.income.other)} />
        </>
      )}
    </Tiles>
    <NotLinked {...d.income.notLinked}>could not be linked to a class, because the payment does not say which one. It is in the total, but not under a class.</NotLinked>
    <Card title={d.income.unit === 'day' ? 'Income each day' : 'Income each month'} note="Approved payments, by payment date"><ColumnChart rows={d.income.trend} series={incomeSeries(d)} format={money} label="Income" /></Card>
    {!d.scope?.classId && <div className="grid gap-5 xl:grid-cols-2">
      <Card title="By subject" note="Monthly class fees"><Bars rows={d.income.subjects.map((s) => ({ name: s.name, value: s.income, note: `${s.students} students` }))} format={money} /></Card>
      {d.scope?.teacherId
        ? <Card title="By class" note="Monthly class fees"><Bars rows={best(d.classes, 'income')} format={money} /></Card>
        : <Card title="By teacher" note="Monthly class fees"><Bars rows={best(d.teachers, 'income')} format={money} /></Card>}
    </div>}
    <Card title="Class by class" note="When one payment covers two classes of a subject, it is divided by the class fees"><DataTable columns={CLASS_COLUMNS.income} rows={d.classes} name="income by class" sortBy={5} onRow={openClass()} /></Card>
  </>
);

const Fees = ({ d, openClass, query }) => (
  <>
    <Tiles>
      <Tile label="Collected" value={money(d.fees.collected)} note={`${d.fees.paid} paid`} />
      <Tile label="Still due" value={money(d.fees.outstanding)} note={`${d.fees.unpaid} not paid`} />
      <Tile label="Slips to check" value={money(d.fees.waitingAmount)} note={`${d.fees.waiting} waiting for approval`} />
      <Tile label="Paid" value={percent(d.fees.paid + d.fees.waiting + d.fees.unpaid ? Math.round((d.fees.paid / (d.fees.paid + d.fees.waiting + d.fees.unpaid)) * 100) : null)} note="Of students who pay online" />
    </Tiles>
    <NotLinked {...d.fees.notLinked}>for {keyLabel(d.filters.month, true)} could not be linked to a class, so those students may still show as not paid.</NotLinked>
    <Card title={`Fees for ${keyLabel(d.filters.month, true)}`} note="One count per student per class"><Split parts={feeParts(d.fees)} /></Card>
    {d.scope?.classId ? (
      <Card title="Students" note="Press Not paid to see only those"><ClassStudents key={d.scope.classId} classId={d.scope.classId} query={query} /></Card>
    ) : <Card title="Class by class" note="Press a class to see who has not paid, with phone numbers"><DataTable columns={CLASS_COLUMNS.fees} rows={d.classes} name={`fees ${d.filters.month}`} sortBy={5} onRow={openClass('unpaid')} /></Card>}
  </>
);

const Classes = ({ d, openClass, query }) => (d.scope?.classId ? (
  <>
    <Tiles>
      <Tile label="Students now" value={num(d.summary.students)} />
      <Tile label="New in this period" value={num(d.summary.newStudents)} />
      <Tile label="Waiting for approval" value={num(d.summary.waitingStudents)} />
      <Tile label="Left" value={num(d.summary.leftStudents)} />
    </Tiles>
    <Card title="Students and progress"><ClassStudents key={d.scope.classId} classId={d.scope.classId} query={query} /></Card>
  </>
) : (
  <>
    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="Most students now"><Bars rows={best(d.classes, 'students')} /></Card>
      <Card title="Most new students" note="Joined in this period"><Bars rows={best(d.classes, 'newStudents')} /></Card>
    </div>
    <Card title={d.scope ? 'Classes' : 'All classes'} note="Press a class to see its students"><DataTable columns={CLASS_COLUMNS.popular} rows={d.classes} name="classes" sortBy={3} onRow={openClass()} /></Card>
  </>
));

const Registrations = ({ d }) => {
  const r = d.registrations;
  const words = joined(d);
  return (
    <>
      <Tiles>
        <Tile label={words.title} value={num(r.total)} now={d.kpis.signups} before={d.kpis.signupsBefore} />
        <Tile label="Approved" value={num(r.approved)} note={r.total ? `${Math.round((r.approved / r.total) * 100)}% of ${words.of}` : ''} />
        <Tile label="Waiting" value={num(r.pending)} note={`${d.kpis.pendingStudents} waiting in total`} />
        <Tile label="Rejected" value={num(r.rejected)} note={r.inactive ? `${r.inactive} more ${d.scope ? 'left or inactive' : 'made inactive'}` : ''} />
        <Tile label="Online" value={num(r.online)} />
        <Tile label="Physical" value={num(r.physical)} />
        <Tile label="Usual wait for approval" value={r.medianApprovalHours === null ? '—' : r.medianApprovalHours < 48 ? `${r.medianApprovalHours} hours` : `${Math.round(r.medianApprovalHours / 24)} days`} note="Half are approved faster than this" />
      </Tiles>
      <Card title={`${words.title} each ${r.unit}`} note={`By ${d.scope ? 'the date the student asked' : 'sign-up date'}, with what has happened to them since`}><ColumnChart rows={r.trend} series={SIGNUP_SERIES} label={words.title} /></Card>
    </>
  );
};

const Places = ({ d }) => (
  <>
    <p className="text-xs text-slate-500">{joined(d).who} ({num(d.registrations.total)}).</p>
    <div className="grid gap-5 lg:grid-cols-2">
      {[['District', 'district'], ['City', 'city'], ['School', 'school'], ['Stream', 'stream'], ['Grade', 'grade']].map(([title, key]) => (
        <Card key={key} title={title}><Bars rows={places(d.places[key])} limit={10} /></Card>
      ))}
    </div>
  </>
);

const Videos = ({ d, openClass }) => (
  <>
    <Tiles>
      <Tile label="Plays" value={num(d.kpis.plays)} />
      <Tile label="Watch time" value={watchTime(d.kpis.watchSeconds)} />
      <Tile label="Students who watched" value={num(d.videos.viewers)} />
      <Tile label="Published videos" value={num(d.videos.lessons.length)} note={`${d.videos.lessons.filter((l) => !l.plays).length} not played in this period`} />
    </Tiles>
    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="Plays"><ColumnChart rows={d.videos.trend} series={[{ key: 'plays', label: 'Plays', color: COLORS.violet }]} label="Plays" /></Card>
      <Card title="Hours watched"><ColumnChart rows={d.videos.trend} series={[{ key: 'watchHours', label: 'Hours', color: COLORS.violet }]} label="Hours watched" /></Card>
    </div>
    <Card title="Students who are in a class but never watched" note="Press a class to see who they are. Only classes with videos count."><DataTable columns={CLASS_COLUMNS.videos} rows={d.classes.filter((c) => c.videos > 0)} name="watching by class" sortBy={6} onRow={openClass('never')} empty="No class has a published video yet." /></Card>
    <Card title="Most watched videos" note="Watched to: how far students got on average, all time"><DataTable columns={LESSON_COLUMNS} rows={d.videos.lessons} name="videos" sortBy={3} empty="No published videos yet." /></Card>
  </>
);

const Promo = ({ d }) => (
  <>
    <Tiles>
      <Tile label={`${joined(d).title} with a code`} value={num(d.promo.withCode)} note={d.registrations.total ? `${Math.round((d.promo.withCode / d.registrations.total) * 100)}% of ${joined(d).of}` : ''} />
      <Tile label={`${joined(d).title} without a code`} value={num(d.promo.withoutCode)} />
      <Tile label="Codes used so far" value={num(d.promo.codes.length)} />
    </Tiles>
    {d.promo.codes.length > 0 && <Card title="Students per code" note="All time"><Bars rows={d.promo.codes.map((p) => ({ name: p.code, value: p.students }))} /></Card>}
    <Card title="All codes" note={d.scope ? 'Income is the class fees paid here by the students who used the code' : 'Income is everything paid by the students who used the code'}><DataTable columns={PROMO_COLUMNS} rows={d.promo.codes} name="promo codes" sortBy={1} empty={d.scope ? 'None of these students used a promo code.' : 'No student has used a promo code yet.'} /></Card>
  </>
);

const VIEWS = { overview: Overview, income: Income, fees: Fees, classes: Classes, registrations: Registrations, places: Places, videos: Videos, promo: Promo };

const field = 'rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-200';

export default function AnalyticsView() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'overview';
  const scope = { teacher: params.get('teacher') || '', class: params.get('class') || '', type: params.get('type') || '' };
  const filled = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v));
  // The filters are part of the address, so they stay when the tab changes
  const go = (nextTab, nextScope) => setParams(filled({ tab: nextTab, ...nextScope }));

  const [period, setPeriod] = useState('last30');
  const [custom, setCustom] = useState(() => PERIODS.last30[1](today()));
  const [month, setMonth] = useState('');
  const [open, setOpen] = useState(null);

  // Worked out on every render, so "Today" moves on by itself after midnight
  const now = today();
  const [from, to] = period === 'custom' ? custom : PERIODS[period][1](now);
  const feeMonth = month || now.slice(0, 7);
  const query = new URLSearchParams({ from, to, month: feeMonth }).toString();
  const scopeQuery = new URLSearchParams(filled(scope)).toString();
  const { data, updatedAt, error, loading, stale, reload } = useAnalytics(`/super-admin/analytics?${query}${scopeQuery && `&${scopeQuery}`}`);
  // One teacher's page: the teacher chosen, or the teacher of the class chosen
  const teacherId = scope.teacher || (scope.class && data?.options.classes.find((c) => c.id === scope.class)?.teacherId) || '';
  const View = VIEWS[tab];
  const months = useMemo(() => lastMonths(now), [now]);
  const openClass = (startWith = 'all') => (c) => setOpen({ id: c.id, startWith });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Analytics</h1>
          <p className="mt-0.5 text-xs text-slate-500">Live figures from the system. This page updates by itself every 20 seconds.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className={`h-2 w-2 rounded-full ${error ? 'bg-rose-500' : 'bg-emerald-500'}`} />
          {updatedAt ? `Updated ${updatedAt.toLocaleTimeString()}` : 'Loading...'}
          <button type="button" onClick={reload} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm" role="tablist">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => go(key, scope)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${tab === key ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
        <label className="flex items-center gap-2">Period
          <select value={period} onChange={(e) => { if (e.target.value === 'custom') setCustom([from || shift(now, -29), to]); setPeriod(e.target.value); }} className={field}>
            {Object.entries(PERIODS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        {period === 'custom' && (
          <span className="flex items-center gap-2">
            <input type="date" aria-label="From" value={custom[0]} max={custom[1]} onChange={(e) => e.target.value && setCustom([e.target.value, custom[1]])} className={field} />
            to
            <input type="date" aria-label="To" value={custom[1]} min={custom[0]} max={now} onChange={(e) => e.target.value && setCustom([custom[0], e.target.value])} className={field} />
          </span>
        )}
        <label className="flex items-center gap-2">Fees for
          <select value={feeMonth} onChange={(e) => setMonth(e.target.value)} className={field}>
            {months.map((m) => <option key={m} value={m}>{keyLabel(m, true)}</option>)}
          </select>
        </label>
      </div>

      {data && (
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <ScopeFilters options={data.options} value={scope} onChange={(next) => go(tab, next)} />
          {data.scope && <p className="text-xs text-slate-500">Only these classes are counted. Income is monthly class fees; registration and ID card fees do not belong to a class.</p>}
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error} {data ? 'The figures below are the last ones that loaded. Trying again every 20 seconds.' : ''}
          {!data && scopeQuery && <button type="button" onClick={() => go(tab, {})} className="ml-2 font-semibold underline">Clear filters</button>}
        </p>
      )}
      {!data && !error && <Empty>Loading the figures...</Empty>}
      {data && (
        <div className={`space-y-5 transition-opacity ${stale ? 'opacity-60' : ''}`}>
          {tab === 'teachers'
            ? <TeacherAnalyticsView teachers={data.teachers} teacherId={teacherId} query={query} scope={filled({ class: scope.class, type: scope.type })} month={feeMonth} onPick={(id) => { go(tab, { ...scope, class: '', teacher: id }); window.scrollTo(0, 0); }} onOpenClass={(id) => setOpen({ id, startWith: 'all' })} />
            : <View d={data} openClass={openClass} query={query} />}
        </div>
      )}
      {open && <ClassDialog classId={open.id} query={query} month={feeMonth} startWith={open.startWith} onClose={() => setOpen(null)} />}
    </div>
  );
}
