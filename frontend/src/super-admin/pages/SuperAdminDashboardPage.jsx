import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';
import {
  Users,
  GraduationCap,
  BookOpen,
  Wallet,
  Download,
  ArrowUpRight,
  Plus,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  RefreshCw,
  Copy,
  KeyRound,
  MessageCircle,
  X,
} from 'lucide-react';

const formatWhatsAppUrl = (phone, message = '') => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const intl = digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
  const base = `https://wa.me/${intl}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
};

const formatLKR = (val) => {
  const num = Number(val) || 0;
  return `Rs. ${num.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
};

export default function SuperAdminDashboardPage() {
  const { subtab = 'overview' } = useParams();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [studentBusyId, setStudentBusyId] = useState('');
  const [approvedCredentials, setApprovedCredentials] = useState(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/super-admin/overview`, { noRedirect: true });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setOverview(json.data);
      } else {
        setError(json.message || 'Unable to load live dashboard metrics.');
      }
    } catch {
      setError('Connection error loading Super Admin overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleApproval = async (type, id, decision) => {
    try {
      const res = await authenticatedFetch(
        `${API_CONFIG.API_URL}/super-admin/approvals/${type}/${id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ decision }),
          noRedirect: true,
        }
      );
      const json = await res.json();
      if (res.ok && json.success) {
        setActionMsg(json.message || `Request ${decision.toLowerCase()}.`);
        setTimeout(() => setActionMsg(''), 3500);
        fetchOverview();
      } else {
        setError(json.message || 'Approval update failed.');
      }
    } catch {
      setError('Connection error updating approval.');
    }
  };

  const handleApproveStudent = async (student) => {
    setStudentBusyId(student._id);
    setError('');
    try {
      const res = await authenticatedFetch(
        `${API_CONFIG.API_URL}/super-admin/registrations/${student._id}/approve`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
          noRedirect: true,
        }
      );
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setApprovedCredentials({ ...json.data, _id: student._id });
        setCopiedCreds(false);
        setActionMsg(`${student.name} (${student.studentId}) approved.`);
        setTimeout(() => setActionMsg(''), 4000);
        fetchOverview();
      } else {
        setError(json.message || 'Failed to approve student registration.');
      }
    } catch {
      setError('Connection error approving student registration.');
    } finally {
      setStudentBusyId('');
    }
  };

  const handleRejectStudent = async (student) => {
    const reason = window.prompt(`Reject registration for ${student.name} (${student.studentId})? Optional reason:`, '');
    if (reason === null) return;
    setStudentBusyId(student._id);
    setError('');
    try {
      const res = await authenticatedFetch(
        `${API_CONFIG.API_URL}/super-admin/registrations/${student._id}/reject`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
          noRedirect: true,
        }
      );
      const json = await res.json();
      if (res.ok && json.success) {
        setActionMsg(`${student.name} (${student.studentId}) rejected.`);
        setTimeout(() => setActionMsg(''), 3500);
        fetchOverview();
      } else {
        setError(json.message || 'Failed to reject student registration.');
      }
    } catch {
      setError('Connection error rejecting student registration.');
    } finally {
      setStudentBusyId('');
    }
  };

  const handleExportReport = () => {
    if (!overview) return;
    const { kpis, monthlyTrend = [] } = overview;
    const rows = [
      ['Executive Financial Report', overview.settings?.instituteName || 'EDVORA'],
      ['Total Revenue', kpis.totalRevenue || 0],
      ['Total Expenses', kpis.totalExpenses || 0],
      ['Net Profit', kpis.netProfit || 0],
      ['Profit Margin (%)', kpis.profitMargin || 0],
      ['Total Students', kpis.totalStudents || 0],
      ['Active Students', kpis.activeStudents || 0],
      ['Active Courses', kpis.activeSubjects || 0],
      [],
      ['Month', 'Revenue (LKR)', 'Expenses (LKR)', 'Net (LKR)'],
      ...monthlyTrend.map((m) => [m.label, m.revenue, m.expenses, m.revenue - m.expenses]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `super-admin-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const kpis = overview?.kpis || {};
  const monthlyTrend = overview?.monthlyTrend || [];
  const maxTrend = Math.max(1, ...monthlyTrend.flatMap((m) => [m.revenue, m.expenses]));
  const pendingStudents = overview?.approvals?.students || [];
  const pendingLeaves = overview?.approvals?.leaves || [];
  const pendingExpenses = overview?.approvals?.expenses || [];
  const pendingAdvances = overview?.approvals?.advances || [];
  const totalPendingApprovals =
    pendingStudents.length + pendingLeaves.length + pendingExpenses.length + pendingAdvances.length;
  const teacherPerformance = overview?.teacherPerformance || [];
  const auditLogs = overview?.auditLogs || [];

  if (subtab === 'strength') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#352052] tracking-tight">Overall Institute Strength</h1>
            <p className="text-xs text-[#475569]">Complete institutional snapshot across all branches and academic faculties</p>
          </div>
          <button
            type="button"
            onClick={handleExportReport}
            className="px-3.5 py-1.5 bg-[#8B5CF6] hover:bg-[#6D28D9] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Export Data
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#EDE5F5] shadow-sm">
            <div className="text-xs font-semibold text-[#475569] uppercase tracking-wider">Students</div>
            <div className="text-2xl font-black text-[#352052] mt-1">{kpis.totalStudents ?? 0}</div>
            <div className="text-[0.75rem] text-[#6D28D9] font-medium mt-1">{kpis.activeStudents ?? 0} Active</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#EDE5F5] shadow-sm">
            <div className="text-xs font-semibold text-[#475569] uppercase tracking-wider">Staff &amp; Teachers</div>
            <div className="text-2xl font-black text-[#352052] mt-1">{kpis.totalEmployees ?? 0}</div>
            <div className="text-[0.75rem] text-[#6D28D9] font-medium mt-1">{kpis.totalAdmins ?? 0} Admins</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#EDE5F5] shadow-sm">
            <div className="text-xs font-semibold text-[#475569] uppercase tracking-wider">Active Courses</div>
            <div className="text-2xl font-black text-[#352052] mt-1">{kpis.activeSubjects ?? 0}</div>
            <div className="text-[0.75rem] text-[#475569] font-medium mt-1">{kpis.totalClasses ?? 0} Classes</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#EDE5F5] shadow-sm">
            <div className="text-xs font-semibold text-[#475569] uppercase tracking-wider">Net Profit</div>
            <div className="text-2xl font-black text-[#352052] mt-1">{formatLKR(kpis.netProfit)}</div>
            <div className="text-[0.75rem] text-[#6D28D9] font-medium mt-1">Margin: {kpis.profitMargin ?? 0}%</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Royal Mesh Hero Banner: Executive Control Center */}
      <div className="hero-banner-royal p-6 sm:p-7">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-semibold">
              <span>All Systems Operational · Institutional Governance</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Executive Control Center
            </h1>
            <p className="text-xs sm:text-sm text-purple-100/90 font-medium max-w-xl">
              Real-time multi-branch governance, financial pulse, staff payroll, and owner approval requests.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <button
              type="button"
              onClick={fetchOverview}
              className="px-3.5 py-2 bg-white/15 hover:bg-white/20 backdrop-blur-md border border-white/25 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync Metrics</span>
            </button>
            <button
              type="button"
              onClick={handleExportReport}
              className="px-4 py-2 bg-white text-[#241044] hover:bg-purple-50 rounded-xl text-xs font-bold shadow-md shadow-purple-950/20 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-violet-700" />
              <span>Export P&amp;L</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold shadow-xs">
          {error}
        </div>
      )}
      {actionMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold shadow-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Card 1: Net Profit */}
        <div className="card-premium card-premium-interactive p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[0.75rem] font-bold text-slate-500 uppercase tracking-wider">Net Profit</span>
            <div className="w-9 h-9 rounded-xl chip-icon-emerald flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{formatLKR(kpis.netProfit)}</div>
            <div className="text-[0.75rem] text-emerald-700 font-bold mt-1 flex items-center gap-1">
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                Margin: {kpis.profitMargin ?? 0}%
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Revenue */}
        <div className="card-premium card-premium-interactive p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[0.75rem] font-bold text-slate-500 uppercase tracking-wider">Total Revenue</span>
            <div className="w-9 h-9 rounded-xl chip-icon-violet flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{formatLKR(kpis.totalRevenue)}</div>
            <div className="text-[0.75rem] text-slate-500 font-medium mt-1">
              Expenses: {formatLKR(kpis.totalExpenses)}
            </div>
          </div>
        </div>

        {/* Card 3: Total Students */}
        <div className="card-premium card-premium-interactive p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[0.75rem] font-bold text-slate-500 uppercase tracking-wider">Total Students</span>
            <div className="w-9 h-9 rounded-xl chip-icon-amber flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{kpis.totalStudents ?? 0}</div>
            <div className="text-[0.75rem] text-violet-700 font-bold mt-1">
              {kpis.activeStudents ?? 0} Active • <span className="text-rose-600 font-semibold">{kpis.unpaidStudentsCount ?? 0} Unpaid</span>
            </div>
          </div>
        </div>

        {/* Card 4: Courses & Staff */}
        <div className="card-premium card-premium-interactive p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[0.75rem] font-bold text-slate-500 uppercase tracking-wider">Courses &amp; Staff</span>
            <div className="w-9 h-9 rounded-xl chip-icon-rose flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{kpis.activeSubjects ?? 0}</div>
            <div className="text-[0.75rem] text-slate-500 font-medium mt-1">
              {kpis.totalEmployees ?? 0} Staff • <strong className="text-amber-700 font-bold">{kpis.pendingApprovalsCount ?? 0} Approvals</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Center 2 Cards: Revenue vs Expenses Trend & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card-premium p-5">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h2 className="text-sm font-bold text-[#352052]">Revenue vs Expenses (Last 6 Months)</h2>
            <div className="flex items-center gap-3 text-[0.75rem] font-semibold text-[#475569]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#6D28D9]" /> Revenue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#EC4899]" /> Expenses
              </span>
            </div>
          </div>
          <div className="h-48 bg-[#FAF8FD] border border-[#EDE5F5] rounded-xl p-4 flex items-end justify-between gap-3">
            {monthlyTrend.map((bar) => (
              <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <div className="flex items-end gap-1.5 h-32">
                  <div
                    className="w-4 rounded-t-md bg-[#6D28D9] transition-all duration-300"
                    style={{ height: `${Math.max(6, (bar.revenue / maxTrend) * 100)}%` }}
                    title={`Revenue: ${formatLKR(bar.revenue)}`}
                  />
                  <div
                    className="w-4 rounded-t-md bg-[#EC4899] transition-all duration-300"
                    style={{ height: `${Math.max(6, (bar.expenses / maxTrend) * 100)}%` }}
                    title={`Expenses: ${formatLKR(bar.expenses)}`}
                  />
                </div>
                <span className="text-[0.75rem] font-semibold text-[#475569]">{bar.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-premium p-5">
          <h2 className="text-sm font-bold text-[#352052] mb-3">Quick Actions</h2>
          <div className="space-y-2.5">
            <Link
              to="/super-admin/admissions/registrations"
              className="w-full py-2.5 px-3.5 bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-xl text-xs font-semibold flex items-center justify-between transition-colors shadow-xs"
            >
              <span>Student Registrations &amp; Approvals</span>
              {pendingStudents.length > 0 ? (
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#241044] text-[0.75rem] font-extrabold">
                  {pendingStudents.length} Pending
                </span>
              ) : (
                <ArrowUpRight className="w-3.5 h-3.5" />
              )}
            </Link>
            <Link
              to="/super-admin/users/students"
              className="w-full py-2.5 px-3.5 bg-[#FAF8FD] hover:bg-[#EDE5F5] border border-[#EDE5F5] text-[#352052] rounded-xl text-xs font-semibold flex items-center justify-between transition-colors"
            >
              <span>Students Management</span>
              <Plus className="w-3.5 h-3.5 text-[#6D28D9]" />
            </Link>
            <Link
              to="/super-admin/academic/subjects"
              className="w-full py-2.5 px-3.5 bg-[#FAF8FD] hover:bg-[#EDE5F5] border border-[#EDE5F5] text-[#352052] rounded-xl text-xs font-semibold flex items-center justify-between transition-colors"
            >
              <span>Courses &amp; Subjects</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#6D28D9]" />
            </Link>
            <Link
              to="/super-admin/finance/dashboard"
              className="w-full py-2.5 px-3.5 bg-[#FAF8FD] hover:bg-[#EDE5F5] border border-[#EDE5F5] text-[#352052] rounded-xl text-xs font-semibold flex items-center justify-between transition-colors"
            >
              <span>Finance &amp; Payments</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#6D28D9]" />
            </Link>
            <Link
              to="/super-admin/users/roles"
              className="w-full py-2.5 px-3.5 bg-[#FAF8FD] hover:bg-[#EDE5F5] border border-[#EDE5F5] text-[#352052] rounded-xl text-xs font-semibold flex items-center justify-between transition-colors"
            >
              <span>Roles &amp; Permissions</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#6D28D9]" />
            </Link>
          </div>
        </div>
      </div>

      {/* Pending Approvals + Teacher Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-premium p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#352052] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#6D28D9]" />
              <span>Pending Owner Approvals</span>
            </h2>
            <div className="flex items-center gap-2">
              {pendingStudents.length > 0 && (
                <Link
                  to="/super-admin/admissions/registrations"
                  className="text-[0.75rem] font-semibold text-[#6D28D9] hover:underline"
                >
                  View all →
                </Link>
              )}
              <span className="px-2.5 py-0.5 rounded-full text-[0.75rem] font-bold bg-[#EDE5F5] text-[#6D28D9]">
                {totalPendingApprovals} Pending
              </span>
            </div>
          </div>
          <div className="space-y-2.5 text-xs">
            {totalPendingApprovals === 0 ? (
              <p className="text-[#475569] py-4 text-center">All caught up — no pending approvals.</p>
            ) : (
              <>
                {pendingStudents.slice(0, 6).map((s) => (
                  <div key={s._id} className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#F7F4FC] border border-[#EDE5F5]">
                    <div className="min-w-0">
                      <div className="font-bold text-[#352052] truncate">
                        Student: {s.name}{' '}
                        <span className="font-mono text-[0.75rem] text-[#6D28D9]">({s.studentId})</span>
                      </div>
                      <div className="text-[#475569] truncate">
                        {[s.grade, s.mobile || s.whatsappNumber || s.email, s.school].filter(Boolean).join(' • ') || 'New registration'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={studentBusyId === s._id}
                        onClick={() => handleApproveStudent(s)}
                        className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={studentBusyId === s._id}
                        onClick={() => handleRejectStudent(s)}
                        className="px-2.5 py-1 rounded-md bg-red-50 text-red-600 border border-red-200 font-semibold disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
                {pendingStudents.length > 6 && (
                  <Link
                    to="/super-admin/admissions/registrations"
                    className="block text-center py-1.5 text-xs font-semibold text-[#6D28D9] hover:underline"
                  >
                    + {pendingStudents.length - 6} more pending student registrations →
                  </Link>
                )}
                {pendingLeaves.map((l) => (
                  <div key={l._id} className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#F7F4FC] border border-[#EDE5F5]">
                    <div>
                      <div className="font-bold text-[#352052]">Leave: {l.userName}</div>
                      <div className="text-[#475569]">{l.leaveType} ({l.totalDays}d) • {l.startDate}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleApproval('leaves', l._id, 'Approved')}
                        className="px-2.5 py-1 rounded-md bg-[#6D28D9] text-white font-semibold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproval('leaves', l._id, 'Rejected')}
                        className="px-2.5 py-1 rounded-md bg-red-50 text-red-600 border border-red-200 font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
                {pendingExpenses.map((ex) => (
                  <div key={ex._id} className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#F7F4FC] border border-[#EDE5F5]">
                    <div>
                      <div className="font-bold text-[#352052]">Expense: {ex.type}</div>
                      <div className="text-[#475569]">{formatLKR(ex.price)}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleApproval('expenses', ex._id, 'Approved')}
                        className="px-2.5 py-1 rounded-md bg-[#6D28D9] text-white font-semibold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproval('expenses', ex._id, 'Rejected')}
                        className="px-2.5 py-1 rounded-md bg-red-50 text-red-600 border border-red-200 font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
                {pendingAdvances.map((adv) => (
                  <div key={adv._id} className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#F7F4FC] border border-[#EDE5F5]">
                    <div>
                      <div className="font-bold text-[#352052]">Advance: {adv.employeeId?.name || 'Staff'}</div>
                      <div className="text-[#475569]">{formatLKR(adv.amount)}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleApproval('advances', adv._id, 'Approved')}
                        className="px-2.5 py-1 rounded-md bg-[#6D28D9] text-white font-semibold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproval('advances', adv._id, 'Rejected')}
                        className="px-2.5 py-1 rounded-md bg-red-50 text-red-600 border border-red-200 font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        <div className="card-premium p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#352052] flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#6D28D9]" />
              <span>Teacher Performance</span>
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#EDE5F5] text-[#475569]">
                  <th className="py-2 pr-3">Teacher</th>
                  <th className="py-2 pr-3">Subjects</th>
                  <th className="py-2 pr-3">Students</th>
                  <th className="py-2">Est. Revenue</th>
                </tr>
              </thead>
              <tbody>
                {teacherPerformance.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-[#475569]">
                      No teacher performance records yet.
                    </td>
                  </tr>
                ) : (
                  teacherPerformance.slice(0, 5).map((t) => (
                    <tr key={t.id} className="border-b border-[#EDE5F5]/60">
                      <td className="py-2.5 pr-3 font-bold text-[#352052]">{t.name}</td>
                      <td className="py-2.5 pr-3 text-[#475569]">{t.subjects.join(', ') || '—'}</td>
                      <td className="py-2.5 pr-3 font-semibold text-[#352052]">{t.studentCount}</td>
                      <td className="py-2.5 font-bold text-[#6D28D9]">{formatLKR(t.estimatedRevenue)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Audit Logs / Activities Feed */}
      <div className="card-premium p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#352052]">Recent Activities &amp; Audit Trail</h2>
          <Link to="/super-admin/audit" className="text-xs font-semibold text-[#6D28D9] hover:underline">
            View all logs →
          </Link>
        </div>
        <div className="space-y-2.5 text-xs">
          {auditLogs.length === 0 ? (
            <p className="text-[#475569] py-2">No audit trail entries recorded yet.</p>
          ) : (
            auditLogs.slice(0, 5).map((log) => (
              <div
                key={log._id}
                className="flex items-center justify-between p-3 rounded-lg bg-[#F7F4FC] border border-[#EDE5F5]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-[#352052]">{log.action}</span>
                  <span className="px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold bg-[#EDE5F5] text-[#6D28D9]">
                    {log.category}
                  </span>
                  <span className="text-[#475569]">• {[log.details || log.targetName, log.actorName && `by ${log.actorName}`].filter(Boolean).join(', ')}</span>
                </div>
                <span className="text-[#475569]">{new Date(log.createdAt).toLocaleDateString()}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Approved Student Credentials Modal */}
      {approvedCredentials && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                <KeyRound className="w-4 h-4" />
                <span>Student Approved — Login Credentials</span>
              </div>
              <button
                type="button"
                onClick={() => setApprovedCredentials(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5 font-mono">
              <div><strong>Name:</strong> {approvedCredentials.studentName}</div>
              <div><strong>Student ID:</strong> {approvedCredentials.studentId}</div>
              {approvedCredentials.email && <div><strong>Email:</strong> {approvedCredentials.email}</div>}
              <div><strong>Password:</strong> <span className="font-bold text-emerald-700">{approvedCredentials.password}</span></div>
              <div><strong>Phone:</strong> {approvedCredentials.phone || 'Not provided'}</div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const text = `Edvora LMS Login\nStudent ID: ${approvedCredentials.studentId}\n${approvedCredentials.email ? `Email: ${approvedCredentials.email}\n` : ''}Password: ${approvedCredentials.password}\nLogin: ${approvedCredentials.loginUrl}`;
                  navigator.clipboard?.writeText(text);
                  setCopiedCreds(true);
                  setTimeout(() => setCopiedCreds(false), 2000);
                }}
                className="px-3 py-2 border border-slate-200 rounded-lg font-semibold inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" /> {copiedCreds ? 'Copied!' : 'Copy'}
              </button>
              {formatWhatsAppUrl(
                approvedCredentials.phone,
                `Welcome to EDVORA LMS, ${approvedCredentials.studentName}!\nYour registration has been approved.\n\nStudent ID: ${approvedCredentials.studentId}\nPassword: ${approvedCredentials.password}\nLogin here: ${approvedCredentials.loginUrl}`
              ) && (
                <a
                  href={formatWhatsAppUrl(
                    approvedCredentials.phone,
                    `Welcome to EDVORA LMS, ${approvedCredentials.studentName}!\nYour registration has been approved.\n\nStudent ID: ${approvedCredentials.studentId}\nPassword: ${approvedCredentials.password}\nLogin here: ${approvedCredentials.loginUrl}`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
              )}
              <button
                type="button"
                onClick={() => setApprovedCredentials(null)}
                className="px-4 py-2 bg-[#6D28D9] text-white rounded-lg font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
