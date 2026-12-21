import React, { useState, useEffect, useCallback } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const readLocalHistory = () => {
  try {
    const raw = localStorage.getItem('edvora_student_history');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export default function EnrollmentHistoryView() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [studentFilter, setStudentFilter] = useState('All');
  const [dateRange, setDateRange] = useState('All');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    const localEntries = readLocalHistory();
    let apiStudents = [];
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/manage?includePending=true`, { noRedirect: true });
      const data = await res.json();
      if (res.ok && data.success) {
        apiStudents = (data.data || []).map((s) => ({
          id: `stu-${s._id}`,
          studentId: s.studentId,
          studentName: s.name,
          grade: s.grade || '—',
          action: s.registrationStatus === 'Active' ? 'Enrolled / Active' : s.registrationStatus || 'Registered',
          actionBy: 'Super Admin',
          admissionFee: s.admissionFee || 0,
          receiptNumber: s.paymentStatus === 'Paid' ? 'Paid' : '—',
          date: s.createdAt || new Date().toISOString(),
        }));
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }

    const seen = new Set(localEntries.map((e) => e.studentId));
    const merged = [
      ...localEntries.map((e) => ({
        ...e,
        actionBy: e.actionBy || 'Super Admin',
      })),
      ...apiStudents.filter((s) => !seen.has(s.studentId)),
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    setRows(merged);
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const studentNames = Array.from(new Set(rows.map((r) => r.studentName).filter(Boolean)));

  const filtered = rows.filter((r) => {
    if (studentFilter !== 'All' && r.studentName !== studentFilter) return false;
    if (dateRange !== 'All' && r.date) {
      const ageDays = (Date.now() - new Date(r.date).getTime()) / (1000 * 60 * 60 * 24);
      if (dateRange === 'Today' && ageDays > 1) return false;
      if (dateRange === '7days' && ageDays > 7) return false;
      if (dateRange === '30days' && ageDays > 30) return false;
    }
    return true;
  });

  const handleExportCsv = () => {
    const headers = ['Date', 'Student ID', 'Student', 'Grade', 'Action', 'Action By', 'Fee (LKR)', 'Receipt'];
    const csvRows = [
      headers.join(','),
      ...filtered.map((r) =>
        [
          new Date(r.date).toLocaleDateString(),
          r.studentId || '',
          `"${(r.studentName || '').replace(/"/g, '""')}"`,
          `"${(r.grade || '').replace(/"/g, '""')}"`,
          `"${(r.action || '').replace(/"/g, '""')}"`,
          `"${(r.actionBy || 'Super Admin').replace(/"/g, '""')}"`,
          r.admissionFee || 0,
          r.receiptNumber || '',
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `enrollment_history_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Admissions &amp; Enrollment › Enrollment History
          </h1>
          <p className="text-xs text-slate-500">
            Audit trail of student admissions, approvals, and enrollment updates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadHistory}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-3 text-xs">
        <select
          value={studentFilter}
          onChange={(e) => setStudentFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
        >
          <option value="All">Student: All</option>
          {studentNames.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
        >
          <option value="All">Date range: All</option>
          <option value="Today">Today</option>
          <option value="7days">Last 7 Days</option>
          <option value="30days">Last 30 Days</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Action By</th>
                <th className="p-3.5">Fee / Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5 text-slate-500 whitespace-nowrap">
                    {r.date ? new Date(r.date).toLocaleDateString() : '—'}
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{r.studentName}</div>
                    <div className="text-[0.75rem] font-mono text-indigo-600">{r.studentId}</div>
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.75rem]">
                      {r.action}
                    </span>
                  </td>
                  <td className="p-3.5 font-semibold">{r.actionBy || 'Super Admin'}</td>
                  <td className="p-3.5 text-slate-600">
                    {r.admissionFee > 0
                      ? `LKR ${Number(r.admissionFee).toLocaleString()} (${r.receiptNumber || 'Paid'})`
                      : r.receiptNumber || '—'}
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    No enrollment history records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
