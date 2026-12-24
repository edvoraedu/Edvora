import React, { useEffect, useMemo, useState } from 'react';
import { classTypeLabel } from '../../utils/classType';
import { RefreshCw, ArrowLeft, Video, Users, Radio, BookOpen, Lock, Search } from 'lucide-react';
import { staffApi, formatDateTime, formatDuration } from '../../utils/videoApi';
import SafeImage from '../../components/SafeImage';

// Super admin: full, read-only view of every teacher's classes, videos,
// students and live classes. Nothing here writes data a teacher can see,
// so teachers cannot tell this page was opened.

const TONES = {
  slate: ['bg-slate-50', 'text-slate-600', 'text-slate-900'],
  blue: ['bg-blue-50', 'text-blue-600', 'text-blue-900'],
  violet: ['bg-violet-50', 'text-violet-600', 'text-violet-900'],
  emerald: ['bg-emerald-50', 'text-emerald-600', 'text-emerald-900'],
  amber: ['bg-amber-50', 'text-amber-600', 'text-amber-900'],
  rose: ['bg-rose-50', 'text-rose-600', 'text-rose-900'],
};
const Stat = ({ label, value, tone = 'slate' }) => {
  const [bg, sub, main] = TONES[tone] || TONES.slate;
  return (
    <div className={`rounded-lg p-2 ${bg}`}>
      <div className={`text-[0.6875rem] ${sub}`}>{label}</div>
      <div className={`text-base font-bold ${main}`}>{value}</div>
    </div>
  );
};

const accessText = (l) => {
  const parts = [];
  if (l.accessStartAt) parts.push(`from ${formatDateTime(l.accessStartAt)}`);
  if (l.accessEndAt) parts.push(`until ${formatDateTime(l.accessEndAt)}`);
  if (l.maxViewsPerStudent) parts.push(`${l.maxViewsPerStudent} views max`);
  return parts.join(' · ') || 'No limits';
};

function TeacherDetail({ teacherId, onBack }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('courses');
  const [studentSearch, setStudentSearch] = useState('');

  useEffect(() => {
    staffApi(`/super-admin/teachers/${teacherId}/insights`).then((r) => setData(r.data)).catch((e) => setError(e.message));
  }, [teacherId]);

  const students = useMemo(() => {
    if (!data) return [];
    const q = studentSearch.trim().toLowerCase();
    return data.students.filter((s) => !q || [s.name, s.studentId, s.email, s.mobile, s.promoCode].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [data, studentSearch]);

  if (error) return <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3">{error}</div>;
  if (!data) return <div className="text-slate-500">Loading...</div>;

  const { teacher, courses, liveClasses } = data;
  const videoCount = courses.reduce((n, c) => n + c.lessons.filter((l) => l.hasVideo).length, 0);
  const activeStudents = new Set(data.students.filter((s) => ['approved', 'active', 'completed'].includes(s.enrollmentStatus)).map((s) => String(s._id))).size;

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-blue-600 font-semibold"><ArrowLeft className="w-4 h-4" /> All teachers</button>
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-4 items-center">
        <SafeImage
          src={teacher.profileImage}
          width={200}
          className="w-16 h-16 rounded-xl object-cover"
          fallback={<div className="w-16 h-16 rounded-xl bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xl">{(teacher.name || '?').charAt(0)}</div>}
        />
        <div className="flex-1 min-w-[12.5rem]">
          <div className="text-base font-bold text-slate-900">{teacher.name} {teacher.nameSinhala && <span className="text-slate-500 font-normal">({teacher.nameSinhala})</span>}</div>
          <div className="text-slate-500">{[teacher.email, teacher.phone, teacher.subjectStream].filter(Boolean).join(' · ')}</div>
          {teacher.qualifications && <div className="text-slate-500">{teacher.qualifications}</div>}
        </div>
        <div className="grid grid-cols-4 gap-2 min-w-[20rem]">
          <Stat label="Courses" value={courses.length} tone="blue" />
          <Stat label="Videos" value={videoCount} tone="violet" />
          <Stat label="Students" value={activeStudents} tone="emerald" />
          <Stat label="Live classes" value={liveClasses.length} tone="amber" />
        </div>
      </div>

      <div className="flex gap-2">
        {[['courses', 'Courses & videos', BookOpen], ['students', 'Students', Users], ['live', 'Live classes', Radio]].map(([id, label, Icon]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`px-3 py-1.5 rounded-full border font-semibold inline-flex items-center gap-1 ${tab === id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600'}`}>
            {React.createElement(Icon, { className: "w-3.5 h-3.5" })} {label}
          </button>
        ))}
      </div>

      {tab === 'courses' && (
        <div className="space-y-3">
          {courses.map((c) => (
            <div key={c._id} className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="p-3 border-b border-slate-100 flex flex-wrap justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{c.title}</div>
                  <div className="text-slate-500">{[c.subject, c.grade, c.medium, classTypeLabel(c.classType)].filter(Boolean).join(' · ')} · {c.status}{c.price ? ` · LKR ${c.price}` : ''}</div>
                </div>
                <div className="text-slate-600">{c.studentCount} students{c.pendingCount ? ` · ${c.pendingCount} pending` : ''}</div>
              </div>
              <table className="w-full text-left">
                <thead className="text-slate-500"><tr><th className="p-2">Lesson</th><th>Topic</th><th>Video</th><th>Access rules</th><th>Viewers</th><th>Plays</th><th>Watch hrs</th><th>Avg %</th></tr></thead>
                <tbody>
                  {c.lessons.map((l) => (
                    <tr key={l._id} className="border-t border-slate-100">
                      <td className="p-2 font-semibold">{l.title}<div className="text-slate-400 font-normal">{l.status}{l.durationSeconds ? ` · ${formatDuration(l.durationSeconds)}` : ''}</div></td>
                      <td>{l.topic || '-'}</td>
                      <td>{l.hasVideo ? <a href={l.youtubeUrl} target="_blank" rel="noreferrer" className="text-blue-600 inline-flex items-center gap-1"><Video className="w-3.5 h-3.5" /> Open</a> : '-'}</td>
                      <td className="text-slate-600">{(l.accessStartAt || l.accessEndAt || l.maxViewsPerStudent) ? <span className="inline-flex items-center gap-1"><Lock className="w-3 h-3" />{accessText(l)}</span> : 'No limits'}</td>
                      <td>{l.stats?.students ?? 0}</td><td>{l.stats?.views ?? 0}</td><td>{l.stats?.watchHours ?? 0}</td><td>{l.stats?.avgCompletion ?? 0}</td>
                    </tr>
                  ))}
                  {!c.lessons.length && <tr><td colSpan={8} className="p-3 text-slate-400">No lessons yet.</td></tr>}
                </tbody>
              </table>
            </div>
          ))}
          {!courses.length && <p className="text-slate-500">This teacher has no courses.</p>}
        </div>
      )}

      {tab === 'students' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-3 flex items-center gap-2"><Search className="w-4 h-4 text-slate-400" /><input value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} placeholder="Search students..." className="flex-1 px-2 py-1.5 border border-slate-200 rounded-lg" /></div>
          <table className="w-full text-left">
            <thead className="text-slate-500 bg-slate-50"><tr><th className="p-2">Student</th><th>Student ID</th><th>Contact</th><th>Promo</th><th>Course</th><th>Enrollment</th><th>Since</th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={`${s._id}-${s.courseId}`} className="border-t border-slate-100">
                  <td className="p-2 font-semibold">{s.name}</td><td className="font-mono">{s.studentId}</td>
                  <td>{s.mobile}<div className="text-slate-500">{s.email}</div></td>
                  <td className="font-mono">{s.promoCode || '-'}</td><td>{s.courseTitle}</td><td>{s.enrollmentStatus}</td>
                  <td>{formatDateTime(s.enrolledAt)}</td>
                </tr>
              ))}
              {!students.length && <tr><td colSpan={7} className="p-4 text-center text-slate-500">No students.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'live' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <table className="w-full text-left">
            <thead className="text-slate-500 bg-slate-50"><tr><th className="p-2">Class</th><th>Starts</th><th>Duration</th><th>Status</th><th>Zoom</th><th>Joins</th><th>Students joined</th></tr></thead>
            <tbody>
              {liveClasses.map((l) => (
                <tr key={l._id} className="border-t border-slate-100">
                  <td className="p-2 font-semibold">{l.title}</td><td>{formatDateTime(l.startAt)}</td><td>{l.durationMinutes} min</td><td>{l.status}</td>
                  <td>{l.zoomJoinUrl ? <a href={l.zoomJoinUrl} target="_blank" rel="noreferrer" className="text-blue-600">Link</a> : '-'}{l.zoomMeetingId && <div className="text-slate-500">ID {l.zoomMeetingId}{l.zoomPasscode ? ` / ${l.zoomPasscode}` : ''}</div>}</td>
                  <td>{l.joinCount}</td><td>{l.uniqueStudents}</td>
                </tr>
              ))}
              {!liveClasses.length && <tr><td colSpan={7} className="p-4 text-center text-slate-500">No live classes.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function TeacherInsightsView() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');

  const load = () => {
    setError('');
    staffApi('/super-admin/teachers/insights').then((r) => setList(r.data || [])).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const shown = (list || []).filter((t) => !search.trim() || `${t.name} ${t.nameSinhala} ${t.email}`.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="space-y-4 text-xs">
      {selected ? <TeacherDetail teacherId={selected} onBack={() => setSelected(null)} /> : (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">All Teachers - Full View</h2>
              <p className="text-slate-500">Every teacher's classes, videos, students and live classes. Read only; teachers are not notified.</p>
            </div>
            <button type="button" onClick={load} className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5" /> Refresh</button>
          </div>
          <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 max-w-md"><Search className="w-4 h-4 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search teachers..." className="flex-1 px-2 py-1" /></div>
          {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3">{error}</div>}
          {!list && !error && <div className="text-slate-500">Loading...</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {shown.map((t) => (
              <button key={t._id} type="button" onClick={() => setSelected(t._id)} className="text-left bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-blue-400 transition">
                <div className="flex items-center gap-3 mb-3">
                  <SafeImage
                    src={t.profileImage}
                    width={200}
                    className="w-11 h-11 rounded-lg object-cover"
                    fallback={<div className="w-11 h-11 rounded-lg bg-blue-100 text-blue-700 font-bold flex items-center justify-center">{(t.name || '?').charAt(0)}</div>}
                  />
                  <div>
                    <div className="font-bold text-slate-900">{t.name}</div>
                    <div className="text-slate-500">{t.subjectStream || t.email}</div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Stat label="Courses" value={t.courses} tone="blue" />
                  <Stat label="Videos" value={t.videos} tone="violet" />
                  <Stat label="Students" value={t.students} tone="emerald" />
                  <Stat label="Pending" value={t.pendingStudents} tone="amber" />
                  <Stat label="Live classes" value={t.liveClasses} tone="rose" />
                  <Stat label="Video plays" value={t.videoViews} tone="slate" />
                </div>
              </button>
            ))}
          </div>
          {list && !shown.length && <p className="text-slate-500">No teachers found.</p>}
        </>
      )}
    </div>
  );
}
