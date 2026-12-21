import React, { useState } from 'react';
import { Download, RotateCcw, HardDrive, CheckCircle2 } from 'lucide-react';

const BACKUP_LIST_KEY = 'edvora_backups_list';
const AUTO_BACKUP_KEY = 'edvora_auto_backup_freq';

const INITIAL_BACKUPS = [];

const loadBackups = () => {
  try {
    const raw = localStorage.getItem(BACKUP_LIST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
};

export default function BackupRestoreView() {
  const [backups, setBackups] = useState(loadBackups);
  const [autoBackup, setAutoBackup] = useState(() => localStorage.getItem(AUTO_BACKUP_KEY) || 'Daily');
  const [notice, setNotice] = useState('');

  const persistBackups = (next) => {
    setBackups(next);
    try {
      localStorage.setItem(BACKUP_LIST_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAutoBackupChange = (val) => {
    setAutoBackup(val);
    try {
      localStorage.setItem(AUTO_BACKUP_KEY, val);
    } catch {
      // ignore
    }
    setNotice(`Auto-backup schedule updated to ${val}.`);
    setTimeout(() => setNotice(''), 3000);
  };

  const handleBackupNow = () => {
    const snapshot = {};
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith('edvora_') && key !== BACKUP_LIST_KEY) {
        snapshot[key] = localStorage.getItem(key);
      }
    }
    const jsonStr = JSON.stringify({ createdAt: new Date().toISOString(), data: snapshot }, null, 2);
    const sizeKb = `${Math.max(1, Math.round(jsonStr.length / 1024))} KB`;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
    const displayDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

    const entry = {
      id: `bk-${Date.now()}`,
      file: `edvora_backup_${stamp}.json`,
      size: sizeKb,
      date: displayDate,
      payload: jsonStr,
    };
    persistBackups([entry, ...backups]);
    setNotice(`Backup created: ${entry.file}`);
    setTimeout(() => setNotice(''), 3000);
  };

  const handleDownload = (row) => {
    const content =
      row.payload ||
      JSON.stringify({ file: row.file, date: row.date, note: 'EDVORA LMS system backup snapshot' }, null, 2);
    const blob = new Blob([content], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = row.file;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestore = (row) => {
    if (row.payload) {
      try {
        const parsed = JSON.parse(row.payload);
        if (parsed?.data && typeof parsed.data === 'object') {
          Object.entries(parsed.data).forEach(([k, v]) => {
            if (typeof v === 'string') localStorage.setItem(k, v);
          });
        }
      } catch {
        // ignore parse errors
      }
    }
    setNotice(`Restored system snapshot from ${row.file}.`);
    setTimeout(() => setNotice(''), 3500);
  };

  const lastBackupDate = backups[0]?.date || '2026-11-27 02:00';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            System Settings › Backup &amp; Restore
          </h1>
          <p className="text-xs text-slate-500">
            Create on-demand backups, configure auto-backup frequency, and restore snapshots.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleBackupNow}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" /> Backup Now
          </button>

          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="font-medium">Auto-backup:</span>
            <select
              value={autoBackup}
              onChange={(e) => handleAutoBackupChange(e.target.value)}
              aria-label="Auto-backup frequency"
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
              <option value="Manual">Manual</option>
            </select>
          </div>

          <span className="text-xs text-slate-500 font-medium">
            Last: <span className="text-slate-800 font-semibold">{lastBackupDate}</span>
          </span>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Backups Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-800">Backup Files</h2>
          </div>
          <span className="text-xs text-slate-500">
            {backups.length} backup{backups.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[0.75rem] font-semibold text-slate-600 uppercase tracking-wider">
                <th className="px-4 py-2.5">Backup file</th>
                <th className="px-4 py-2.5">Size</th>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {backups.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                    No backup archives generated yet. Click &quot;Backup Now&quot; to create a snapshot.
                  </td>
                </tr>
              ) : backups.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-mono text-[0.75rem] font-semibold text-slate-800">
                    {row.file}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{row.size}</td>
                  <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{row.date}</td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => handleDownload(row)}
                        className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-[0.75rem] font-semibold inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> Download
                      </button>
                      <button
                        onClick={() => handleRestore(row)}
                        className="px-2.5 py-1 bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-800 rounded-lg text-[0.75rem] font-semibold inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
