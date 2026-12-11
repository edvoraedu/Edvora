import React, { useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import useVideoActivity from '../../components/video/useVideoActivity';
import {
  OverviewCards, ActivityTable, FailureStudentsPanel, ProblemVideosPanel, MostViewedPanel, ErrorCodesPanel, CsvButton, Pager,
} from '../../components/video/VideoMonitoringParts';
import { formatDateTime } from '../../utils/videoApi';

export default function VideoMonitoringView() {
  const [search, setSearch] = useState('');
  const [onlyFailures, setOnlyFailures] = useState(false);
  const { stats, rows, total, page, setPage, loading, error, reload } = useVideoActivity({
    statsPath: '/super-admin/videos/statistics',
    activityPath: '/super-admin/videos/activity',
    filters: { search, onlyFailures },
  });

  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Video Activity Monitoring</h2>
          <p className="text-slate-500">All lesson video playback across Edvora, from real student sessions.</p>
        </div>
        <button type="button" onClick={reload} className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3">{error}</div>}
      {stats && <OverviewCards overview={stats.overview} activeSessions={stats.activeSessions} />}

      {stats && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MostViewedPanel rows={stats.mostViewedCourses} />
            <FailureStudentsPanel rows={stats.studentsWithFailures} />
            <ProblemVideosPanel rows={stats.problemVideos} />
            <ErrorCodesPanel rows={stats.errorCodes} />
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-2">Recent playback errors</h3>
            {stats.recentErrors?.length ? (
              <table className="w-full text-left">
                <thead className="text-slate-500"><tr><th className="py-1">When</th><th>Student</th><th>Lesson</th><th>Error</th></tr></thead>
                <tbody>
                  {stats.recentErrors.map((e) => (
                    <tr key={e._id} className="border-t border-slate-100">
                      <td className="py-1.5 whitespace-nowrap">{formatDateTime(e.lastErrorAt)}</td>
                      <td>{e.studentName} <span className="text-slate-500">({e.studentIdNumber})</span></td>
                      <td>{e.lessonTitle} <span className="text-slate-500">· {e.courseName}</span></td>
                      <td className="text-rose-600">{e.lastError}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-slate-500">No errors recorded.</p>}
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student name or ID" className="pl-8 pr-2.5 py-2 border border-slate-200 rounded-lg bg-white w-56" />
        </div>
        <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
          <input type="checkbox" checked={onlyFailures} onChange={(e) => setOnlyFailures(e.target.checked)} /> Only students with failures
        </label>
        <div className="ml-auto"><CsvButton rows={rows} filename="edvora-video-activity.csv" /></div>
      </div>
      <ActivityTable rows={rows} loading={loading} />
      <Pager total={total} page={page} setPage={setPage} />
    </div>
  );
}
