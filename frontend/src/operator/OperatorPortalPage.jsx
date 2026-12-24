import React, { useCallback, useEffect, useState } from 'react';
import { classTypeLabel } from '../utils/classType';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  BookOpenCheck,
  CreditCard,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  UserPlus,
  Search,
} from 'lucide-react';
import { staffApi } from '../utils/videoApi';
import RegisteredStudentsView from '../super-admin/components/RegisteredStudentsView';
import PaymentCollectionView from '../super-admin/components/PaymentCollectionView';
import InvoicesReceiptsView from '../super-admin/components/InvoicesReceiptsView';

function OperatorOverviewQueue() {
  const outlet = useOutletContext() || {};
  const { refreshCounts } = outlet;
  const [counts, setCounts] = useState(
    outlet.queueCounts || {
      pendingRegistrations: 0,
      pendingEnrollments: 0,
      pendingSlips: 0,
    }
  );
  const [loading, setLoading] = useState(true);

  const loadCounts = useCallback(async () => {
    setLoading(true);
    try {
      const [regRes, enrollRes, slipsRes] = await Promise.all([
        staffApi('/super-admin/registrations?status=Pending&limit=1').catch(() => null),
        staffApi('/super-admin/enrollments/pending').catch(() => null),
        staffApi('/students/finance/slips?status=Pending').catch(() => null),
      ]);
      setCounts({
        pendingRegistrations: regRes?.pagination?.total ?? regRes?.statusCounts?.Pending ?? 0,
        pendingEnrollments: Array.isArray(enrollRes?.data) ? enrollRes.data.length : 0,
        pendingSlips: slipsRes?.counts?.Pending ?? (Array.isArray(slipsRes?.data) ? slipsRes.data.length : 0),
      });
      if (refreshCounts) refreshCounts();
    } finally {
      setLoading(false);
    }
  }, [refreshCounts]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  const totalPending =
    (counts.pendingRegistrations || 0) +
    (counts.pendingEnrollments || 0) +
    (counts.pendingSlips || 0);

  const cards = [
    {
      title: 'Pending Student Registrations',
      desc: 'Review new Online & Physical student sign-ups, approve/reject accounts, and send login SMS.',
      count: counts.pendingRegistrations,
      to: '/operator/registrations',
      cta: 'Open Student Registrations',
      icon: Users,
      accent: 'from-violet-600 to-purple-600',
      pill: 'bg-violet-50 text-violet-700 border-violet-200',
    },
    {
      title: 'Pending Course Approvals',
      desc: 'Verify Physical & Online student course access requests and approve or reject enrollment.',
      count: counts.pendingEnrollments,
      to: '/operator/enrollments',
      cta: 'Open Course Approvals',
      icon: BookOpenCheck,
      accent: 'from-indigo-600 to-blue-600',
      pill: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      title: 'Pending Payment Slips',
      desc: 'Check Admission Fee and Monthly Course Fee bank slips and approve student access.',
      count: counts.pendingSlips,
      to: '/operator/slips',
      cta: 'Open Fee & Slip Approvals',
      icon: CreditCard,
      accent: 'from-amber-500 to-orange-500',
      pill: 'bg-amber-50 text-amber-800 border-amber-200',
    },
  ];

  return (
    <div className="space-y-6 text-xs">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#241044] via-[#341663] to-[#4C1D95] text-white p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[0.75rem] font-semibold text-violet-200 mb-2">
            <Clock className="w-3.5 h-3.5" />
            Daily Operations Queue
          </div>
          <h1 className="text-xl font-extrabold tracking-tight">Operator Dashboard</h1>
          <p className="text-violet-200/90 mt-1 max-w-xl">
            {totalPending > 0
              ? `You have ${totalPending} pending item(s) waiting for verification across registrations, courses, and fee slips.`
              : 'All approval queues are clear right now.'}
          </p>
        </div>
        <button
          type="button"
          onClick={loadCounts}
          className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-semibold inline-flex items-center gap-2 shrink-0 self-start sm:self-center"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Queue
        </button>
      </div>

      {/* Queue Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.title} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-5 hover:shadow-md transition-shadow">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`w-11 h-11 rounded-xl border flex items-center justify-center ${c.pill}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="text-right">
                    <div className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-400">Pending</div>
                    <div className="text-2xl font-black text-slate-900">{loading ? '—' : c.count}</div>
                  </div>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{c.title}</h2>
                  <p className="text-slate-500 mt-1 leading-relaxed">{c.desc}</p>
                </div>
              </div>
              <Link
                to={c.to}
                className={`inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-3 rounded-xl bg-gradient-to-r ${c.accent} text-white font-semibold shadow-sm hover:opacity-95 transition-opacity`}
              >
                <span>{c.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          );
        })}
      </div>

      {/* Scope Notice */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-start gap-3 text-slate-600">
        <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div>
          <div className="font-bold text-slate-900">Site Operator Scope</div>
          <p className="mt-0.5">
            This portal is focused on Student Registrations, Course Approvals, Fee &amp; Slip Approvals, and Receipts. All actions are recorded in the institute audit log.
          </p>
        </div>
      </div>
    </div>
  );
}

function OperatorCourseApprovalsView() {
  const outlet = useOutletContext() || {};
  const { refreshCounts } = outlet;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi('/super-admin/enrollments/pending');
      setItems(Array.isArray(res?.data) ? res.data : []);
      if (refreshCounts) refreshCounts();
    } catch (e) {
      setError(e.message || 'Could not load pending course requests.');
    } finally {
      setLoading(false);
    }
  }, [refreshCounts]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (item) => {
    setBusyId(item._id);
    setError('');
    setNotice('');
    try {
      const res = await staffApi(`/super-admin/enrollments/${item._id}/approve`, { method: 'PUT', body: {} });
      // Only a student who had no login yet gets a new password
      const login = res.data?.credentials;
      const loginNote = login?.password && !login.password.startsWith('TEMP-')
        ? ` New login: ${login.studentId}, password ${login.password}`
        : '';
      setNotice(`Approved ${item.studentId?.name || 'student'} for ${item.courseId?.title || 'course'}.${loginNote}`);
      await load();
    } catch (e) {
      setError(e.message || 'Approval failed.');
    } finally {
      setBusyId('');
    }
  };

  const handleReject = async (item) => {
    const reason = window.prompt('Reason for rejection (optional):') ?? '';
    setBusyId(item._id);
    setError('');
    setNotice('');
    try {
      await staffApi(`/super-admin/enrollments/${item._id}/reject`, {
        method: 'PUT',
        body: { reason: reason.trim() },
      });
      setNotice(`Rejected ${item.studentId?.name || 'student'}'s course request.`);
      await load();
    } catch (e) {
      setError(e.message || 'Rejection failed.');
    } finally {
      setBusyId('');
    }
  };

  const filtered = items.filter((e) => {
    if (modeFilter === 'all') return true;
    const m = e.studentId?.studentMode || 'online';
    return m === modeFilter;
  });

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Course Approvals</h1>
          <p className="text-slate-500">
            Verify pending course access requests from Physical and Online students and approve or reject them.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold text-slate-700"
          >
            <option value="all">All Modes ({items.length})</option>
            <option value="physical">Physical Only</option>
            <option value="online">Online Only</option>
          </select>
          <button
            type="button"
            onClick={load}
            className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 text-[0.75rem] uppercase tracking-wide font-semibold">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Student ID</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Requested Course</th>
              <th className="px-4 py-3">Requested On</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="p-8 text-center text-slate-400">Loading pending course requests...</td></tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  <BookOpenCheck className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="font-semibold text-slate-600">No pending course requests</p>
                  <p className="mt-0.5">All course access requests have been reviewed.</p>
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const isPhysical = item.studentId?.studentMode === 'physical';
                return (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{item.studentId?.name || 'Student'}</div>
                      <div className="text-[0.75rem] text-slate-500">
                        {item.studentId?.mobile || item.studentId?.whatsappNumber || item.studentId?.email || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-indigo-600 font-semibold">
                      {item.studentId?.studentId || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${
                          isPhysical
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-sky-50 text-sky-700 border border-sky-200'
                        }`}
                      >
                        {isPhysical ? 'Physical (Offline Fees)' : 'Online'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{item.courseId?.title || 'Course'}</div>
                      <div className="text-[0.75rem] text-slate-500">
                        {item.courseId?.subjectId?.name || item.courseId?.grade || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {item.enrolledAt || item.createdAt ? new Date(item.enrolledAt || item.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === item._id}
                          onClick={() => handleApprove(item)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item._id}
                          onClick={() => handleReject(item)}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OperatorAddToClassView() {
  const [classes, setClasses] = useState([]);
  const [classFilter, setClassFilter] = useState('');
  const [courseId, setCourseId] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [student, setStudent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadClasses = useCallback(async () => {
    try {
      const res = await staffApi('/super-admin/operator/classes');
      setClasses(Array.isArray(res?.data) ? res.data : []);
    } catch (e) {
      setError(e.message || 'Could not load classes.');
    }
  }, []);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2 || (student && term === student.name)) {
      setResults([]);
      return undefined;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await staffApi(`/super-admin/students/lookup?search=${encodeURIComponent(term)}`);
        setResults(Array.isArray(res?.data) ? res.data : []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [query, student]);

  const visibleClasses = classes.filter((c) => {
    const term = classFilter.trim().toLowerCase();
    if (!term) return true;
    return [c.title, c.subject, c.grade, c.stream, c.teacher, c.batchYear].some((v) => String(v || '').toLowerCase().includes(term));
  });

  const handleAdd = async () => {
    if (!student || !courseId) {
      setError('Pick a student and a class first.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await staffApi('/super-admin/enrollments/manual', {
        method: 'POST',
        body: { studentId: student._id, courseId },
      });
      setNotice(res?.message || 'Student added to class.');
      setStudent(null);
      setQuery('');
      await loadClasses();
    } catch (e) {
      setError(e.message || 'Could not add the student to this class.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Add Student to Class</h1>
        <p className="text-slate-500">Find a registered student, pick a class and add them. The student gets access right away.</p>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
          <div className="font-bold text-slate-900 text-sm">1. Student</div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setStudent(null); }}
              placeholder="Search by name, student ID, mobile or email"
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          {searching && <div className="text-slate-400">Searching...</div>}
          {results.length > 0 && !student && (
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {results.map((s) => (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => { setStudent(s); setQuery(s.name); setResults([]); }}
                  className="w-full text-left px-3 py-2 hover:bg-violet-50"
                >
                  <div className="font-semibold text-slate-900">{s.name}</div>
                  <div className="text-[0.75rem] text-slate-500">
                    {s.studentId || 'No ID yet'} · {s.mobile || s.email || '-'} · {s.studentMode === 'physical' ? 'Physical' : 'Online'} · {s.registrationStatus}
                  </div>
                </button>
              ))}
            </div>
          )}
          {student && (
            <div className="p-3 rounded-lg bg-violet-50 border border-violet-200">
              <div className="font-bold text-violet-900">{student.name}</div>
              <div className="text-[0.75rem] text-violet-700">{student.studentId || 'No ID yet'} · {student.studentMode === 'physical' ? 'Physical' : 'Online'} · {student.registrationStatus}</div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
          <div className="font-bold text-slate-900 text-sm">2. Class</div>
          <input
            type="text"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            placeholder="Filter classes by name, teacher, subject or grade"
            className="w-full px-3 py-2 border border-slate-200 rounded-lg"
          />
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            size={8}
            className="w-full border border-slate-200 rounded-lg p-1"
          >
            {visibleClasses.map((c) => (
              <option key={c._id} value={c._id} className="px-2 py-1">
                {c.title}{c.teacher ? ` | ${c.teacher}` : ''} | {c.subject || '-'} | {c.grade}{c.batchYear ? ` ${c.batchYear}` : ''}{c.stream ? ` (${c.stream})` : ''} | {c.enrolledCount}{c.enrollmentLimit ? `/${c.enrollmentLimit}` : ''} students{c.classType ? ` | ${classTypeLabel(c.classType)}` : ''}{c.status === 'draft' ? ' | draft' : ''}
              </option>
            ))}
          </select>
          {visibleClasses.length === 0 && <div className="text-slate-400">No classes found.</div>}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving || !student || !courseId}
          onClick={handleAdd}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold inline-flex items-center gap-2 disabled:opacity-50"
        >
          <UserPlus className="w-4 h-4" /> {saving ? 'Adding...' : 'Add to Class'}
        </button>
      </div>
    </div>
  );
}

export default function OperatorPortalPage({ section = 'overview' }) {
  if (section === 'registrations') return <RegisteredStudentsView operatorMode />;
  if (section === 'add-to-class') return <OperatorAddToClassView />;
  if (section === 'enrollments') return <OperatorCourseApprovalsView />;
  if (section === 'slips') return <PaymentCollectionView slipsOnly />;
  if (section === 'receipts') return <InvoicesReceiptsView />;
  return <OperatorOverviewQueue />;
}
