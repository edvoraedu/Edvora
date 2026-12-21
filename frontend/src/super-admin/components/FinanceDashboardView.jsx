import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, DollarSign, TrendingUp, AlertCircle, Wallet, Plus, X, CheckCircle2 } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const MONTHS = [
  'All', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function FinanceDashboardView() {
  const [month, setMonth] = useState('All');
  const [loading, setLoading] = useState(false);
  const [kpis, setKpis] = useState({ revenue: 0, collected: 0, outstanding: 0, expenses: 0 });
  const [methods, setMethods] = useState({ Cash: 0, Card: 0, 'Bank Transfer': 0, Online: 0 });
  const [transactions, setTransactions] = useState([]);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const [expenseNotice, setExpenseNotice] = useState('');
  const [expenseError, setExpenseError] = useState('');
  const [expenseForm, setExpenseForm] = useState({
    category: 'Utilities',
    description: '',
    amount: '',
    by: 'Super Admin',
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentMethod: 'Cash',
  });

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/summary?month=${encodeURIComponent(month)}`, { noRedirect: true });
      const data = await res.json();
      if (res.ok && data.success) {
        setKpis(data.kpis || { revenue: 0, collected: 0, outstanding: 0, expenses: 0 });
        setMethods(data.methodBreakdown || { Cash: 0, Card: 0, 'Bank Transfer': 0, Online: 0 });
        setTransactions(data.recentTransactions || []);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleRecordExpense = async (e) => {
    e.preventDefault();
    setExpenseError('');
    if (!expenseForm.amount || Number(expenseForm.amount) <= 0) {
      setExpenseError('Enter a valid amount.');
      return;
    }
    setSavingExpense(true);
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...expenseForm, amount: Number(expenseForm.amount) }),
        noRedirect: true,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not record expense.');
      }
      setExpenseModalOpen(false);
      setExpenseForm({
        category: 'Utilities',
        description: '',
        amount: '',
        by: 'Super Admin',
        paymentDate: new Date().toISOString().slice(0, 10),
        paymentMethod: 'Cash',
      });
      setExpenseNotice('Expense recorded and synced to Finance Dashboard.');
      setTimeout(() => setExpenseNotice(''), 3500);
      await fetchSummary();
    } catch (err) {
      setExpenseError(err.message || 'Could not record expense.');
    } finally {
      setSavingExpense(false);
    }
  };

  const maxBar = Math.max(1, kpis.revenue, kpis.expenses);
  const totalMethodAmount = Object.values(methods).reduce((a, b) => a + (Number(b) || 0), 0) || 1;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Finance &amp; Payments › Finance Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Live institute revenue, admission fees, outstanding balances, and expenses.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
          >
            {MONTHS.map((m) => (
              <option key={m} value={m}>{m === 'All' ? 'Month: All' : m}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => { setExpenseError(''); setExpenseModalOpen(true); }}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Record Expense
          </button>
          <button
            type="button"
            onClick={fetchSummary}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {expenseNotice && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{expenseNotice}</span>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 font-semibold uppercase">
            <span>Revenue</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-black text-slate-900 mt-1">
            LKR {kpis.revenue.toLocaleString()}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 font-semibold uppercase">
            <span>Collected</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-emerald-600 mt-1">
            LKR {kpis.collected.toLocaleString()}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 font-semibold uppercase">
            <span>Outstanding</span>
            <AlertCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-black text-amber-600 mt-1">
            LKR {kpis.outstanding.toLocaleString()}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 font-semibold uppercase">
            <span>Expenses</span>
            <Wallet className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-black text-rose-600 mt-1">
            LKR {kpis.expenses.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Charts Row: Revenue vs Expenses & Payment Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-800">Revenue vs Expenses</h2>
          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700">Revenue (Collected + Pending)</span>
                <span className="font-bold text-emerald-700">LKR {kpis.revenue.toLocaleString()}</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${Math.min(100, (kpis.revenue / maxBar) * 100)}%` }}
                />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700">Expenses</span>
                <span className="font-bold text-rose-600">LKR {kpis.expenses.toLocaleString()}</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full"
                  style={{ width: `${Math.min(100, (kpis.expenses / maxBar) * 100)}%` }}
                />
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-between font-bold">
              <span>Net Balance</span>
              <span className={kpis.collected - kpis.expenses >= 0 ? 'text-indigo-700' : 'text-rose-600'}>
                LKR {(kpis.collected - kpis.expenses).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-800">Payment Methods Breakdown</h2>
          <div className="space-y-2.5 text-xs">
            {Object.entries(methods).map(([name, val]) => {
              const pct = Math.round(((Number(val) || 0) / totalMethodAmount) * 100);
              return (
                <div key={name} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-700">{name}</span>
                    <span className="text-slate-600 font-semibold">
                      LKR {Number(val || 0).toLocaleString()} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">Recent Transactions</h2>
          <span className="text-xs text-slate-400">{transactions.length} latest records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
              <tr>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Description</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Method</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {transactions.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 text-slate-500 whitespace-nowrap">
                    {t.date ? new Date(t.date).toLocaleDateString() : '—'}
                  </td>
                  <td className="p-3.5 font-semibold text-slate-900">
                    {t.title} {t.receipt ? <span className="text-[0.75rem] font-mono text-indigo-600">({t.receipt})</span> : ''}
                  </td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${t.type === 'Income' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {t.type}
                    </span>
                  </td>
                  <td className="p-3.5">{t.method}</td>
                  <td className="p-3.5 font-bold">LKR {t.amount.toLocaleString()}</td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${t.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && transactions.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    No transactions recorded for this period yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Expense Modal */}
      {expenseModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setExpenseModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Record Institute Expense</h3>
              <button
                type="button"
                onClick={() => setExpenseModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordExpense} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Category *</label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white"
                  >
                    {['Rent', 'Utilities', 'Salaries', 'Printing', 'Equipment', 'Maintenance', 'Other'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Amount (LKR) *</label>
                  <input
                    type="number"
                    min="1"
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm((f) => ({ ...f, amount: e.target.value }))}
                    placeholder="e.g. 5000"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Description *</label>
                <input
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="e.g. Electricity bill for December"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Date</label>
                  <input
                    type="date"
                    value={expenseForm.paymentDate}
                    onChange={(e) => setExpenseForm((f) => ({ ...f, paymentDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Payment Method</label>
                  <select
                    value={expenseForm.paymentMethod}
                    onChange={(e) => setExpenseForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Card</option>
                    <option value="Online">Online</option>
                  </select>
                </div>
              </div>
              {expenseError && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-rose-700">
                  {expenseError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingExpense}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 font-semibold text-white disabled:opacity-50"
                >
                  {savingExpense ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
