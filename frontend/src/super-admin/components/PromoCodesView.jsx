import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Tag, Users, Search, RefreshCw, X, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { PromoStatsPanel } from './RegisteredStudentsView';
import { staffApi } from '../../utils/videoApi';

const STATUS_BADGE = {
  Active: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  Pending: { cls: 'bg-amber-50 text-amber-800 border-amber-200', icon: Clock },
  Inactive: { cls: 'bg-rose-50 text-rose-700 border-rose-200', icon: XCircle },
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

// Promo code analytics: how many students signed up with each code.
// Clicking a code loads and displays all students who used that promo code.
export default function PromoCodesView() {
  const [selectedCode, setSelectedCode] = useState('');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const loadStudentsForCode = useCallback(async (code) => {
    if (!code) {
      setStudents([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await staffApi(
        `/super-admin/registrations?promoCode=${encodeURIComponent(code)}&status=all&limit=200`
      );
      setStudents(Array.isArray(res?.data) ? res.data : []);
    } catch (e) {
      setError(e.message || 'Failed to load students for this promo code.');
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudentsForCode(selectedCode);
  }, [selectedCode, loadStudentsForCode]);

  const handlePick = (code) => {
    setSearch('');
    setSelectedCode((prev) => (prev === code ? prev : code));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) =>
      [s.name, s.studentId, s.email, s.mobile, s.whatsappNumber, s.grade]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [students, search]);

  return (
    <div className="space-y-5 text-xs">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Promo Code Analytics</h2>
        <p className="text-slate-500">
          Students who entered a promo code at registration. Click any promo code below to see the students who used it.
        </p>
      </div>

      <PromoStatsPanel selectedCode={selectedCode} onPick={handlePick} />

      {selectedCode && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </span>
              <div>
                <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <span>Students using</span>
                  <span className="px-2 py-0.5 rounded-md bg-violet-600 text-white font-mono text-xs">
                    {selectedCode}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">({students.length})</span>
                </div>
                <p className="text-[11px] text-slate-500">All registrations recorded with this promo code</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter students..."
                  className="pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-200"
                />
              </div>
              <button
                type="button"
                onClick={() => loadStudentsForCode(selectedCode)}
                disabled={loading}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => setSelectedCode('')}
                className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                title="Close list"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border-b border-rose-200 text-rose-700 font-semibold">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-8 text-center text-slate-500">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-violet-600" />
              Loading students for {selectedCode}...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <Tag className="w-6 h-6 mx-auto mb-2 text-slate-300" />
              No students found for promo code <span className="font-mono font-semibold">{selectedCode}</span>.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase tracking-wider text-[10px] font-semibold">
                  <tr>
                    <th className="px-4 py-2.5">Student ID</th>
                    <th className="px-4 py-2.5">Name &amp; Email</th>
                    <th className="px-4 py-2.5">Phone / WhatsApp</th>
                    <th className="px-4 py-2.5">Grade &amp; Mode</th>
                    <th className="px-4 py-2.5">Courses</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((s) => {
                    const st = s.registrationStatus || 'Pending';
                    const badge = STATUS_BADGE[st] || STATUS_BADGE.Pending;
                    const Icon = badge.icon;
                    return (
                      <tr key={s._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-mono font-semibold text-slate-800 whitespace-nowrap">
                          {s.studentId || '—'}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="font-semibold text-slate-900">{s.name || '—'}</div>
                          <div className="text-[11px] text-slate-500">{s.email || '—'}</div>
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <div>{s.mobile || '—'}</div>
                          {s.whatsappNumber && s.whatsappNumber !== s.mobile && (
                            <div className="text-[11px] text-slate-400">WA: {s.whatsappNumber}</div>
                          )}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className="font-semibold text-slate-800">{s.grade || '—'}</span>
                          {s.studentMode && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] capitalize">
                              {s.studentMode}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 max-w-[220px]">
                          {Array.isArray(s.courses) && s.courses.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {s.courses.slice(0, 3).map((c) => (
                                <span
                                  key={c._id || c.title}
                                  className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-100 text-[10px] font-medium truncate max-w-[180px]"
                                >
                                  {c.title}
                                </span>
                              ))}
                              {s.courses.length > 3 && (
                                <span className="text-[10px] text-slate-400">+{s.courses.length - 3}</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badge.cls}`}>
                            <Icon className="w-3 h-3" />
                            {st}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                          {fmtDate(s.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
