import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit, Trash2, RefreshCw, X, Calendar } from 'lucide-react';
import API_CONFIG from '../../config/api';

const INITIAL_GRADES = [];

const GRADES_STORAGE_KEY = 'edvora_grades_levels';
const YEARS_STORAGE_KEY = 'edvora_academic_years';

const getActiveAcademicYear = () => {
  try {
    const raw = localStorage.getItem(YEARS_STORAGE_KEY);
    if (raw) {
      const years = JSON.parse(raw);
      const active = years.find((y) => y.status === 'Active');
      if (active?.year) return parseInt(active.year, 10);
    }
  } catch {
    // ignore
  }
  return new Date().getFullYear();
};

export default function GradesAndLevelsView() {
  const [grades, setGrades] = useState(() => {
    try {
      const raw = localStorage.getItem(GRADES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [activeYear, setActiveYear] = useState(getActiveAcademicYear);
  const [countsByGrade, setCountsByGrade] = useState({});
  const [loadingCounts, setLoadingCounts] = useState(false);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ grade: '', level: 'Junior', subjects: 8 });

  const persistGrades = (next) => {
    setGrades(next);
    try {
      localStorage.setItem(GRADES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const fetchCounts = useCallback(async (year) => {
    setLoadingCounts(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/students/grade-counts?activeYear=${year}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setCountsByGrade(data.countsByGrade || {});
      }
    } catch {
      // keep existing counts if offline
    } finally {
      setLoadingCounts(false);
    }
  }, []);

  useEffect(() => {
    fetchCounts(activeYear);
  }, [activeYear, fetchCounts]);

  // Listen for active academic year changes from Academic Years tab
  useEffect(() => {
    const syncYear = () => {
      const yr = getActiveAcademicYear();
      setActiveYear(yr);
    };
    window.addEventListener('storage', syncYear);
    window.addEventListener('focus', syncYear);
    return () => {
      window.removeEventListener('storage', syncYear);
      window.removeEventListener('focus', syncYear);
    };
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm({ grade: '', level: 'Junior', subjects: 8 });
    setModalOpen(true);
  };

  const openEdit = (g) => {
    setEditingId(g.id);
    setForm({ grade: g.grade, level: g.level, subjects: g.subjects });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.grade.trim()) return;
    if (editingId) {
      persistGrades(
        grades.map((g) =>
          g.id === editingId
            ? { ...g, grade: form.grade.trim(), level: form.level, subjects: Number(form.subjects) || 0 }
            : g
        )
      );
    } else {
      persistGrades([
        ...grades,
        {
          id: `${Date.now()}`,
          grade: form.grade.trim(),
          level: form.level,
          subjects: Number(form.subjects) || 0,
        },
      ]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id) => {
    persistGrades(grades.filter((g) => g.id !== id));
  };

  const filtered = grades.filter(
    (g) =>
      g.grade.toLowerCase().includes(search.toLowerCase()) ||
      g.level.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Academic Management › Grades &amp; Levels
          </h1>
          <p className="text-xs text-slate-500">
            Student counts auto-update from registered students and promote automatically with the active Academic Year.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5" /> Active Year: {activeYear}
          </span>
          <button
            type="button"
            onClick={() => fetchCounts(activeYear)}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh live student counts"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingCounts ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Add Grade
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search grade or level..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div className="text-[0.75rem] text-slate-500 hidden sm:block">
          Changing Active Year in <strong>Institute Overview › Academic Years</strong> auto-promotes grade counts.
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Grade</th>
                <th className="p-3.5">Level</th>
                <th className="p-3.5">Students</th>
                <th className="p-3.5">Subjects</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((g) => {
                const numericGrade = g.grade.match(/\d+/)?.[0] || g.grade;
                const liveCount = countsByGrade[numericGrade] ?? 0;
                return (
                  <tr key={g.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{g.grade}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[0.75rem]">
                        {g.level}
                      </span>
                    </td>
                    <td className="p-3.5 font-bold text-indigo-700">{liveCount}</td>
                    <td className="p-3.5">{g.subjects}</td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(g)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(g.id)}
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
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">
                    No matching grades found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Grade' : 'Add Grade'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Grade</label>
              <input
                type="text"
                required
                value={form.grade}
                onChange={(e) => setForm((p) => ({ ...p, grade: e.target.value }))}
                placeholder="e.g. 6"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Level</label>
              <select
                value={form.level}
                onChange={(e) => setForm((p) => ({ ...p, level: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              >
                <option value="Primary">Primary</option>
                <option value="Junior">Junior</option>
                <option value="O/L">O/L</option>
                <option value="A/L">A/L</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Subjects Count</label>
              <input
                type="number"
                min="0"
                value={form.subjects}
                onChange={(e) => setForm((p) => ({ ...p, subjects: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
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
