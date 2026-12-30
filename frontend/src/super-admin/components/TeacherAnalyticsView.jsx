import React, { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import SafeImage from '../../components/SafeImage';
import useAnalytics from '../analytics/useAnalytics';
import { Bars, Card, ColumnChart, DataTable, Empty, Split, Tile, Tiles } from '../analytics/parts';
import { COLORS, feeParts } from '../analytics/states';
import { CLASS_COLUMNS, LESSON_COLUMNS } from '../analytics/columns';
import { StudentsTable } from '../analytics/tables';
import { date, keyLabel, money, num, percent, watchTime } from '../analytics/format';

// Super Admin > Analytics > Teachers: all teachers side by side, then everything about one.

const COMPARE = [
  { label: 'Income', key: 'income', format: money },
  { label: 'Students', key: 'students', format: num },
  { label: 'New students', key: 'newStudents', format: num },
  { label: 'Watch time', key: 'watchSeconds', format: watchTime },
];

const right = (label, value, show) => ({ label, right: true, value, ...(show ? { show: (t) => show(value(t)) } : {}) });
const feeRate = (t) => {
  const asked = t.fees.paid + t.fees.waiting + t.fees.unpaid;
  return asked ? Math.round((t.fees.paid / asked) * 100) : null;
};

const COLUMNS = [
  { label: 'Teacher', value: (t) => t.name },
  { label: 'Subjects', value: (t) => t.subjects.join(', ') },
  right('Classes', (t) => t.classes),
  right('Students', (t) => t.students),
  right('New', (t) => t.newStudents),
  right('Waiting', (t) => t.waitingStudents),
  right('Income', (t) => t.income, money),
  right('All time', (t) => t.incomeAllTime, money),
  right('Fees paid', feeRate, percent),
  right('Still due', (t) => t.fees.outstanding, money),
  right('Videos', (t) => t.videos),
  right('Watch time', (t) => t.watchSeconds, watchTime),
  right('Videos opened', (t) => t.openedPct, percent),
  right('Live held', (t) => t.liveHeld),
  right('Live joined', (t) => t.attendancePct, percent),
  right('Avg mark', (t) => t.averageMark, percent),
  { label: 'Last lesson', value: (t) => t.lastLessonAt || '', show: (t) => <span className="whitespace-nowrap">{date(t.lastLessonAt)}</span>, csv: (t) => date(t.lastLessonAt) },
];

const LIVE_COLUMNS = [
  { label: 'Live class', value: (l) => l.title },
  { label: 'Class', value: (l) => l.className },
  { label: 'Date', value: (l) => l.startAt, show: (l) => <span className="whitespace-nowrap">{date(l.startAt)}{l.held ? '' : ' (upcoming)'}</span>, csv: (l) => date(l.startAt) },
  right('Joined', (l) => l.joined),
  right('Students then', (l) => l.students),
];

function TeacherDetail({ teacherId, query, scope, month, onBack, onOpenClass }) {
  const { data, error, stale } = useAnalytics(`/super-admin/analytics/teachers/${teacherId}?${query}&${new URLSearchParams(scope)}`);
  const back = (
    <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:underline">
      <ArrowLeft className="h-3.5 w-3.5" /> All teachers
    </button>
  );
  if (!data) return <div className="space-y-3">{back}<Empty>{error || 'Loading...'}</Empty></div>;
  const t = data.teacher;
  return (
    <div className={`space-y-5 ${stale ? 'opacity-60' : ''}`}>
      {back}
      {error && <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
      <div className="flex flex-wrap items-center gap-4">
        {t.photo && <SafeImage src={t.photo} alt="" className="h-14 w-14 rounded-2xl object-cover" />}
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t.name}</h2>
          <p className="text-xs text-slate-500">{t.subjects.join(', ') || 'No classes yet'}</p>
          <p className="text-xs text-slate-500">
            Last lesson added {date(t.lastLessonAt)}. Last live class {date(t.lastLiveAt)}. Last login {date(t.lastLoginAt)}.
          </p>
        </div>
      </div>

      <Tiles>
        <Tile label="Class fee income" value={money(t.income)} note={`${money(t.incomeAllTime)} all time`} />
        <Tile label="Students" value={num(t.students)} note={`${t.newStudents} new in this period, ${t.leftStudents} left`} />
        <Tile label="Waiting for approval" value={num(t.waitingStudents)} note="Asked to join a class" />
        <Tile label="Still due" value={money(t.fees.outstanding)} note={`${t.fees.unpaid} not paid for ${keyLabel(month, true)}`} />
        <Tile label="Videos opened" value={percent(t.openedPct)} note={`${t.videos} videos, watched to ${percent(t.watchedPct)} on average`} />
        <Tile label="Watch time" value={watchTime(t.watchSeconds)} note={`${num(t.plays)} plays, ${t.neverWatched} students never watched`} />
        <Tile label="Live classes joined" value={percent(t.attendancePct)} note={`${t.liveHeld} held in this period, ${t.liveUpcoming} upcoming`} />
        <Tile label="Average mark" value={percent(t.averageMark)} note={`${t.assignments} assignments, ${percent(t.handedPct)} handed in`} />
      </Tiles>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Income each month" note="Class fees received, last 12 months">
          <ColumnChart rows={data.byMonth} series={[{ key: 'income', label: 'Income', color: COLORS.violet }]} format={money} label="Income each month" />
        </Card>
        <Card title="Students who joined each month" note="Students in the classes now, by the month they joined">
          <ColumnChart rows={data.byMonth} series={[{ key: 'newStudents', label: 'Students', color: COLORS.violet }]} label="Students who joined each month" />
        </Card>
      </div>

      <Card title={`Fees for ${keyLabel(month, true)}`} note="One count per student per class">
        <Split parts={feeParts(t.fees)} />
      </Card>
      <Card title="Classes" note="Press a class to see its students">
        <DataTable columns={CLASS_COLUMNS.teacher} rows={data.classes} name={`${t.name} classes`} sortBy={3} onRow={(c) => onOpenClass(c.id)} empty="No classes yet." />
      </Card>
      <Card title="Students and progress">
        <StudentsTable students={data.students} name={`${t.name} students`} />
      </Card>
      <Card title="Videos">
        <DataTable columns={LESSON_COLUMNS.filter((c) => c.label !== 'Teacher')} rows={data.lessons} name={`${t.name} videos`} sortBy={2} pageSize={10} empty="No published videos yet." />
      </Card>
      <Card title="Live classes">
        <DataTable columns={LIVE_COLUMNS} rows={data.live} name={`${t.name} live classes`} sortBy={2} pageSize={10} empty="No live classes yet." />
      </Card>
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Students by district"><Bars rows={data.districts.map((d) => ({ name: d.name, value: d.count, muted: d.blank }))} /></Card>
        <Card title="Students by school"><Bars rows={data.schools.map((d) => ({ name: d.name, value: d.count, muted: d.blank }))} /></Card>
        <Card title="Promo codes these students used">
          {data.promo.length ? <Bars rows={data.promo.map((p) => ({ name: p.code, value: p.students }))} /> : <Empty>None of these students used a promo code.</Empty>}
        </Card>
      </div>
    </div>
  );
}

export default function TeacherAnalyticsView({ teachers, teacherId, query, scope, month, onPick, onOpenClass }) {
  const [by, setBy] = useState(COMPARE[0]);
  const ranked = useMemo(
    () => teachers.map((t) => ({ name: t.name, value: t[by.key] })).sort((a, b) => b.value - a.value),
    [teachers, by]
  );
  if (teacherId) {
    return <TeacherDetail key={teacherId} teacherId={teacherId} query={query} scope={scope} month={month} onBack={() => onPick('')} onOpenClass={onOpenClass} />;
  }
  return (
    <div className="space-y-5">
      <Card
        title="Compare teachers"
        action={(
          <div className="flex flex-wrap gap-1.5">
            {COMPARE.map((c) => (
              <button
                key={c.key}
                type="button"
                aria-pressed={by.key === c.key}
                onClick={() => setBy(c)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${by.key === c.key ? 'bg-violet-100 text-violet-800' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
      >
        <Bars rows={ranked} format={by.format} limit={12} />
      </Card>
      <Card title={scope.type ? 'Teachers with these classes' : 'All teachers'} note={`Press a teacher to see everything. Income is class fees only. "Fees paid" and "Still due" are for ${keyLabel(month, true)}.`}>
        <DataTable columns={COLUMNS} rows={teachers} name="teachers" sortBy={3} onRow={(t) => onPick(t.id)} empty="No teachers yet." />
      </Card>
    </div>
  );
}
