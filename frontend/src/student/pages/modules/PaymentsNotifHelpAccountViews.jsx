import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Send, Download, X, User, Phone, Mail, MapPin, Calendar, ShieldCheck, Bell, CheckCircle2 } from 'lucide-react';
import { STUDENT_FEES } from '../../studentData';

const PAYMENT_HISTORY_DATA = [
  { id: 'ph-1', date: '10 Apr', year: '2026', amount: '5,000', method: 'Card', reference: '#P-001', term: 'T2 Term Fee', time: '14:22', status: 'Paid' },
  { id: 'ph-2', date: '10 Jan', year: '2026', amount: '5,000', method: 'Card', reference: '#P-002', term: 'T1 Term Fee', time: '10:15', status: 'Paid' },
  { id: 'ph-3', date: '15 Dec', year: '2025', amount: '5,000', method: 'Bank Transfer', reference: '#P-003', term: 'Registration & Admin', time: '11:40', status: 'Paid' },
];

const RECEIPTS_DATA = [
  { id: 'rec-1', receipt: '#P-001', term: 'T2', amount: '5,000', date: '10 Apr' },
  { id: 'rec-2', receipt: '#P-002', term: 'T1', amount: '5,000', date: '10 Jan' },
  { id: 'rec-3', receipt: '#P-000', term: 'Reg', amount: '2,500', date: '15 Dec' },
];

const OUTSTANDING_FEES_DATA = [
  { id: 'out-1', term: 'T3', amount: '5,000', dueDate: '10 Jul', daysOverdue: '15' },
];

export function StudentPaymentsView({ subtab }) {
  const [termChoice, setTermChoice] = useState('t3');
  const [customAmount, setCustomAmount] = useState('5000');
  const [payMethod, setPayMethod] = useState('Card');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [paidMsg, setPaidMsg] = useState('');
  const [historyYear, setHistoryYear] = useState('2026');
  const [receiptModal, setReceiptModal] = useState(null);
  const [downloadToast, setDownloadToast] = useState('');

  // Make a Payment matching wireframe:
  // ┌─ Make a Payment ────────────────────────────────────────────────────┐
  // │ Select term: (●) T3 · LKR 5,000  ( ) Custom amount [____]           │
  // │ Payment method: (●) Card ( ) Bank transfer ( ) Cash at office       │
  // │ ┌─ Card details ─────────────────────────────────────────────────┐  │
  // │ │ [Card number] [Expiry] [CVV]                                   │  │
  // │ └─────────────────────────────────────────────────────────────────┘  │
  // │ I agree to the payment terms                                     │
  // │                                     [Cancel] [Pay LKR 5,000]        │
  // └────────────────────────────────────────────────────────────────────┘
  if (subtab === 'pay') {
    const payableAmount = termChoice === 't3' ? 5000 : (Number(customAmount) || 0);

    return (
      <div className="space-y-4 max-w-2xl">
        {paidMsg && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <span>{paidMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setPaidMsg('')}
              className="p-1 rounded-md text-emerald-600 hover:text-emerald-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Outer Card matching wireframe */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Make a Payment
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">Secure Checkout</span>
          </div>

          <div className="p-5 space-y-5 text-xs text-slate-700">
            {/* Select Term */}
            <div className="space-y-2">
              <label className="block font-bold text-slate-900 text-xs">
                Select term:
              </label>
              <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                  <input
                    type="radio"
                    name="term"
                    checked={termChoice === 't3'}
                    onChange={() => setTermChoice('t3')}
                    className="w-4 h-4 text-violet-600 focus:ring-violet-500 cursor-pointer"
                  />
                  <span>T3 · LKR 5,000</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                  <input
                    type="radio"
                    name="term"
                    checked={termChoice === 'custom'}
                    onChange={() => setTermChoice('custom')}
                    className="w-4 h-4 text-violet-600 focus:ring-violet-500 cursor-pointer"
                  />
                  <span>Custom amount</span>
                  <input
                    type="number"
                    min="100"
                    step="100"
                    disabled={termChoice !== 'custom'}
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder="LKR"
                    className="w-28 px-2.5 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/20 disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </label>
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-2">
              <label className="block font-bold text-slate-900 text-xs">
                Payment method:
              </label>
              <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                {['Card', 'Bank transfer', 'Cash at office'].map((m) => (
                  <label key={m} className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                    <input
                      type="radio"
                      name="pm"
                      checked={payMethod === m}
                      onChange={() => setPayMethod(m)}
                      className="w-4 h-4 text-violet-600 focus:ring-violet-500 cursor-pointer"
                    />
                    <span>{m}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Card Details Box */}
            {payMethod === 'Card' && (
              <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/90 space-y-3">
                <div className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between">
                  <span>Card details</span>
                  <span className="text-[10px] text-slate-400 font-normal">Visa / Mastercard / Amex</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    placeholder="Card number"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                  <input
                    type="text"
                    placeholder="Expiry (MM/YY)"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                  <input
                    type="password"
                    placeholder="CVV"
                    maxLength={4}
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>
              </div>
            )}

            {/* Bank Transfer Box */}
            {payMethod === 'Bank transfer' && (
              <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/90 space-y-2">
                <div className="text-xs font-bold text-slate-900">Bank Transfer Details</div>
                <p className="text-slate-600">Bank: Bank of Ceylon · Account: 123456789 · Ref: EDV-STU-00001</p>
                <div className="pt-1">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs font-medium cursor-pointer hover:bg-slate-50">
                    <span>Upload Bank Deposit Slip</span>
                    <input type="file" className="hidden" />
                  </label>
                </div>
              </div>
            )}

            {/* Cash at Office Box */}
            {payMethod === 'Cash at office' && (
              <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/90 space-y-1">
                <div className="text-xs font-bold text-slate-900">Cash Payment at Office</div>
                <p className="text-slate-600">Please visit the institute finance counter (Mon–Fri 09:00–16:00) with your Student ID.</p>
              </div>
            )}

            {/* Terms checkbox */}
            <div>
              <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="w-4 h-4 text-violet-600 rounded focus:ring-violet-500 cursor-pointer"
                />
                <span>I agree to the payment terms and refund policy</span>
              </label>
            </div>

            {/* Action buttons: [Cancel] [Pay LKR 5,000] */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setTermChoice('t3');
                  setCustomAmount('5000');
                  setPayMethod('Card');
                  setCardNumber('');
                  setExpiry('');
                  setCvv('');
                  setPaidMsg('');
                }}
                className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-colors cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!agreeTerms || payableAmount <= 0}
                onClick={() => {
                  setPaidMsg(`Payment of LKR ${payableAmount.toLocaleString()} submitted via ${payMethod}! Receipt #P-003 generated.`);
                }}
                className="px-5 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-lg font-semibold shadow-xs transition-colors cursor-pointer text-xs"
              >
                Pay LKR {payableAmount.toLocaleString()}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Payment History matching wireframe:
  // ┌─ Payment History ───────────────────────────────────────────────────┐
  // │ [Year ▾]                                                            │
  // │ ┌─────────────────────────────────────────────────────────────────┐│
  // │ │ Date │ Amount │ Method │ Reference │ Receipt │                  ││
  // │ │ 10 Apr│ 5,000 │ Card   │ #P-001    │ [PDF] │                  ││
  // │ └─────────────────────────────────────────────────────────────────┘│
  // └────────────────────────────────────────────────────────────────────┘
  if (subtab === 'history') {
    const filteredHistory = PAYMENT_HISTORY_DATA.filter((item) => {
      if (historyYear === 'all') return true;
      return item.year === historyYear;
    });

    return (
      <div className="space-y-4 max-w-4xl">
        {/* Receipt Modal */}
        {receiptModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900 text-sm">Payment Receipt · {receiptModal.reference}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptModal(null)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <div className="p-4 bg-violet-50/50 rounded-xl border border-violet-100 space-y-2">
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Receipt No</span>
                    <span className="font-mono font-bold text-slate-800">{receiptModal.reference}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Payment Date</span>
                    <span className="font-medium text-slate-800">{receiptModal.date} {receiptModal.year}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Description</span>
                    <span className="font-medium text-slate-800">{receiptModal.term}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Payment Method</span>
                    <span className="font-medium text-slate-800">{receiptModal.method}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Status</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {receiptModal.status}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-violet-200/60 flex justify-between items-center">
                    <span className="font-bold text-slate-900">Total Paid</span>
                    <span className="text-base font-black text-violet-700">LKR {receiptModal.amount}</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReceiptModal(null)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      alert(`Downloading receipt ${receiptModal.reference}.pdf...`);
                      setReceiptModal(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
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
                Payment History
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">All completed transactions</span>
          </div>

          <div className="p-5 space-y-4">
            {/* Filter: [Year ▾] */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <select
                  value={historyYear}
                  onChange={(e) => setHistoryYear(e.target.value)}
                  className="appearance-none bg-white border border-slate-200 rounded-lg pl-3 pr-8 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-500/20 cursor-pointer"
                >
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="all">All Years</option>
                </select>
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                  ▾
                </span>
              </div>
            </div>

            {/* Inner Table matching wireframe: Date | Amount | Method | Reference | Receipt */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {item.date}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {item.amount}
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium">
                        {item.method}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700">
                        {item.reference}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptModal(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg transition-colors cursor-pointer shadow-2xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredHistory.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                        No payments found for this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Download Receipts matching wireframe:
  // ┌─ Download Receipts ─────────────────────────────────────────────────┐
  // │ ┌─────────────────────────────────────────────────────────────────┐│
  // │ │ Receipt │ Term │ Amount │ Date │ [Download PDF]              ││
  // │ │ #P-001  │ T2   │ 5,000  │ 10 Apr│ []                         ││
  // │ └─────────────────────────────────────────────────────────────────┘│
  // └────────────────────────────────────────────────────────────────────┘
  if (subtab === 'receipts') {
    return (
      <div className="space-y-4 max-w-4xl">
        {downloadToast && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <span>{downloadToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setDownloadToast('')}
              className="p-1 rounded-md text-emerald-600 hover:text-emerald-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Outer Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Download Receipts
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">Official Payment Receipts</span>
          </div>

          <div className="p-5">
            {/* Table matching wireframe */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                    <th className="px-4 py-3">Receipt</th>
                    <th className="px-4 py-3">Term</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1.5 text-slate-700">
                        <Download className="w-3.5 h-3.5 text-violet-600" />
                        <span>Download PDF</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {RECEIPTS_DATA.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">
                        {row.receipt}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-semibold text-[11px]">
                          {row.term}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {row.amount}
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-medium">
                        {row.date}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setDownloadToast(`Receipt ${row.receipt} downloaded (${row.term} · LKR ${row.amount}).pdf`);
                          }}
                          title={`Download ${row.receipt} PDF`}
                          className="inline-flex items-center justify-center px-3 py-1.5 text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg transition-colors cursor-pointer shadow-2xs font-semibold text-xs gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Outstanding Fees matching wireframe:
  // ┌─ Outstanding Fees ──────────────────────────────────────────────────┐
  // │ ┌─────────────────────────────────────────────────────────────────┐│
  // │ │ Term │ Amount │ Due date │ Days overdue │ Action               ││
  // │ │ T3   │ 5,000  │ 10 Jul   │ 15           │ [Pay now]            ││
  // │ └─────────────────────────────────────────────────────────────────┘│
  // │ Please settle outstanding fees to avoid service interruption.    │
  // └────────────────────────────────────────────────────────────────────┘
  if (subtab === 'outstanding') {
    return (
      <div className="space-y-4 max-w-4xl">
        {/* Outer Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Outstanding Fees
              </h2>
            </div>
            <span className="text-xs text-rose-600 font-semibold bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
              Action Required
            </span>
          </div>

          <div className="p-5 space-y-4">
            {/* Table matching wireframe */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                    <th className="px-4 py-3">Term</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Due date</th>
                    <th className="px-4 py-3">Days overdue</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {OUTSTANDING_FEES_DATA.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-semibold text-[11px]">
                          {row.term}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {row.amount}
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-medium">
                        {row.dueDate}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 text-[11px]">
                          {row.daysOverdue} days
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to="/student/payments/pay"
                          className="inline-flex items-center justify-center px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold text-xs shadow-xs transition-colors cursor-pointer"
                        >
                          Pay now
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {OUTSTANDING_FEES_DATA.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-500 font-medium">
                        No outstanding fees. All payments are up to date!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Warning banner: Please settle outstanding fees to avoid service interruption. */}
            <div className="p-3.5 bg-amber-50/80 rounded-xl border border-amber-200/90 flex items-center gap-2.5 text-xs text-amber-900 font-medium">
              <span>Please settle outstanding fees to avoid service interruption.</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalDue = STUDENT_FEES.reduce((a, b) => a + b.amount, 0);
  const totalPaid = STUDENT_FEES.reduce((a, b) => a + b.paid, 0);

  // Payments › My Fee Details matching wireframe:
  // ┌─ Payments › My Fee Details ───────────────────────────────────────┐
  // │ ┌ KPI: Total due │ Paid │ Outstanding ┐                           │
  // │ │ 15,000         │ 7,500│ 7,500       │                           │
  // │ ┌───────────────────────────────────────────────────────────────┐ │
  // │ │ Term │ Amount │ Due date │ Paid │ Status │                   │ │
  // │ │ T1   │ 5,000  │ 10 Jan   │ 5,000│ Paid│                   │ │
  // │ │ T2   │ 5,000  │ 10 Apr   │ 5,000│ Paid│                   │ │
  // │ │ T3   │ 5,000  │ 10 Jul   │ 0    │ Due │                   │ │
  // │ └───────────────────────────────────────────────────────────────┘ │
  // └───────────────────────────────────────────────────────────────────┘
  return (
    <div className="space-y-4">
      {/* Outer Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Payments › My Fee Details
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">Academic Year 2026</span>
        </div>

        <div className="p-5 space-y-4">
          {/* KPI box: ┌ KPI: Total due │ Paid │ Outstanding ┐ */}
          <div className="bg-slate-50/80 rounded-xl border border-slate-200/90 overflow-hidden shadow-xs">
            <div className="px-4 py-2 border-b border-slate-200/60 bg-slate-100/60 text-[11px] font-semibold text-slate-600 flex items-center justify-between uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <span>KPI: Total due · Paid · Outstanding</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium">LKR Currency</span>
            </div>
            <div className="grid grid-cols-3 divide-x divide-slate-200/80 text-center p-3 sm:p-4">
              <div className="px-2">
                <div className="text-[11px] text-slate-500 font-medium">Total due</div>
                <div className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">
                  {totalDue.toLocaleString()}
                </div>
              </div>
              <div className="px-2">
                <div className="text-[11px] text-emerald-700 font-medium">Paid</div>
                <div className="text-lg sm:text-xl font-black text-emerald-600 mt-0.5">
                  {totalPaid.toLocaleString()}
                </div>
              </div>
              <div className="px-2">
                <div className="text-[11px] text-rose-700 font-medium">Outstanding</div>
                <div className="text-lg sm:text-xl font-black text-rose-600 mt-0.5">
                  {(totalDue - totalPaid).toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Table matching wireframe */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-4 py-3.5">Term</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Due date</th>
                  <th className="px-4 py-3.5">Paid</th>
                  <th className="px-4 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {STUDENT_FEES.map((f) => (
                  <tr key={f.term} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {f.term}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">
                      {f.amount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium">
                      {f.dueDate}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">
                      {f.paid.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">
                      {f.status === 'Paid' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span>Paid</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <span>Due</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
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
  const [profileMsg, setProfileMsg] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [settingsMsg, setSettingsMsg] = useState('');

  // Form states (Profile & Personal)
  const [fullName, setFullName] = useState('Nimal Perera');
  const [email, setEmail] = useState('nimal@edvora.lk');
  const [phone, setPhone] = useState('077 234 5678');
  const [dob, setDob] = useState('2010-05-14');
  const [gender, setGender] = useState('Male');
  const [address, setAddress] = useState('45 Temple Road, Nugegoda, Colombo');

  // Password states
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  // Notification / Settings states
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [smsNotifs, setSmsNotifs] = useState(true);
  const [language, setLanguage] = useState('English');

  const handleProfileSave = (e) => {
    e?.preventDefault();
    setProfileMsg('Personal information updated successfully!');
    setTimeout(() => setProfileMsg(''), 4000);
  };

  const handlePasswordUpdate = (e) => {
    e?.preventDefault();
    if (!currentPw || !newPw || !confirmPw) {
      setPasswordMsg('Please fill in all password fields.');
      return;
    }
    if (newPw !== confirmPw) {
      setPasswordMsg('New passwords do not match.');
      return;
    }
    setPasswordMsg('Password changed successfully!');
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setTimeout(() => setPasswordMsg(''), 4000);
  };

  const handleSettingsSave = (e) => {
    e?.preventDefault();
    setSettingsMsg('Preferences saved successfully!');
    setTimeout(() => setSettingsMsg(''), 4000);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* 1. Header Profile Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-700 relative">
          <div className="absolute top-3 right-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md text-white rounded-full text-xs font-semibold">
              Active Student · 2026
            </span>
          </div>
        </div>
        <div className="px-6 pb-6 pt-0 relative flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4 -mt-12 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-24 h-24 rounded-2xl bg-white p-1 shadow-md border border-slate-100 flex-shrink-0">
              <div className="w-full h-full rounded-xl bg-violet-100 flex items-center justify-center text-3xl font-extrabold text-violet-700">
                NP
              </div>
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900">{fullName}</h2>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-slate-500 font-medium">
                <span className="bg-slate-100 px-2.5 py-0.5 rounded-md text-slate-700 font-semibold">
                  Class 10-A
                </span>
                <span>•</span>
                <span>Student ID: <strong className="text-slate-800">EDV-STU-00001 (S01)</strong></span>
                <span>•</span>
                <span>Enrolled: Jan 2024</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold">
              Good Standing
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Email Address</label>
                  <input
                    type="email"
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
                  <label className="font-semibold text-slate-700">Class &amp; Section</label>
                  <input
                    type="text"
                    value="Grade 10 · Class 10-A"
                    readOnly
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed"
                  />
                </div>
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
                  className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  Save Profile Changes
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-3.5 bg-slate-50/60 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Primary Guardian (Father)</div>
                  <div className="text-sm font-bold text-slate-900">Sunil Perera</div>
                  <div className="text-slate-600">077 234 5678</div>
                  <div className="text-slate-600">sunil@edvora.lk</div>
                  <div className="text-slate-500 text-[11px]">Occupation: Civil Engineer</div>
                </div>

                <div className="p-3.5 bg-slate-50/60 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Secondary Guardian (Mother)</div>
                  <div className="text-sm font-bold text-slate-900">Kumari Perera</div>
                  <div className="text-slate-600">071 987 6543</div>
                  <div className="text-slate-600">kumari@edvora.lk</div>
                  <div className="text-slate-500 text-[11px]">Emergency Contact: Active</div>
                </div>
              </div>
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
                <div className={`p-3 rounded-xl font-semibold flex items-center gap-2 ${
                  passwordMsg.includes('successfully')
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border border-rose-200 text-rose-800'
                }`}>
                  <span>{passwordMsg.includes('successfully') ? '' : ''}</span>
                  <span>{passwordMsg}</span>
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
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  Update Password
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
                  <option value="English">English (US)</option>
                  <option value="Sinhala">සිංහල (Sinhala)</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="text-[11px] text-slate-500 mb-2">
                  Active Session: <strong>Chrome on Windows</strong> · Colombo, LK
                </div>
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
