import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Download } from 'lucide-react';
import { formatDuration, formatClock, formatDateTime, downloadActivityCsv } from '../../utils/videoApi';

export function StatCard({ label, value, tone = 'slate', hint }) {
  const tones = {
    slate: 'text-slate-900',
    green: 'text-emerald-600',
    red: 'text-rose-600',
    amber: 'text-amber-600',
    violet: 'text-violet-600',
  };
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
      <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{label}</div>
      <div className={`text-xl font-bold mt-1 tabular-nums ${tones[tone] || tones.slate}`}>{value}</div>
      {hint && <div className="text-[11px] text-slate-400 mt-0.5">{hint}</div>}
    </div>
  );
}

export function OverviewCards({ overview = {}, activeSessions }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <StatCard label="Play attempts (student clicks)" value={overview.totalViews || 0} />
      <StatCard label="Successful playbacks" value={overview.successfulPlaybacks || 0} tone="green" />
      <StatCard label="Failed playbacks" value={overview.failedPlaybacks || 0} tone="red" />
      <StatCard label="Technical retries" value={overview.technicalRetries || 0} tone="amber" hint="Automatic, not student clicks" />
      {activeSessions !== undefined && <StatCard label="Watching now" value={activeSessions} tone="violet" />}
      <StatCard label="Total watch time" value={formatDuration(overview.totalWatchDuration || 0)} />
      <StatCard label="Avg. completion" value={`${overview.avgCompletion || 0}%`} />
      <StatCard label="Students" value={overview.uniqueStudents || 0} />
      <StatCard label="Capture warnings" value={overview.securityEvents || 0} tone="red" hint="PrintScreen / DevTools shortcuts" />
    </div>
  );
}

function ActivityRow({ r }) {
  const [open, setOpen] = useState(false);
  const repeatedFailures = r.failedPlaybacks >= 2;
  return (
    <>
      <tr className={`${repeatedFailures ? 'bg-rose-50/60' : ''} hover:bg-slate-50 cursor-pointer`} onClick={() => setOpen(!open)}>
        <td className="p-2.5">{open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}</td>
        <td className="p-2.5"><div className="font-semibold text-slate-900">{r.studentName}</div><div className="text-slate-500">{r.studentIdNumber}</div></td>
        <td className="p-2.5"><div className="font-semibold text-slate-800">{r.lessonTitle}</div><div className="text-slate-500">{r.courseName}</div></td>
        <td className="p-2.5 text-center tabular-nums font-semibold">{r.userInitiatedAttempts}</td>
        <td className="p-2.5 text-center tabular-nums text-amber-600">{r.technicalRetries}</td>
        <td className="p-2.5 text-center tabular-nums text-emerald-600">{r.successfulPlaybacks}</td>
        <td className={`p-2.5 text-center tabular-nums ${r.failedPlaybacks ? 'text-rose-600 font-bold' : ''}`}>{r.failedPlaybacks}</td>
        <td className="p-2.5 tabular-nums">{formatDuration(r.totalWatchDuration)}</td>
        <td className="p-2.5">
          <div className="flex items-center gap-1.5">
            <div className="w-14 h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${r.completionPercentage}%` }} /></div>
            <span className="tabular-nums">{r.completionPercentage}%</span>
          </div>
        </td>
        <td className="p-2.5 whitespace-nowrap">{formatDateTime(r.lastAccessAt)}</td>
      </tr>
      {open && (
        <tr className="bg-slate-50">
          <td />
          <td colSpan={9} className="p-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
              <div><span className="text-slate-500">First access:</span> {formatDateTime(r.firstAccessAt)}</div>
              <div><span className="text-slate-500">Last position:</span> {formatClock(r.lastWatchPosition)}</div>
              <div><span className="text-slate-500">Recovered errors:</span> {r.technicalErrors}</div>
              <div><span className="text-slate-500">Capture warnings:</span> {r.securityEvents}{r.lastSecurityEvent ? ` (${r.lastSecurityEvent})` : ''}</div>
            </div>
            {r.errorLog?.length ? (
              <table className="w-full text-left">
                <thead className="text-slate-500"><tr><th className="py-1">Time</th><th>Error</th><th>Details</th><th>At</th><th>Result</th></tr></thead>
                <tbody>
                  {[...r.errorLog].reverse().map((e, i) => (
                    <tr key={i} className="border-t border-slate-200">
                      <td className="py-1 whitespace-nowrap">{formatDateTime(e.at)}</td>
                      <td className="font-mono">{e.code}</td>
                      <td>{e.message}</td>
                      <td>{formatClock(e.position)}</td>
                      <td className={e.fatal ? 'text-rose-600 font-semibold' : 'text-amber-600'}>{e.fatal ? 'Playback failed' : 'Auto-retried'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-slate-500">No playback errors recorded.</div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

export function ActivityTable({ rows, loading }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
          <tr>
            <th className="p-2.5 w-6" />
            <th className="p-2.5">Student</th>
            <th className="p-2.5">Lesson / Course</th>
            <th className="p-2.5 text-center" title="Times the student pressed Play">Play clicks</th>
            <th className="p-2.5 text-center" title="Automatic retries after a technical error">Tech retries</th>
            <th className="p-2.5 text-center">Success</th>
            <th className="p-2.5 text-center">Failed</th>
            <th className="p-2.5">Watched</th>
            <th className="p-2.5">Completion</th>
            <th className="p-2.5">Last access</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {loading ? (
            <tr><td colSpan={10} className="p-6 text-center text-slate-500">Loading...</td></tr>
          ) : rows.length === 0 ? (
            <tr><td colSpan={10} className="p-6 text-center text-slate-500">No video activity found for these filters.</td></tr>
          ) : rows.map((r) => <ActivityRow key={r._id} r={r} />)}
        </tbody>
      </table>
    </div>
  );
}

export function FailureStudentsPanel({ rows = [] }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
      <h3 className="text-sm font-bold text-slate-900 mb-2">Students with repeated playback failures</h3>
      {rows.length === 0 ? <p className="text-xs text-slate-500">None. Nice.</p> : (
        <table className="w-full text-xs text-left">
          <thead className="text-slate-500"><tr><th className="py-1">Student</th><th className="text-center">Clicks</th><th className="text-center">Retries</th><th className="text-center">Failed</th><th>Last error</th></tr></thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s._id} className="border-t border-slate-100">
                <td className="py-1.5"><div className="font-semibold">{s.studentName}</div><div className="text-slate-500">{s.studentIdNumber}</div></td>
                <td className="text-center">{s.totalAttempts}</td>
                <td className="text-center text-amber-600">{s.totalRetries}</td>
                <td className="text-center text-rose-600 font-bold">{s.totalFailures}</td>
                <td className="text-slate-600">{s.lastError}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function ProblemVideosPanel({ rows = [] }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
      <h3 className="text-sm font-bold text-slate-900 mb-2">Videos with frequent technical errors</h3>
      {rows.length === 0 ? <p className="text-xs text-slate-500">No video errors recorded.</p> : (
        <table className="w-full text-xs text-left">
          <thead className="text-slate-500"><tr><th className="py-1">Video</th><th className="text-center">Clicks</th><th className="text-center">Failed</th><th className="text-center">Recovered</th><th className="text-center">Failure rate</th></tr></thead>
          <tbody>
            {rows.map((v) => (
              <tr key={v._id} className="border-t border-slate-100">
                <td className="py-1.5"><div className="font-semibold">{v.lessonTitle}</div><div className="text-slate-500">{v.courseName}</div></td>
                <td className="text-center">{v.attempts}</td>
                <td className="text-center text-rose-600 font-bold">{v.failures}</td>
                <td className="text-center text-amber-600">{v.technicalErrors}</td>
                <td className={`text-center font-semibold ${v.failureRate >= 30 ? 'text-rose-600' : 'text-slate-700'}`}>{v.failureRate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function MostViewedPanel({ rows = [] }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
      <h3 className="text-sm font-bold text-slate-900 mb-2">Most viewed courses</h3>
      {rows.length === 0 ? <p className="text-xs text-slate-500">No views yet.</p> : (
        <table className="w-full text-xs text-left">
          <thead className="text-slate-500"><tr><th className="py-1">Course</th><th className="text-center">Play clicks</th><th className="text-center">Students</th><th>Watch time</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c._id} className="border-t border-slate-100">
                <td className="py-1.5 font-semibold">{c.courseName}</td>
                <td className="text-center">{c.views}</td>
                <td className="text-center">{c.uniqueStudents}</td>
                <td>{formatDuration(c.watchSeconds)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function ErrorCodesPanel({ rows = [] }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
      <h3 className="text-sm font-bold text-slate-900 mb-2">Error types</h3>
      {rows.length === 0 ? <p className="text-xs text-slate-500">No errors recorded.</p> : (
        <table className="w-full text-xs text-left">
          <thead className="text-slate-500"><tr><th className="py-1">Error</th><th className="text-center">Count</th><th className="text-center">Ended in failure</th><th>Last seen</th></tr></thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e._id} className="border-t border-slate-100">
                <td className="py-1.5 font-mono">{e._id}</td>
                <td className="text-center">{e.count}</td>
                <td className="text-center text-rose-600">{e.fatal}</td>
                <td>{formatDateTime(e.lastAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function CsvButton({ rows, filename }) {
  return (
    <button
      type="button"
      disabled={!rows.length}
      onClick={() => downloadActivityCsv(rows, filename)}
      className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
    >
      <Download className="w-3.5 h-3.5" /> Export report (CSV)
    </button>
  );
}

export function Pager({ total, page, setPage, limit = 50 }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-2 text-xs">
      <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-50">Previous</button>
      <span>Page {page} of {pages}</span>
      <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-50">Next</button>
    </div>
  );
}
