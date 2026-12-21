import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit, Trash2, CheckCircle2, X, ArrowRight } from 'lucide-react';
import { staffApi } from '../../utils/videoApi';

const PROMOTE_GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L', 'Revision / Completed'];

const formatDateLabel = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
};

export default function AcademicYearsView() {
  const [years, setYears] = useState([]);
  const [loadingYears, setLoadingYears] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ year: '', start: '', end: '' });
  const [notice, setNotice] = useState('');
  const [fromGrade, setFromGrade] = useState('Grade 9');
  const [toGrade, setToGrade] = useState('Grade 10');
  const [promoting, setPromoting] = useState(false);
  const [promoteError, setPromoteError] = useState('');

  const loadYears = useCallback(async () => {
    setLoadingYears(true);
    try {
      const res = await staffApi('/super-admin/academic-years');
      setYears(res.data || []);
    } catch {
      setYears([]);
    } finally {
      setLoadingYears(false);
    }
  }, []);

  useEffect(() => {
    loadYears();
  }, [loadYears]);

  const handlePromote = async (e) => {
    e.preventDefault();
    setPromoteError('');
    if (fromGrade === toGrade) {
      setPromoteError('From Grade and To Grade must be different.');
      return;
    }
    if (!window.confirm(`Promote all "${fromGrade}" students to "${toGrade}"?`)) return;
    setPromoting(true);
    try {
      const res = await staffApi('/super-admin/academic/promote-students', {
        method: 'POST',
        body: { fromGrade, toGrade },
      });
      setNotice(res.message || `Promoted students from ${fromGrade} to ${toGrade}.`);
    } catch (err) {
      setPromoteError(err.message || 'Could not promote students.');
    } finally {
      setPromoting(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    const yr = String(new Date().getFullYear());
    setForm({ year: yr, start: `${yr}-01-01`, end: `${yr}-12-31` });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item._id || item.id);
    setForm({ year: item.year, start: item.start, end: item.end });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.year.trim() || !form.start || !form.end) return;

    try {
      if (editingId) {
        await staffApi(`/super-admin/academic-years/${editingId}`, {
          method: 'PUT',
          body: { year: form.year.trim(), start: form.start, end: form.end },
        });
        setNotice(`Academic year ${form.year.trim()} updated.`);
      } else {
        await staffApi('/super-admin/academic-years', {
          method: 'POST',
          body: { year: form.year.trim(), start: form.start, end: form.end },
        });
        setNotice(`Academic year ${form.year.trim()} added.`);
      }
      setModalOpen(false);
      await loadYears();
    } catch (err) {
      setPromoteError(err.message || 'Could not save academic year.');
    }
  };

  const handleSetActive = async (id) => {
    try {
      await staffApi(`/super-admin/academic-years/${id}/activate`, { method: 'PUT' });
      const activeYear = years.find((y) => (y._id || y.id) === id)?.year;
      setNotice(`Academic year ${activeYear} is now Active.`);
      await loadYears();
    } catch (err) {
      setPromoteError(err.message || 'Could not activate academic year.');
    }
  };

  const handleDelete = async (id) => {
    const target = years.find((y) => (y._id || y.id) === id);
    if (!window.confirm(`Remove academic year "${target?.year || ''}"?`)) return;
    try {
      await staffApi(`/super-admin/academic-years/${id}`, { method: 'DELETE' });
      if (target) setNotice(`Academic year ${target.year} removed.`);
      await loadYears();
    } catch (err) {
      setPromoteError(err.message || 'Could not delete academic year.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Institute Overview › Academic Years
          </h1>
          <p className="text-xs text-slate-500">
            Configure academic calendars, start/end dates, and the active institute year
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm w-fit"
        >
          <Plus className="w-3.5 h-3.5" /> Add Year
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Year</th>
                <th className="p-3.5">Start</th>
                <th className="p-3.5">End</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loadingYears ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    Loading academic years...
                  </td>
                </tr>
              ) : years.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    No academic years defined yet. Click &quot;Add Year&quot; to configure your first session.
                  </td>
                </tr>
              ) : years.map((item) => {
                const rowId = item._id || item.id;
                const isActive = item.status === 'Active';
                return (
                  <tr key={rowId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{item.year}</td>
                    <td className="p-3.5">{formatDateLabel(item.start)}</td>
                    <td className="p-3.5">{formatDateLabel(item.end)}</td>
                    <td className="p-3.5">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.75rem]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[0.75rem]">
                          Archived
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => handleSetActive(rowId)}
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md text-[0.75rem] font-semibold"
                          >
                            Set Active
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rowId)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Year-End Promotion (Rollover) */}
      <form onSubmit={handlePromote} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 text-xs">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Student Year-End Promotion (Rollover)</h2>
          <p className="text-slate-500 mt-0.5">
            Promote students to the next grade when transitioning to a new academic year, or move completed batches to Revision.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[10.625rem]">
            <label className="block font-semibold text-slate-600 mb-1">From Grade</label>
            <select
              value={fromGrade}
              onChange={(e) => setFromGrade(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white font-medium"
            >
              {PROMOTE_GRADES.slice(0, 7).map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div className="pb-2.5 text-slate-400">
            <ArrowRight className="w-4 h-4" />
          </div>
          <div className="min-w-[11.875rem]">
            <label className="block font-semibold text-slate-600 mb-1">To Grade / Batch</label>
            <select
              value={toGrade}
              onChange={(e) => setToGrade(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white font-medium"
            >
              {PROMOTE_GRADES.slice(1).map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={promoting}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-semibold disabled:opacity-50"
          >
            {promoting ? 'Promoting...' : 'Promote Students'}
          </button>
        </div>
        {promoteError && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-rose-700 font-medium">
            {promoteError}
          </div>
        )}
      </form>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Academic Year' : 'Add Academic Year'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Year</label>
              <input
                type="text"
                required
                value={form.year}
                onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
                placeholder="e.g. 2027"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                <input
                  type="date"
                  required
                  value={form.start}
                  onChange={(e) => setForm((p) => ({ ...p, start: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                <input
                  type="date"
                  required
                  value={form.end}
                  onChange={(e) => setForm((p) => ({ ...p, end: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold"
              >
                {editingId ? 'Save Changes' : 'Add Year'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
