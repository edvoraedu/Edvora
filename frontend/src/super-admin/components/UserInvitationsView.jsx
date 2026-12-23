import React, { useState, useEffect, useCallback } from 'react';
import {
  Check,
  X,
  MessageCircle,
  Copy,
  RefreshCw,
  Eye,
  CheckCircle2,
  AlertCircle,
  KeyRound,
} from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';
import { useSettings } from '../../context/SettingsContext';

const ModeBadge = ({ mode }) => (
  <span
    className={`inline-block px-2.5 py-0.5 rounded-full border font-semibold text-[0.75rem] ${
      mode === 'physical' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-sky-50 text-sky-700 border-sky-200'
    }`}
  >
    {mode === 'physical' ? 'Physical' : 'Online'}
  </span>
);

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

export default function UserInvitationsView() {
  const { themeConfig } = useSettings();
  const defaultFee = String(Number(themeConfig?.admissionFee) || 1000);
  const isFree = (student) => themeConfig?.registrationFeeEnabled === false || Boolean(student?.registrationFeeWaived);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewStudent, setViewStudent] = useState(null);
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [admissionFee, setAdmissionFee] = useState(defaultFee);
  const [admissionPaid, setAdmissionPaid] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchInvitations = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/invitations?status=Pending`, { noRedirect: true });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setInvitations(data.data || []);
      } else {
        setErrorMsg(data.message || 'Unable to load pending student registrations.');
      }
    } catch {
      setErrorMsg('Connection error while loading pending student registrations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  const openAcceptModal = (student) => {
    setAcceptTarget(student);
    setGeneratedPassword(generateRandomPassword());
    setAdmissionFee(defaultFee);
    // Nothing to collect here from Physical students (paid at the institute) or during free registration
    setAdmissionPaid(student.studentMode !== 'physical' && !isFree(student));
    setPaymentMethod('Cash');
    setCopied(false);
    setErrorMsg('');
  };

  const buildCredentialsMessage = (student, pwd) => {
    const loginUrl = `${window.location.origin}/student/login`;
    return `Welcome to EDVORA LMS, ${student.name}!\nYour registration has been approved.\n\nStudent ID: ${student.studentId}\nPassword: ${pwd}\nLogin here: ${loginUrl}`;
  };

  const handleCopyCredentials = async () => {
    if (!acceptTarget) return;
    const text = `Student ID: ${acceptTarget.studentId}\nPassword: ${generatedPassword}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback ignore
    }
  };

  const handleConfirmAccept = async (e) => {
    e.preventDefault();
    if (!acceptTarget || !generatedPassword.trim()) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await authenticatedFetch(
        `${API_CONFIG.API_URL}/students/invitations/${acceptTarget._id}/accept`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            password: generatedPassword.trim(),
            admissionFee: Number(admissionFee) || 0,
            admissionPaid,
            paymentMethod,
          }),
          noRedirect: true,
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Failed to accept invitation.');
        return;
      }
      const receiptNote = data.payment?.receiptNumber
        ? ` Admission fee LKR ${Number(admissionFee).toLocaleString()} recorded in Finance (Receipt ${data.payment.receiptNumber}).`
        : '';
      setNotice(
        `${acceptTarget.studentId} (${acceptTarget.name}) accepted and moved to Student Management.${receiptNote}`
      );
      setAcceptTarget(null);
      fetchInvitations();
    } catch {
      setErrorMsg('Network error while accepting invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (student) => {
    if (!window.confirm(`Reject registration for ${student.name} (${student.studentId})?`)) return;
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/invitations/${student._id}/reject`, {
        method: 'POST',
        noRedirect: true,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice(`Rejected ${student.studentId}.`);
        fetchInvitations();
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            User Management › User Invitations
          </h1>
          <p className="text-xs text-slate-500">
            Review student sign-up requests, generate login passwords, record admission fees, and notify via WhatsApp.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchInvitations}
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

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Student ID</th>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Mode</th>
                <th className="p-3.5">Sent</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {invitations.map((s) => {
                const waUrl = formatWhatsAppUrl(s.whatsappNumber || s.mobile);
                return (
                  <tr key={s._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-indigo-700">{s.studentId}</td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">{s.name}</div>
                      <div className="text-[0.75rem] text-slate-500">
                        {s.grade || '—'} · {s.school || '—'}
                      </div>
                    </td>
                    <td className="p-3.5"><ModeBadge mode={s.studentMode} /></td>
                    <td className="p-3.5 text-slate-500">{timeAgo(s.createdAt)}</td>
                    <td className="p-3.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold text-[0.75rem]">
                        Pending
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewStudent(s)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openAcceptModal(s)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(s)}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-md font-semibold inline-flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Reject
                        </button>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-md font-semibold inline-flex items-center gap-1"
                            title="Open WhatsApp"
                          >
                            <MessageCircle className="w-3 h-3" /> WhatsApp
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && invitations.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No pending student sign-up invitations right now.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Student Details Modal */}
      {viewStudent && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{viewStudent.name}</h2>
                <span className="font-mono text-indigo-600 font-semibold">{viewStudent.studentId}</span>
              </div>
              <button type="button" onClick={() => setViewStudent(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><strong>Mode:</strong> <ModeBadge mode={viewStudent.studentMode} /></div>
              <div><strong>Grade:</strong> {viewStudent.grade || '—'}</div>
              <div><strong>Medium:</strong> {viewStudent.medium || '—'}</div>
              <div><strong>School:</strong> {viewStudent.school || '—'}</div>
              <div><strong>Contact:</strong> {viewStudent.mobile || '—'}</div>
              <div><strong>WhatsApp:</strong> {viewStudent.whatsappNumber || '—'}</div>
              <div><strong>Email:</strong> {viewStudent.email || '—'}</div>
              <div><strong>Guardian:</strong> {viewStudent.guardianName || '—'}</div>
              <div><strong>Guardian Phone:</strong> {viewStudent.guardianTelephone || '—'}</div>
            </div>
            <div><strong>Address:</strong> {[viewStudent.address, viewStudent.city, viewStudent.district].filter(Boolean).join(', ') || '—'}</div>
            <div><strong>Subjects:</strong> {viewStudent.subject || '—'}</div>
            <div><strong>Classes requested:</strong> {viewStudent.requestedClasses?.join(', ') || '—'}</div>
          </div>
        </div>
      )}

      {/* Accept & Password Generator Modal */}
      {acceptTarget && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmAccept}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Approve Student &amp; Generate Password
                </h2>
              </div>
              <button type="button" onClick={() => setAcceptTarget(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
              </div>
            )}

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Student:</span>
                <span className="font-bold text-slate-900">{acceptTarget.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Student ID:</span>
                <span className="font-mono font-bold text-indigo-700">{acceptTarget.studentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Study mode:</span>
                <ModeBadge mode={acceptTarget.studentMode} />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Generated Password</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    value={generatedPassword}
                    onChange={(e) => setGeneratedPassword(e.target.value)}
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 font-mono font-bold text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setGeneratedPassword(generateRandomPassword())}
                    className="px-2.5 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg"
                    title="Regenerate Password"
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

            {/* Admission Fee & Finance Record */}
            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-3">
              <div className="font-bold text-emerald-900">Admission Fee &amp; Finance Sync</div>
              {(acceptTarget.studentMode === 'physical' || isFree(acceptTarget)) && (
                <p className="text-slate-600">
                  {acceptTarget.studentMode === 'physical'
                    ? 'Physical student: fees are paid at the institute.'
                    : 'Registration is free for this student.'}
                </p>
              )}
              <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={admissionPaid}
                  onChange={(e) => setAdmissionPaid(e.target.checked)}
                />
                Admission fee received (mark in Finance)
              </label>
              {admissionPaid && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Amount (LKR)</label>
                    <input
                      type="number"
                      min="0"
                      value={admissionFee}
                      onChange={(e) => setAdmissionFee(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Method</label>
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
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              {formatWhatsAppUrl(
                acceptTarget.whatsappNumber || acceptTarget.mobile,
                buildCredentialsMessage(acceptTarget, generatedPassword)
              ) ? (
                <a
                  href={formatWhatsAppUrl(
                    acceptTarget.whatsappNumber || acceptTarget.mobile,
                    buildCredentialsMessage(acceptTarget, generatedPassword)
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-semibold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Send via WhatsApp
                </a>
              ) : (
                <span className="text-[0.75rem] text-slate-400">No WhatsApp number</span>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAcceptTarget(null)}
                  className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Activating...' : 'Confirm & Activate'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
