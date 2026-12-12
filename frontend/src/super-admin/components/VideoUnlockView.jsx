import React, { useCallback, useEffect, useState } from 'react';
import { Unlock, Search, Trash2, RefreshCw } from 'lucide-react';
import { staffApi, formatDateTime } from '../../utils/videoApi';

// Super admin: give ONE student a special time window (and optionally a few
// extra plays) for one locked video, e.g. after a special request agreed with
// the teacher. Overrides the teacher's time lock and view limit for that
// student only, until the end time.

const toLocalInput = (d) => {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
};

export default function VideoUnlockView() {
  const [teachers, setTeachers] = useState([]);
  const [teacherId, setTeacherId] = useState('');
  const [lessonSearch, setLessonSearch] = useState('');
  const [lessons, setLessons] = useState([]);
  const [lesson, setLesson] = useState(null);

  const [studentTerm, setStudentTerm] = useState('');
  const [studentResults, setStudentResults] = useState([]);
  const [student, setStudent] = useState(null);

  const [startsAt, setStartsAt] = useState(toLocalInput(new Date()));
  const [endsAt, setEndsAt] = useState(toLocalInput(Date.now() + 3 * 24 * 3600 * 1000));
  const [extraViews, setExtraViews] = useState('');
  const [reason, setReason] = useState('');

  const [grants, setGrants] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    staffApi('/super-admin/teachers/insights').then((r) => setTeachers(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const qs = new URLSearchParams();
    if (teacherId) qs.set('teacherId', teacherId);
    if (lessonSearch.trim()) qs.set('search', lessonSearch.trim());
    const t = setTimeout(() => {
      staffApi(`/super-admin/video-lessons?${qs}`).then((r) => setLessons(r.data || [])).catch(() => setLessons([]));
    }, 250);
    return () => clearTimeout(t);
  }, [teacherId, lessonSearch]);

  useEffect(() => {
    if (studentTerm.trim().length < 2) { setStudentResults([]); return undefined; }
    const t = setTimeout(() => {
      staffApi(`/super-admin/students/lookup?search=${encodeURIComponent(studentTerm.trim())}`)
        .then((r) => setStudentResults(r.data || [])).catch(() => setStudentResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [studentTerm]);

  const loadGrants = useCallback(() => {
    staffApi(`/super-admin/video-grants?status=${showAll ? 'all' : 'active'}`).then((r) => setGrants(r.data || [])).catch(() => {});
  }, [showAll]);
  useEffect(() => { loadGrants(); }, [loadGrants]);

  const submit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (!student || !lesson) { setMsg({ type: 'error', text: 'Select a student and a video.' }); return; }
    setSaving(true);
    try {
      await staffApi('/super-admin/video-grants', {
        method: 'POST',
        body: {
          studentId: student._id,
          lessonId: lesson._id,
          startsAt: new Date(startsAt).toISOString(),
          endsAt: new Date(endsAt).toISOString(),
          extraViews: extraViews === '' ? 0 : Number(extraViews),
          reason,
        },
      });
      setMsg({ type: 'ok', text: `Unlocked "${lesson.title}" for ${student.name} until ${formatDateTime(endsAt)}.` });
      setReason('');
      loadGrants();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const revoke = async (g) => {
    if (!window.confirm(`Remove the special access of ${g.student?.name} to "${g.lesson?.title}"?`)) return;
    try {
      await staffApi(`/super-admin/video-grants/${g._id}`, { method: 'DELETE' });
      loadGrants();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Special Video Access</h2>
        <p className="text-slate-500">Unlock one video for one student for a special time period. The teacher's time lock and view limit are skipped for that student only.</p>
      </div>

      <form onSubmit={submit} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="font-bold text-slate-900">1. Student</div>
          {student ? (
            <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-2">
              <span><b>{student.name}</b> · <span className="font-mono">{student.studentId}</span> · {student.mobile}</span>
              <button type="button" onClick={() => setStudent(null)} className="text-blue-700 font-semibold">Change</button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1"><Search className="w-4 h-4 text-slate-400" /><input value={studentTerm} onChange={(e) => setStudentTerm(e.target.value)} placeholder="Name, Student ID or phone" className="flex-1 px-2 py-1.5 border border-slate-200 rounded-lg" /></div>
              <div className="max-h-40 overflow-auto divide-y divide-slate-100 border border-slate-100 rounded-lg">
                {studentResults.map((s) => (
                  <button key={s._id} type="button" onClick={() => setStudent(s)} className="w-full text-left px-2 py-1.5 hover:bg-slate-50">
                    {s.name} · <span className="font-mono">{s.studentId}</span> · {s.mobile} <span className="text-slate-400">{s.registrationStatus}</span>
                  </button>
                ))}
                {studentTerm.trim().length >= 2 && !studentResults.length && <div className="p-2 text-slate-400">No students found.</div>}
              </div>
            </>
          )}

          <div className="font-bold text-slate-900 pt-2">2. Video</div>
          {lesson ? (
            <div className="flex items-center justify-between bg-violet-50 border border-violet-200 rounded-lg p-2">
              <span><b>{lesson.title}</b> · {lesson.courseTitle} · {lesson.teacherName}</span>
              <button type="button" onClick={() => setLesson(null)} className="text-violet-700 font-semibold">Change</button>
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="px-2 py-1.5 border border-slate-200 rounded-lg">
                  <option value="">All teachers</option>
                  {teachers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
                <input value={lessonSearch} onChange={(e) => setLessonSearch(e.target.value)} placeholder="Video title" className="flex-1 px-2 py-1.5 border border-slate-200 rounded-lg" />
              </div>
              <div className="max-h-48 overflow-auto divide-y divide-slate-100 border border-slate-100 rounded-lg">
                {lessons.map((l) => (
                  <button key={l._id} type="button" onClick={() => setLesson(l)} className="w-full text-left px-2 py-1.5 hover:bg-slate-50">
                    <b>{l.title}</b> · {l.courseTitle} · {l.teacherName}
                    <div className="text-slate-400">
                      {l.accessEndAt ? `Locks ${formatDateTime(l.accessEndAt)}` : 'No end date'}{l.maxViewsPerStudent ? ` · ${l.maxViewsPerStudent} views max` : ''}
                    </div>
                  </button>
                ))}
                {!lessons.length && <div className="p-2 text-slate-400">No videos found.</div>}
              </div>
            </>
          )}
        </div>

        <div className="space-y-3">
          <div className="font-bold text-slate-900">3. Special time period</div>
          <label className="block">From<input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="mt-1 w-full px-2 py-1.5 border border-slate-200 rounded-lg" /></label>
          <label className="block">Until<input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="mt-1 w-full px-2 py-1.5 border border-slate-200 rounded-lg" required /></label>
          <label className="block">Extra plays allowed (empty = unlimited inside this period)
            <input type="number" min="0" max="100" value={extraViews} onChange={(e) => setExtraViews(e.target.value)} className="mt-1 w-full px-2 py-1.5 border border-slate-200 rounded-lg" />
          </label>
          <label className="block">Reason (optional)<input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Sick on the class day, agreed with teacher" className="mt-1 w-full px-2 py-1.5 border border-slate-200 rounded-lg" /></label>
          {msg.text && <div className={`p-2 rounded-lg border ${msg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>{msg.text}</div>}
          <button type="submit" disabled={saving} className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50">
            <Unlock className="w-4 h-4" /> {saving ? 'Saving...' : 'Unlock for this student'}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-3 flex items-center justify-between">
          <div className="font-bold text-slate-900">{showAll ? 'All special unlocks' : 'Active special unlocks'}</div>
          <div className="flex gap-2">
            <label className="inline-flex items-center gap-1"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Show expired</label>
            <button type="button" onClick={loadGrants} className="px-2 py-1 border border-slate-200 rounded-lg"><RefreshCw className="w-3.5 h-3.5" /></button>
          </div>
        </div>
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-500"><tr><th className="p-2">Student</th><th>Video</th><th>Teacher</th><th>Period</th><th>Extra plays</th><th>Reason</th><th>By</th><th></th></tr></thead>
          <tbody>
            {grants.map((g) => (
              <tr key={g._id} className={`border-t border-slate-100 ${g.revokedAt || new Date(g.endsAt) < new Date() ? 'text-slate-400' : ''}`}>
                <td className="p-2">{g.student?.name} <span className="font-mono">{g.student?.studentId}</span></td>
                <td>{g.lesson?.title}<div className="text-slate-400">{g.courseTitle}</div></td>
                <td>{g.teacherName}</td>
                <td className="whitespace-nowrap">{formatDateTime(g.startsAt)}<br />{formatDateTime(g.endsAt)}</td>
                <td>{g.extraViews || 'Unlimited'}</td>
                <td>{g.reason || '-'}</td>
                <td>{g.grantedByName}</td>
                <td className="p-2 text-right">{!g.revokedAt && new Date(g.endsAt) > new Date() && (
                  <button type="button" onClick={() => revoke(g)} className="text-rose-600 inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Remove</button>
                )}{g.revokedAt && 'Removed'}</td>
              </tr>
            ))}
            {!grants.length && <tr><td colSpan={8} className="p-4 text-center text-slate-500">No special unlocks.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
