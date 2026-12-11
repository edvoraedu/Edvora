import React, { useEffect, useState, useCallback } from 'react';
import { Play, Lock, X, AlertTriangle, RefreshCw, CheckCircle2, Video } from 'lucide-react';
import SecureVideoPlayer from '../../../components/SecureVideoPlayer';
import { studentApi, studentImageUrl, formatDuration } from '../../../utils/videoApi';

// Thumbnail fetched with the student's token (YouTube thumbnails would reveal the video id)
function LessonThumb({ lesson }) {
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
    <div className="relative h-32 bg-slate-900 flex items-center justify-center overflow-hidden">
      {src && <img src={src} alt="" draggable="false" className="absolute inset-0 w-full h-full object-cover opacity-80" />}
      <span className="relative w-10 h-10 rounded-full bg-black/50 flex items-center justify-center">
        <Play className="w-5 h-5 text-white ml-0.5" />
      </span>
      {lesson.durationSeconds > 0 && (
        <span className="absolute bottom-1.5 right-1.5 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
          {formatDuration(lesson.durationSeconds)}
        </span>
      )}
    </div>
  );
}

export default function RecordedLessonsView() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [active, setActive] = useState(null); // { lesson, course }
  const [courseFilter, setCourseFilter] = useState('all');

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

  if (loading) {
    return (
      <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-xs text-slate-500">
        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-violet-500" /> Loading your lesson videos...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-xl border border-rose-200 text-center text-xs space-y-3">
        <AlertTriangle className="w-6 h-6 text-rose-500 mx-auto" />
        <p className="text-slate-700">{error}</p>
        <button type="button" onClick={load} className="px-4 py-2 bg-violet-600 text-white rounded-lg font-semibold">Try again</button>
      </div>
    );
  }

  const visible = courseFilter === 'all' ? courses : courses.filter((c) => c._id === courseFilter);

  return (
    <div className="space-y-4 text-xs">
      {active && (
        <div className="bg-white p-4 rounded-xl border border-violet-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-bold text-sm text-slate-900 truncate">{active.lesson.title}</div>
              <div className="text-slate-500">{active.course.title}</div>
            </div>
            <button type="button" onClick={() => setActive(null)} className="p-1.5 text-slate-500 hover:text-slate-800" aria-label="Close player">
              <X className="w-4 h-4" />
            </button>
          </div>
          <SecureVideoPlayer
            key={active.lesson._id}
            lessonId={active.lesson._id}
            title={active.lesson.title}
            onProgress={(pct) => updateLocalProgress(active.lesson._id, pct)}
          />
          {active.lesson.description && <p className="text-slate-600 whitespace-pre-line">{active.lesson.description}</p>}
          <p className="text-[11px] text-slate-400 flex items-center gap-1">
            <Lock className="w-3 h-3" /> Lesson videos are for your personal study only. Screen recording or sharing is not allowed and the video carries your name and ID.
          </p>
        </div>
      )}

      {courses.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500 space-y-2">
          <Video className="w-6 h-6 mx-auto text-slate-400" />
          <p>No lesson videos yet. Videos appear here once you are approved for a course and your teacher adds them.</p>
        </div>
      ) : (
        <>
          {courses.length > 1 && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setCourseFilter('all')} className={`px-3 py-1.5 rounded-lg border font-semibold ${courseFilter === 'all' ? 'bg-violet-600 text-white border-violet-600' : 'border-slate-200 bg-white'}`}>All courses</button>
              {courses.map((c) => (
                <button key={c._id} type="button" onClick={() => setCourseFilter(c._id)} className={`px-3 py-1.5 rounded-lg border font-semibold ${courseFilter === c._id ? 'bg-violet-600 text-white border-violet-600' : 'border-slate-200 bg-white'}`}>{c.title}</button>
              ))}
            </div>
          )}

          {visible.map((course) => (
            <div key={course._id} className="space-y-2">
              <h3 className="font-bold text-slate-900 text-sm">{course.title}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {course.lessons.map((lesson) => {
                  const pct = lesson.progress?.completionPercentage || 0;
                  const unavailable = lesson.videoStatus && lesson.videoStatus !== 'available';
                  return (
                    <button
                      type="button"
                      key={lesson._id}
                      onClick={() => setActive({ lesson, course })}
                      className={`text-left bg-white rounded-xl border shadow-sm overflow-hidden hover:border-violet-400 ${active?.lesson._id === lesson._id ? 'border-violet-500' : 'border-slate-200'}`}
                    >
                      <LessonThumb lesson={lesson} />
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
