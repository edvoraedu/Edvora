import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw, Search, CheckCircle2, XCircle, MessageSquare, Copy, KeyRound, Tag } from 'lucide-react';
import { staffApi, formatDateTime } from '../../utils/videoApi';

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
  return <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${map[s] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>{label}</span>;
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

export function PromoStatsPanel({ onPick, compact = false }) {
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
        <div className="bg-blue-50 rounded-lg p-2"><div className="text-[11px] text-blue-700">With promo code</div><div className="text-lg font-bold text-blue-900">{stats.summary.withPromo}</div></div>
        <div className="bg-slate-50 rounded-lg p-2"><div className="text-[11px] text-slate-600">Without</div><div className="text-lg font-bold">{stats.summary.withoutPromo}</div></div>
        <div className="bg-violet-50 rounded-lg p-2"><div className="text-[11px] text-violet-700">Codes used</div><div className="text-lg font-bold text-violet-900">{stats.summary.codes}</div></div>
      </div>
      {stats.data.length ? (
        <table className="w-full text-left text-xs">
          <thead className="text-slate-500"><tr><th className="py-1">Code</th><th>Total</th><th>Approved</th><th>Pending</th>{!compact && <th>Rejected</th>}{!compact && <th>Last used</th>}</tr></thead>
          <tbody>
            {stats.data.map((r) => (
              <tr key={r.code} className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer" onClick={() => onPick?.(r.code)}>
                <td className="py-1.5 font-mono font-semibold text-blue-700">{r.code}</td>
                <td className="font-bold">{r.total}</td><td>{r.active}</td><td>{r.pending}</td>
                {!compact && <td>{r.inactive}</td>}
                {!compact && <td>{formatDateTime(r.lastUsedAt)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="text-slate-500 text-xs">No student has used a promo code yet.</p>}
    </div>
  );
}

export default function RegisteredStudentsView() {
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState(params.get('status') || 'Pending');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [promoCode, setPromoCode] = useState(params.get('promo') || '');
  const [hasPromo, setHasPromo] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [teachers, setTeachers] = useState([]);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ data: [], pagination: { total: 0, pages: 1 }, statusCounts: {} });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [credentials, setCredentials] = useState(null);

  useEffect(() => {
    staffApi('/super-admin/teachers/insights').then((r) => setTeachers(r.data || [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams({ status, page: String(page), limit: '25' });
    if (query) qs.set('search', query);
    if (promoCode) qs.set('promoCode', promoCode);
    else if (hasPromo) qs.set('hasPromo', hasPromo);
    if (teacherId) qs.set('teacherId', teacherId);
    try {
      setData(await staffApi(`/super-admin/registrations?${qs}`));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [status, page, query, promoCode, hasPromo, teacherId]);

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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 space-y-3">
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
            <form onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); setPage(1); }} className="flex items-center gap-1 flex-1 min-w-[220px]">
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
            <select value={teacherId} onChange={(e) => { setTeacherId(e.target.value); setPage(1); }} className="px-2 py-1.5 border border-slate-200 rounded-lg">
              <option value="">All teachers</option>
              {teacherOptions.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {(query || promoCode || hasPromo || teacherId) && (
              <button type="button" onClick={() => { setSearch(''); setQuery(''); setPromoCode(''); setHasPromo(''); setTeacherId(''); setPage(1); }} className="text-blue-600 font-semibold">Clear</button>
            )}
          </div>

          {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3">{error}</div>}

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="p-2">Student</th><th>Student ID</th><th>Contact</th><th>Promo</th><th>Courses / Teacher</th><th>Registered</th><th>Status</th><th className="text-right p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s._id} className="border-t border-slate-100 align-top">
                    <td className="p-2 font-semibold text-slate-900">{s.name}<div className="text-slate-500 font-normal">{[s.grade, s.school, s.district].filter(Boolean).join(' · ')}</div></td>
                    <td className="font-mono">{s.studentId}</td>
                    <td>{s.mobile || '-'}<div className="text-slate-500">{s.email}</div></td>
                    <td>{s.promoCode ? <button type="button" onClick={() => setPromoCode(s.promoCode)} className="font-mono text-blue-700 font-semibold">{s.promoCode}</button> : <span className="text-slate-400">-</span>}</td>
                    <td>
                      {s.courses.length ? s.courses.map((c) => (
                        <div key={c.enrollmentId}>{c.title} <span className="text-slate-500">· {c.teacher}</span> <span className="text-slate-400">({c.status})</span></div>
                      )) : <span className="text-slate-400">{s.teacherName || '-'}</span>}
                    </td>
                    <td className="whitespace-nowrap">{formatDateTime(s.registrationDate)}</td>
                    <td>
                      {statusBadge(s.registrationStatus)}
                      {s.credentialsSmsSentAt && <div className="text-[10px] text-emerald-600 mt-1">SMS sent</div>}
                      {s.rejectionReason && <div className="text-[10px] text-rose-600 mt-1">{s.rejectionReason}</div>}
                    </td>
                    <td className="p-2">
                      <div className="flex justify-end gap-1.5">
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
                {!rows.length && !loading && <tr><td colSpan={8} className="p-6 text-center text-slate-500">No students match these filters.</td></tr>}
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

        <div>
          <PromoStatsPanel compact onPick={(code) => { setPromoCode(code); setStatus('all'); setPage(1); }} />
        </div>
      </div>

      {credentials && <CredentialsModal result={credentials} onClose={() => setCredentials(null)} onSent={load} />}
    </div>
  );
}
