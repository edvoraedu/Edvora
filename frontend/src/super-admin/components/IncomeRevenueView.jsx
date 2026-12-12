import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

export default function IncomeRevenueView() {
  const [period, setPeriod] = useState('All Time');
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/payments`, { noRedirect: true });
      const data = await res.json();
      if (res.ok && data.success) setPayments(data.data || []);
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const now = new Date();
  const filtered = payments.filter((p) => {
    const d = new Date(p.paymentDate || p.createdAt || now);
    if (period === 'This Month') {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    if (period === 'Last 30 Days') {
      return (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24) <= 30;
    }
    if (period === 'This Year') {
      return d.getFullYear() === now.getFullYear();
    }
    return true;
  });

  const byType = {};
  const byMonth = {};
  let totalIncome = 0;

  for (const p of filtered) {
    const amt = Number(p.totalAmount) || 0;
    totalIncome += amt;
    const t = p.paymentType || 'Monthly Fee';
    byType[t] = (byType[t] || 0) + amt;

    const m = p.month || 'Other';
    if (!byMonth[m]) byMonth[m] = { month: m, count: 0, total: 0 };
    byMonth[m].count += 1;
    byMonth[m].total += amt;
  }

  const typeEntries = Object.entries(byType);
  const monthRows = Object.values(byMonth);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Finance &amp; Payments › Income &amp; Revenue
          </h1>
          <p className="text-xs text-slate-500">
            Analyze income streams across monthly tuition fees, admission fees, and other collections.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="All Time">Period: All Time</option>
            <option value="This Month">This Month</option>
            <option value="Last 30 Days">Last 30 Days</option>
            <option value="This Year">This Year</option>
          </select>
          <button
            type="button"
            onClick={fetchPayments}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Income Breakdown Chart */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">Income Breakdown</h2>
            <span className="text-xs font-black text-emerald-700">
              Total: LKR {totalIncome.toLocaleString()}
            </span>
          </div>
          <div className="space-y-3 text-xs">
            {typeEntries.map(([label, amount]) => {
              const pct = totalIncome > 0 ? Math.round((amount / totalIncome) * 100) : 0;
              return (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-700">{label}</span>
                    <span className="font-bold text-slate-900">
                      LKR {amount.toLocaleString()} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {typeEntries.length === 0 && (
              <div className="text-center text-slate-400 py-6">No income data for this period.</div>
            )}
          </div>
        </div>

        {/* Revenue Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-800">Revenue Table (By Month)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Month</th>
                  <th className="p-3.5">Payments</th>
                  <th className="p-3.5 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {monthRows.map((m) => (
                  <tr key={m.month} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-bold text-slate-900">{m.month}</td>
                    <td className="p-3.5">{m.count}</td>
                    <td className="p-3.5 text-right font-bold text-emerald-700">
                      LKR {m.total.toLocaleString()}
                    </td>
                  </tr>
                ))}
                {monthRows.length === 0 && (
                  <tr>
                    <td colSpan={3} className="p-6 text-center text-slate-400">No revenue records found.</td>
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
