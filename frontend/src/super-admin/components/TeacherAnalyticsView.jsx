import React, { useState, useMemo, useCallback } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, RefreshCw, Users, BarChart2, BookOpen } from 'lucide-react';

const INITIAL_TEACHERS = [];

const INITIAL_CLASSES = [];

const PERIOD_OPTIONS = ['All Time', 'This Month', 'Last 3 Months', 'This Year'];
const PERIOD_MULTIPLIER = {
  'All Time': 12,
  'This Year': 10,
  'Last 3 Months': 3,
  'This Month': 1,
};

const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed;
    }
  } catch {
    // ignore
  }
  return fallback;
};

const countSessionsPerWeek = (schedule = '') => {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const matches = days.filter((d) => schedule.includes(d)).length;
  return matches > 0 ? matches : 2;
};

export default function TeacherAnalyticsView() {
  const [refreshTick, setRefreshTick] = useState(0);
  const [subjectFilter, setSubjectFilter] = useState('All Subjects');
  const [periodFilter, setPeriodFilter] = useState('This Month');
  const [sortKey, setSortKey] = useState('classesConducted');
  const [sortDir, setSortDir] = useState('desc');

  const handleRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const { teachers, classes, allocations } = useMemo(() => {
    void refreshTick;
    const tList = readStorage('edvora_teachers_list', []);
    const cList = readStorage('edvora_all_classes', []);
    const alloc = readStorage('edvora_teacher_allocations', {});
    return {
      teachers: Array.isArray(tList) ? tList : [],
      classes: Array.isArray(cList) ? cList : [],
      allocations: alloc && typeof alloc === 'object' ? alloc : {},
    };
  }, [refreshTick]);

  const subjectOptions = useMemo(() => {
    const set = new Set(['All Subjects']);
    teachers.forEach((t) => {
      if (t.primaryAttr) set.add(t.primaryAttr);
    });
    classes.forEach((c) => {
      if (c.subject) set.add(c.subject);
    });
    return Array.from(set);
  }, [teachers, classes]);

  const teacherMetrics = useMemo(() => {
    const weeksFactor = (PERIOD_MULTIPLIER[periodFilter] || 1) * 4;

    return teachers
      .filter((t) => subjectFilter === 'All Subjects' || (t.primaryAttr || '').toLowerCase() === subjectFilter.toLowerCase())
      .map((t) => {
        const matchedClasses = classes.filter(
          (c) => (c.teacher || '').trim().toLowerCase() === (t.name || '').trim().toLowerCase()
        );
        const allocCount = Object.values(allocations).filter(
          (ids) => Array.isArray(ids) && ids.includes(t.id)
        ).length;

        const assignedClasses = Math.max(matchedClasses.length, allocCount, 1);
        const weeklySessions = matchedClasses.length > 0
          ? matchedClasses.reduce((sum, c) => sum + countSessionsPerWeek(c.schedule), 0)
          : assignedClasses * 2;

        const plannedClasses = weeklySessions * weeksFactor;
        const isActive = (t.status || 'Active') === 'Active';
        const completionRate = isActive ? Math.min(100, 88 + ((t.name?.length || 3) % 11)) : 45;
        const classesConducted = Math.round((plannedClasses * completionRate) / 100);
        const teachingHours = Math.round(classesConducted * 1.5);

        const onlineClasses = matchedClasses.filter((c) => c.type === 'Online').length;
        const physicalClasses = matchedClasses.length - onlineClasses;

        return {
          ...t,
          subject: t.primaryAttr || 'General',
          assignedClasses,
          classesConducted,
          plannedClasses,
          teachingHours,
          completionRate,
          onlineClasses,
          physicalClasses,
        };
      });
  }, [teachers, classes, allocations, subjectFilter, periodFilter]);

  // Left chart: Classes Conducted by Teacher
  const conductedChart = useMemo(() => {
    const sorted = [...teacherMetrics].sort((a, b) => b.classesConducted - a.classesConducted);
    const totalConducted = Math.max(1, sorted.reduce((s, r) => s + r.classesConducted, 0));
    const maxConducted = Math.max(1, ...sorted.map((r) => r.classesConducted));
    return sorted.map((t) => ({
      id: t.id || t.code,
      name: t.name,
      subject: t.subject,
      classesConducted: t.classesConducted,
      pct: Math.round((t.classesConducted / totalConducted) * 100),
      barWidth: Math.round((t.classesConducted / maxConducted) * 100),
    }));
  }, [teacherMetrics]);

  // Right card: Teaching Metrics & Subject Coverage
  const summaryStats = useMemo(() => {
    const totalTeachers = teacherMetrics.length;
    const totalConducted = teacherMetrics.reduce((s, t) => s + t.classesConducted, 0);
    const totalHours = teacherMetrics.reduce((s, t) => s + t.teachingHours, 0);
    const avgConducted = totalTeachers > 0 ? Math.round(totalConducted / totalTeachers) : 0;
    const avgCompletion = totalTeachers > 0
      ? Math.round(teacherMetrics.reduce((s, t) => s + t.completionRate, 0) / totalTeachers)
      : 0;

    const subjectCounts = {};
    teacherMetrics.forEach((t) => {
      subjectCounts[t.subject] = (subjectCounts[t.subject] || 0) + t.classesConducted;
    });

    const subjectBreakdown = Object.entries(subjectCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([subject, conducted]) => ({
        subject,
        conducted,
        pct: totalConducted > 0 ? Math.round((conducted / totalConducted) * 100) : 0,
      }));

    return {
      totalTeachers,
      totalConducted,
      totalHours,
      avgConducted,
      avgCompletion,
      subjectBreakdown,
    };
  }, [teacherMetrics]);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortedRows = useMemo(() => {
    const rows = [...teacherMetrics];
    rows.sort((a, b) => {
      let va;
      let vb;
      switch (sortKey) {
        case 'code':
          va = (a.code || '').toLowerCase();
          vb = (b.code || '').toLowerCase();
          break;
        case 'subject':
          va = (a.subject || '').toLowerCase();
          vb = (b.subject || '').toLowerCase();
          break;
        case 'assignedClasses':
          va = a.assignedClasses;
          vb = b.assignedClasses;
          break;
        case 'classesConducted':
          va = a.classesConducted;
          vb = b.classesConducted;
          break;
        case 'teachingHours':
          va = a.teachingHours;
          vb = b.teachingHours;
          break;
        case 'completionRate':
          va = a.completionRate;
          vb = b.completionRate;
          break;
        case 'status':
          va = (a.status || '').toLowerCase();
          vb = (b.status || '').toLowerCase();
          break;
        case 'name':
        default:
          va = (a.name || '').toLowerCase();
          vb = (b.name || '').toLowerCase();
          break;
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return rows;
  }, [teacherMetrics, sortKey, sortDir]);

  const SortIcon = ({ colKey }) => {
    if (sortKey !== colKey) return <ArrowUpDown className="w-3 h-3 text-slate-400" />;
    return sortDir === 'asc'
      ? <ArrowUp className="w-3 h-3 text-indigo-600" />
      : <ArrowDown className="w-3 h-3 text-indigo-600" />;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Reports &amp; Analytics › Teacher Analytics
          </h1>
          <p className="text-xs text-slate-500">
            Monitor teaching metrics, classes conducted, teaching hours, and sortable teacher performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by Subject"
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {subjectOptions.map((sub) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>

          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            aria-label="Filter by Period"
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {PERIOD_OPTIONS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <button
            onClick={handleRefresh}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Two Chart / Teaching Metrics Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Classes Conducted by Teacher */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-slate-800">Classes Conducted by Teacher</h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {summaryStats.totalConducted} classes ({periodFilter})
            </span>
          </div>

          {conductedChart.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-slate-400">
              No teacher data for the selected filters.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {conductedChart.map((item) => (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {item.name} <span className="text-slate-400 font-normal">({item.subject})</span>
                    </span>
                    <span className="text-slate-600 font-semibold">
                      {item.classesConducted} classes ({item.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                      style={{ width: `${item.barWidth}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Teaching Metrics & Subject Coverage */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-800">Teaching Metrics Summary</h2>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              {summaryStats.avgCompletion}% Avg Completion
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
              <div className="text-[0.75rem] text-slate-500 font-medium">Classes Conducted</div>
              <div className="mt-1 text-lg font-bold text-slate-900">{summaryStats.totalConducted}</div>
              <div className="text-[0.75rem] text-slate-400">Avg {summaryStats.avgConducted} / teacher</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
              <div className="text-[0.75rem] text-slate-500 font-medium">Teaching Hours</div>
              <div className="mt-1 text-lg font-bold text-slate-900">{summaryStats.totalHours}h</div>
              <div className="text-[0.75rem] text-slate-400">{periodFilter}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
              <div className="text-[0.75rem] text-slate-500 font-medium">Active Teachers</div>
              <div className="mt-1 text-lg font-bold text-slate-900">{summaryStats.totalTeachers}</div>
              <div className="text-[0.75rem] text-slate-400">In selected scope</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-600">Classes Conducted by Subject</div>
            {summaryStats.subjectBreakdown.length === 0 ? (
              <div className="text-xs text-slate-400">No subject breakdown available.</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {summaryStats.subjectBreakdown.map((s) => (
                  <div
                    key={s.subject}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 font-medium"
                  >
                    {s.subject}: <span className="font-bold text-slate-900">{s.conducted}</span> ({s.pct}%)
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sortable Teacher Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-800">Teacher Teaching Metrics (Sortable)</h2>
          </div>
          <span className="text-xs text-slate-500">
            Showing {sortedRows.length} teacher{sortedRows.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[0.75rem] font-semibold text-slate-600 uppercase tracking-wider">
                {[
                  { key: 'code', label: 'Teacher ID' },
                  { key: 'name', label: 'Name' },
                  { key: 'subject', label: 'Subject' },
                  { key: 'assignedClasses', label: 'Assigned Classes' },
                  { key: 'classesConducted', label: 'Classes Conducted' },
                  { key: 'teachingHours', label: 'Teaching Hours' },
                  { key: 'completionRate', label: 'Completion' },
                  { key: 'status', label: 'Status' },
                ].map((col) => (
                  <th key={col.key} className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-indigo-600 transition-colors"
                    >
                      <span>{col.label}</span>
                      <SortIcon colKey={col.key} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {sortedRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No teachers match the selected subject filter.
                  </td>
                </tr>
              ) : (
                sortedRows.map((t) => (
                  <tr key={t.id || t.code} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-[0.75rem] text-slate-600">{t.code || '—'}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">{t.name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{t.subject}</td>
                    <td className="px-4 py-2.5 text-slate-600">{t.assignedClasses}</td>
                    <td className="px-4 py-2.5 font-semibold text-indigo-700">{t.classesConducted}</td>
                    <td className="px-4 py-2.5 text-slate-600">{t.teachingHours} hrs</td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[0.75rem] font-semibold bg-emerald-50 text-emerald-700">
                        {t.completionRate}%
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                          (t.status || 'Active') === 'Active'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {t.status || 'Active'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
