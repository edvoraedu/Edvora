import React, { useState } from 'react';
import { Plus, Edit, Trash2, X } from 'lucide-react';

const INITIAL_STRUCTURES = [];

const STORAGE_KEY = 'edvora_fee_structures';

export default function FeeStructuresView() {
  const [structures, setStructures] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ grade: 'Grade 10', fee: '3500', frequency: 'Monthly', dueDay: '10th' });

  const persist = (next) => {
    setStructures(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ grade: 'Grade 10', fee: '3500', frequency: 'Monthly', dueDay: '10th' });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      grade: item.grade,
      fee: String(item.fee),
      frequency: item.frequency,
      dueDay: item.dueDay,
    });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.grade.trim()) return;
    const entry = {
      grade: form.grade.trim(),
      fee: Number(form.fee) || 0,
      frequency: form.frequency,
      dueDay: form.dueDay.trim() || '10th',
    };
    if (editingId) {
      persist(structures.map((s) => (s.id === editingId ? { ...s, ...entry } : s)));
    } else {
      persist([...structures, { id: `${Date.now()}`, ...entry }]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id) => {
    persist(structures.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Finance &amp; Payments › Fee Structures
          </h1>
          <p className="text-xs text-slate-500">
            Configure standard tuition fee amounts, billing frequencies, and due days per grade.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm w-fit"
        >
          <Plus className="w-3.5 h-3.5" /> Add Fee Structure
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Grade</th>
                <th className="p-3.5">Fee</th>
                <th className="p-3.5">Frequency</th>
                <th className="p-3.5">Due Day</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {structures.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5 font-bold text-slate-900">{s.grade}</td>
                  <td className="p-3.5 font-bold text-indigo-700">LKR {Number(s.fee).toLocaleString()}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[0.75rem]">
                      {s.frequency}
                    </span>
                  </td>
                  <td className="p-3.5">{s.dueDay}</td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button type="button" onClick={() => openEdit(s)} className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded" title="Edit">
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleDelete(s.id)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {structures.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">No fee structures configured.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">{editingId ? 'Edit Fee Structure' : 'Add Fee Structure'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Grade</label>
              <select value={form.grade} onChange={(e) => setForm((p) => ({ ...p, grade: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                {Array.from({ length: 13 }, (_, i) => `Grade ${i + 1}`).map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fee (LKR)</label>
              <input type="number" required min="0" value={form.fee} onChange={(e) => setForm((p) => ({ ...p, fee: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Frequency</label>
                <select value={form.frequency} onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <option value="Monthly">Monthly</option>
                  <option value="Termly">Termly</option>
                  <option value="Annual">Annual</option>
                  <option value="One-Time">One-Time</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Due Day</label>
                <input type="text" value={form.dueDay} onChange={(e) => setForm((p) => ({ ...p, dueDay: e.target.value }))} placeholder="e.g. 10th" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
