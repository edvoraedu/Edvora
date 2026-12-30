import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw, Search, CheckCircle2, XCircle, MessageSquare, Copy, KeyRound, Tag, Eye, Pencil, X, ExternalLink } from 'lucide-react';
import { staffApi, formatDateTime } from '../../utils/videoApi';
import SlipLink from '../../components/SlipLink';

// Super admin: every registered student, searchable by name / Student ID / email /
// phone, filterable by status, promo code and teacher. Approve creates login
// credentials; the admin is then asked before the login SMS is sent.

const STATUS_TABS = [
  { id: 'Pending', label: 'Pending' },
  { id: 'Active', label: 'Approved' },
  { id: 'Inactive', label: 'Rejected / Inactive' },
  { id: 'all', label: 'All' },
];

const statusBadge = (s) => {
  const map = {
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Inactive: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  const label = s === 'Active' ? 'Approved' : s === 'Inactive' ? 'Rejected' : s;
  return <span className={`px-2 py-0.5 rounded-full border text-[0.75rem] font-semibold ${map[s] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>{label}</span>;
};

function CredentialsModal({ result, onClose, onSent }) {
  const [step, setStep] = useState('show'); // show | confirm | sending | sent | error
  const [message, setMessage] = useState('');

  const copy = () => {
    const text = `Edvora login\nStudent ID: ${result.studentId}\n${result.email ? `Email: ${result.email}\n` : ''}Password: ${result.password}\n${result.loginUrl}`;
    navigator.clipboard?.writeText(text);
    setMessage('Copied');
    setTimeout(() => setMessage(''), 1500);
  };

  const send = async () => {
    setStep('sending');
    try {
      await staffApi(`/super-admin/registrations/${result._id}/send-credentials`, { method: 'POST', body: { password: result.password } });
      setStep('sent');
      onSent?.();
    } catch (e) {
      setMessage(e.message);
      setStep('error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4 text-sm">
        {step === 'show' && (
          <>
            <div className="flex items-center gap-2 text-emerald-700 font-bold"><CheckCircle2 className="w-5 h-5" /> Student approved</div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1 font-mono text-xs">
              <div>Name: {result.studentName}</div>
              <div>Student ID: {result.studentId}</div>
              {result.email && <div>Email: {result.email}</div>}
              <div>Password: <b>{result.password}</b></div>
              <div>Phone: {result.phone || 'not given'}</div>
              {result.approvedCourses > 0 && <div>Course requests approved: {result.approvedCourses}</div>}
            </div>
            <p className="text-slate-500 text-xs">The student can log in with the email or Student ID and this password.</p>
            <div className="flex flex-wrap gap-2 justify-end">
              <button type="button" onClick={copy} className="px-3 py-2 border border-slate-200 rounded-lg inline-flex items-center gap-1.5"><Copy className="w-4 h-4" /> {message || 'Copy'}</button>
              <button type="button" onClick={onClose} className="px-3 py-2 border border-slate-200 rounded-lg">Close</button>
              <button
                type="button"
                disabled={!result.phone || !result.smsConfigured}
                onClick={() => setStep('confirm')}
                className="px-3 py-2 bg-blue-600 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <MessageSquare className="w-4 h-4" /> Send SMS...
              </button>
            </div>
            {!result.smsConfigured && <p className="text-amber-700 text-xs">SMS gateway is not configured.</p>}
          </>
        )}

        {step === 'confirm' && (
          <>
            <div className="font-bold text-slate-900">SMS යැවීම තහවුරු කරන්න</div>
            <p className="text-slate-700 leading-relaxed">
              ශිෂ්‍යයාගේ Primary දුරකථන අංකයට (<b>{result.phone}</b>) Login විස්තර සහ "ලියාපදිංචිය තහවුරු විය" යන පණිවිඩය යවන්නද?
            </p>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setStep('show')} className="px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
              <button type="button" onClick={send} className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold">OK, යවන්න</button>
            </div>
          </>
        )}

        {step === 'sending' && <p className="text-slate-600">Sending SMS...</p>}
        {step === 'sent' && (
          <>
            <div className="flex items-center gap-2 text-emerald-700 font-bold"><CheckCircle2 className="w-5 h-5" /> SMS sent to {result.phone}</div>
            <div className="flex justify-end"><button type="button" onClick={onClose} className="px-4 py-2 bg-slate-900 text-white rounded-lg">Done</button></div>
          </>
        )}
        {step === 'error' && (
          <>
            <div className="text-rose-700 font-semibold">SMS could not be sent: {message}</div>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setStep('show')} className="px-3 py-2 border border-slate-200 rounded-lg">Back</button>
              <button type="button" onClick={send} className="px-3 py-2 bg-blue-600 text-white rounded-lg">Try again</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function PromoStatsPanel({ onPick, compact = false, selectedCode = '' }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    staffApi('/super-admin/promo-codes/stats').then(setStats).catch((e) => setError(e.message));
  }, []);
  if (error) return <div className="text-rose-600 text-xs">{error}</div>;
  if (!stats) return <div className="text-slate-500 text-xs">Loading promo codes...</div>;
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
      <div className="flex items-center gap-2 font-bold text-slate-900 text-sm"><Tag className="w-4 h-4" /> Promo code sign-ups</div>
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-blue-50 rounded-lg p-2"><div className="text-[0.75rem] text-blue-700">With promo code</div><div className="text-lg font-bold text-blue-900">{stats.summary.withPromo}</div></div>
        <div className="bg-slate-50 rounded-lg p-2"><div className="text-[0.75rem] text-slate-600">Without</div><div className="text-lg font-bold">{stats.summary.withoutPromo}</div></div>
        <div className="bg-violet-50 rounded-lg p-2"><div className="text-[0.75rem] text-violet-700">Codes used</div><div className="text-lg font-bold text-violet-900">{stats.summary.codes}</div></div>
      </div>
      {stats.data.length ? (
        <table className="w-full text-left text-xs">
          <thead className="text-slate-500"><tr><th className="py-1">Code</th><th>Total</th><th>Approved</th><th>Pending</th>{!compact && <th>Rejected</th>}{!compact && <th>Last used</th>}</tr></thead>
          <tbody>
            {stats.data.map((r) => {
              const isSelected = selectedCode && selectedCode.toUpperCase() === String(r.code || '').toUpperCase();
              return (
                <tr
                  key={r.code}
                  className={`border-t border-slate-100 cursor-pointer transition-colors ${isSelected ? 'bg-violet-50/90' : 'hover:bg-slate-50'}`}
                  onClick={() => onPick?.(r.code)}
                >
                  <td className="py-1.5 font-mono font-semibold text-blue-700">{r.code}</td>
                  <td className="font-bold">{r.total}</td><td>{r.active}</td><td>{r.pending}</td>
                  {!compact && <td>{r.inactive}</td>}
                  {!compact && <td>{formatDateTime(r.lastUsedAt)}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <p className="text-slate-500 text-xs">No student has used a promo code yet.</p>}
    </div>
  );
}

export default function RegisteredStudentsView({ operatorMode = false }) {
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState(params.get('status') || 'Pending');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [promoCode, setPromoCode] = useState(params.get('promo') || '');
  const [hasPromo, setHasPromo] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [studentMode, setStudentMode] = useState('');
  const [teachers, setTeachers] = useState([]);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ data: [], pagination: { total: 0, pages: 1 }, statusCounts: {} });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [credentials, setCredentials] = useState(null);
  const [viewingStudent, setViewingStudent] = useState(null);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    // Site Operators have no access to teacher data, so skip the teacher filter for them
    if (operatorMode) return;
    staffApi('/super-admin/teachers/insights').then((r) => setTeachers(r.data || [])).catch(() => {});
  }, [operatorMode]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams({ status, page: String(page), limit: '25' });
    if (query) qs.set('search', query);
    if (promoCode) qs.set('promoCode', promoCode);
    else if (hasPromo) qs.set('hasPromo', hasPromo);
    if (teacherId) qs.set('teacherId', teacherId);
    if (studentMode) qs.set('studentMode', studentMode);
    try {
      setData(await staffApi(`/super-admin/registrations?${qs}`));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [status, page, query, promoCode, hasPromo, teacherId, studentMode]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const next = new URLSearchParams(params);
    if (promoCode) next.set('promo', promoCode); else next.delete('promo');
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
  }, [promoCode]); // eslint-disable-line react-hooks/exhaustive-deps

  const approve = async (s) => {
    setBusy(s._id);
    try {
      const r = await staffApi(`/super-admin/registrations/${s._id}/approve`, { method: 'PUT', body: {} });
      setCredentials({ ...r.data, _id: s._id });
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  };

  const reject = async (s) => {
    const reason = window.prompt(`Reject ${s.name} (${s.studentId})? Optional reason:`, '');
    if (reason === null) return;
    setBusy(s._id);
    try {
      await staffApi(`/super-admin/registrations/${s._id}/reject`, { method: 'PUT', body: { reason } });
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  };

  const resetAndApprove = (s) => {
    if (window.confirm(`Create a new password for ${s.name}? The old password will stop working.`)) approve(s);
  };

  const openView = async (s) => {
    setViewingStudent(s);
    setPaymentHistory([]);
    setLoadingPayments(true);
    try {
      const res = await staffApi(`/super-admin/registrations/${s._id}/payments`);
      setPaymentHistory(res.data || []);
    } catch {
      setPaymentHistory([]);
    } finally {
      setLoadingPayments(false);
    }
  };

  const openEdit = (s) => {
    setEditingStudent(s);
    setEditForm({
      name: s.name || '',
      email: s.email || '',
      mobile: s.mobile || '',
      whatsappNumber: s.whatsappNumber || '',
      grade: s.grade || '',
      school: s.school || '',
      address: s.address || '',
      city: s.city || '',
      district: s.district || '',
      guardianName: s.guardianName || '',
      guardianTelephone: s.guardianTelephone || '',
      guardianRelationship: s.guardianRelationship || '',
      paymentStatus: s.paymentStatus || 'Pending',
      studentMode: s.studentMode || 'online',
    });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSavingEdit(true);
    setError('');
    try {
      await staffApi(`/super-admin/registrations/${editingStudent._id}`, {
        method: 'PUT',
        body: editForm,
      });
      setEditingStudent(null);
      await load();
    } catch (err) {
      setError(err.message || 'Could not update student');
    } finally {
      setSavingEdit(false);
    }
  };

  const counts = data.statusCounts || {};
  const rows = data.data || [];
  const teacherOptions = useMemo(() => teachers.map((t) => ({ id: t._id, name: t.name })), [teachers]);

  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Registered Students</h2>
          <p className="text-slate-500">Search, filter, approve or reject student registrations.</p>
        </div>
        <button type="button" onClick={load} className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="space-y-4">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setStatus(t.id); setPage(1); }}
                className={`px-3 py-1.5 rounded-full border font-semibold ${status === t.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600'}`}
              >
                {t.label}{t.id !== 'all' && counts[t.id] !== undefined ? ` (${counts[t.id]})` : ''}
              </button>
            ))}
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-2 items-center">
            <form onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); setPage(1); }} className="flex items-center gap-1 flex-1 min-w-[13.75rem]">
              <Search className="w-4 h-4 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, Student ID, email, phone, NIC..." className="flex-1 px-2 py-1.5 border border-slate-200 rounded-lg" />
              <button type="submit" className="px-3 py-1.5 bg-slate-900 text-white rounded-lg">Search</button>
            </form>
            <input
              value={promoCode}
              onChange={(e) => { setPromoCode(e.target.value.toUpperCase()); setPage(1); }}
              placeholder="Promo code"
              className="w-32 px-2 py-1.5 border border-slate-200 rounded-lg font-mono"
            />
            <select value={hasPromo} onChange={(e) => { setHasPromo(e.target.value); setPage(1); }} disabled={Boolean(promoCode)} className="px-2 py-1.5 border border-slate-200 rounded-lg">
              <option value="">Any promo</option>
              <option value="yes">Used a promo code</option>
              <option value="no">No promo code</option>
            </select>
            {!operatorMode && (
              <select value={teacherId} onChange={(e) => { setTeacherId(e.target.value); setPage(1); }} className="px-2 py-1.5 border border-slate-200 rounded-lg">
                <option value="">All teachers</option>
                {teacherOptions.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            )}
            <select value={studentMode} onChange={(e) => { setStudentMode(e.target.value); setPage(1); }} className="px-2 py-1.5 border border-slate-200 rounded-lg">
              <option value="">All modes</option>
              <option value="online">Online</option>
              <option value="physical">Physical</option>
            </select>
            {(query || promoCode || hasPromo || teacherId || studentMode) && (
              <button type="button" onClick={() => { setSearch(''); setQuery(''); setPromoCode(''); setHasPromo(''); setTeacherId(''); setStudentMode(''); setPage(1); }} className="text-blue-600 font-semibold">Clear</button>
            )}
          </div>

          {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3">{error}</div>}

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 text-[0.75rem] uppercase tracking-wide font-semibold">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Student</th>
                  <th className="px-4 py-3 whitespace-nowrap">Student ID</th>
                  <th className="px-4 py-3 whitespace-nowrap">Contact</th>
                  <th className="px-4 py-3 whitespace-nowrap">Promo</th>
                  <th className="px-4 py-3 whitespace-nowrap">Courses / Teacher</th>
                  <th className="px-4 py-3 whitespace-nowrap">Payment</th>
                  <th className="px-4 py-3 whitespace-nowrap">Registered</th>
                  <th className="px-4 py-3 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/70 align-middle">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{s.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${
                            s.studentMode === 'physical'
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-sky-50 text-sky-700 border border-sky-200'
                          }`}
                        >
                          {s.studentMode === 'physical' ? 'Physical' : 'Online'}
                        </span>
                      </div>
                      <div className="text-[0.75rem] text-slate-500 font-normal">{[s.grade, s.school, s.district].filter(Boolean).join(' · ')}</div>
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap text-slate-700">{s.studentId}</td>
                    <td className="px-4 py-3">
                      <div className="text-slate-700">{s.mobile || '-'}</div>
                      <div className="text-[0.75rem] text-slate-500">{s.email}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {s.promoCode ? <button type="button" onClick={() => setPromoCode(s.promoCode)} className="font-mono text-blue-700 font-semibold">{s.promoCode}</button> : <span className="text-slate-400">-</span>}
                    </td>
                    <td className="px-4 py-3">
                      {s.courses.length ? s.courses.map((c) => (
                        <div key={c.enrollmentId}>{c.title} <span className="text-slate-500">· {c.teacher}</span> <span className="text-slate-400">({c.status})</span></div>
                      )) : <span className="text-slate-400">{s.teacherName || '-'}</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {s.studentMode === 'physical' ? (
                        <span
                          title="Physical student — financials are NOT managed in this system"
                          className="px-2 py-0.5 rounded-full text-[0.75rem] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200"
                        >
                          Offline (Physical)
                        </span>
                      ) : (
                        <>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                            s.paymentStatus === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : s.paymentStatus === 'Overdue'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {s.paymentStatus || 'Pending'}
                        </span>
                        {s.registrationFeeWaived && <div className="text-[0.6875rem] text-emerald-600 mt-1">Free registration</div>}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDateTime(s.registrationDate)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {statusBadge(s.registrationStatus)}
                      {s.credentialsSmsSentAt && <div className="text-[0.6875rem] text-emerald-600 mt-1">SMS sent</div>}
                      {s.rejectionReason && <div className="text-[0.6875rem] text-rose-600 mt-1">{s.rejectionReason}</div>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openView(s)}
                          title="View student details"
                          className="px-2 py-1 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5 text-violet-600" /> View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          title="Edit student"
                          className="px-2 py-1 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5 text-indigo-600" /> Edit
                        </button>
                        {s.registrationStatus !== 'Active' && (
                          <button type="button" disabled={busy === s._id} onClick={() => approve(s)} className="px-2 py-1 bg-emerald-600 text-white rounded-lg inline-flex items-center gap-1 disabled:opacity-50">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                          </button>
                        )}
                        {s.registrationStatus === 'Pending' && (
                          <button type="button" disabled={busy === s._id} onClick={() => reject(s)} className="px-2 py-1 bg-rose-600 text-white rounded-lg inline-flex items-center gap-1 disabled:opacity-50">
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        )}
                        {s.registrationStatus === 'Active' && (
                          <button type="button" disabled={busy === s._id} onClick={() => resetAndApprove(s)} title="New password + SMS" className="px-2 py-1 border border-slate-200 rounded-lg inline-flex items-center gap-1 disabled:opacity-50">
                            <KeyRound className="w-3.5 h-3.5" /> New password
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!rows.length && !loading && <tr><td colSpan={9} className="p-6 text-center text-slate-500">No students match these filters.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-slate-500">
            <span>{data.pagination?.total || 0} students</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 border border-slate-200 rounded-lg disabled:opacity-40">Prev</button>
              <span>Page {page} / {Math.max(1, data.pagination?.pages || 1)}</span>
              <button type="button" disabled={page >= (data.pagination?.pages || 1)} onClick={() => setPage(page + 1)} className="px-3 py-1 border border-slate-200 rounded-lg disabled:opacity-40">Next</button>
            </div>
          </div>
        </div>

        {!operatorMode && (
          <div>
            <PromoStatsPanel compact onPick={(code) => { setPromoCode(code); setStatus('all'); setPage(1); }} />
          </div>
        )}
      </div>

      {credentials && <CredentialsModal result={credentials} onClose={() => setCredentials(null)} onSent={load} />}

      {/* View Student Modal */}
      {viewingStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setViewingStudent(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{viewingStudent.name}</h3>
                <p className="text-[0.75rem] text-slate-500 font-mono">{viewingStudent.studentId}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-slate-400">Status</div>
                <div className="mt-0.5">{statusBadge(viewingStudent.registrationStatus)}</div>
              </div>
              <div>
                <div className="text-slate-400">Registered Date</div>
                <div className="font-semibold text-slate-900">{formatDateTime(viewingStudent.registrationDate)}</div>
              </div>
              <div>
                <div className="text-slate-400">Email</div>
                <div className="font-semibold text-slate-900">{viewingStudent.email || '—'}</div>
              </div>
              <div>
                <div className="text-slate-400">Mobile / WhatsApp</div>
                <div className="font-semibold text-slate-900">
                  {viewingStudent.mobile || '—'}
                  {viewingStudent.whatsappNumber && viewingStudent.whatsappNumber !== viewingStudent.mobile
                    ? ` / ${viewingStudent.whatsappNumber}`
                    : ''}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Grade</div>
                <div className="font-semibold text-slate-900">{viewingStudent.grade || '—'}</div>
              </div>
              <div>
                <div className="text-slate-400">School</div>
                <div className="font-semibold text-slate-900">{viewingStudent.school || '—'}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-slate-400">Address</div>
                <div className="font-semibold text-slate-900 break-words">
                  {[viewingStudent.address, viewingStudent.city, viewingStudent.district].filter(Boolean).join(', ') || '—'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Guardian Name</div>
                <div className="font-semibold text-slate-900">{viewingStudent.guardianName || '—'}</div>
              </div>
              <div>
                <div className="text-slate-400">Guardian Contact / Relationship</div>
                <div className="font-semibold text-slate-900">
                  {[viewingStudent.guardianTelephone, viewingStudent.guardianRelationship].filter(Boolean).join(' · ') || '—'}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-slate-400">Courses / Teacher</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {viewingStudent.courses?.length
                    ? viewingStudent.courses.map((c) => `${c.title} (${c.teacher || '—'})`).join(', ')
                    : viewingStudent.teacherName || '—'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Study Mode &amp; Payment Status</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                      viewingStudent.studentMode === 'physical'
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : 'bg-sky-50 text-sky-700 border border-sky-200'
                    }`}
                  >
                    {viewingStudent.studentMode === 'physical' ? 'Physical Student' : 'Online Student'}
                  </span>
                  {viewingStudent.studentMode === 'physical' ? (
                    <span className="text-[0.75rem] font-semibold text-indigo-700">
                      Offline — Financials NOT managed in system
                    </span>
                  ) : (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                        viewingStudent.paymentStatus === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700'
                          : viewingStudent.paymentStatus === 'Overdue'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {viewingStudent.paymentStatus || 'Pending'}
                    </span>
                  )}
                </div>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                <div className="font-bold text-slate-800 mb-2">Payment History</div>
                {loadingPayments ? (
                  <div className="text-slate-400">Loading payment history...</div>
                ) : paymentHistory.length === 0 ? (
                  <div className="text-slate-400 bg-slate-50 rounded-xl p-3 border border-slate-100">
                    No payment slips or records found for this student.
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left text-[0.75rem]">
                      <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                        <tr>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">Type</th>
                          <th className="px-3 py-2">Subject</th>
                          <th className="px-3 py-2">Month</th>
                          <th className="px-3 py-2">Amount</th>
                          <th className="px-3 py-2">Slip</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paymentHistory.map((p) => (
                          <tr key={p._id}>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—'}
                            </td>
                            <td className="px-3 py-2 capitalize">{p.paymentType || 'Monthly'}</td>
                            <td className="px-3 py-2">{p.subjectName || '—'}</td>
                            <td className="px-3 py-2">{p.billingMonth || '—'}</td>
                            <td className="px-3 py-2 font-semibold">Rs. {Number(p.amount || 0).toLocaleString()}</td>
                            <td className="px-3 py-2">
                              {p.slipUrl ? (
                                <SlipLink
                                  staff
                                  paymentId={p._id}
                                  className="inline-flex items-center gap-1 text-violet-700 hover:underline font-semibold"
                                >
                                  View <ExternalLink className="w-3 h-3" />
                                </SlipLink>
                              ) : '—'}
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`px-2 py-0.5 rounded-full font-semibold ${
                                  p.approvalStatus === 'Approved'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : p.approvalStatus === 'Rejected'
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {p.approvalStatus || 'Approved'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const s = viewingStudent;
                  setViewingStudent(null);
                  openEdit(s);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-violet-600 text-white font-semibold hover:bg-violet-700"
              >
                Edit Student
              </button>
              <button
                type="button"
                onClick={() => setViewingStudent(null)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {editingStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setEditingStudent(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Edit Student · {editingStudent.studentId}
              </h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveEdit} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Full Name *</label>
                  <input
                    value={editForm.name}
                    onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Email</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Mobile</label>
                  <input
                    value={editForm.mobile}
                    onChange={(e) => setEditForm((f) => ({ ...f, mobile: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">WhatsApp</label>
                  <input
                    value={editForm.whatsappNumber}
                    onChange={(e) => setEditForm((f) => ({ ...f, whatsappNumber: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Grade</label>
                  <input
                    value={editForm.grade}
                    onChange={(e) => setEditForm((f) => ({ ...f, grade: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">School</label>
                  <input
                    value={editForm.school}
                    onChange={(e) => setEditForm((f) => ({ ...f, school: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">Address</label>
                  <input
                    value={editForm.address}
                    onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">City</label>
                  <input
                    value={editForm.city}
                    onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">District</label>
                  <input
                    value={editForm.district}
                    onChange={(e) => setEditForm((f) => ({ ...f, district: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Guardian Name</label>
                  <input
                    value={editForm.guardianName}
                    onChange={(e) => setEditForm((f) => ({ ...f, guardianName: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Guardian Phone</label>
                  <input
                    value={editForm.guardianTelephone}
                    onChange={(e) => setEditForm((f) => ({ ...f, guardianTelephone: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Relationship</label>
                  <input
                    value={editForm.guardianRelationship}
                    onChange={(e) => setEditForm((f) => ({ ...f, guardianRelationship: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Study Mode</label>
                  <select
                    value={editForm.studentMode || 'online'}
                    onChange={(e) => setEditForm((f) => ({ ...f, studentMode: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white"
                  >
                    <option value="online">Online</option>
                    <option value="physical">Physical (No System Fees)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Payment Status</label>
                  <select
                    value={editForm.paymentStatus || 'Pending'}
                    disabled={editForm.studentMode === 'physical'}
                    onChange={(e) => setEditForm((f) => ({ ...f, paymentStatus: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white disabled:opacity-50"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 font-semibold text-white disabled:opacity-50"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
