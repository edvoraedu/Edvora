import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, RefreshCw, Users, BarChart2, PieChart } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const GRADE_OPTIONS = ['All Grades', ...Array.from({ length: 13 }, (_, i) => `Grade ${i + 1}`)];
const PERIOD_OPTIONS = ['All Time', 'This Month', 'Last 3 Months', 'This Year'];

export default function StudentAnalyticsView() {
  const [students, setStudents] = useState([]);
  const [feeMap, setFeeMap] = useState({});
  const [loading, setLoading] = useState(false);

  const [gradeFilter, setGradeFilter] = useState('All Grades');
  const [periodFilter, setPeriodFilter] = useState('All Time');
  const [sortKey, setSortKey] = useState('name');
  const [sortDir, setSortDir] = useState('asc');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [stuRes, feeRes] = await Promise.all([
        authenticatedFetch(`${API_CONFIG.API_URL}/students/manage`, { noRedirect: true }),
        authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/student-fees`, { noRedirect: true }),
      ]);
      const [stuData, feeData] = await Promise.all([stuRes.json(), feeRes.json()]);
      if (stuRes.ok && stuData.success) {
        setStudents(stuData.data || []);
      }
      if (feeRes.ok && feeData.success) {
        const map = {};
        (feeData.data || []).forEach((f) => {
          if (f.studentId) map[f.studentId] = f;
        });
        setFeeMap(map);
      }
    } catch {
      // ignore if backend offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredStudents = useMemo(() => {
    const now = new Date();
    return students.filter((s) => {
      if (gradeFilter !== 'All Grades' && s.grade !== gradeFilter) return false;

      if (periodFilter !== 'All Time' && s.createdAt) {
        const d = new Date(s.createdAt);
        if (periodFilter === 'This Month') {
          if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) return false;
        } else if (periodFilter === 'Last 3 Months') {
          const cutoff = new Date(now);
          cutoff.setMonth(cutoff.getMonth() - 3);
          if (d < cutoff) return false;
        } else if (periodFilter === 'This Year') {
          if (d.getFullYear() !== now.getFullYear()) return false;
        }
      }
      return true;
    });
  }, [students, gradeFilter, periodFilter]);

  // Left chart: Grade distribution
  const gradeBreakdown = useMemo(() => {
    const counts = {};
    filteredStudents.forEach((s) => {
      const g = s.grade || 'Unassigned';
      counts[g] = (counts[g] || 0) + 1;
    });
    const entries = Object.entries(counts).sort((a, b) => {
      const na = parseInt(a[0].replace(/\D/g, ''), 10) || 999;
      const nb = parseInt(b[0].replace(/\D/g, ''), 10) || 999;
      return na - nb;
    });
    const maxCount = Math.max(1, ...entries.map(([, c]) => c));
    return entries.map(([grade, count]) => ({
      grade,
      count,
      pct: Math.round((count / Math.max(1, filteredStudents.length)) * 100),
      barWidth: Math.round((count / maxCount) * 100),
    }));
  }, [filteredStudents]);

  // Right chart: Status & Medium breakdown
  const analyticsBreakdown = useMemo(() => {
    const statusCounts = { Active: 0, Pending: 0, Inactive: 0 };
    const mediumCounts = {};
    let paidCount = 0;

    filteredStudents.forEach((s) => {
      const st = s.registrationStatus || 'Active';
      if (st === 'Active') statusCounts.Active += 1;
      else if (st === 'Pending') statusCounts.Pending += 1;
      else statusCounts.Inactive += 1;

      const med = s.medium || 'Other';
      mediumCounts[med] = (mediumCounts[med] || 0) + 1;

      const fee = feeMap[s.studentIdNumber];
      const isPaid = fee ? fee.outstanding <= 0 && fee.totalFee > 0 : s.paymentStatus === 'Paid';
      if (isPaid) paidCount += 1;
    });

    const total = Math.max(1, filteredStudents.length);
    return {
      totalCount: filteredStudents.length,
      statusItems: [
        { label: 'Active', count: statusCounts.Active, pct: Math.round((statusCounts.Active / total) * 100), color: 'bg-emerald-500' },
        { label: 'Pending', count: statusCounts.Pending, pct: Math.round((statusCounts.Pending / total) * 100), color: 'bg-amber-500' },
        { label: 'Inactive', count: statusCounts.Inactive, pct: Math.round((statusCounts.Inactive / total) * 100), color: 'bg-slate-400' },
      ],
      mediumItems: Object.entries(mediumCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([medium, count]) => ({
          medium,
          count,
          pct: Math.round((count / total) * 100),
        })),
      paidCount,
      paidPct: Math.round((paidCount / total) * 100),
    };
  }, [filteredStudents, feeMap]);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortedStudents = useMemo(() => {
    const rows = filteredStudents.map((s) => {
      const fee = feeMap[s.studentIdNumber];
      const fullName = `${s.firstName || ''} ${s.lastName || ''}`.trim() || 'Student';
      const subjectCount = Array.isArray(s.selectedSubjects) ? s.selectedSubjects.length : 0;
      const feeStatus = fee
        ? fee.outstanding <= 0 && fee.totalFee > 0
          ? 'Paid'
          : fee.outstanding > 0
          ? 'Outstanding'
          : s.paymentStatus || 'Pending'
        : s.paymentStatus || 'Pending';

      return {
        ...s,
        fullName,
        subjectCount,
        feeStatus,
      };
    });

    rows.sort((a, b) => {
      let va;
      let vb;
      switch (sortKey) {
        case 'id':
          va = (a.studentIdNumber || '').toLowerCase();
          vb = (b.studentIdNumber || '').toLowerCase();
          break;
        case 'grade':
          va = parseInt((a.grade || '').replace(/\D/g, ''), 10) || 999;
          vb = parseInt((b.grade || '').replace(/\D/g, ''), 10) || 999;
          break;
        case 'medium':
          va = (a.medium || '').toLowerCase();
          vb = (b.medium || '').toLowerCase();
          break;
        case 'subjects':
          va = a.subjectCount;
          vb = b.subjectCount;
          break;
        case 'feeStatus':
          va = a.feeStatus.toLowerCase();
          vb = b.feeStatus.toLowerCase();
          break;
        case 'status':
          va = (a.registrationStatus || '').toLowerCase();
          vb = (b.registrationStatus || '').toLowerCase();
          break;
        case 'joined':
          va = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          vb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          break;
        case 'name':
        default:
          va = a.fullName.toLowerCase();
          vb = b.fullName.toLowerCase();
          break;
      }

      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return rows;
  }, [filteredStudents, feeMap, sortKey, sortDir]);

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
            Reports &amp; Analytics › Student Analytics
          </h1>
          <p className="text-xs text-slate-500">
            Analyze student distribution, status, medium breakdown, and sortable student records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            aria-label="Filter by Grade"
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {GRADE_OPTIONS.map((g) => (
              <option key={g} value={g}>{g}</option>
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
            onClick={fetchData}
            disabled={loading}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Two Chart / Analytics Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Grade Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-slate-800">Students by Grade</h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {filteredStudents.length} total
            </span>
          </div>

          {gradeBreakdown.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-slate-400">
              No student data for the selected filters.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {gradeBreakdown.map((item) => (
                <div key={item.grade} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{item.grade}</span>
                    <span className="text-slate-500 font-semibold">
                      {item.count} ({item.pct}%)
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

        {/* Right: Status & Medium Overview */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-800">Registration &amp; Medium Breakdown</h2>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              {analyticsBreakdown.paidPct}% Fees Paid
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {analyticsBreakdown.statusItems.map((st) => (
              <div key={st.label} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-1.5 text-[0.75rem] text-slate-500 font-medium">
                  <span className={`w-2 h-2 rounded-full ${st.color}`} />
                  {st.label}
                </div>
                <div className="mt-1 text-lg font-bold text-slate-900">{st.count}</div>
                <div className="text-[0.75rem] text-slate-400">{st.pct}% of filtered</div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-600">Medium Distribution</div>
            {analyticsBreakdown.mediumItems.length === 0 ? (
              <div className="text-xs text-slate-400">No medium breakdown available.</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {analyticsBreakdown.mediumItems.map((m) => (
                  <div
                    key={m.medium}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 font-medium"
                  >
                    {m.medium}: <span className="font-bold text-slate-900">{m.count}</span> ({m.pct}%)
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sortable Student Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-800">Student Table (Sortable)</h2>
          </div>
          <span className="text-xs text-slate-500">
            Showing {sortedStudents.length} student{sortedStudents.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[0.75rem] font-semibold text-slate-600 uppercase tracking-wider">
                {[
                  { key: 'id', label: 'Student ID' },
                  { key: 'name', label: 'Name' },
                  { key: 'grade', label: 'Grade' },
                  { key: 'medium', label: 'Medium' },
                  { key: 'subjects', label: 'Subjects' },
                  { key: 'feeStatus', label: 'Fee Status' },
                  { key: 'status', label: 'Status' },
                  { key: 'joined', label: 'Joined' },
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
              {loading && sortedStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    Loading student analytics...
                  </td>
                </tr>
              ) : sortedStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No students match the selected grade and period.
                  </td>
                </tr>
              ) : (
                sortedStudents.map((s) => (
                  <tr key={s._id || s.studentIdNumber} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-[0.75rem] text-slate-600">
                      {s.studentIdNumber || '—'}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">{s.fullName}</td>
                    <td className="px-4 py-2.5 text-slate-600">{s.grade || '—'}</td>
                    <td className="px-4 py-2.5 text-slate-600">{s.medium || '—'}</td>
                    <td className="px-4 py-2.5 text-slate-600">{s.subjectCount}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                          s.feeStatus === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : s.feeStatus === 'Outstanding'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {s.feeStatus}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                          s.registrationStatus === 'Active'
                            ? 'bg-indigo-50 text-indigo-700'
                            : s.registrationStatus === 'Pending'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {s.registrationStatus || 'Active'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '—'}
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
