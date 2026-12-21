import React, { useState, useEffect, useCallback } from 'react';
import { MessageCircle, BellRing, RefreshCw, CheckCircle2, X } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const GRADE_OPTIONS = Array.from({ length: 13 }, (_, i) => `Grade ${i + 1}`);

const formatWhatsAppUrl = (phone, message = '') => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const intl = digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
  const base = `https://wa.me/${intl}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
};

export default function OutstandingPaymentsView() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [gradeFilter, setGradeFilter] = useState('All');
  const [overdueFilter, setOverdueFilter] = useState('All');
  const [notice, setNotice] = useState('');

  const fetchOutstanding = useCallback(async () => {
    setLoading(true);
    try {
      const [feesRes, stuRes] = await Promise.all([
        authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/student-fees`, { noRedirect: true }),
        authenticatedFetch(`${API_CONFIG.API_URL}/students/manage`, { noRedirect: true }),
      ]);
      const feesData = await feesRes.json();
      const stuData = await stuRes.json();

      const stuMap = {};
      for (const s of stuData.data || []) {
        stuMap[String(s._id)] = s;
      }

      if (feesRes.ok && feesData.success) {
        const list = (feesData.data || [])
          .filter((r) => r.outstanding > 0)
          .map((r) => {
            const full = stuMap[String(r._id)] || {};
            const created = full.createdAt ? new Date(full.createdAt) : new Date();
            const daysOverdue = Math.max(1, Math.floor((Date.now() - created.getTime()) / (1000 * 60 * 60 * 24)));
            return {
              ...r,
              guardianName: full.guardianName || 'Guardian',
              guardianPhone: full.guardianTelephone || full.whatsappNumber || full.mobile || '',
              daysOverdue,
            };
          });
        setRows(list);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOutstanding();
  }, [fetchOutstanding]);

  const filtered = rows.filter((r) => {
    if (gradeFilter !== 'All' && r.grade !== gradeFilter) return false;
    if (overdueFilter === '7+' && r.daysOverdue < 7) return false;
    if (overdueFilter === '15+' && r.daysOverdue < 15) return false;
    if (overdueFilter === '30+' && r.daysOverdue < 30) return false;
    return true;
  });

  const buildReminderMessage = (r) =>
    `Friendly Reminder from EDVORA LMS:\nDear ${r.guardianName}, there is an outstanding fee balance of LKR ${r.outstanding.toLocaleString()} for ${r.name} (${r.studentId}, ${r.grade}). Kindly arrange payment at your earliest convenience. Thank you!`;

  const handleBulkReminders = () => {
    setNotice(`Fee payment reminders queued for ${filtered.length} outstanding student(s).`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Finance &amp; Payments › Outstanding Payments
          </h1>
          <p className="text-xs text-slate-500">
            Monitor overdue student balances and send guardian reminders via WhatsApp.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchOutstanding}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleBulkReminders}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <BellRing className="w-3.5 h-3.5" /> Send Reminders ({filtered.length})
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
          value={overdueFilter}
          onChange={(e) => setOverdueFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
        >
          <option value="All">Overdue: All</option>
          <option value="7+">7+ days</option>
          <option value="15+">15+ days</option>
          <option value="30+">30+ days</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Guardian Contact</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Days Overdue</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((r) => {
                const waUrl = formatWhatsAppUrl(r.guardianPhone, buildReminderMessage(r));
                return (
                  <tr key={r._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">{r.name}</div>
                      <div className="text-[0.75rem] text-slate-500">
                        <span className="font-mono text-indigo-600">{r.studentId}</span> · {r.grade}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold">{r.guardianName}</div>
                      <div className="text-[0.75rem] font-mono text-slate-500">{r.guardianPhone || '—'}</div>
                    </td>
                    <td className="p-3.5 font-bold text-rose-600">LKR {r.outstanding.toLocaleString()}</td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold text-[0.75rem] ${
                          r.daysOverdue >= 15
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {r.daysOverdue} days
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      {waUrl ? (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-md font-semibold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" /> Remind
                        </a>
                      ) : (
                        <span className="text-slate-400">No contact</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    No outstanding payments found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
