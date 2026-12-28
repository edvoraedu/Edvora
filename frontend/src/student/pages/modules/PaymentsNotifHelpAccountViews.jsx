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
  CreditCard,
  BookOpen,
} from 'lucide-react';
import API_CONFIG from '../../../config/api';
import { studentApi } from '../../../utils/videoApi';
import SafeImage from '../../../components/SafeImage';
import SlipLink from '../../../components/SlipLink';
import { useLanguage } from '../../../context/LanguageContext';
import VirtualStudentIdCard from '../../VirtualStudentIdCard';
import ProfilePhotoButton from '../../ProfilePhotoButton';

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
  const { lang } = useLanguage();
  const si = lang === 'si';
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
  const [activePayTab, setActivePayTab] = useState(
    subtab === 'history' || subtab === 'receipts' ? 'history' : 'monthly'
  );
  const [feeFilter, setFeeFilter] = useState(subtab === 'outstanding' ? 'unpaid' : 'all');
  const [historyFilter, setHistoryFilter] = useState('All');

  useEffect(() => {
    if (subtab === 'history' || subtab === 'receipts') setActivePayTab('history');
    else setActivePayTab('monthly');
    if (subtab === 'outstanding') setFeeFilter('unpaid');
  }, [subtab]);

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

  const unpaidSubjects = subjects.filter((s) => s.status !== 'approved');
  const paidSubjectsCount = subjects.length - unpaidSubjects.length;
  const totalApprovedPaid = payments
    .filter((p) => (p.approvalStatus || (p.paymentStatus === 'Paid' ? 'Approved' : 'Pending')) === 'Approved')
    .reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);

  const visibleSubjects = feeFilter === 'unpaid' ? unpaidSubjects : subjects;
  const visiblePayments = historyFilter === 'All'
    ? payments
    : payments.filter((p) => {
        const st = p.approvalStatus || (p.paymentStatus === 'Paid' ? 'Approved' : 'Pending');
        return st === historyFilter;
      });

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
                {si ? 'ගෙවීම් රිසිට්පත (Slip) උඩුගත කරන්න' : 'Upload Payment Slip'}
              </h3>
              <p className="text-[0.75rem] text-slate-500 mt-0.5">
                {isReg
                  ? (si ? 'එක් වරක් පමණක් ගෙවන ලියාපදිංචි ගාස්තුව' : 'One-Time Registration Fee')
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
                {si ? 'ගෙවූ මුදල (LKR)' : 'Amount Paid (LKR)'}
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
                {si ? 'බැංකු / රිසිට් අංකය (විකල්ප)' : 'Bank / Receipt Reference (optional)'}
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
                {si ? 'ගෙවීම් රිසිට්පත (Image හෝ PDF, උපරිම 10 MB)' : 'Payment Slip (Image or PDF, max 10 MB)'}
              </label>
              <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-300 hover:border-violet-400 bg-slate-50/70 rounded-xl p-4 cursor-pointer transition-colors">
                <Upload className="w-5 h-5 text-violet-600" />
                <span className="font-semibold text-slate-700 text-center">
                  {slipFile ? slipFile.name : 'Click to attach bank slip (JPG / PNG / PDF)'}
                </span>
                <span className="text-[0.75rem] text-slate-400">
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
                {si ? 'අවලංගු කරන්න' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting || !slipFile}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {submitting ? (si ? 'උඩුගත වෙමින්…' : 'Uploading…') : (si ? 'රිසිට්පත යවන්න' : 'Submit Slip')}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  };

  if (!loading && (data?.studentMode === 'physical' || data?.financialsManagedOffline)) {
    return (
      <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
            {si ? 'Physical ශිෂ්‍යයෙක්' : 'Physical Student'}
          </span>
          <h2 className="text-base font-bold text-slate-900">
            {si ? 'පන්ති ගාස්තු ආයතනයේදී කළමනාකරණය කෙරේ' : 'Fees Managed Offline at the Institute'}
          </h2>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          {si
            ? 'ඔබ Physical ශිෂ්‍යයෙකු ලෙස ලියාපදිංචි වී ඇති බැවින් ඔබගේ admission සහ පන්ති ගාස්තු මෙම online system එක හරහා handle නොවේ. ඔබගේ physical පන්ති ගාස්තු ආයතනයේදී ගෙවීමෙන් පසු Admin හෝ Teacher විසින් ඔබේ courses වලට access ලබා දෙනු ඇත.'
            : 'You are registered as a Physical student, so your admission and class fees are NOT managed through this online portal. Once your offline enrollment is verified by Admin or your Teacher, you will automatically have access to your courses.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {renderUploadModal()}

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
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-violet-600" />
          {si ? 'ඔබගේ ගෙවීම් විස්තර පූරණය වෙමින්…' : 'Loading your payment summary…'}
        </div>
      ) : (
        <>
          {/* Royal Summary Hero Banner */}
          <div className="rounded-2xl p-5 sm:p-6 text-white bg-gradient-to-r from-[#241044] via-[#4C1D95] to-[#6D28D9] shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur text-[0.75rem] font-bold">
                  {si ? 'බිල්පත් කාලය' : 'Billing Cycle'} · {data?.monthName || (si ? 'වත්මන් මාසය' : 'Current Month')} ({data?.billingMonth || ''})
                </span>
                {data?.isFreeCard ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/25 border border-emerald-300/40 text-emerald-100 text-[0.75rem] font-bold">
                    {si ? 'නොමිලේ කාඩ්පත සක්‍රීයයි' : 'Free Card Active'}
                  </span>
                ) : data?.inGraceWindow ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-400/25 border border-sky-300/40 text-sky-100 text-[0.75rem] font-bold">
                    <Clock className="w-3 h-3" /> {si ? `දිනය ${data.dayOfMonth} · විවෘත කාලය (1–10)` : `Day ${data.dayOfMonth} · Open Window (1st–10th)`}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/35 border border-rose-300/40 text-rose-100 text-[0.75rem] font-bold">
                    <Lock className="w-3 h-3" /> {si ? `දිනය ${data?.dayOfMonth} · 10න් පසු (නොගෙවූ විෂයයන් අගුළු දමා ඇත)` : `Day ${data?.dayOfMonth} · Past 10th (Unpaid Locked)`}
                  </span>
                )}
              </div>
              <p className="text-xs text-purple-100/90 max-w-lg leading-relaxed">
                {si
                  ? 'සෑම මසකම 1–10 අතර මාසික විෂය ගාස්තු ගෙවන්න. බැංකු රිසිට්පත upload කර Super Admin අනුමත කළ වහාම වීඩියෝ විවෘත වේ.'
                  : 'Pay monthly subject fees between the 1st–10th of each month. Upload your bank slip and videos unlock as soon as Super Admin approves it.'}
              </p>
            </div>

            <div className="flex flex-wrap items-stretch gap-2.5">
              <div className="px-4 py-2.5 rounded-xl bg-white/12 backdrop-blur border border-white/15 min-w-[6.875rem]">
                <div className="text-[0.6875rem] uppercase tracking-wider text-purple-200 font-semibold">Registration</div>
                <div className="mt-0.5 text-sm font-black flex items-center gap-1">
                  {regPaid ? (
                    <span className="text-emerald-300 inline-flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> {data?.registrationFree ? 'Free' : 'Paid'}</span>
                  ) : regPending ? (
                    <span className="text-amber-300">Pending</span>
                  ) : (
                    <span className="text-rose-300">Unpaid</span>
                  )}
                </div>
              </div>
              <div className="px-4 py-2.5 rounded-xl bg-white/12 backdrop-blur border border-white/15 min-w-[6.875rem]">
                <div className="text-[0.6875rem] uppercase tracking-wider text-purple-200 font-semibold">Subjects Paid</div>
                <div className="mt-0.5 text-sm font-black text-white">
                  {paidSubjectsCount} / {subjects.length}
                </div>
              </div>
              <div className="px-4 py-2.5 rounded-xl bg-white/12 backdrop-blur border border-white/15 min-w-[7.8125rem]">
                <div className="text-[0.6875rem] uppercase tracking-wider text-purple-200 font-semibold">Total Paid</div>
                <div className="mt-0.5 text-sm font-black text-white">{fmtMoney(totalApprovedPaid)}</div>
              </div>
              <button
                type="button"
                onClick={loadStatus}
                disabled={loading}
                title="Refresh payment status"
                className="px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 text-white inline-flex items-center justify-center cursor-pointer transition"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Action Alert: Only expanded when One-Time Registration Fee is NOT yet approved */}
          {!regPaid && (
            <div
              className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs shadow-xs ${
                regPending
                  ? 'bg-amber-50/70 border-amber-200'
                  : 'bg-rose-50/70 border-rose-200'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  regPending ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
                }`}>
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      One-Time Registration Fee · {fmtMoney(data?.registrationFeeAmount || 1000)}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-bold border ${
                      regPending ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-rose-100 text-rose-700 border-rose-300'
                    }`}>
                      {regPending ? 'Pending Verification' : 'Action Required'}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    {regPending
                      ? 'Your registration slip has been submitted and is awaiting Super Admin verification.'
                      : 'Upload your one-time registration fee bank slip (JPG, PNG, or PDF) to unlock full LMS access.'}
                  </p>
                  {regRejected && latestReg?.rejectionReason && (
                    <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 font-semibold">
                      Last slip rejected: {latestReg.rejectionReason}
                    </div>
                  )}
                </div>
              </div>

              {!regPending ? (
                <button
                  type="button"
                  onClick={() =>
                    openUploadModal({
                      type: 'Registration Fee',
                      amount: data?.registrationFeeAmount || 1000,
                    })
                  }
                  className="px-4 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
                >
                  <Upload className="w-4 h-4" />
                  {regRejected ? 'Re-upload Slip' : 'Upload Registration Slip'}
                </button>
              ) : (
                latestReg?.slipUrl && (
                  <SlipLink
                    paymentId={latestReg._id}
                    className="px-3.5 py-2 bg-white hover:bg-amber-50 text-amber-800 border border-amber-300 rounded-xl font-semibold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Uploaded Slip
                  </SlipLink>
                )
              )}
            </div>
          )}

          {/* Clean 2-Tab Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActivePayTab('monthly')}
                className={`px-4 py-2 rounded-xl font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                  activePayTab === 'monthly'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>Monthly Subject Fees</span>
                {unpaidSubjects.length > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[0.6875rem] font-bold ${
                    activePayTab === 'monthly' ? 'bg-rose-500 text-white' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {unpaidSubjects.length} due
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActivePayTab('history')}
                className={`px-4 py-2 rounded-xl font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                  activePayTab === 'history'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Payment History</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[0.6875rem] font-bold ${
                  activePayTab === 'history' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {payments.length}
                </span>
              </button>
            </div>

            {activePayTab === 'monthly' && subjects.length > 0 && (
              <div className="inline-flex bg-slate-100 p-1 rounded-xl text-[0.75rem] font-semibold">
                <button
                  type="button"
                  onClick={() => setFeeFilter('all')}
                  className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                    feeFilter === 'all' ? 'bg-white text-violet-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({subjects.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFeeFilter('unpaid')}
                  className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                    feeFilter === 'unpaid' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Unpaid ({unpaidSubjects.length})
                </button>
              </div>
            )}

            {activePayTab === 'history' && payments.length > 0 && (
              <div className="inline-flex bg-slate-100 p-1 rounded-xl text-[0.75rem] font-semibold">
                {['All', 'Approved', 'Pending', 'Rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setHistoryFilter(st)}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                      historyFilter === st ? 'bg-white text-violet-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* TAB 1: Monthly Subject Fees Grid */}
          {activePayTab === 'monthly' && (
            <div>
              {subjects.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500 space-y-3">
                  <BookOpen className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="font-semibold text-slate-700">No subjects enrolled yet.</p>
                  <Link
                    to="/student/learning/subjects"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-semibold"
                  >
                    Go to My Subjects
                  </Link>
                </div>
              ) : visibleSubjects.length === 0 ? (
                <div className="bg-white rounded-2xl border border-emerald-200 p-10 text-center text-xs space-y-2">
                  <CheckCircle2 className="w-9 h-9 mx-auto text-emerald-500" />
                  <p className="text-sm font-bold text-emerald-800">All payments for {data?.monthName} are settled!</p>
                  <p className="text-slate-500">All your enrolled subject videos are unlocked for this billing cycle.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {visibleSubjects.map((sub) => {
                    const badge = STATUS_BADGE[sub.status] || STATUS_BADGE.locked;
                    const rejected =
                      sub.status !== 'approved' &&
                      sub.status !== 'pending' &&
                      sub.lastPayment?.approvalStatus === 'Rejected';
                    const accentBar =
                      sub.status === 'approved'
                        ? 'bg-emerald-500'
                        : sub.status === 'pending'
                        ? 'bg-amber-400'
                        : sub.status === 'grace_due'
                        ? 'bg-sky-500'
                        : 'bg-rose-500';
                    const iconStyle =
                      sub.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-600'
                        : sub.status === 'pending'
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-violet-50 text-violet-600';

                    return (
                      <div
                        key={sub.subjectId || sub.name}
                        className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition overflow-hidden flex flex-col text-xs"
                      >
                        <div className={`h-1.5 w-full ${accentBar}`} />

                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconStyle}`}>
                                  <BookOpen className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-extrabold text-slate-900 text-sm truncate">
                                    {sub.name}
                                  </h4>
                                  <p className="text-[0.75rem] text-slate-500 truncate mt-0.5">
                                    {sub.grade || 'Enrolled Subject'}
                                  </p>
                                </div>
                              </div>
                              <span className={`px-2.5 py-0.5 rounded-full border text-[0.75rem] font-bold shrink-0 ${badge.cls}`}>
                                {badge.label}
                              </span>
                            </div>

                            {sub.teacherName && (
                              <div className="flex items-center gap-1.5 text-[0.75rem] text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5">
                                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate">{sub.teacherName}</span>
                              </div>
                            )}

                            <div className="pt-1">
                              {sub.monthlyFee > 0 ? (
                                <div className="flex items-baseline gap-1">
                                  <span className="text-xl font-black text-slate-900">{fmtMoney(sub.monthlyFee)}</span>
                                  <span className="text-[0.75rem] text-slate-400 font-medium">/ month</span>
                                </div>
                              ) : (
                                <div className="text-xs font-semibold text-slate-500">
                                  Monthly Tuition · {data?.monthName}
                                </div>
                              )}
                              {(sub.classes || []).map((c, i) => (
                                <div key={i} className="mt-1 flex justify-between gap-2 text-[0.75rem] text-slate-600">
                                  <span className="min-w-0 break-words">{c.title}</span>
                                  {c.fee > 0 && <span className="font-semibold shrink-0">{fmtMoney(c.fee)}</span>}
                                </div>
                              ))}
                            </div>

                            {rejected && sub.lastPayment?.rejectionReason && (
                              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[0.75rem] font-medium">
                                Rejected: {sub.lastPayment.rejectionReason}
                              </div>
                            )}
                          </div>

                          <div className="pt-3 border-t border-slate-100">
                            {sub.status === 'approved' ? (
                              <div className="w-full py-2 px-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 font-bold inline-flex items-center justify-center gap-1.5 text-[0.8125rem]">
                                <CheckCircle2 className="w-4 h-4" />
                                Videos Unlocked for {data?.monthName}
                              </div>
                            ) : sub.status === 'pending' ? (
                              <SlipLink
                                paymentId={sub.lastPayment?._id}
                                className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold inline-flex items-center justify-center gap-1.5 text-[0.8125rem] transition"
                              >
                                <Clock className="w-3.5 h-3.5" />
                                Slip Submitted · View Slip
                                <ExternalLink className="w-3 h-3" />
                              </SlipLink>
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
                                className="w-full py-2.5 px-3 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white rounded-xl font-bold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                {rejected ? 'Re-upload Bank Slip' : 'Upload Bank Slip'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Payment Slip History Table */}
          {activePayTab === 'history' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[0.75rem] tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Type</th>
                      <th className="px-5 py-3.5">Subject</th>
                      <th className="px-5 py-3.5">Month</th>
                      <th className="px-5 py-3.5">Amount</th>
                      <th className="px-5 py-3.5">Slip</th>
                      <th className="px-5 py-3.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {visiblePayments.map((p) => {
                      const st = p.approvalStatus || (p.paymentStatus === 'Paid' ? 'Approved' : 'Pending');
                      const badge = STATUS_BADGE[st] || STATUS_BADGE.Pending;
                      return (
                        <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">{fmtDate(p.paymentDate || p.createdAt)}</td>
                          <td className="px-5 py-3.5 font-bold text-slate-900">{p.paymentType}</td>
                          <td className="px-5 py-3.5">{p.subjectName || '—'}</td>
                          <td className="px-5 py-3.5 font-mono text-[0.75rem] text-slate-600">{p.billingMonth || p.month || '—'}</td>
                          <td className="px-5 py-3.5 font-extrabold text-slate-900 whitespace-nowrap">{fmtMoney(p.totalAmount)}</td>
                          <td className="px-5 py-3.5">
                            {p.slipUrl ? (
                              <SlipLink
                                paymentId={p._id}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 font-semibold transition"
                              >
                                <ExternalLink className="w-3 h-3" /> View
                              </SlipLink>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <span className={`px-2.5 py-0.5 rounded-full border text-[0.75rem] font-bold ${badge.cls}`}>
                              {badge.label}
                            </span>
                            {st === 'Rejected' && p.rejectionReason && (
                              <div className="text-[0.75rem] text-rose-600 mt-1">
                                {p.rejectionReason}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {visiblePayments.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                          <FileText className="w-7 h-7 mx-auto mb-2 text-slate-300" />
                          <p className="font-semibold text-slate-600">No payment records found</p>
                          <p className="text-[0.75rem]">Uploaded payment slips and receipts will appear here.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function StudentNotificationsView({ subtab }) {
  const [activeTab, setActiveTab] = useState(subtab === 'messages' ? 'messages' : 'announcements');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const [loadingAnns, setLoadingAnns] = useState(true);
  const [selectedAnn, setSelectedAnn] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState('');
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    setActiveTab(subtab === 'messages' ? 'messages' : 'announcements');
  }, [subtab]);

  const loadNotifications = useCallback(async () => {
    setLoadingAnns(true);
    try {
      const res = await studentApi('/notifications/my');
      const raw = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setAnnouncements(
        raw.map((n) => ({
          id: n._id || n.id,
          title: n.title || n.subject || 'Notification',
          author: n.senderName || n.createdBy?.name || 'Institute',
          time: n.createdAt ? fmtDate(n.createdAt) : '',
          unread: !n.isRead && !n.read,
          content: n.message || n.content || '',
        }))
      );
    } catch {
      setAnnouncements([]);
    } finally {
      setLoadingAnns(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const toggleRead = (id) => {
    setAnnouncements((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: !item.unread } : item))
    );
    studentApi(`/notifications/${id}/read`, { method: 'PUT' }).catch(() => {});
  };

  const unreadCount = announcements.filter((a) => a.unread).length;
  const displayedAnnouncements = unreadOnly
    ? announcements.filter((a) => a.unread)
    : announcements;

  const activeConv = conversations.find((c) => c.id === activeConvId) || conversations[0] || null;

  const handleSend = (e) => {
    e?.preventDefault();
    if (!chatInput.trim() || !activeConv) return;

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
    <div className="space-y-4 max-w-4xl">
      {/* Unified 2-Pill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('announcements')}
            className={`px-4 py-2 rounded-xl font-bold inline-flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'announcements'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Announcements</span>
            {unreadCount > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[0.6875rem] font-bold ${
                activeTab === 'announcements' ? 'bg-white/20 text-white' : 'bg-violet-100 text-violet-700'
              }`}>
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className={`px-4 py-2 rounded-xl font-bold inline-flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'messages'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Teacher Messages</span>
          </button>
        </div>
        <button
          type="button"
          onClick={loadNotifications}
          disabled={loadingAnns}
          className="px-3 py-1.5 text-slate-600 hover:bg-slate-50 rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingAnns ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Announcements View */}
      {activeTab === 'announcements' && (
        <>
          {selectedAnn && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
              <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                  <h3 className="font-bold text-slate-900 text-sm">{selectedAnn.title}</h3>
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
                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">{selectedAnn.content}</p>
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

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 space-y-4">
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
                <span className="text-[0.75rem] text-slate-400">
                  {displayedAnnouncements.length} notice{displayedAnnouncements.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 shadow-xs bg-white">
                {loadingAnns ? (
                  <div className="px-4 py-8 text-center text-slate-400 text-xs">Loading announcements...</div>
                ) : displayedAnnouncements.length === 0 ? (
                  <div className="px-4 py-10 text-center text-slate-400 text-xs space-y-1">
                    <Bell className="w-6 h-6 mx-auto text-slate-300" />
                    <p className="font-semibold text-slate-600">No announcements yet</p>
                    <p className="text-[0.75rem]">Institute notices and class updates will appear here.</p>
                  </div>
                ) : (
                  displayedAnnouncements.map((ann) => (
                    <div
                      key={ann.id}
                      onClick={() => {
                        setSelectedAnn(ann);
                        if (ann.unread) toggleRead(ann.id);
                      }}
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

                      <div className="flex items-center gap-1.5 text-slate-500 flex-shrink-0 text-[0.75rem]">
                        <span className="font-medium text-slate-700">{ann.author}</span>
                        {ann.time && (
                          <>
                            <span>·</span>
                            <span>{ann.time}</span>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Teacher Messages View */}
      {activeTab === 'messages' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5">
            {conversations.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-xs space-y-1.5">
                <Send className="w-6 h-6 mx-auto text-slate-300" />
                <p className="font-semibold text-slate-600">No teacher messages yet</p>
                <p className="text-[0.75rem]">Direct messages from your subject teachers will appear here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5 bg-slate-50/60 rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                  <div className="px-4 py-3 border-b border-slate-200/80 bg-slate-100/60 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Conversations</span>
                    <span className="text-[0.75rem] text-slate-500 font-medium">{conversations.length}</span>
                  </div>
                  <div className="divide-y divide-slate-200/60 overflow-y-auto max-h-[23.75rem]">
                    {conversations.map((conv) => {
                      const isSelected = conv.id === activeConv?.id;
                      return (
                        <button
                          key={conv.id}
                          type="button"
                          onClick={() => setActiveConvId(conv.id)}
                          className={`w-full text-left p-3.5 transition-colors cursor-pointer flex flex-col gap-1 ${
                            isSelected ? 'bg-violet-50/90 border-l-4 border-violet-600 pl-3' : 'hover:bg-slate-100/70 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`text-xs ${isSelected ? 'font-bold text-violet-950' : 'font-semibold text-slate-900'}`}>
                              {conv.teacher}
                            </span>
                            <span className="text-[0.75rem] text-slate-500 font-medium">{conv.time}</span>
                          </div>
                          <span className="text-[0.75rem] text-slate-500 truncate">{conv.preview}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="md:col-span-7 bg-slate-50/40 rounded-xl border border-slate-200 flex flex-col overflow-hidden">
                  <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[20rem]">
                    {(activeConv?.messages || []).map((m) => {
                      const isMe = m.sender === 'You';
                      return (
                        <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                          <div className="text-[0.6875rem] text-slate-400 px-1 mb-0.5 font-medium">{m.sender} · {m.time}</div>
                          <div className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                            isMe ? 'bg-violet-600 text-white rounded-br-xs' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                          }`}>
                            {m.text}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={handleSend} className="p-3 border-t border-slate-100 bg-white flex items-center gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Type a reply..."
                      className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim()}
                      className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white font-semibold rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Send
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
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
  const [serverProfile, setServerProfile] = useState(null);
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
    setServerProfile(u);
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

  // Only the photo changes here, so half-typed details in the form are kept
  const applyPhoto = useCallback((u) => {
    const photo = { profileImage: u?.profileImage || '' };
    setProfile((p) => ({ ...p, ...photo }));
    setServerProfile((p) => (p ? { ...p, ...photo } : p));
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
              <SafeImage
                src={profile.profileImage}
                width={345}
                alt={displayName}
                className="w-full h-full rounded-xl object-cover"
                fallback={(
                  <div className="w-full h-full rounded-xl bg-violet-100 flex items-center justify-center text-3xl font-extrabold text-violet-700">
                    {initials}
                  </div>
                )}
              />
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
          <div className="flex flex-wrap items-center justify-center gap-2">
            {serverProfile && (
              <ProfilePhotoButton hasPhoto={Boolean(profile.profileImage)} onUploaded={applyPhoto} />
            )}
            <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold">
              {profile.cardType || 'Full Card'}
            </span>
          </div>
        </div>
      </div>

      <VirtualStudentIdCard student={serverProfile} />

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
              <span className="text-[0.75rem] text-slate-400">Basic Details</span>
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
              <span className="text-[0.75rem] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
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
                  <div className="text-[0.6875rem] uppercase font-bold text-slate-400">
                    Primary Guardian {profile.guardianRelationship ? `(${profile.guardianRelationship})` : ''}
                  </div>
                  <div className="text-sm font-bold text-slate-900">{profile.guardianName || '—'}</div>
                  {profile.guardianTelephone && <div className="text-slate-600">{profile.guardianTelephone}</div>}
                  {profile.guardianEmail && <div className="text-slate-600">{profile.guardianEmail}</div>}
                  {profile.guardianAddress && <div className="text-slate-500 text-[0.75rem]">{profile.guardianAddress}</div>}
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
              <span className="text-[0.75rem] text-slate-400">Security</span>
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
              <span className="text-[0.75rem] text-slate-400">Preferences</span>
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
                    <div className="text-[0.75rem] text-slate-500">Get exam dates &amp; fee reminders</div>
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
                    <div className="text-[0.75rem] text-slate-500">Critical announcements to your phone</div>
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
