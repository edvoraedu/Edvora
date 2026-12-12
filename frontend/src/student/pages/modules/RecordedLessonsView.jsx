import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Play, Lock, X, AlertTriangle, RefreshCw, CheckCircle2, Video, Search, Clock, Eye } from 'lucide-react';
import SecureVideoPlayer from '../../../components/SecureVideoPlayer';
import { studentApi, studentImageUrl, formatDuration } from '../../../utils/videoApi';

// Student: recorded lesson videos of the teachers the student is enrolled with.
// Filters by teacher, subject and topic. Shows each video's lock state
// (time period / remaining views) set by the teacher.

const LOCK_TEXT = {
  ACCESS_EXPIRED: 'කාල සීමාව අවසන්',
  NOT_YET_OPEN: 'තවම විවෘත කර නැත',
  VIEW_LIMIT_REACHED: 'නැරඹුම් වාර අවසන්',
};

const fmtDate = (d) => (d ? new Date(d).toLocaleString('si-LK', { dateStyle: 'medium', timeStyle: 'short' }) : '');

// Thumbnail fetched with the student's token (YouTube thumbnails would reveal the video id)
function LessonThumb({ lesson, locked }) {
  const [src, setSrc] = useState(lesson.customThumbnail || '');
  useEffect(() => {
    if (lesson.customThumbnail) return undefined;
    let url = '';
    let cancelled = false;
    studentImageUrl(`/students/videos/${lesson._id}/thumbnail`)
      .then((u) => {
        url = u;
        if (!cancelled) setSrc(u);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [lesson._id, lesson.customThumbnail]);

  return (
    <div className="relative h-36 bg-slate-900 flex items-center justify-center overflow-hidden">
      {src && <img src={src} alt="" draggable="false" className={`absolute inset-0 w-full h-full object-cover ${locked ? 'opacity-30 grayscale' : 'opacity-85'}`} />}
      <span className="relative w-11 h-11 rounded-full bg-black/50 flex items-center justify-center">
        {locked ? <Lock className="w-5 h-5 text-white" /> : <Play className="w-5 h-5 text-white ml-0.5" />}
      </span>
      {lesson.durationSeconds > 0 && (
        <span className="absolute bottom-1.5 right-1.5 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
          {formatDuration(lesson.durationSeconds)}
        </span>
      )}
      {lesson.topic && (
        <span className="absolute top-1.5 left-1.5 bg-blue-600/90 text-white text-[10px] px-1.5 py-0.5 rounded">{lesson.topic}</span>
      )}
    </div>
  );
}

function AccessLine({ access }) {
  if (!access) return null;
  if (access.locked) {
    return <div className="text-rose-600 font-semibold flex items-center gap-1"><Lock className="w-3.5 h-3.5" /> {LOCK_TEXT[access.code] || 'Lock කර ඇත'}</div>;
  }
  const bits = [];
  if (access.specialAccess) {
    bits.push(<span key="sp" className="text-emerald-700">විශේෂ අවසරය: {fmtDate(access.specialAccess.endsAt)} දක්වා</span>);
  } else {
    if (access.accessEndAt) bits.push(<span key="end" className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {fmtDate(access.accessEndAt)} දක්වා</span>);
    if (access.viewsLeft !== null && access.viewsLeft !== undefined) bits.push(<span key="v" className="inline-flex items-center gap-1"><Eye className="w-3 h-3" /> තව වාර {access.viewsLeft}ක්</span>);
  }
  if (!bits.length) return null;
  return <div className="text-slate-500 flex flex-wrap gap-x-3 gap-y-1">{bits}</div>;
}

export default function RecordedLessonsView() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [active, setActive] = useState(null); // { lesson, course }
  const [teacher, setTeacher] = useState('all');
  const [subject, setSubject] = useState('all');
  const [topic, setTopic] = useState('all');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi('/students/videos/library');
      setCourses(res.data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateLocalProgress = useCallback((lessonId, pct) => {
    setCourses((prev) => prev.map((c) => ({
      ...c,
      lessons: c.lessons.map((l) => (l._id === lessonId
        ? { ...l, progress: { ...(l.progress || {}), completionPercentage: Math.max(pct, l.progress?.completionPercentage || 0) } }
        : l)),
    })));
  }, []);

  const teachers = useMemo(() => {
    const m = new Map();
    courses.forEach((c) => { if (c.teacher) m.set(String(c.teacher._id), c.teacher); });
    return Array.from(m.values());
  }, [courses]);
  const subjects = useMemo(() => Array.from(new Set(courses.map((c) => c.subject).filter(Boolean))), [courses]);
  const topics = useMemo(() => Array.from(new Set(courses.flatMap((c) => c.lessons.map((l) => l.topic)).filter(Boolean))), [courses]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses
      .filter((c) => teacher === 'all' || String(c.teacher?._id) === teacher)
      .filter((c) => subject === 'all' || c.subject === subject)
      .map((c) => ({
        ...c,
        lessons: c.lessons.filter((l) => (topic === 'all' || l.topic === topic)
          && (!q || `${l.title} ${l.topic} ${l.description || ''}`.toLowerCase().includes(q))),
      }))
      .filter((c) => c.lessons.length > 0);
  }, [courses, teacher, subject, topic, search]);

  if (loading) {
    return (
      <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-xs text-slate-500">
        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" /> ඔබගේ පාඩම් වීඩියෝ පූරණය වෙමින්...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-xl border border-rose-200 text-center text-xs space-y-3">
        <AlertTriangle className="w-6 h-6 text-rose-500 mx-auto" />
        <p className="text-slate-700">{error}</p>
        <button type="button" onClick={load} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">නැවත උත්සාහ කරන්න</button>
      </div>
    );
  }

  const chip = (on) => `px-3 py-1.5 rounded-full border font-semibold whitespace-nowrap ${on ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 bg-white text-slate-600'}`;

  return (
    <div className="space-y-4 text-xs">
      {active && (
        <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-bold text-sm text-slate-900 truncate">{active.lesson.title}</div>
              <div className="text-slate-500">{active.course.title}{active.course.teacher ? ` · ${active.course.teacher.nameSinhala || active.course.teacher.name}` : ''}</div>
            </div>
            <button type="button" onClick={() => setActive(null)} className="p-1.5 text-slate-500 hover:text-slate-800" aria-label="වසන්න">
              <X className="w-4 h-4" />
            </button>
          </div>
          <SecureVideoPlayer
            key={active.lesson._id}
            lessonId={active.lesson._id}
            title={active.lesson.title}
            onProgress={(pct) => updateLocalProgress(active.lesson._id, pct)}
            onLocked={load}
          />
          <AccessLine access={active.lesson.access} />
          {active.lesson.description && <p className="text-slate-600 whitespace-pre-line">{active.lesson.description}</p>}
          <p className="text-[11px] text-slate-400 flex items-center gap-1">
            <Lock className="w-3 h-3" /> පාඩම් වීඩියෝ ඔබගේ පුද්ගලික අධ්‍යයනය සඳහා පමණි. Screen Record කිරීම හෝ බෙදාගැනීම තහනම් වන අතර වීඩියෝවේ ඔබගේ නම සහ ID සටහන් වේ.
          </p>
        </div>
      )}

      {courses.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500 space-y-2">
          <Video className="w-6 h-6 mx-auto text-slate-400" />
          <p>තවම පාඩම් වීඩියෝ නැත. ඔබ පාඨමාලාවකට අනුමත වී ගුරුවරයා වීඩියෝ එක් කළ පසු ඒවා මෙහි පෙන්වයි.</p>
        </div>
      ) : (
        <>
          <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="වීඩියෝ සොයන්න..." className="flex-1 px-2 py-1.5 border border-slate-200 rounded-lg" />
            </div>
            {teachers.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <span className="text-slate-500 self-center shrink-0">ගුරුවරයා:</span>
                <button type="button" onClick={() => setTeacher('all')} className={chip(teacher === 'all')}>සියල්ල</button>
                {teachers.map((t) => <button key={t._id} type="button" onClick={() => setTeacher(String(t._id))} className={chip(teacher === String(t._id))}>{t.nameSinhala || t.name}</button>)}
              </div>
            )}
            {subjects.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <span className="text-slate-500 self-center shrink-0">විෂය:</span>
                <button type="button" onClick={() => setSubject('all')} className={chip(subject === 'all')}>සියල්ල</button>
                {subjects.map((s) => <button key={s} type="button" onClick={() => setSubject(s)} className={chip(subject === s)}>{s}</button>)}
              </div>
            )}
            {topics.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <span className="text-slate-500 self-center shrink-0">මාතෘකාව:</span>
                <button type="button" onClick={() => setTopic('all')} className={chip(topic === 'all')}>සියල්ල</button>
                {topics.map((t) => <button key={t} type="button" onClick={() => setTopic(t)} className={chip(topic === t)}>{t}</button>)}
              </div>
            )}
          </div>

          {visible.length === 0 && <div className="bg-white p-6 rounded-xl border border-slate-200 text-center text-slate-500">මෙම පෙරහන් වලට ගැළපෙන වීඩියෝ නැත.</div>}

          {visible.map((course) => (
            <div key={course._id} className="space-y-2">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h3 className="font-bold text-slate-900 text-sm">{course.title}</h3>
                <span className="text-slate-500">{[course.subject, course.teacher ? (course.teacher.nameSinhala || course.teacher.name) : ''].filter(Boolean).join(' · ')}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {course.lessons.map((lesson) => {
                  const pct = lesson.progress?.completionPercentage || 0;
                  const unavailable = lesson.videoStatus && lesson.videoStatus !== 'available';
                  const locked = lesson.access?.locked;
                  return (
                    <button
                      type="button"
                      key={lesson._id}
                      disabled={locked}
                      onClick={() => setActive({ lesson, course })}
                      className={`text-left bg-white rounded-xl border shadow-sm overflow-hidden ${locked ? 'cursor-not-allowed opacity-90' : 'hover:border-blue-400'} ${active?.lesson._id === lesson._id ? 'border-blue-500' : 'border-slate-200'}`}
                    >
                      <LessonThumb lesson={lesson} locked={locked} />
                      <div className="p-3 space-y-2">
                        <div className="font-bold text-slate-900 line-clamp-2">{lesson.title}</div>
                        {unavailable ? (
                          <div className="text-amber-600 font-semibold">තාවකාලිකව ලබාගත නොහැක</div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-slate-500 tabular-nums">{pct}%</span>
                            {lesson.progress?.isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                          </div>
                        )}
                        <AccessLine access={lesson.access} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
