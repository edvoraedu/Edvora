import React, { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, ShieldCheck, Trash2, Ban, CheckCircle2, KeyRound, X } from 'lucide-react';
import { staffApi } from '../../utils/videoApi';

/**
 * Super Admin management view for Site Operator accounts (`role: 'site_operator'`).
 */
export default function SiteOperatorsView() {
  const [operators, setOperators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi('/super-admin/overview');
      const allAdmins = Array.isArray(res?.data?.admins) ? res.data.admins : [];
      setOperators(allAdmins.filter((a) => a.role === 'site_operator'));
    } catch (e) {
      setError(e.message || 'Could not load Site Operators');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || form.password.length < 6) {
      setError('Name, email, and a password of at least 6 characters are required.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await staffApi('/super-admin/admins', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          role: 'site_operator',
        },
      });
      setForm({ name: '', email: '', phone: '', password: '' });
      setModalOpen(false);
      setNotice('Site Operator account created. They can sign in via /operator/login or /admin/login.');
      await load();
    } catch (err) {
      setError(err.message || 'Failed to create Site Operator');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (op) => {
    const nextStatus = op.status === 'active' ? 'inactive' : 'active';
    setBusyId(op._id);
    setError('');
    try {
      await staffApi(`/super-admin/admins/${op._id}`, {
        method: 'PUT',
        body: { status: nextStatus },
      });
      setNotice(`${op.name} is now ${nextStatus}.`);
      await load();
    } catch (err) {
      setError(err.message || 'Could not update status');
    } finally {
      setBusyId('');
    }
  };

  const resetPassword = async (op) => {
    const pw = window.prompt(`Enter a new password (min 6 chars) for ${op.name}:`);
    if (!pw || pw.trim().length < 6) return;
    setBusyId(op._id);
    setError('');
    try {
      await staffApi(`/super-admin/admins/${op._id}`, {
        method: 'PUT',
        body: { password: pw.trim() },
      });
      setNotice(`Password updated for ${op.name}.`);
    } catch (err) {
      setError(err.message || 'Could not reset password');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (op) => {
    if (!window.confirm(`Delete Site Operator "${op.name}"?`)) return;
    setBusyId(op._id);
    setError('');
    try {
      await staffApi(`/super-admin/admins/${op._id}`, { method: 'DELETE' });
      setNotice(`${op.name} deleted.`);
      await load();
    } catch (err) {
      setError(err.message || 'Could not delete account');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Site Operators</h2>
          <p className="text-slate-500">
            Create restricted operator accounts for student registration approvals, course requests, and fee slip approvals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => { setError(''); setModalOpen(true); }}
            className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Add Site Operator
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">{error}</div>}
      {notice && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">{notice}</div>}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 text-[0.75rem] uppercase tracking-wide font-semibold">
            <tr>
              <th className="px-4 py-3">Operator</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Portal Access</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400">Loading Site Operators...</td></tr>
            ) : operators.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="font-semibold text-slate-600">No Site Operators yet</p>
                  <p className="mt-0.5">Click "Add Site Operator" to create an account for approvals &amp; fee verification.</p>
                </td>
              </tr>
            ) : (
              operators.map((op) => (
                <tr key={op._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-slate-900">{op.name}</td>
                  <td className="px-4 py-3 text-slate-600">{op.email}</td>
                  <td className="px-4 py-3 text-slate-600">{op.phone || '—'}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold text-[0.6875rem]">
                      Approvals &amp; Fee Slips Only
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${
                      op.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}>
                      {op.status === 'active' ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busyId === op._id}
                        onClick={() => resetPassword(op)}
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-indigo-700"
                        title="Reset Password"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === op._id}
                        onClick={() => toggleStatus(op)}
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-amber-700"
                        title={op.status === 'active' ? 'Suspend' : 'Activate'}
                      >
                        {op.status === 'active' ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === op._id}
                        onClick={() => handleDelete(op)}
                        className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Create Site Operator Account</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Nimal Perera"
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="operator@edvora.lk"
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone (optional)</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="0771234567"
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="••••••••"
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold disabled:opacity-50">
                {saving ? 'Creating...' : 'Create Operator'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
