import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  Send,
  Download,
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ShieldCheck,
  Bell,
  CheckCircle2,
  Upload,
  FileText,
  ExternalLink,
  AlertTriangle,
  Clock,
  RefreshCw,
} from 'lucide-react';
import API_CONFIG from '../../../config/api';
import { studentApi } from '../../../utils/videoApi';
import { getImageUrl } from '../../../utils/imageUtils';

const fmtMoney = (n) => `LKR ${Number(n || 0).toLocaleString()}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const STATUS_BADGE = {
  approved: { label: 'Unlocked / Paid', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pending: { label: 'Pending Approval', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  grace_due: { label: 'Due by 10th', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  locked: { label: 'Locked (Unpaid)', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  Approved: { label: 'Approved', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  Pending: { label: 'Pending', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  Rejected: { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export function StudentPaymentsView({ subtab }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Upload modal / active target
  const [uploadTarget, setUploadTarget] = useState(null); // { type: 'Registration Fee' | 'Monthly Fee', subject?, amount }
  const [slipFile, setSlipFile] = useState(null);
  const [amountInput, setAmountInput] = useState('');
  const [referenceInput, setReferenceInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi('/students/payments/my-status');
      setData(res.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load payment status.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const openUploadModal = (target) => {
    setError('');
    setNotice('');
    setSlipFile(null);
    setReferenceInput('');
    setNotesInput('');
    setAmountInput(String(target.amount || ''));
    setUploadTarget(target);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadTarget) return;
    if (!slipFile) {
      setError('Please select a payment slip image or PDF.');
      return;
    }
    const amt = Number(amountInput) || 0;
    if (amt <= 0) {
      setError('Please enter a valid payment amount.');
      return;
    }

    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const fd = new FormData();
      fd.append('slip', slipFile);
      fd.append('paymentType', uploadTarget.type);
      fd.append('amount', String(amt));
      if (uploadTarget.type === 'Monthly Fee' && uploadTarget.subject) {
        fd.append('subjectId', uploadTarget.subject.subjectId || '');
        fd.append('subjectName', uploadTarget.subject.name || '');
        fd.append('billingMonth', data?.billingMonth || '');
      }
      if (referenceInput.trim()) fd.append('reference', referenceInput.trim());
      if (notesInput.trim()) fd.append('notes', notesInput.trim());

      const token = localStorage.getItem('studentToken') || '';
      const res = await fetch(`${API_CONFIG.API_URL}/students/payments/upload-slip`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) {
        throw new Error(json.message || 'Failed to upload payment slip.');
      }

      setUploadTarget(null);
      setNotice(json.message || 'Payment slip uploaded! Waiting for Super Admin approval.');
      await loadStatus();
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const payments = data?.payments || [];
  const subjects = data?.subjects || [];
  const regPaid = Boolean(data?.registrationPaid);
  const regPending = Boolean(data?.registrationPending);
  const latestReg = data?.latestRegistrationPayment || null;
  const regRejected = !regPaid && !regPending && latestReg?.approvalStatus === 'Rejected';

  const isHistoryOnly = subtab === 'history' || subtab === 'receipts';
  const isOutstandingOnly = subtab === 'outstanding';
  const unpaidSubjects = subjects.filter((s) => s.status !== 'approved');

  const renderUploadModal = () => {
    if (!uploadTarget) return null;
    const isReg = uploadTarget.type === 'Registration Fee';
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
        <form
          onSubmit={handleUploadSubmit}
          className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden text-xs"
        >
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Upload Payment Slip
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {isReg
                  ? 'One-Time Registration Fee'
                  : `${uploadTarget.subject?.name} · ${data?.monthName || ''} (${data?.billingMonth || ''})`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUploadTarget(null)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Amount Paid (LKR)
              </label>
              <input
                type="number"
                required
                min="1"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="e.g. 2500"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Bank / Receipt Reference (optional)
              </label>
              <input
                type="text"
                value={referenceInput}
                onChange={(e) => setReferenceInput(e.target.value)}
                placeholder="e.g. BOC-123456"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Payment Slip (Image or PDF, max 10 MB)
              </label>
              <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-300 hover:border-violet-400 bg-slate-50/70 rounded-xl p-4 cursor-pointer transition-colors">
                <Upload className="w-5 h-5 text-violet-600" />
                <span className="font-semibold text-slate-700 text-center">
                  {slipFile ? slipFile.name : 'Click to attach bank slip (JPG / PNG / PDF)'}
                </span>
                <span className="text-[11px] text-slate-400">
                  {slipFile ? `${(slipFile.size / 1024).toFixed(0)} KB` : 'Super Admin will verify and unlock access'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setSlipFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Notes (optional)
              </label>
              <input
                type="text"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Any note for admin"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setUploadTarget(null)}
                className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !slipFile}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {submitting ? 'Uploading…' : 'Submit Slip'}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {renderUploadModal()}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            My Payments
          </h2>
          <p className="text-xs text-slate-500">
            One-time registration fee &amp; monthly subject fees (pay between 1st–10th of each month).
          </p>
        </div>
        <button
          type="button"
          onClick={loadStatus}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button type="button" onClick={() => setError('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Loading payment status…
        </div>
      ) : (
        <>
          {/* 1. One-Time Registration Fee Card */}
          {!isHistoryOnly && (
            <div
              className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
                regPaid
                  ? 'border-emerald-200'
                  : regPending
                  ? 'border-amber-200'
                  : 'border-rose-200'
              }`}
            >
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className={`w-4 h-4 ${regPaid ? 'text-emerald-600' : 'text-violet-600'}`} />
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Step 1 · One-Time Registration Fee
                  </h3>
                </div>
                {regPaid ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Approved · Full LMS Access Active
                  </span>
                ) : regPending ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                    Pending Super Admin Approval
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    Payment Required
                  </span>
                )}
              </div>

              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="text-lg font-black text-slate-900">
                    {fmtMoney(data?.registrationFeeAmount || 1000)}
                  </div>
                  <p className="text-slate-600">
                    {regPaid
                      ? 'Your registration fee is approved. You can access your LMS dashboard and subjects.'
                      : regPending
                      ? 'Your payment slip has been uploaded and is waiting for Super Admin verification.'
                      : 'Upload your one-time registration fee bank slip (image or PDF) to unlock full LMS access.'}
                  </p>
                  {regRejected && latestReg?.rejectionReason && (
                    <div className="mt-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                      Last slip rejected: {latestReg.rejectionReason}
                    </div>
                  )}
                </div>

                {!regPaid && !regPending && (
                  <button
                    type="button"
                    onClick={() =>
                      openUploadModal({
                        type: 'Registration Fee',
                        amount: data?.registrationFeeAmount || 1000,
                      })
                    }
                    className="px-4 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
                  >
                    <Upload className="w-4 h-4" />
                    {regRejected ? 'Re-upload Slip' : 'Upload Registration Slip'}
                  </button>
                )}
                {regPending && latestReg?.slipUrl && (
                  <a
                    href={getImageUrl(latestReg.slipUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-semibold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Uploaded Slip
                  </a>
                )}
              </div>
            </div>
          )}

          {/* 2. Monthly Subject Fees Cycle (1st–10th) */}
          {!isHistoryOnly && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Step 2 · Monthly Subject Fees ({data?.monthName || ''} · {data?.billingMonth || ''})
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Videos unlock for the month once Super Admin approves your slip. Cycle repeats every month.
                  </p>
                </div>
                {data?.isFreeCard ? (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Free Card · Exempt from monthly fees
                  </span>
                ) : data?.inGraceWindow ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                    <Clock className="w-3.5 h-3.5" />
                    Day {data.dayOfMonth} · Payment Window (1st–10th)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    <Lock className="w-3.5 h-3.5" />
                    Day {data?.dayOfMonth} · Past 10th (unpaid videos locked)
                  </span>
                )}
              </div>

              <div className="p-5">
                {!isOutstandingOnly && subjects.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-500 space-y-2">
                    <p>No subjects selected yet.</p>
                    <Link
                      to="/student/learning/subjects"
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-violet-600 text-white rounded-lg font-semibold"
                    >
                      Go to My Subjects
                    </Link>
                  </div>
                ) : (isOutstandingOnly ? unpaidSubjects : subjects).length === 0 ? (
                  <div className="text-center py-6 text-xs text-emerald-700 font-semibold">
                    All subject payments for {data?.monthName} are up to date!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(isOutstandingOnly ? unpaidSubjects : subjects).map((sub) => {
                      const badge = STATUS_BADGE[sub.status] || STATUS_BADGE.locked;
                      const rejected =
                        sub.status !== 'approved' &&
                        sub.status !== 'pending' &&
                        sub.lastPayment?.approvalStatus === 'Rejected';
                      return (
                        <div
                          key={sub.subjectId || sub.name}
                          className={`rounded-xl border p-4 flex flex-col justify-between gap-3 text-xs ${
                            sub.status === 'locked'
                              ? 'border-rose-200 bg-rose-50/20'
                              : sub.status === 'approved'
                              ? 'border-emerald-200 bg-emerald-50/15'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-bold text-slate-900 text-sm leading-tight">
                                {sub.name}
                              </h4>
                              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${badge.cls}`}>
                                {badge.label}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {[sub.grade, sub.stream, sub.teacherName].filter(Boolean).join(' · ') || 'Enrolled Subject'}
                            </div>
                            <div className="text-base font-black text-slate-900 pt-1">
                              {sub.monthlyFee > 0 ? fmtMoney(sub.monthlyFee) : 'Monthly Fee'}
                              <span className="text-[11px] font-medium text-slate-400"> / month</span>
                            </div>
                            {rejected && sub.lastPayment?.rejectionReason && (
                              <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                                Rejected: {sub.lastPayment.rejectionReason}
                              </div>
                            )}
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                            {sub.status === 'approved' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Videos Unlocked
                              </span>
                            ) : sub.status === 'pending' ? (
                              <a
                                href={getImageUrl(sub.lastPayment?.slipUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-amber-800 hover:underline font-semibold text-[11px]"
                              >
                                <ExternalLink className="w-3.5 h-3.5" /> Slip Pending Review
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  openUploadModal({
                                    type: 'Monthly Fee',
                                    subject: sub,
                                    amount: sub.monthlyFee || '',
                                  })
                                }
                                className="w-full px-3 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                {rejected ? 'Re-upload Slip' : 'Upload Slip (Image / PDF)'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. Payment Slip History Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-violet-600" />
                Payment Slip History
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">
                {payments.length} record{payments.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Month</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Slip</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {payments.map((p) => {
                    const st = p.approvalStatus || (p.paymentStatus === 'Paid' ? 'Approved' : 'Pending');
                    const badge = STATUS_BADGE[st] || STATUS_BADGE.Pending;
                    return (
                      <tr key={p._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 whitespace-nowrap">{fmtDate(p.paymentDate || p.createdAt)}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{p.paymentType}</td>
                        <td className="px-4 py-3">{p.subjectName || '—'}</td>
                        <td className="px-4 py-3 font-mono text-[11px]">{p.billingMonth || p.month || '—'}</td>
                        <td className="px-4 py-3 font-bold whitespace-nowrap">{fmtMoney(p.totalAmount)}</td>
                        <td className="px-4 py-3">
                          {p.slipUrl ? (
                            <a
                              href={getImageUrl(p.slipUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-violet-700 hover:underline font-semibold"
                            >
                              <ExternalLink className="w-3 h-3" /> View Slip
                            </a>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full border text-[10.5px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                          {st === 'Rejected' && p.rejectionReason && (
                            <div className="text-[10.5px] text-rose-600 mt-1 max-w-[200px]">
                              {p.rejectionReason}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {payments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        No payment slips uploaded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const ANNOUNCEMENTS_DATA = [
  {
    id: 'ann-1',
    title: 'Term test schedule released',
    author: 'Admin',
    time: '1d ago',
    unread: true,
    content: 'The term test schedule for December 2026 has been published. Please check your exam timetable tab and report any clashes to the office.',
  },
  {
    id: 'ann-2',
    title: 'Class 10-A field trip details',
    author: 'Teacher',
    time: '2d ago',
    unread: false,
    content: 'Class 10-A field trip consent forms and itinerary will be handed out during Science class this Friday.',
  },
  {
    id: 'ann-3',
    title: 'Special science seminar on genetics',
    author: 'Teacher',
    time: '4d ago',
    unread: true,
    content: 'A guest lecture on modern genetics and biotechnology will be conducted this Saturday from 10:00 AM to 12:00 PM via Zoom.',
  },
];

const CONVERSATIONS_DATA = [
  {
    id: 'c-1',
    teacher: 'Mr. Perera',
    subject: 'Maths',
    time: '5m',
    preview: 'Well done',
    messages: [
      { id: 'm-1', sender: 'Mr. Perera', text: 'Good morning Nimal! Did you review the questions from yesterday?', time: '09:00 AM' },
      { id: 'm-2', sender: 'You', text: 'Good morning sir! Yes, I completed exercise 4.2.', time: '09:05 AM' },
      { id: 'm-3', sender: 'Mr. Perera', text: 'Well done on Assignment 1, Nimal! Keep it up.', time: '09:10 AM' },
    ],
  },
  {
    id: 'c-2',
    teacher: 'Ms. Silva',
    subject: 'Science',
    time: '2h',
    preview: 'Check HW',
    messages: [
      { id: 'm-4', sender: 'Ms. Silva', text: 'Hi Nimal, I added some comments on your cell structure diagrams.', time: '07:15 AM' },
      { id: 'm-5', sender: 'Ms. Silva', text: 'Check HW feedback and make the required corrections before next class.', time: '07:20 AM' },
    ],
  },
];

export function StudentNotificationsView({ subtab }) {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [announcements, setAnnouncements] = useState(ANNOUNCEMENTS_DATA);
  const [selectedAnn, setSelectedAnn] = useState(null);
  const [conversations, setConversations] = useState(CONVERSATIONS_DATA);
  const [activeConvId, setActiveConvId] = useState('c-1');
  const [chatInput, setChatInput] = useState('');

  const toggleRead = (id) => {
    setAnnouncements((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: !item.unread } : item))
    );
  };

  // Teacher Messages matching wireframe:
  // ┌─ Teacher Messages ──────────────────────────────────────────────────┐
  // │ ┌─ Conversation list ───────────┐ ┌─ Chat ────────────────────────┐│
  // │ │ Mr. Perera      5m · "Well done"│ │ [message bubbles]           ││
  // │ │ Ms. Silva       2h · "Check HW" │ │ [type reply...] [Send]      ││
  // │ └───────────────────────────────┘ └───────────────────────────────┘│
  // └────────────────────────────────────────────────────────────────────┘
  if (subtab === 'messages') {
    const activeConv = conversations.find((c) => c.id === activeConvId) || conversations[0];

    const handleSend = (e) => {
      e?.preventDefault();
      if (!chatInput.trim()) return;

      const newMsg = {
        id: `m-${Date.now()}`,
        sender: 'You',
        text: chatInput.trim(),
        time: 'Just now',
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? {
                ...c,
                time: 'Just now',
                preview: newMsg.text,
                messages: [...c.messages, newMsg],
              }
            : c
        )
      );
      setChatInput('');
    };

    return (
      <div className="space-y-4 max-w-5xl">
        {/* Outer Card: Teacher Messages */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Teacher Messages
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">Direct Teacher Communication</span>
          </div>

          <div className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Left Column: ┌─ Conversation list ───────────┐ */}
              <div className="md:col-span-5 bg-slate-50/60 rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                <div className="px-4 py-3 border-b border-slate-200/80 bg-slate-100/60 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Conversation list
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {conversations.length} teachers
                  </span>
                </div>

                <div className="divide-y divide-slate-200/60 overflow-y-auto max-h-[420px]">
                  {conversations.map((conv) => {
                    const isSelected = conv.id === activeConv.id;
                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => setActiveConvId(conv.id)}
                        className={`w-full text-left p-3.5 transition-colors cursor-pointer flex flex-col gap-1 ${
                          isSelected
                            ? 'bg-violet-50/90 border-l-4 border-violet-600 pl-3'
                            : 'hover:bg-slate-100/70 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-xs ${isSelected ? 'font-bold text-violet-950' : 'font-semibold text-slate-900'}`}>
                            {conv.teacher}
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium">
                            {conv.time}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-slate-600 truncate">
                          &ldquo;{conv.preview}&rdquo;
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: ┌─ Chat ────────────────────────┐ */}
              <div className="md:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between min-h-[380px] sm:min-h-[420px]">
                {/* Chat Header */}
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">Chat · {activeConv.teacher}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">{activeConv.subject} Department</span>
                </div>

                {/* Message bubbles */}
                <div className="p-4 space-y-3 overflow-y-auto flex-1 max-h-[300px] bg-slate-50/30">
                  {activeConv.messages.map((m) => {
                    const isMe = m.sender === 'You';
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div className="text-[10px] text-slate-400 px-1 mb-0.5 font-medium">
                          {m.sender} · {m.time}
                        </div>
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                            isMe
                              ? 'bg-violet-600 text-white rounded-br-xs'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Footer: [type reply...] [Send] */}
                <form
                  onSubmit={handleSend}
                  className="p-3 border-t border-slate-100 bg-white flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="type reply..."
                    className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 text-slate-800 placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white font-semibold rounded-xl text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const displayedAnnouncements = unreadOnly
    ? announcements.filter((a) => a.unread)
    : announcements;

  // Notifications › Announcements matching wireframe:
  // ┌─ Notifications › Announcements ─────────────────────────────────────┐
  // │ [Unread only]                                                     │
  // │ ┌─────────────────────────────────────────────────────────────────┐│
  // │ │ Term test schedule released          · Admin · 1d ago       ││
  // │ │ Class 10-A field trip details        · Teacher · 2d ago     ││
  // │ └─────────────────────────────────────────────────────────────────┘│
  // └────────────────────────────────────────────────────────────────────┘
  return (
    <div className="space-y-4 max-w-3xl">
      {/* Detail Modal */}
      {selectedAnn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm">{selectedAnn.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAnn(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between text-slate-500 pb-2 border-b border-slate-100">
                <span>Posted by: <strong className="text-slate-800">{selectedAnn.author}</strong></span>
                <span>{selectedAnn.time}</span>
              </div>
              <p className="text-slate-700 leading-relaxed">{selectedAnn.content}</p>
              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    toggleRead(selectedAnn.id);
                    setSelectedAnn((prev) => ({ ...prev, unread: !prev.unread }));
                  }}
                  className="px-3.5 py-1.5 border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 cursor-pointer text-xs"
                >
                  Mark as {selectedAnn.unread ? 'Read' : 'Unread'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAnn(null)}
                  className="px-4 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold cursor-pointer text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Outer Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Notifications › Announcements
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">Notice Board</span>
        </div>

        <div className="p-5 space-y-4">
          {/* [Unread only] */}
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 text-xs select-none">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
                className="w-4 h-4 text-violet-600 rounded focus:ring-violet-500 cursor-pointer"
              />
              <span>Unread only</span>
            </label>
            <span className="text-[11px] text-slate-400">
              Showing {displayedAnnouncements.length} announcement{displayedAnnouncements.length !== 1 ? 's' : ''}
            </span>
          </div>

          {/* Inner Card Container matching wireframe */}
          <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 shadow-xs bg-white">
            {displayedAnnouncements.map((ann) => (
              <div
                key={ann.id}
                onClick={() => setSelectedAnn(ann)}
                className={`px-4 py-3 flex items-center justify-between hover:bg-slate-50/80 transition-colors cursor-pointer text-xs ${
                  ann.unread ? 'bg-violet-50/25' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-3">
                  <span className={`truncate ${ann.unread ? 'font-bold text-slate-900' : 'font-medium text-slate-800'}`}>
                    {ann.title}
                  </span>
                  {ann.unread && (
                    <span className="inline-block w-2 h-2 rounded-full bg-violet-600 flex-shrink-0" title="Unread" />
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-slate-500 flex-shrink-0 text-[11px]">
                  <span>·</span>
                  <span className="font-medium text-slate-700">{ann.author}</span>
                  <span>·</span>
                  <span>{ann.time}</span>
                </div>
              </div>
            ))}

            {displayedAnnouncements.length === 0 && (
              <div className="px-4 py-8 text-center text-slate-400 text-xs">
                No announcements to display.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentHelpView({ subtab }) {
  const [sent, setSent] = useState('');

  if (subtab === 'support') {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3 max-w-xl text-xs">
        <h2 className="text-sm font-bold text-slate-900">Submit Support Request</h2>
        {sent && <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg">{sent}</div>}
        <select className="w-full border border-slate-200 rounded-lg px-2.5 py-2"><option>Academic</option><option>Payment</option><option>Technical</option></select>
        <input type="text" placeholder="Subject" className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
        <textarea rows={3} placeholder="Describe your issue..." className="w-full border border-slate-200 rounded-lg p-3" />
        <button type="button" onClick={() => setSent('Support request #SR-104 submitted!')} className="px-4 py-2 bg-violet-600 text-white rounded-lg font-semibold">Submit Request</button>
      </div>
    );
  }

  if (subtab === 'faqs') {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100 text-xs">
        {[
          '▸ How do I submit an assignment? — Open Assignments › Pending Assignments and click Submit now.',
          '▸ What if I miss a live class? — Watch the recording under Online Learning › Recorded Lessons.',
          '▸ How do I download my receipt? — Go to Payments & Fees › Download Receipts.',
          '▸ How do I reset my password? — Go to My Account › Change Password.',
        ].map((q) => (
          <div key={q} className="p-4 text-slate-700">{q}</div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs max-w-xl">
      <div className="font-bold text-sm text-slate-900">Institute &amp; Teacher Support</div>
      <div>Main office: 011-XXXXXXX</div>
      <div>info@institute.lk</div>
      <div>123 Main Street, Colombo · Mon–Fri 9:00–17:00</div>
    </div>
  );
}

export function StudentAccountView() {
  const cachedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('studentUser') || '{}') || {};
    } catch {
      return {};
    }
  })();

  const [profile, setProfile] = useState(cachedUser);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState('');
  const [settingsMsg, setSettingsMsg] = useState('');

  // Form states (Profile & Personal) — populated from real API
  const [fullName, setFullName] = useState(cachedUser.name || '');
  const [email, setEmail] = useState(cachedUser.email || '');
  const [phone, setPhone] = useState(cachedUser.phone || cachedUser.mobile || '');
  const [dob, setDob] = useState(cachedUser.birthday ? String(cachedUser.birthday).slice(0, 10) : '');
  const [gender, setGender] = useState(cachedUser.gender || 'Other');
  const [address, setAddress] = useState(cachedUser.address || '');

  // Password states
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  // Notification / Settings states
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [smsNotifs, setSmsNotifs] = useState(true);
  const [language, setLanguage] = useState('English');

  const applyUser = useCallback((u) => {
    if (!u) return;
    setProfile(u);
    setFullName(u.name || '');
    setEmail(u.email || '');
    setPhone(u.phone || u.mobile || '');
    setDob(u.birthday ? String(u.birthday).slice(0, 10) : '');
    setGender(u.gender || 'Other');
    setAddress(u.address || '');
    try {
      const existing = JSON.parse(localStorage.getItem('studentUser') || '{}') || {};
      localStorage.setItem('studentUser', JSON.stringify({ ...existing, ...u }));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    studentApi('/students/me')
      .then((res) => {
        if (!active) return;
        const u = res?.data?.user || res?.data || null;
        if (u) applyUser(u);
      })
      .catch((err) => {
        if (!active) return;
        setProfileErr(err.message || 'Could not load profile details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyUser]);

  const handleProfileSave = async (e) => {
    e?.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      const res = await studentApi('/students/me', {
        method: 'PUT',
        body: {
          name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          birthday: dob || undefined,
          gender,
          address: address.trim(),
        },
      });
      const updated = res?.data?.user || res?.data || null;
      if (updated) applyUser(updated);
      setProfileMsg('Personal information updated successfully!');
      setTimeout(() => setProfileMsg(''), 4000);
    } catch (err) {
      setProfileErr(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e?.preventDefault();
    setPasswordMsg('');
    setPasswordErr('');
    if (!currentPw || !newPw || !confirmPw) {
      setPasswordErr('Please fill in all password fields.');
      return;
    }
    if (newPw.length < 6) {
      setPasswordErr('New password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      setPasswordErr('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await studentApi('/students/me', {
        method: 'PUT',
        body: {
          name: fullName.trim() || profile.name,
          email: email.trim() || profile.email,
          phone: phone.trim() || profile.phone || '',
          currentPassword: currentPw,
          newPassword: newPw,
        },
      });
      setPasswordMsg('Password changed successfully!');
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setTimeout(() => setPasswordMsg(''), 4000);
    } catch (err) {
      setPasswordErr(err.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSettingsSave = (e) => {
    e?.preventDefault();
    setSettingsMsg('Preferences saved successfully!');
    setTimeout(() => setSettingsMsg(''), 4000);
  };

  const displayName = fullName || profile.name || 'Student';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'ST';
  const gradeLabel = [profile.grade, profile.stream].filter(Boolean).join(' · ') || 'Not assigned';
  const enrolledLabel = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    : '—';
  const hasGuardian = Boolean(
    profile.guardianName || profile.guardianTelephone || profile.guardianEmail
  );

  return (
    <div className="space-y-6 max-w-5xl">
      {/* 1. Header Profile Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-700 relative">
          <div className="absolute top-3 right-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md text-white rounded-full text-xs font-semibold">
              {profile.status || 'Active'} Student · {new Date().getFullYear()}
            </span>
          </div>
        </div>
        <div className="px-6 pb-6 pt-0 relative flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4 -mt-12 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-24 h-24 rounded-2xl bg-white p-1 shadow-md border border-slate-100 flex-shrink-0 overflow-hidden">
              {profile.profileImage ? (
                <img
                  src={getImageUrl(profile.profileImage)}
                  alt={displayName}
                  className="w-full h-full rounded-xl object-cover"
                />
              ) : (
                <div className="w-full h-full rounded-xl bg-violet-100 flex items-center justify-center text-3xl font-extrabold text-violet-700">
                  {initials}
                </div>
              )}
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900">
                {loading && !displayName ? 'Loading...' : displayName}
              </h2>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-slate-500 font-medium">
                <span className="bg-slate-100 px-2.5 py-0.5 rounded-md text-slate-700 font-semibold">
                  {gradeLabel}
                </span>
                <span>•</span>
                <span>Student ID: <strong className="text-slate-800">{profile.studentId || '—'}</strong></span>
                <span>•</span>
                <span>Enrolled: {enrolledLabel}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold">
              {profile.cardType || 'Full Card'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Personal Info & Parent Details */}
        <div className="lg:col-span-7 space-y-6">
          {/* 2. Personal Information */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-violet-600" />
                <h3 className="font-bold text-slate-900 text-sm">Personal Information</h3>
              </div>
              <span className="text-[11px] text-slate-400">Basic Details</span>
            </div>

            <form onSubmit={handleProfileSave} className="p-5 space-y-4 text-xs">
              {profileMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{profileMsg}</span>
                </div>
              )}
              {profileErr && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold">
                  {profileErr}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Date of Birth</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Grade &amp; Stream</label>
                  <input
                    type="text"
                    value={gradeLabel}
                    readOnly
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed"
                  />
                </div>

                {profile.school && (
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="font-semibold text-slate-700">School</label>
                    <input
                      type="text"
                      value={profile.school}
                      readOnly
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Residential Address</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>

          {/* 3. Parent / Guardian Details */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-violet-600" />
                <h3 className="font-bold text-slate-900 text-sm">Parent / Guardian Details</h3>
              </div>
              <span className="text-[11px] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Official Records
              </span>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl px-3.5 py-2.5 text-amber-900 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 shrink-0 text-amber-700" />
                <span>Editing restricted — please contact the institute registrar to update guardian records.</span>
              </div>

              {hasGuardian ? (
                <div className="p-4 bg-slate-50/60 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400">
                    Primary Guardian {profile.guardianRelationship ? `(${profile.guardianRelationship})` : ''}
                  </div>
                  <div className="text-sm font-bold text-slate-900">{profile.guardianName || '—'}</div>
                  {profile.guardianTelephone && <div className="text-slate-600">{profile.guardianTelephone}</div>}
                  {profile.guardianEmail && <div className="text-slate-600">{profile.guardianEmail}</div>}
                  {profile.guardianAddress && <div className="text-slate-500 text-[11px]">{profile.guardianAddress}</div>}
                </div>
              ) : (
                <div className="p-4 bg-slate-50/60 rounded-xl border border-slate-200 text-slate-500">
                  No parent/guardian details were provided during registration. Contact the institute admin to add them.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Security, Password & Preferences */}
        <div className="lg:col-span-5 space-y-6">
          {/* 4. Security & Change Password */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-violet-600" />
                <h3 className="font-bold text-slate-900 text-sm">Change Password</h3>
              </div>
              <span className="text-[11px] text-slate-400">Security</span>
            </div>

            <form onSubmit={handlePasswordUpdate} className="p-5 space-y-3.5 text-xs">
              {passwordMsg && (
                <div className="p-3 rounded-xl font-semibold flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{passwordMsg}</span>
                </div>
              )}
              {passwordErr && (
                <div className="p-3 rounded-xl font-semibold bg-rose-50 border border-rose-200 text-rose-700">
                  {passwordErr}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Current Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">New Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Confirm New Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>

          {/* 5. Account Settings & Preferences */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-violet-600" />
                <h3 className="font-bold text-slate-900 text-sm">Account Settings</h3>
              </div>
              <span className="text-[11px] text-slate-400">Preferences</span>
            </div>

            <form onSubmit={handleSettingsSave} className="p-5 space-y-4 text-xs">
              {settingsMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{settingsMsg}</span>
                </div>
              )}

              <div className="space-y-3">
                <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer">
                  <div>
                    <div className="font-bold text-slate-800">Email Notifications</div>
                    <div className="text-[11px] text-slate-500">Get exam dates &amp; fee reminders</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailNotifs}
                    onChange={(e) => setEmailNotifs(e.target.checked)}
                    className="w-4 h-4 text-violet-600 rounded focus:ring-violet-500 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer">
                  <div>
                    <div className="font-bold text-slate-800">SMS Alerts</div>
                    <div className="text-[11px] text-slate-500">Critical announcements to your phone</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={smsNotifs}
                    onChange={(e) => setSmsNotifs(e.target.checked)}
                    className="w-4 h-4 text-violet-600 rounded focus:ring-violet-500 cursor-pointer"
                  />
                </label>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <label className="font-semibold text-slate-700">Portal Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                >
                  <option value="English">English</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <button
                  type="submit"
                  className="w-full py-2 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  Save Preferences
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
