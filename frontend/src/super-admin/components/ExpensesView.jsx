import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, RefreshCw, X, CheckCircle2 } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const CATEGORIES = ['All', 'Rent', 'Utilities', 'Salaries', 'Printing', 'Equipment', 'Maintenance', 'Other'];
const MONTHS = ['All', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function ExpensesView() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [catFilter, setCatFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    category: 'Utilities',
    description: '',
    amount: '',
    by: 'Super Admin',
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentMethod: 'Cash',
  });
  const [notice, setNotice] = useState('');

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/expenses`, { noRedirect: true });
      const data = await res.json();
      if (res.ok && data.success) setExpenses(data.data || []);
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.amount || Number(form.amount) <= 0) return;
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
        noRedirect: true,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice('Expense saved and synced to Finance Dashboard.');
        setModalOpen(false);
        setForm({
          category: 'Utilities',
          description: '',
          amount: '',
          by: 'Super Admin',
          paymentDate: new Date().toISOString().slice(0, 10),
          paymentMethod: 'Cash',
        });
        fetchExpenses();
      }
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense record?')) return;
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/expenses/${id}`, {
        method: 'DELETE',
        noRedirect: true,
      });
      if (res.ok) {
        setNotice('Expense deleted.');
        fetchExpenses();
      }
    } catch {
      // ignore
    }
  };

  const filtered = expenses.filter((e) => {
    if (catFilter !== 'All' && e.type !== catFilter) return false;
    if (monthFilter !== 'All' && e.month !== monthFilter) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Finance &amp; Payments › Expenses
          </h1>
          <p className="text-xs text-slate-500">
            Track institute operational expenses across utilities, salaries, rent, and supplies.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchExpenses}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Add Expense
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> {notice}</span>
          <button type="button" onClick={() => setNotice('')}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-3 text-xs">
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700">
          {CATEGORIES.map((c) => <option key={c} value={c}>Category: {c}</option>)}
        </select>
        <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700">
          {MONTHS.map((m) => <option key={m} value={m}>Month: {m}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Description</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">By</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((e) => (
                <tr key={e._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5 text-slate-500 whitespace-nowrap">
                    {e.paymentDate ? new Date(e.paymentDate).toLocaleDateString() : '—'}
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold text-[0.75rem]">
                      {e.type}
                    </span>
                  </td>
                  <td className="p-3.5 font-medium text-slate-900">{e.notes || '—'}</td>
                  <td className="p-3.5 font-bold text-rose-600">LKR {Number(e.price || 0).toLocaleString()}</td>
                  <td className="p-3.5">{e.payeeName || 'Super Admin'}</td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(e._id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No expenses recorded. Click &ldquo;+ Add Expense&rdquo; to log one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAdd} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">Add Expense</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount (LKR)</label>
                <input type="number" required min="1" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date</label>
                <input type="date" value={form.paymentDate} onChange={(e) => setForm((p) => ({ ...p, paymentDate: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Recorded By</label>
                <input type="text" value={form.by} onChange={(e) => setForm((p) => ({ ...p, by: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Description</label>
              <input type="text" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="e.g. Electricity bill for November" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">Save Expense</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
