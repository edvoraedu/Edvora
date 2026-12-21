import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  RefreshCw,
  MessageCircle,
  CreditCard,
  Printer,
  X,
  CheckCircle2,
  XCircle,
  ExternalLink,
  FileCheck2,
} from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';
import { getImageUrl } from '../../utils/imageUtils';
import edvoraLogo from '../../images/logo.jpg';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const formatWhatsAppUrl = (phone, message = '') => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const intl = digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
  const base = `https://wa.me/${intl}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
};

export default function PaymentCollectionView({ slipsOnly = false }) {
  const [payments, setPayments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    month: MONTHS[new Date().getMonth()],
    amount: '3500',
    paymentMethod: 'Cash',
    reference: '',
    paymentDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const [receiptCard, setReceiptCard] = useState(null);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Student payment slip approvals queue
  const [slips, setSlips] = useState([]);
  const [slipCounts, setSlipCounts] = useState({ Pending: 0, Approved: 0, Rejected: 0 });
  const [slipTab, setSlipTab] = useState('Pending');
  const [slipLoading, setSlipLoading] = useState(false);
  const [slipActionId, setSlipActionId] = useState('');

  const fetchSlips = useCallback(async (tab = slipTab) => {
    setSlipLoading(true);
    try {
      const res = await authenticatedFetch(
        `${API_CONFIG.API_URL}/students/finance/slips?status=${encodeURIComponent(tab)}`,
        { noRedirect: true }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setSlips(data.data || []);
        if (data.counts) setSlipCounts(data.counts);
      }
    } catch {
      // ignore offline
    } finally {
      setSlipLoading(false);
    }
  }, [slipTab]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [payRes, stuRes] = await Promise.all([
        authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/payments`, { noRedirect: true }),
        authenticatedFetch(`${API_CONFIG.API_URL}/students/manage`, { noRedirect: true }),
      ]);
      const payData = await payRes.json();
      const stuData = await stuRes.json();
      if (payRes.ok && payData.success) setPayments(payData.data || []);
      if (stuRes.ok && stuData.success) {
        const list = stuData.data || [];
        setStudents(list);
        if (list.length > 0 && !form.studentId) {
          setForm((p) => ({ ...p, studentId: list[0]._id }));
        }
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [form.studentId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    fetchSlips(slipTab);
  }, [fetchSlips, slipTab]);

  const handleApproveSlip = async (slip) => {
    setSlipActionId(slip._id);
    setErrorMsg('');
    setNotice('');
    try {
      const res = await authenticatedFetch(
        `${API_CONFIG.API_URL}/students/finance/slips/${slip._id}/approve`,
        { method: 'PUT', noRedirect: true }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Failed to approve payment slip.');
      } else {
        setNotice(data.message || 'Payment slip approved!');
        await Promise.all([fetchSlips(slipTab), fetchData()]);
      }
    } catch {
      setErrorMsg('Network error approving payment slip.');
    } finally {
      setSlipActionId('');
    }
  };

  const handleRejectSlip = async (slip) => {
    const reason = window.prompt('Enter rejection reason (shown to the student):', 'Slip image is unclear or amount mismatch');
    if (reason === null) return;
    setSlipActionId(slip._id);
    setErrorMsg('');
    setNotice('');
    try {
      const res = await authenticatedFetch(
        `${API_CONFIG.API_URL}/students/finance/slips/${slip._id}/reject`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
          noRedirect: true,
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Failed to reject payment slip.');
      } else {
        setNotice(data.message || 'Payment slip rejected.');
        await Promise.all([fetchSlips(slipTab), fetchData()]);
      }
    } catch {
      setErrorMsg('Network error rejecting payment slip.');
    } finally {
      setSlipActionId('');
    }
  };

  const buildWhatsAppMessage = (p) => {
    const stuName = p.studentId?.name || 'Student';
    const stuCode = p.studentIdNumber || p.studentId?.studentId || '';
    const monthName = p.month || p.billingMonth || MONTHS[new Date().getMonth()];
    const year = new Date(p.paymentDate || Date.now()).getFullYear();
    const dateStr = new Date(p.paymentDate || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const desc = p.subjectName ? `${p.paymentType || 'Monthly Fee'} (${p.subjectName})` : (p.paymentType || 'Monthly Class Fee');
    return [
      'EDVORA LMS — OFFICIAL PAYMENT RECEIPT',
      '--------------------------------',
      `Receipt No : ${p.receiptNumber || 'PAY-OK'}`,
      `Date       : ${dateStr}`,
      `Student    : ${stuName} (${stuCode})`,
      `Description: ${desc}`,
      `Month      : ${monthName} ${year}`,
      `Amount Paid: LKR ${Number(p.totalAmount || 0).toLocaleString()}`,
      `Method     : ${p.paymentMethod || 'Cash'}`,
      'Status     : PAID',
      '--------------------------------',
      'Thank you! This is a computer-generated receipt from EDVORA LMS.',
    ].join('\n');
  };

  const printOfficialReceipt = (p) => {
    const stuName = p.studentId?.name || 'Student';
    const stuCode = p.studentIdNumber || p.studentId?.studentId || '—';
    const grade = p.studentId?.grade || '—';
    const monthName = p.month || p.billingMonth || MONTHS[new Date().getMonth()];
    const dt = new Date(p.paymentDate || Date.now());
    const dateStr = dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const desc = p.subjectName ? `${p.paymentType || 'Monthly Fee'} (${p.subjectName})` : (p.paymentType || 'Monthly Class Fee');
    const amount = `LKR ${Number(p.totalAmount || 0).toLocaleString()}.00`;

    const w = window.open('', '_blank', 'width=420,height=720');
    if (!w) {
      window.print();
      return;
    }
    w.document.write(`<!doctype html><html><head><title>Thermal Receipt ${p.receiptNumber || ''}</title>
      <style>
        @page { size: 80mm auto; margin: 3mm; }
        * { box-sizing: border-box; }
        body {
          width: 72mm;
          margin: 0 auto;
          padding: 8px 4px;
          font-family: 'Segoe UI', Arial, sans-serif;
          color: #0f172a;
          font-size: 11px;
          line-height: 1.45;
        }
        .center { text-align: center; }
        .brand { font-size: 16px; font-weight: 900; letter-spacing: 0.08em; margin-top: 4px; }
        .sub { font-size: 10px; color: #475569; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; }
        .dash { border-top: 1px dashed #64748b; margin: 8px 0; }
        .row { display: flex; justify-content: space-between; gap: 8px; margin: 3px 0; }
        .lbl { color: #475569; }
        .val { font-weight: 700; text-align: right; }
        .mono { font-family: 'Courier New', monospace; }
        .total-box {
          border: 1.5px solid #0f172a;
          border-radius: 6px;
          padding: 7px 8px;
          margin: 8px 0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 13px;
          font-weight: 900;
        }
        .paid-tag {
          display: inline-block;
          border: 1px solid #0f172a;
          padding: 1px 8px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.08em;
          margin-top: 4px;
        }
        .ftr { text-align: center; font-size: 9.5px; color: #475569; margin-top: 8px; }
      </style></head><body>
      <div class="center">
        <div class="brand">EDVORA LMS</div>
        <div class="sub">Official Payment Receipt</div>
        <div class="paid-tag">PAID</div>
      </div>
      <div class="dash"></div>
      <div class="row"><span class="lbl">Receipt No</span><span class="val mono">${p.receiptNumber || 'PAY-OK'}</span></div>
      <div class="row"><span class="lbl">Date / Time</span><span class="val">${dateStr} ${timeStr}</span></div>
      <div class="dash"></div>
      <div class="row"><span class="lbl">Student</span><span class="val">${stuName}</span></div>
      <div class="row"><span class="lbl">Student ID</span><span class="val mono">${stuCode}</span></div>
      <div class="row"><span class="lbl">Grade</span><span class="val">${grade}</span></div>
      <div class="dash"></div>
      <div class="row"><span class="lbl">Description</span><span class="val">${desc}</span></div>
      <div class="row"><span class="lbl">Billing Month</span><span class="val">${monthName}</span></div>
      <div class="row"><span class="lbl">Method</span><span class="val">${p.paymentMethod || 'Cash'}</span></div>
      <div class="total-box"><span>TOTAL PAID</span><span>${amount}</span></div>
      <div class="dash"></div>
      <div class="ftr">
        Issued by Super Admin<br/>
        Thank you for learning with EDVORA!<br/>
        Computer-generated thermal receipt.<br/>
        System by https://solutions.zoragroup.lk/ · +94 777 321 165
      </div>
      <script>window.onload=function(){window.print();}</script>
      </body></html>`);
    w.document.close();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.studentId || !form.amount) return;
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/collect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount),
          paymentType: 'Monthly Fee',
        }),
        noRedirect: true,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const stuObj = students.find((s) => s._id === form.studentId);
        const enriched = {
          ...data.data,
          studentId: stuObj || { name: 'Student', studentId: data.data.studentIdNumber },
        };
        setModalOpen(false);
        setNotice(data.message);
        setReceiptCard(enriched);
        fetchData();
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
            {slipsOnly ? 'Fee & Slip Approvals' : <>Finance &amp; Payments › Payment Collection</>}
          </h1>
          <p className="text-xs text-slate-500">
            {slipsOnly
              ? 'Verify Admission Fee and Monthly Course Fee bank slips and approve or reject student access.'
              : 'Record payments, issue monthly class cards / receipts, send via WhatsApp, and sync to the Student Dashboard.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { fetchSlips(slipTab); if (!slipsOnly) fetchData(); }}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${(loading || slipLoading) ? 'animate-spin' : ''}`} />
          </button>
          {!slipsOnly && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Record Payment
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> {notice}</span>
          <button type="button" onClick={() => setNotice('')}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2"><XCircle className="w-4 h-4" /> {errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Student Payment Slip Approvals */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-indigo-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Student Payment Slip Approvals</h2>
              <p className="text-[0.75rem] text-slate-500">
                Approve one-time registration fees &amp; monthly subject slips to unlock student videos.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {['Pending', 'Approved', 'Rejected', 'All'].map((tab) => {
              const count = tab === 'All'
                ? (slipCounts.Pending || 0) + (slipCounts.Approved || 0) + (slipCounts.Rejected || 0)
                : (slipCounts[tab] || 0);
              const active = slipTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSlipTab(tab)}
                  className={`px-2.5 py-1 rounded-lg text-[0.75rem] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3">Student</th>
                <th className="p-3">Type</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Month</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Slip</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {slips.map((slip) => {
                const st = slip.approvalStatus || 'Pending';
                const busy = slipActionId === slip._id;
                return (
                  <tr key={slip._id} className="hover:bg-slate-50/70">
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{slip.studentId?.name || 'Student'}</div>
                      <div className="text-[0.75rem] font-mono text-slate-500">{slip.studentIdNumber || slip.studentId?.studentId}</div>
                    </td>
                    <td className="p-3 font-semibold text-slate-800">{slip.paymentType}</td>
                    <td className="p-3">{slip.subjectName || '—'}</td>
                    <td className="p-3 font-mono text-[0.75rem]">{slip.billingMonth || slip.month || '—'}</td>
                    <td className="p-3 font-bold whitespace-nowrap">LKR {Number(slip.totalAmount || 0).toLocaleString()}</td>
                    <td className="p-3">
                      {slip.slipUrl ? (
                        <a
                          href={getImageUrl(slip.slipUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold"
                        >
                          <ExternalLink className="w-3 h-3" /> View Slip
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[0.75rem] font-bold border ${
                          st === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : st === 'Rejected'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {st}
                      </span>
                      {st === 'Rejected' && slip.rejectionReason && (
                        <div className="text-[0.75rem] text-rose-600 mt-1 max-w-[11.25rem]">{slip.rejectionReason}</div>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {st === 'Pending' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleApproveSlip(slip)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Approve
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRejectSlip(slip)}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 border border-rose-200 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[0.75rem] text-slate-400">
                          {slip.approvedAt ? new Date(slip.approvedAt).toLocaleDateString() : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!slipLoading && slips.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-slate-400">
                    No {slipTab.toLowerCase()} payment slips found.
                  </td>
                </tr>
              )}
              {slipLoading && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-slate-400">
                    Loading payment slips…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Table */}
      {!slipsOnly && (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Receipt #</th>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Month</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Method</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {payments.map((p) => {
                const phone = p.studentId?.whatsappNumber || p.studentId?.mobile;
                const waUrl = formatWhatsAppUrl(phone, buildWhatsAppMessage(p));
                return (
                  <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-indigo-700">
                      {p.receiptNumber || 'PAY-OK'}
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">{p.studentId?.name || 'Student'}</div>
                      <div className="text-[0.75rem] font-mono text-slate-500">{p.studentIdNumber}</div>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.75rem]">
                        {p.month || 'Current'} · Paid
                      </span>
                    </td>
                    <td className="p-3.5 font-bold">LKR {Number(p.totalAmount || 0).toLocaleString()}</td>
                    <td className="p-3.5">{p.paymentMethod}</td>
                    <td className="p-3.5 text-slate-500">
                      {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReceiptCard(p)}
                          className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md font-semibold inline-flex items-center gap-1"
                          title="View Monthly Class Card / Receipt"
                        >
                          <CreditCard className="w-3 h-3" /> Card / Receipt
                        </button>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-md font-semibold inline-flex items-center gap-1"
                            title="Send Monthly Card via WhatsApp"
                          >
                            <MessageCircle className="w-3 h-3" /> WhatsApp
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && payments.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No payments recorded yet. Click &ldquo;+ Record Payment&rdquo; to collect a fee.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Record Payment Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">Record Payment</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Student</label>
              <select
                required
                value={form.studentId}
                onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold"
              >
                {students.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Month</label>
                <select value={form.month} onChange={(e) => setForm((p) => ({ ...p, month: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                  {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount (LKR)</label>
                <input type="number" required min="1" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Method</label>
                <select value={form.paymentMethod} onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Online">Online</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ref</label>
                <input type="text" value={form.reference} onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))} placeholder="Optional ref" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date</label>
                <input type="date" value={form.paymentDate} onChange={(e) => setForm((p) => ({ ...p, paymentDate: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Note</label>
                <input type="text" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Optional note" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Monthly Class Card & Thermal Receipt Modal */}
      {receiptCard && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-[2px] z-50 flex items-center justify-center p-4" onClick={() => setReceiptCard(null)}>
          <div className="bg-slate-50 rounded-3xl max-w-md w-full p-5 space-y-4 text-xs shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Class Card &amp; Thermal Receipt</h2>
                <p className="text-[0.75rem] text-slate-500">80mm POS thermal print ready</p>
              </div>
              <button type="button" onClick={() => setReceiptCard(null)} className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modern Digital Class Card */}
            <div className="relative overflow-hidden p-5 rounded-2xl bg-gradient-to-br from-[#2E1065] via-[#5B21B6] to-[#4338CA] text-white space-y-3 shadow-lg">
              <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/10 blur-xl pointer-events-none" />
              <div className="flex items-center justify-between relative">
                <div className="flex items-center gap-2">
                  <img src={edvoraLogo} alt="Edvora" className="w-6 h-6 rounded-md object-cover ring-1 ring-white/30" />
                  <span className="font-extrabold tracking-widest uppercase text-[0.6875rem] text-purple-100">EDVORA · CLASS CARD</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 font-black text-[0.6875rem] tracking-wide shadow-sm">
                  PAID
                </span>
              </div>
              <div className="relative">
                <div className="text-lg font-black tracking-tight">{receiptCard.studentId?.name || 'Student'}</div>
                <div className="font-mono text-purple-200 text-[0.75rem]">{receiptCard.studentIdNumber}</div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/15 text-[0.75rem] relative">
                <div>
                  <span className="text-purple-200/80 block text-[0.6875rem]">VALID MONTH</span>
                  <strong className="font-bold">{receiptCard.month || receiptCard.billingMonth || 'Current'}</strong>
                </div>
                <div className="text-right">
                  <span className="text-purple-200/80 block text-[0.6875rem]">RECEIPT NO</span>
                  <strong className="font-mono">{receiptCard.receiptNumber}</strong>
                </div>
              </div>
            </div>

            {/* Modern 80mm Thermal Receipt Preview */}
            <div className="mx-auto w-full max-w-[20rem] rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5 text-[0.75rem] text-slate-700">
              <div className="text-center space-y-1">
                <img src={edvoraLogo} alt="Edvora" className="w-8 h-8 rounded-lg object-cover mx-auto border border-slate-200" />
                <div className="font-black tracking-widest text-slate-900 text-xs">EDVORA LMS</div>
                <div className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">Official Thermal Receipt</div>
              </div>

              <div className="border-t border-dashed border-slate-300" />

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Receipt No</span>
                  <span className="font-mono font-bold text-slate-900">{receiptCard.receiptNumber || 'PAY-OK'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Date</span>
                  <span className="font-medium text-slate-800">
                    {new Date(receiptCard.paymentDate || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-300" />

              <div className="space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Student</span>
                  <span className="font-bold text-slate-900 text-right">{receiptCard.studentId?.name || 'Student'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Student ID</span>
                  <span className="font-mono font-semibold text-slate-800">{receiptCard.studentIdNumber}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Description</span>
                  <span className="font-semibold text-slate-800 text-right">
                    {receiptCard.subjectName
                      ? `${receiptCard.paymentType || 'Monthly Fee'} (${receiptCard.subjectName})`
                      : (receiptCard.paymentType || 'Monthly Class Fee')}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Month</span>
                  <span className="font-semibold text-slate-800">{receiptCard.month || receiptCard.billingMonth || 'Current'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Method</span>
                  <span className="font-semibold text-slate-800">{receiptCard.paymentMethod || 'Cash'}</span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900 text-white px-3 py-2 flex items-center justify-between font-bold text-xs">
                <span>TOTAL PAID</span>
                <span>LKR {Number(receiptCard.totalAmount || 0).toLocaleString()}.00</span>
              </div>

              <div className="border-t border-dashed border-slate-300 pt-2 text-center text-[0.6875rem] text-slate-400 space-y-0.5">
                <div>Issued by Super Admin · Thank you for learning with EDVORA!</div>
                <div className="text-[0.6875rem] text-slate-500">
                  System by{' '}
                  <a
                    href="https://solutions.zoragroup.lk/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 font-semibold hover:underline"
                  >
                    https://solutions.zoragroup.lk/
                  </a>
                  {' · '}
                  <span className="font-semibold text-slate-600">+94 777 321 165</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => printOfficialReceipt(receiptCard)}
                className="flex-1 px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 rounded-xl font-semibold inline-flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" /> Thermal Print (80mm)
              </button>
              {formatWhatsAppUrl(
                receiptCard.studentId?.whatsappNumber || receiptCard.studentId?.mobile,
                buildWhatsAppMessage(receiptCard)
              ) && (
                <a
                  href={formatWhatsAppUrl(
                    receiptCard.studentId?.whatsappNumber || receiptCard.studentId?.mobile,
                    buildWhatsAppMessage(receiptCard)
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Send Receipt (WhatsApp)
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
