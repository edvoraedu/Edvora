import React, { useState } from 'react';
import { Lock, Unlock, ShieldAlert, RefreshCw, CheckCircle2 } from 'lucide-react';

const STORAGE_KEY = 'edvora_failed_logins';

const INITIAL_ATTEMPTS = [];

const loadAttempts = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
};

export default function FailedLoginAttemptsView() {
  const [rows, setRows] = useState(loadAttempts);
  const [notice, setNotice] = useState('');

  const persist = (next) => {
    setRows(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleUnlock = (id) => {
    const target = rows.find((r) => r.id === id);
    const next = rows.map((r) =>
      r.id === id ? { ...r, locked: false, attempts: 0 } : r
    );
    persist(next);
    if (target) {
      setNotice(`Unlocked account ${target.identifier}.`);
      setTimeout(() => setNotice(''), 3000);
    }
  };

  const handleRefresh = () => {
    setRows(loadAttempts());
  };

  const lockedCount = rows.filter((r) => r.locked).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Security &amp; Audit › Failed Login Attempts
          </h1>
          <p className="text-xs text-slate-500">
            Monitor repeated failed sign-in attempts and unlock locked student or user accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            {lockedCount} Locked
          </span>
          <button
            onClick={handleRefresh}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <h2 className="text-sm font-semibold text-slate-800">Failed Login Attempts</h2>
          </div>
          <span className="text-xs text-slate-500">
            {rows.length} record{rows.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[0.75rem] font-semibold text-slate-600 uppercase tracking-wider">
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Student ID / Email</th>
                <th className="px-4 py-2.5">Attempts</th>
                <th className="px-4 py-2.5">Locked?</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No failed login attempts recorded.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                      {new Date(row.time).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">
                      {row.identifier}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      {row.attempts}
                    </td>
                    <td className="px-4 py-2.5">
                      {row.locked ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.75rem] font-semibold bg-rose-50 text-rose-700">
                          <Lock className="w-3 h-3" /> Yes
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.75rem] font-semibold bg-emerald-50 text-emerald-700">
                          <Unlock className="w-3 h-3" /> No
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {row.locked ? (
                        <button
                          onClick={() => handleUnlock(row.id)}
                          className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[0.75rem] font-semibold inline-flex items-center gap-1 shadow-sm"
                        >
                          <Unlock className="w-3 h-3" /> Unlock
                        </button>
                      ) : (
                        <span className="text-[0.75rem] text-slate-400 font-medium">Unlocked</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
