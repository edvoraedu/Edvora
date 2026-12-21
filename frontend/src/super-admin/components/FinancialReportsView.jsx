import React, { useState, useEffect, useCallback } from 'react';
import { FileText, FileSpreadsheet, RefreshCw } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

export default function FinancialReportsView() {
  const [reportType, setReportType] = useState('Summary');
  const [period, setPeriod] = useState('All Time');
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [outstandingRows, setOutstandingRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [payRes, expRes, feeRes] = await Promise.all([
        authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/payments`, { noRedirect: true }),
        authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/expenses`, { noRedirect: true }),
        authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/student-fees`, { noRedirect: true }),
      ]);
      const [payData, expData, feeData] = await Promise.all([
        payRes.json(),
        expRes.json(),
        feeRes.json(),
      ]);
      if (payRes.ok && payData.success) setPayments(payData.data || []);
      if (expRes.ok && expData.success) setExpenses(expData.data || []);
      if (feeRes.ok && feeData.success) {
        setOutstandingRows((feeData.data || []).filter((f) => f.outstanding > 0));
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const now = new Date();
  const inPeriod = (iso) => {
    if (period === 'All Time' || !iso) return true;
    const d = new Date(iso);
    if (period === 'This Month') {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    if (period === 'This Year') {
      return d.getFullYear() === now.getFullYear();
    }
    return true;
  };

  const pFiltered = payments.filter((p) => inPeriod(p.paymentDate || p.createdAt));
  const eFiltered = expenses.filter((e) => inPeriod(e.paymentDate || e.createdAt));

  const totalCollected = pFiltered.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0);
  const totalExpenses = eFiltered.reduce((s, e) => s + (Number(e.price) || 0), 0);
  const totalOutstanding = outstandingRows.reduce((s, r) => s + (Number(r.outstanding) || 0), 0);
  const netProfit = totalCollected - totalExpenses;

  const handleExportExcel = () => {
    let headers = [];
    let rows = [];
    if (reportType === 'Collections') {
      headers = ['Date', 'Receipt #', 'Student ID', 'Type', 'Method', 'Amount (LKR)'];
      rows = pFiltered.map((p) => [
        new Date(p.paymentDate || p.createdAt).toLocaleDateString(),
        p.receiptNumber || '',
        p.studentIdNumber || '',
        p.paymentType || 'Fee',
        p.paymentMethod || 'Cash',
        p.totalAmount || 0,
      ]);
    } else if (reportType === 'Expenses') {
      headers = ['Date', 'Category', 'Description', 'By', 'Amount (LKR)'];
      rows = eFiltered.map((e) => [
        new Date(e.paymentDate || e.createdAt).toLocaleDateString(),
        e.type || '',
        `"${(e.notes || '').replace(/"/g, '""')}"`,
        e.payeeName || 'Super Admin',
        e.price || 0,
      ]);
    } else if (reportType === 'Outstanding') {
      headers = ['Student ID', 'Student', 'Grade', 'Total Fee', 'Paid', 'Outstanding (LKR)'];
      rows = outstandingRows.map((r) => [r.studentId, `"${r.name}"`, r.grade, r.totalFee, r.paid, r.outstanding]);
    } else {
      headers = ['Metric', 'Amount (LKR)'];
      rows = [
        ['Total Collected Income', totalCollected],
        ['Total Expenses', totalExpenses],
        ['Total Outstanding', totalOutstanding],
        ['Net Balance', netProfit],
      ];
    }

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financial_report_${reportType.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Finance &amp; Payments › Financial Reports
          </h1>
          <p className="text-xs text-slate-500">
            Generate, preview, print PDF, and export Excel-compatible financial reports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchAll}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <FileText className="w-3.5 h-3.5 text-rose-600" /> PDF
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
        </div>
      </div>

      {/* Selectors */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-3 text-xs">
        <select
          value={reportType}
          onChange={(e) => setReportType(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-semibold text-slate-700"
        >
          <option value="Summary">Report: Income &amp; Expense Summary</option>
          <option value="Collections">Report: Fee Collection</option>
          <option value="Expenses">Report: Expenses</option>
          <option value="Outstanding">Report: Outstanding Balances</option>
        </select>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-semibold text-slate-700"
        >
          <option value="All Time">Period: All Time</option>
          <option value="This Month">This Month</option>
          <option value="This Year">This Year</option>
        </select>
      </div>

      {/* Report Preview Area */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5 text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              EDVORA LMS — {reportType} Report
            </h2>
            <p className="text-[0.75rem] text-slate-500">
              Period: {period} · Generated on {new Date().toLocaleDateString()}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-semibold text-[0.75rem]">
            Official Preview
          </span>
        </div>

        {reportType === 'Summary' && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
              <div className="text-emerald-800 font-semibold">Collected Income</div>
              <div className="text-lg font-black text-emerald-700 mt-1">LKR {totalCollected.toLocaleString()}</div>
            </div>
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl">
              <div className="text-rose-800 font-semibold">Total Expenses</div>
              <div className="text-lg font-black text-rose-700 mt-1">LKR {totalExpenses.toLocaleString()}</div>
            </div>
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
              <div className="text-amber-800 font-semibold">Outstanding</div>
              <div className="text-lg font-black text-amber-700 mt-1">LKR {totalOutstanding.toLocaleString()}</div>
            </div>
            <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl">
              <div className="text-indigo-800 font-semibold">Net Balance</div>
              <div className="text-lg font-black text-indigo-700 mt-1">LKR {netProfit.toLocaleString()}</div>
            </div>
          </div>
        )}

        {reportType === 'Collections' && (
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase">
              <tr><th className="p-3">Date</th><th className="p-3">Receipt #</th><th className="p-3">Student</th><th className="p-3">Method</th><th className="p-3 text-right">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pFiltered.map((p) => (
                <tr key={p._id}>
                  <td className="p-3">{new Date(p.paymentDate || p.createdAt).toLocaleDateString()}</td>
                  <td className="p-3 font-mono text-indigo-700">{p.receiptNumber}</td>
                  <td className="p-3 font-semibold">{p.studentIdNumber}</td>
                  <td className="p-3">{p.paymentMethod}</td>
                  <td className="p-3 text-right font-bold">LKR {Number(p.totalAmount).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportType === 'Expenses' && (
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase">
              <tr><th className="p-3">Date</th><th className="p-3">Category</th><th className="p-3">Description</th><th className="p-3 text-right">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {eFiltered.map((e) => (
                <tr key={e._id}>
                  <td className="p-3">{new Date(e.paymentDate || e.createdAt).toLocaleDateString()}</td>
                  <td className="p-3 font-semibold">{e.type}</td>
                  <td className="p-3">{e.notes || '—'}</td>
                  <td className="p-3 text-right font-bold text-rose-600">LKR {Number(e.price).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportType === 'Outstanding' && (
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase">
              <tr><th className="p-3">Student ID</th><th className="p-3">Name</th><th className="p-3">Grade</th><th className="p-3 text-right">Outstanding</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {outstandingRows.map((r) => (
                <tr key={r._id}>
                  <td className="p-3 font-mono text-indigo-700">{r.studentId}</td>
                  <td className="p-3 font-semibold">{r.name}</td>
                  <td className="p-3">{r.grade}</td>
                  <td className="p-3 text-right font-bold text-rose-600">LKR {r.outstanding.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
