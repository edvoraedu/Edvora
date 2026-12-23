import React, { useState, useEffect, useCallback } from 'react';
import {
  Eye,
  Check,
  X,
  MessageCircle,
  RefreshCw,
  Copy,
  KeyRound,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const GRADE_OPTIONS = Array.from({ length: 13 }, (_, i) => `Grade ${i + 1}`);

const generateRandomPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const specials = '@#$!';
  let pwd = 'Edv';
  for (let i = 0; i < 5; i += 1) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  pwd += specials.charAt(Math.floor(Math.random() * specials.length));
  return pwd;
};

const timeAgo = (iso) => {
  if (!iso) return 'Just now';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

const formatWhatsAppUrl = (phone, message = '') => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const intl = digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
  const base = `https://wa.me/${intl}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
};

const recordStudentHistory = (entry) => {
  try {
    const raw = localStorage.getItem('edvora_student_history');
    const prev = raw ? JSON.parse(raw) : [];
    localStorage.setItem('edvora_student_history', JSON.stringify([entry, ...prev]));
  } catch {
    // ignore
  }
};

export default function NewApplicationsView() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dateFilter, setDateFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [viewApp, setViewApp] = useState(null);

  // 2-Step Approval Modal State: 'fee' | 'password' | 'done'
  const [approveTarget, setApproveTarget] = useState(null);
  const [approveStep, setApproveStep] = useState('fee');
  const [feePaid, setFeePaid] = useState('yes'); // 'yes' | 'no'
  const [admissionFee, setAdmissionFee] = useState('1000');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receiptNo, setReceiptNo] = useState('');
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/invitations?status=Pending`, { noRedirect: true });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setApplications(data.data || []);
      } else {
        setErrorMsg(data.message || 'Unable to load pending student applications.');
      }
    } catch {
      setErrorMsg('Connection error while loading pending applications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const startApprove = (app) => {
    setApproveTarget(app);
    setApproveStep('fee');
    setFeePaid('yes');
    setAdmissionFee('1000');
    setPaymentMethod('Cash');
    setGeneratedPassword(generateRandomPassword());
    setCopied(false);
    setReceiptNo('');
    setErrorMsg('');
  };

  const handleProceedToPassword = () => {
    if (feePaid !== 'yes') {
      setErrorMsg('Admission fee must be paid before approving this application.');
      return;
    }
    setErrorMsg('');
    setApproveStep('password');
  };

  const buildCredentialsMessage = (student, pwd) => {
    const loginUrl = `${window.location.origin}/student/login`;
    return `Welcome to EDVORA LMS, ${student.name}!\nYour admission application is approved.\n\nStudent ID: ${student.studentId}\nPassword: ${pwd}\nLogin here: ${loginUrl}`;
  };

  const handleCopyCredentials = async () => {
    if (!approveTarget) return;
    const text = `Student ID: ${approveTarget.studentId}\nPassword: ${generatedPassword}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleConfirmApprove = async () => {
    if (!approveTarget || !generatedPassword.trim()) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await authenticatedFetch(
        `${API_CONFIG.API_URL}/students/invitations/${approveTarget._id}/accept`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            password: generatedPassword.trim(),
            admissionFee: Number(admissionFee) || 0,
            admissionPaid: true,
            paymentMethod,
          }),
          noRedirect: true,
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Failed to approve application.');
        return;
      }

      const rcp = data.payment?.receiptNumber || `ADM-${Date.now().toString().slice(-4)}`;
      setReceiptNo(rcp);

      // Save to Student History log
      recordStudentHistory({
        id: `${Date.now()}`,
        studentId: approveTarget.studentId,
        studentName: approveTarget.name,
        grade: approveTarget.grade,
        action: 'Admission Approved',
        admissionFee: Number(admissionFee) || 0,
        paymentMethod,
        receiptNumber: rcp,
        date: new Date().toISOString(),
      });

      setNotice(
        `${approveTarget.studentId} (${approveTarget.name}) approved! Moved to Student Management, saved in Student History & Finance (Receipt ${rcp}).`
      );
      setApproveStep('done');
      fetchApplications();
    } catch {
      setErrorMsg('Network error while approving application.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (app) => {
    if (!window.confirm(`Reject application for ${app.name} (${app.studentId})?`)) return;
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/invitations/${app._id}/reject`, {
        method: 'POST',
        noRedirect: true,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice(`Rejected application ${app.studentId}.`);
        fetchApplications();
      }
    } catch {
      // ignore
    }
  };

  const filtered = applications.filter((a) => {
    if (gradeFilter !== 'All' && a.grade !== gradeFilter) return false;
    if (dateFilter !== 'All' && a.createdAt) {
      const ageDays = (Date.now() - new Date(a.createdAt).getTime()) / (1000 * 60 * 60 * 24);
      if (dateFilter === 'Today' && ageDays > 1) return false;
      if (dateFilter === '7days' && ageDays > 7) return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Admissions &amp; Enrollment › New Applications
          </h1>
          <p className="text-xs text-slate-500">
            External student sign-ups appear here. Verify admission fee, generate password, and send credentials via WhatsApp.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchApplications}
          className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 shadow-sm w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> {notice}
          </span>
          <button type="button" onClick={() => setNotice('')}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-3 text-xs">
        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
        >
          <option value="All">Filter: Date (All)</option>
          <option value="Today">Today</option>
          <option value="7days">Last 7 Days</option>
        </select>
        <select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
        >
          <option value="All">Grade: All</option>
          {GRADE_OPTIONS.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Student ID</th>
                <th className="p-3.5">Applicant</th>
                <th className="p-3.5">Grade</th>
                <th className="p-3.5">Applied</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((a) => {
                const waUrl = formatWhatsAppUrl(a.whatsappNumber || a.mobile);
                return (
                  <tr key={a._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-indigo-700">{a.studentId}</td>
                    <td className="p-3.5 font-bold text-slate-900">{a.name}</td>
                    <td className="p-3.5">{a.grade || '—'}</td>
                    <td className="p-3.5 text-slate-500">{timeAgo(a.createdAt)}</td>
                    <td className="p-3.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold text-[0.75rem]">
                        New
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewApp(a)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> View
                        </button>
                        <button
                          type="button"
                          onClick={() => startApprove(a)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(a)}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-md font-semibold inline-flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Reject
                        </button>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-md"
                            title={`WhatsApp ${a.whatsappNumber || a.mobile}`}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No new student applications pending approval.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Applicant Details Modal */}
      {viewApp && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{viewApp.name}</h2>
                <span className="font-mono text-indigo-600 font-semibold">{viewApp.studentId}</span>
              </div>
              <button type="button" onClick={() => setViewApp(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><strong>Grade:</strong> {viewApp.grade || '—'}</div>
              <div><strong>Medium:</strong> {viewApp.medium || '—'}</div>
              <div><strong>School:</strong> {viewApp.school || '—'}</div>
              <div><strong>Contact:</strong> {viewApp.mobile || '—'}</div>
              <div><strong>WhatsApp:</strong> {viewApp.whatsappNumber || '—'}</div>
              <div><strong>Email:</strong> {viewApp.email || '—'}</div>
              <div><strong>Guardian:</strong> {viewApp.guardianName || '—'}</div>
              <div><strong>Guardian Phone:</strong> {viewApp.guardianTelephone || '—'}</div>
            </div>
            <div><strong>Address:</strong> {[viewApp.address, viewApp.city, viewApp.district].filter(Boolean).join(', ') || '—'}</div>
            <div><strong>Subjects:</strong> {viewApp.subject || '—'}</div>
            <div><strong>Classes requested:</strong> {viewApp.requestedClasses?.join(', ') || '—'}</div>
          </div>
        </div>
      )}

      {/* 2-Step Approval Modal */}
      {approveTarget && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                {approveStep === 'fee' ? (
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                ) : (
                  <KeyRound className="w-4 h-4 text-emerald-600" />
                )}
                <h2 className="text-sm font-bold text-slate-900">
                  {approveStep === 'fee'
                    ? 'Step 1: Admission Fee Verification'
                    : approveStep === 'password'
                    ? 'Step 2: Generate Student Password'
                    : 'Approved! Send Credentials via WhatsApp'}
                </h2>
              </div>
              <button type="button" onClick={() => setApproveTarget(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
              </div>
            )}

            {/* STEP 1: Admission Fee Check */}
            {approveStep === 'fee' && (
              <div className="space-y-4">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <div><strong>Applicant:</strong> {approveTarget.name}</div>
                  <div><strong>Student ID:</strong> <span className="font-mono font-bold text-indigo-700">{approveTarget.studentId}</span></div>
                  <div><strong>Grade:</strong> {approveTarget.grade || '—'}</div>
                </div>

                <div className="space-y-2">
                  <div className="font-bold text-slate-800">Has the student paid the Admission Fee?</div>
                  <div className="flex gap-3">
                    <label className="flex-1 flex items-center gap-2 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                      <input type="radio" name="feePaid" checked={feePaid === 'yes'} onChange={() => { setFeePaid('yes'); setErrorMsg(''); }} />
                      <span className="font-semibold text-emerald-700">Yes — Paid</span>
                    </label>
                    <label className="flex-1 flex items-center gap-2 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                      <input type="radio" name="feePaid" checked={feePaid === 'no'} onChange={() => setFeePaid('no')} />
                      <span className="font-semibold text-rose-700">No — Not Paid</span>
                    </label>
                  </div>
                </div>

                {feePaid === 'yes' && (
                  <div className="grid grid-cols-2 gap-3 p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Admission Fee (LKR)</label>
                      <input
                        type="number"
                        min="0"
                        value={admissionFee}
                        onChange={(e) => setAdmissionFee(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
                      >
                        <option value="Cash">Cash</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Card">Card</option>
                        <option value="Online">Online</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setApproveTarget(null)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={feePaid !== 'yes'}
                    onClick={handleProceedToPassword}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg font-semibold inline-flex items-center gap-1.5"
                  >
                    Approve &amp; Generate Password <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Password Generator & Confirm */}
            {approveStep === 'password' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Student ID:</span>
                    <span className="font-mono font-bold text-indigo-700">{approveTarget.studentId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Admission Fee:</span>
                    <span className="font-bold text-emerald-700">LKR {Number(admissionFee).toLocaleString()} ({paymentMethod})</span>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Random Password</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={generatedPassword}
                        onChange={(e) => setGeneratedPassword(e.target.value)}
                        className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 font-mono font-bold text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setGeneratedPassword(generateRandomPassword())}
                        className="px-2.5 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg"
                        title="Regenerate"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyCredentials}
                        className="px-2.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold inline-flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setApproveStep('fee')} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmApprove}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-semibold"
                  >
                    {submitting ? 'Saving...' : 'Confirm & Activate'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Done — Copy & Send via WhatsApp */}
            {approveStep === 'done' && (
              <div className="space-y-4">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 space-y-1">
                  <div className="font-bold">{approveTarget.name} is now Active!</div>
                  <div>• Saved to Student Management &amp; Student History</div>
                  <div>• Admission Fee recorded in Finance (Receipt: <strong>{receiptNo}</strong>)</div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Student ID:</span>
                    <span className="font-mono font-bold text-indigo-700">{approveTarget.studentId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Password:</span>
                    <span className="font-mono font-bold text-slate-900">{generatedPassword}</span>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleCopyCredentials}
                      className="flex-1 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5 text-indigo-600" /> {copied ? 'Copied!' : 'Copy Credentials'}
                    </button>
                    {formatWhatsAppUrl(
                      approveTarget.whatsappNumber || approveTarget.mobile,
                      buildCredentialsMessage(approveTarget, generatedPassword)
                    ) && (
                      <a
                        href={formatWhatsAppUrl(
                          approveTarget.whatsappNumber || approveTarget.mobile,
                          buildCredentialsMessage(approveTarget, generatedPassword)
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Send via WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button type="button" onClick={() => setApproveTarget(null)} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
