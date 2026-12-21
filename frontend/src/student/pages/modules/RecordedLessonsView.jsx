import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Play, Lock, X, AlertTriangle, RefreshCw, CheckCircle2, Video, Search, Clock, Eye, Paperclip, ExternalLink } from 'lucide-react';
import SecureVideoPlayer from '../../../components/SecureVideoPlayer';
import { studentApi, studentImageUrl, formatDuration } from '../../../utils/videoApi';
import { getImageUrl } from '../../../utils/imageUtils';
import { useLanguage } from '../../../context/LanguageContext';

// Student: recorded lesson videos of the teachers the student is enrolled with.
// Filters by teacher, subject and topic. Shows each video's lock state
// (time period / remaining views) set by the teacher.

const LOCK_TEXT = {
  ACCESS_EXPIRED: { en: 'Access Period Expired', si: 'නැරඹිය හැකි කාලය අවසන්' },
  NOT_YET_OPEN: { en: 'Not Yet Open', si: 'තවම විවෘත නැත' },
  VIEW_LIMIT_REACHED: { en: 'View Limit Reached', si: 'නැරඹුම් වාර සීමාව අවසන්' },
  REGISTRATION_PAYMENT_REQUIRED: { en: 'Registration Fee Required', si: 'ලියාපදිංචි ගාස්තුව ගෙවිය යුතුයි' },
  MONTHLY_PAYMENT_REQUIRED: { en: 'Monthly Fee Required', si: 'මාසික ගාස්තුව ගෙවිය යුතුයි' },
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
        <span className="absolute bottom-1.5 right-1.5 bg-black/70 text-white text-[0.6875rem] px-1.5 py-0.5 rounded">
          {formatDuration(lesson.durationSeconds)}
        </span>
      )}
      {lesson.topic && (
        <span className="absolute top-1.5 left-1.5 bg-blue-600/90 text-white text-[0.6875rem] px-1.5 py-0.5 rounded">{lesson.topic}</span>
      )}
    </div>
  );
}

function AccessLine({ access, si = false }) {
  if (!access) return null;
  if (access.locked) {
    const lockObj = LOCK_TEXT[access.code];
    const msg = lockObj ? (si ? lockObj.si : lockObj.en) : (si ? 'අගුළු දමා ඇත' : 'Locked');
    return <div className="text-rose-600 font-semibold flex items-center gap-1"><Lock className="w-3.5 h-3.5" /> {msg}</div>;
  }
  const bits = [];
  if (access.specialAccess) {
    bits.push(<span key="sp" className="text-emerald-700">{si ? `විශේෂ අවසරය ${fmtDate(access.specialAccess.endsAt)} දක්වා` : `Special access until ${fmtDate(access.specialAccess.endsAt)}`}</span>);
  } else {
    if (access.accessEndAt) bits.push(<span key="end" className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {si ? `${fmtDate(access.accessEndAt)} දක්වා` : `Until ${fmtDate(access.accessEndAt)}`}</span>);
    if (access.viewsLeft !== null && access.viewsLeft !== undefined) bits.push(<span key="v" className="inline-flex items-center gap-1"><Eye className="w-3 h-3" /> {si ? `තව වාර ${access.viewsLeft}` : `${access.viewsLeft} views left`}</span>);
  }
  if (!bits.length) return null;
  return <div className="text-slate-500 flex flex-wrap gap-x-3 gap-y-1">{bits}</div>;
}

export default function RecordedLessonsView() {
  const { lang } = useLanguage();
  const si = lang === 'si';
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
        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" /> {si ? 'පාඩම් වීඩියෝ පූරණය වෙමින්...' : 'Loading your lesson videos...'}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-xl border border-rose-200 text-center text-xs space-y-3">
        <AlertTriangle className="w-6 h-6 text-rose-500 mx-auto" />
        <p className="text-slate-700">{error}</p>
        <button type="button" onClick={load} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">Retry</button>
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
            <button type="button" onClick={() => setActive(null)} className="p-1.5 text-slate-500 hover:text-slate-800" aria-label="Close">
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
          <AccessLine access={active.lesson.access} si={si} />
          {active.lesson.description && <p className="text-slate-600 whitespace-pre-line">{active.lesson.description}</p>}
          <p className="text-[0.75rem] text-slate-500 flex items-start gap-1.5 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-2">
            <Lock className="w-3.5 h-3.5 text-violet-600 shrink-0 mt-0.5" />
            <span>
              Screen recording, screenshots, or switching to capture apps will immediately blur &amp; lock this video and report your Student ID to your teacher. ·{' '}
              <span className="text-slate-600">තිරය පටිගත කිරීම හෝ screenshot ගැනීම තහනම්ය; එසේ කළහොත් video එක blur වී lock වේ.</span>
            </span>
          </p>
        </div>
      )}

      {courses.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500 space-y-2">
          <Video className="w-6 h-6 mx-auto text-slate-400" />
          <p>{si ? 'තවම පාඩම් වීඩියෝ නොමැත. ඔබගේ පාඨමාලාව අනුමත වී ගුරුවරයා වීඩියෝ එකතු කළ පසු මෙහි දිස්වනු ඇත.' : 'No lesson videos yet. Once you are approved in a course and your teacher adds videos, they will appear here.'}</p>
        </div>
      ) : (
        <>
          <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={si ? 'වීඩියෝ සොයන්න...' : 'Search videos...'} className="flex-1 px-2 py-1.5 border border-slate-200 rounded-lg" />
            </div>
            {teachers.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <span className="text-slate-500 self-center shrink-0">{si ? 'ගුරුවරයා:' : 'Teacher:'}</span>
                <button type="button" onClick={() => setTeacher('all')} className={chip(teacher === 'all')}>{si ? 'සියල්ල' : 'All'}</button>
                {teachers.map((t) => <button key={t._id} type="button" onClick={() => setTeacher(String(t._id))} className={chip(teacher === String(t._id))}>{t.nameSinhala || t.name}</button>)}
              </div>
            )}
            {subjects.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <span className="text-slate-500 self-center shrink-0">{si ? 'විෂය:' : 'Subject:'}</span>
                <button type="button" onClick={() => setSubject('all')} className={chip(subject === 'all')}>{si ? 'සියල්ල' : 'All'}</button>
                {subjects.map((s) => <button key={s} type="button" onClick={() => setSubject(s)} className={chip(subject === s)}>{s}</button>)}
              </div>
            )}
            {topics.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <span className="text-slate-500 self-center shrink-0">{si ? 'මාතෘකාව:' : 'Topic:'}</span>
                <button type="button" onClick={() => setTopic('all')} className={chip(topic === 'all')}>{si ? 'සියල්ල' : 'All'}</button>
                {topics.map((t) => <button key={t} type="button" onClick={() => setTopic(t)} className={chip(topic === t)}>{t}</button>)}
              </div>
            )}
          </div>

          {visible.length === 0 && <div className="bg-white p-6 rounded-xl border border-slate-200 text-center text-slate-500">{si ? 'මෙම පෙරහන් වලට ගැළපෙන වීඩියෝ නොමැත.' : 'No videos match these filters.'}</div>}

          {visible.map((course) => {
            const topicGroups = new Map();
            course.lessons.forEach((l) => {
              const key = String(l.topic || '').trim() || 'General';
              if (!topicGroups.has(key)) topicGroups.set(key, []);
              topicGroups.get(key).push(l);
            });
            return (
              <div key={course._id} className="space-y-3">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <h3 className="font-bold text-slate-900 text-sm">{course.title}</h3>
                  <span className="text-slate-500">{[course.subject, course.teacher ? (course.teacher.nameSinhala || course.teacher.name) : ''].filter(Boolean).join(' · ')}</span>
                </div>
                {Array.from(topicGroups.entries()).map(([topicName, groupLessons]) => (
                  <div key={topicName} className="space-y-2">
                    <div className="text-xs font-bold text-violet-800 bg-violet-50 border border-violet-200 rounded-lg px-3 py-1.5 inline-flex items-center gap-1.5">
                      Main Topic: {topicName} <span className="text-violet-500 font-normal">({groupLessons.length})</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {groupLessons.map((lesson) => {
                        const pct = lesson.progress?.completionPercentage || 0;
                        const unavailable = lesson.videoStatus && lesson.videoStatus !== 'available';
                        const locked = lesson.access?.locked;
                        const mats = Array.isArray(lesson.materials) ? lesson.materials : [];
                        return (
                          <div
                            key={lesson._id}
                            className={`text-left bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col ${locked ? 'opacity-90' : 'hover:border-blue-400'} ${active?.lesson._id === lesson._id ? 'border-blue-500' : 'border-slate-200'}`}
                          >
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => setActive({ lesson, course })}
                              className={`text-left flex-1 ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              <LessonThumb lesson={lesson} locked={locked} />
                              <div className="p-3 space-y-2">
                                <div className="font-bold text-slate-900 line-clamp-2">{lesson.title}</div>
                                {unavailable ? (
                                  <div className="text-amber-600 font-semibold">Temporarily unavailable</div>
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
                            {mats.length > 0 && (
                              <div className="px-3 pb-3 pt-1 border-t border-slate-100 flex flex-wrap gap-1.5">
                                {mats.map((m, i) => (
                                  <a
                                    key={`${m.url}-${i}`}
                                    href={getImageUrl(m.url)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 hover:bg-violet-50 text-violet-700 border border-slate-200 font-semibold text-[0.75rem]"
                                  >
                                    <Paperclip className="w-3 h-3" /> {m.name || 'Material'} <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
