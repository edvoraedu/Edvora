import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, DollarSign, X, CheckCircle2 } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const GRADE_OPTIONS = Array.from({ length: 13 }, (_, i) => `Grade ${i + 1}`);

export default function StudentFeeManagementView() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [studentFilter, setStudentFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [payModal, setPayModal] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');
  const [payType, setPayType] = useState('Monthly Fee');
  const [notice, setNotice] = useState('');

  const fetchFees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/student-fees`, { noRedirect: true });
      const data = await res.json();
      if (res.ok && data.success) {
        setRows(data.data || []);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFees();
  }, [fetchFees]);

  const openPayModal = (row) => {
    setPayModal(row);
    setPayAmount(String(row.outstanding > 0 ? row.outstanding : 3500));
    setPayMethod('Cash');
    setPayType('Monthly Fee');
  };

  const handleCollect = async (e) => {
    e.preventDefault();
    if (!payModal || !payAmount) return;
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/collect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: payModal._id,
          amount: Number(payAmount),
          paymentMethod: payMethod,
          paymentType: payType,
        }),
        noRedirect: true,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice(data.message);
        setPayModal(null);
        fetchFees();
      }
    } catch {
      // ignore
    }
  };

  const filtered = rows.filter((r) => {
    if (studentFilter !== 'All' && r.name !== studentFilter) return false;
    if (gradeFilter !== 'All' && r.grade !== gradeFilter) return false;
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Finance &amp; Payments › Student Fee Management
          </h1>
          <p className="text-xs text-slate-500">
            Track total fees, paid amounts, outstanding balances, and record student payments.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchFees}
          className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 shadow-sm w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> {notice}</span>
          <button type="button" onClick={() => setNotice('')}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-3 text-xs">
        <select
          value={studentFilter}
          onChange={(e) => setStudentFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
        >
          <option value="All">Student: All</option>
          {rows.map((r) => (
            <option key={r._id} value={r.name}>{r.name}</option>
          ))}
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
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
        >
          <option value="All">Status: All</option>
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Total Fee</th>
                <th className="p-3.5">Paid</th>
                <th className="p-3.5">Outstanding</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{r.name}</div>
                    <div className="text-[0.75rem] text-slate-500">
                      <span className="font-mono text-indigo-600">{r.studentId}</span> · {r.grade} · {r.cardType}
                    </div>
                  </td>
                  <td className="p-3.5 font-semibold">LKR {r.totalFee.toLocaleString()}</td>
                  <td className="p-3.5 font-semibold text-emerald-700">LKR {r.paid.toLocaleString()}</td>
                  <td className="p-3.5 font-bold text-rose-600">LKR {r.outstanding.toLocaleString()}</td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold text-[0.75rem] ${
                        r.status === 'Paid'
                          ? 'bg-emerald-100 text-emerald-700'
                          : r.status === 'Partial'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => openPayModal(r)}
                      className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-semibold inline-flex items-center gap-1"
                    >
                      <DollarSign className="w-3 h-3" /> Collect
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No student fee records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {payModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCollect} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">Record Payment · {payModal.name}</h2>
              <button type="button" onClick={() => setPayModal(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Amount (LKR)</label>
              <input type="number" required min="1" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Type</label>
                <select value={payType} onChange={(e) => setPayType(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                  <option value="Monthly Fee">Monthly Fee</option>
                  <option value="Admission Fee">Admission Fee</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Method</label>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Online">Online</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayModal(null)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold">Save Payment</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
