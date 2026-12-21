import React, { useState, useMemo } from 'react';
import { Download, Activity, RefreshCw } from 'lucide-react';

const STORAGE_KEY = 'edvora_activity_logs';

const INITIAL_LOGS = [];

const DATE_OPTIONS = ['All Dates', 'Today', 'Last 7 Days', 'This Month'];

const loadLogs = () => {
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

export default function ActivityLogsView() {
  const [logs, setLogs] = useState(loadLogs);
  const [userFilter, setUserFilter] = useState('All Users');
  const [moduleFilter, setModuleFilter] = useState('All Modules');
  const [dateFilter, setDateFilter] = useState('All Dates');

  const userOptions = useMemo(() => {
    const set = new Set(['All Users']);
    logs.forEach((l) => {
      if (l.user) set.add(l.user);
    });
    return Array.from(set);
  }, [logs]);

  const moduleOptions = useMemo(() => {
    const set = new Set(['All Modules']);
    logs.forEach((l) => {
      if (l.module) set.add(l.module);
    });
    return Array.from(set);
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const now = new Date();
    return logs.filter((log) => {
      if (userFilter !== 'All Users' && log.user !== userFilter) return false;
      if (moduleFilter !== 'All Modules' && log.module !== moduleFilter) return false;

      if (dateFilter !== 'All Dates' && log.time) {
        const d = new Date(log.time);
        if (dateFilter === 'Today') {
          if (
            d.getDate() !== now.getDate() ||
            d.getMonth() !== now.getMonth() ||
            d.getFullYear() !== now.getFullYear()
          ) {
            return false;
          }
        } else if (dateFilter === 'Last 7 Days') {
          const cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (d < cutoff) return false;
        } else if (dateFilter === 'This Month') {
          if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) return false;
        }
      }
      return true;
    });
  }, [logs, userFilter, moduleFilter, dateFilter]);

  const handleExport = () => {
    const headers = ['Time', 'User', 'Action', 'Module'];
    const rows = filteredLogs.map((l) => [
      `"${new Date(l.time).toLocaleString()}"`,
      `"${(l.user || '').replace(/"/g, '""')}"`,
      `"${(l.action || '').replace(/"/g, '""')}"`,
      `"${(l.module || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRefresh = () => {
    setLogs(loadLogs());
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Security &amp; Audit › Activity Logs
          </h1>
          <p className="text-xs text-slate-500">
            Track user actions across modules with user, module, and date filtering.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            aria-label="Filter by User"
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {userOptions.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>

          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            aria-label="Filter by Module"
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {moduleOptions.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by Date"
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {DATE_OPTIONS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <button
            onClick={handleRefresh}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>

          <button
            onClick={handleExport}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-800">Activity Log Entries</h2>
          </div>
          <span className="text-xs text-slate-500">
            {filteredLogs.length} record{filteredLogs.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[0.75rem] font-semibold text-slate-600 uppercase tracking-wider">
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">User</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Module</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                    No activity logs match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                      {new Date(log.time).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                      {log.user}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{log.action}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[0.75rem] font-semibold bg-slate-100 text-slate-700">
                        {log.module}
                      </span>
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
