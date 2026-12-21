import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw, Trash2, Edit, Eye, ShieldCheck, Search, X, AlertTriangle } from 'lucide-react';
import ProtectedYouTubePlayer, { extractYouTubeId } from '../../../components/ProtectedYouTubePlayer';
import { staffApi, formatDuration } from '../../../utils/videoApi';
import useVideoActivity from '../../../components/video/useVideoActivity';
import {
  OverviewCards, ActivityTable, FailureStudentsPanel, ProblemVideosPanel, CsvButton, Pager,
} from '../../../components/video/VideoMonitoringParts';

const EMPTY_FORM = {
  lessonId: '', // '' = new lesson
  title: '',
  description: '',
  youtubeUrl: '',
  durationMinutes: '',
  thumbnail: '',
  status: 'published',
  videoStatus: 'available',
  topic: '',
  accessStartAt: '', // datetime-local value, '' = no limit
  accessEndAt: '',
  maxViewsPerStudent: '', // '' or 0 = unlimited
};

// Date <-> <input type="datetime-local"> value in the teacher's local time
const toLocalInput = (d) => {
  if (!d) return '';
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
};
const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null);

const lockSummary = (v) => {
  const now = Date.now();
  if (v.accessEndAt && new Date(v.accessEndAt).getTime() < now) return { text: 'Locked (time over)', cls: 'text-rose-600' };
  if (v.accessStartAt && new Date(v.accessStartAt).getTime() > now) return { text: `Opens ${new Date(v.accessStartAt).toLocaleString()}`, cls: 'text-amber-600' };
  const parts = [];
  if (v.accessEndAt) parts.push(`Until ${new Date(v.accessEndAt).toLocaleString()}`);
  if (v.maxViewsPerStudent) parts.push(`${v.maxViewsPerStudent} views / student`);
  return { text: parts.join(' · ') || 'No limits', cls: parts.length ? 'text-slate-700' : 'text-slate-400' };
};

const AVAILABILITY = {
  available: { label: 'Available', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  unavailable: { label: 'Unavailable', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  processing: { label: 'Processing', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
};

function useTeacherCourses() {
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    staffApi('/teacher/courses')
      .then((r) => setCourses(r.data || []))
      .catch((e) => setError(e.message));
  }, []);
  return { courses, error };
}

// ==================== Lesson Videos (manage) ====================
export function TeacherLessonVideosView({ defaultCourseId = '' } = {}) {
  const { courses, error: coursesError } = useTeacherCourses();
  const [courseFilter, setCourseFilter] = useState(defaultCourseId);

  useEffect(() => {
    if (defaultCourseId) setCourseFilter(defaultCourseId);
  }, [defaultCourseId]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null); // video being edited
  const [formCourse, setFormCourse] = useState('');
  const [courseLessons, setCourseLessons] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [preview, setPreview] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await staffApi(`/teacher/videos${courseFilter ? `?courseId=${courseFilter}` : ''}`);
      setVideos(r.data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [courseFilter]);

  useEffect(() => {
    load();
  }, [load]);

  // Lessons of the selected course (to attach a video to an existing lesson)
  useEffect(() => {
    if (!formCourse || editing) {
      setCourseLessons([]);
      return;
    }
    staffApi(`/teacher/courses/${formCourse}/lessons`)
      .then((r) => setCourseLessons(r.data || []))
      .catch(() => setCourseLessons([]));
  }, [formCourse, editing]);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormCourse(courseFilter || courses[0]?._id || '');
    setFormError('');
    setPreview(false);
    setFormOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setFormCourse(String(v.courseId));
    setForm({
      ...EMPTY_FORM,
      lessonId: v._id,
      title: v.title,
      description: v.description || '',
      youtubeUrl: v.youtubeUrl,
      durationMinutes: v.durationSeconds ? String(Math.round((v.durationSeconds / 60) * 10) / 10) : '',
      thumbnail: v.thumbnail && !/ytimg\.com/.test(v.thumbnail) ? v.thumbnail : '',
      status: v.status,
      videoStatus: v.videoStatus,
      topic: v.topic || '',
      accessStartAt: toLocalInput(v.accessStartAt),
      accessEndAt: toLocalInput(v.accessEndAt),
      maxViewsPerStudent: v.maxViewsPerStudent ? String(v.maxViewsPerStudent) : '',
    });
    setFormError('');
    setPreview(false);
    setFormOpen(true);
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!formCourse) return setFormError('Choose a course.');
    if (!extractYouTubeId(form.youtubeUrl)) return setFormError('Enter a valid YouTube link (youtube.com or youtu.be).');
    if (!form.lessonId && !form.title.trim()) return setFormError('Enter a video title.');
    if (form.accessStartAt && form.accessEndAt && new Date(form.accessEndAt) <= new Date(form.accessStartAt)) {
      return setFormError('The "watch until" time must be after the "open from" time.');
    }
    setSaving(true);
    try {
      const body = {
        title: form.title,
        description: form.description,
        youtubeUrl: form.youtubeUrl,
        durationMinutes: form.durationMinutes,
        thumbnail: form.thumbnail,
        status: form.status,
        videoStatus: form.videoStatus,
        topic: form.topic,
        accessStartAt: fromLocalInput(form.accessStartAt),
        accessEndAt: fromLocalInput(form.accessEndAt),
        maxViewsPerStudent: form.maxViewsPerStudent === '' ? 0 : Number(form.maxViewsPerStudent),
      };
      if (editing) {
        if (form.youtubeUrl === editing.youtubeUrl) delete body.youtubeUrl;
        await staffApi(`/teacher/videos/${editing._id}`, { method: 'PUT', body });
        setNotice('Video updated.');
      } else {
        await staffApi(`/teacher/courses/${formCourse}/videos`, {
          method: 'POST',
          body: { ...body, lessonId: form.lessonId || undefined },
        });
        setNotice('Video added. Approved students in this course can watch it now.');
      }
      setFormOpen(false);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const setAvailability = async (v, videoStatus) => {
    try {
      await staffApi(`/teacher/videos/${v._id}`, { method: 'PUT', body: { videoStatus } });
      setVideos((list) => list.map((x) => (x._id === v._id ? { ...x, videoStatus } : x)));
    } catch (e) {
      setError(e.message);
    }
  };

  const removeVideo = async (v) => {
    if (!window.confirm(`Remove the video from "${v.title}"? The lesson and its viewing history stay.`)) return;
    try {
      await staffApi(`/teacher/videos/${v._id}`, { method: 'DELETE' });
      setNotice('Video removed from lesson.');
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex gap-2">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          Upload your lesson to YouTube as <b>Unlisted</b> with <b>Allow embedding</b> turned on, then paste the link here.
          Students watch it only inside Edvora, with their name and ID as a watermark. The link is never shown to them.
          YouTube has no DRM, so this stops casual sharing but cannot fully stop a technical user.
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} className="border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
          <option value="">All my courses</option>
          {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
        </select>
        <button type="button" onClick={load} className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
        <button type="button" onClick={openNew} disabled={!courses.length} className="ml-auto px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-50">
          <Plus className="w-3.5 h-3.5" /> Add video
        </button>
      </div>

      {coursesError && <div className="text-rose-600">{coursesError}</div>}
      {!coursesError && !courses.length && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3">You have no courses yet. Create a course first, then add videos to it.</div>
      )}
      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg p-3 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3">{error}</div>}

      {formOpen && (
        <form onSubmit={save} className="bg-white p-5 rounded-xl border border-violet-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">{editing ? 'Edit video' : 'Add a lesson video'}</h3>
            <button type="button" onClick={() => setFormOpen(false)}><X className="w-4 h-4 text-slate-500" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block">
              <span className="block font-semibold text-slate-600 mb-1">Course *</span>
              <select value={formCourse} disabled={!!editing} onChange={(e) => { setFormCourse(e.target.value); setForm((f) => ({ ...f, lessonId: '' })); }} className="w-full border border-slate-200 rounded-lg px-2.5 py-2">
                <option value="">Choose a course</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
              </select>
            </label>
            {!editing && (
              <label className="block">
                <span className="block font-semibold text-slate-600 mb-1">Lesson</span>
                <select value={form.lessonId} onChange={set('lessonId')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2">
                  <option value="">New lesson</option>
                  {courseLessons.map((l) => <option key={l._id} value={l._id}>{l.order}. {l.title}{l.videoProviderId ? ' (replace video)' : ''}</option>)}
                </select>
              </label>
            )}
            <label className="block md:col-span-2">
              <span className="block font-semibold text-slate-600 mb-1">Title {form.lessonId ? '(leave empty to keep lesson title)' : '*'}</span>
              <input value={form.title} onChange={set('title')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" placeholder="e.g. Algebra: Solving linear equations" />
            </label>
            <label className="block md:col-span-2">
              <span className="block font-semibold text-slate-600 mb-1">Description</span>
              <textarea value={form.description} onChange={set('description')} rows={2} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
            </label>
            <label className="block md:col-span-2">
              <span className="block font-semibold text-slate-600 mb-1">YouTube link *</span>
              <div className="flex gap-2">
                <input value={form.youtubeUrl} onChange={(e) => { set('youtubeUrl')(e); setPreview(false); }} className="flex-1 border border-slate-200 rounded-lg px-2.5 py-2" placeholder="https://youtu.be/... or https://www.youtube.com/watch?v=..." />
                {extractYouTubeId(form.youtubeUrl) && (
                  <button type="button" onClick={() => setPreview((p) => !p)} className="px-3 py-2 border border-slate-200 rounded-lg font-semibold inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {preview ? 'Hide' : 'Preview'}
                  </button>
                )}
              </div>
              {form.youtubeUrl.trim() && !extractYouTubeId(form.youtubeUrl) && <span className="text-rose-600 text-[0.75rem]">This is not a valid YouTube link.</span>}
            </label>
            {preview && extractYouTubeId(form.youtubeUrl) && (
              <div className="md:col-span-2"><ProtectedYouTubePlayer urlOrId={form.youtubeUrl} title={form.title || 'Preview'} /></div>
            )}
            <label className="block">
              <span className="block font-semibold text-slate-600 mb-1">Topic / unit (students can filter by this)</span>
              <input value={form.topic} onChange={set('topic')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" placeholder="e.g. Mechanics" />
            </label>
            <label className="block">
              <span className="block font-semibold text-slate-600 mb-1">Max views per student</span>
              <input type="number" min="0" max="1000" value={form.maxViewsPerStudent} onChange={set('maxViewsPerStudent')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" placeholder="Empty = unlimited (e.g. 2)" />
              <span className="text-[0.75rem] text-slate-500">Each press of Play counts as one view. After that the video locks for the student.</span>
            </label>
            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="md:col-span-2 font-semibold text-slate-700">Viewing time period (optional)</div>
              <label className="block">
                <span className="block text-slate-600 mb-1">Open from</span>
                <input type="datetime-local" value={form.accessStartAt} onChange={set('accessStartAt')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white" />
              </label>
              <label className="block">
                <span className="block text-slate-600 mb-1">Watch until (locks automatically after this)</span>
                <input type="datetime-local" value={form.accessEndAt} onChange={set('accessEndAt')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white" />
              </label>
              <div className="md:col-span-2 text-[0.75rem] text-slate-500">Leave empty for no limit. For a special request from one student, ask the institute admin to unlock it for that student.</div>
            </div>
            <label className="block">
              <span className="block font-semibold text-slate-600 mb-1">Duration (minutes)</span>
              <input type="number" min="0" step="0.1" value={form.durationMinutes} onChange={set('durationMinutes')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" placeholder="Filled in automatically after first play" />
            </label>
            <label className="block">
              <span className="block font-semibold text-slate-600 mb-1">Custom thumbnail URL (optional)</span>
              <input value={form.thumbnail} onChange={set('thumbnail')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" placeholder="Uses the YouTube thumbnail if empty" />
            </label>
            <label className="block">
              <span className="block font-semibold text-slate-600 mb-1">Lesson status</span>
              <select value={form.status} onChange={set('status')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2">
                <option value="published">Published (students can see it)</option>
                <option value="draft">Draft (hidden from students)</option>
              </select>
            </label>
            <label className="block">
              <span className="block font-semibold text-slate-600 mb-1">Video availability</span>
              <select value={form.videoStatus} onChange={set('videoStatus')} className="w-full border border-slate-200 rounded-lg px-2.5 py-2">
                <option value="available">Available</option>
                <option value="unavailable">Unavailable (students see a message)</option>
                <option value="processing">Processing (still uploading on YouTube)</option>
              </select>
            </label>
          </div>
          {formError && <div className="text-rose-600 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> {formError}</div>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold disabled:opacity-50">
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add video'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
            <tr>
              <th className="p-3">Video</th>
              <th className="p-3">Course</th>
              <th className="p-3">Length</th>
              <th className="p-3">Status</th>
              <th className="p-3">Availability</th>
              <th className="p-3">Access rules</th>
              <th className="p-3 text-center">Students</th>
              <th className="p-3 text-center">Play clicks</th>
              <th className="p-3 text-center">Failed</th>
              <th className="p-3 text-center">Avg. completion</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={11} className="p-6 text-center text-slate-500">Loading...</td></tr>
            ) : videos.length === 0 ? (
              <tr><td colSpan={11} className="p-6 text-center text-slate-500">No videos yet. Click "Add video" to add your first lesson video.</td></tr>
            ) : videos.map((v) => (
              <tr key={v._id}>
                <td className="p-3">
                  <div className="flex items-center gap-2.5">
                    {v.thumbnail && <img src={v.thumbnail} alt="" className="w-20 h-11 object-cover rounded" />}
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900">{v.order}. {v.title}</div>
                      <div className="text-slate-500 truncate max-w-[13.75rem]">{v.youtubeUrl}</div>
                    </div>
                  </div>
                </td>
                <td className="p-3">{v.courseTitle}</td>
                <td className="p-3">{v.durationSeconds ? formatDuration(v.durationSeconds) : '—'}</td>
                <td className="p-3 capitalize">{v.status}</td>
                <td className="p-3">
                  <select value={v.videoStatus} onChange={(e) => setAvailability(v, e.target.value)} className={`border rounded-lg px-2 py-1 font-semibold ${AVAILABILITY[v.videoStatus]?.cls || ''}`}>
                    {Object.entries(AVAILABILITY).map(([k, a]) => <option key={k} value={k}>{a.label}</option>)}
                  </select>
                </td>
                <td className={`p-3 ${lockSummary(v).cls}`}>{v.topic && <div className="text-slate-500">{v.topic}</div>}{lockSummary(v).text}</td>
                <td className="p-3 text-center">{v.stats?.students || 0}</td>
                <td className="p-3 text-center">{v.stats?.userInitiatedAttempts || 0}</td>
                <td className={`p-3 text-center ${v.stats?.failedPlaybacks ? 'text-rose-600 font-bold' : ''}`}>{v.stats?.failedPlaybacks || 0}</td>
                <td className="p-3 text-center">{Math.round(v.stats?.avgCompletion || 0)}%</td>
                <td className="p-3 whitespace-nowrap">
                  <button type="button" onClick={() => openEdit(v)} className="p-1.5 text-slate-500 hover:text-violet-600" title="Edit"><Edit className="w-4 h-4" /></button>
                  <button type="button" onClick={() => removeVideo(v)} className="p-1.5 text-slate-500 hover:text-rose-600" title="Remove video"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-slate-500">
        See who watched what in <Link to="/teacher/content/video-monitoring" className="text-violet-600 font-semibold">Video Monitoring</Link>.
      </p>
    </div>
  );
}

// ==================== Video Monitoring ====================
export function TeacherVideoMonitoringView({ defaultCourseId = '' } = {}) {
  const { courses } = useTeacherCourses();
  const [videos, setVideos] = useState([]);
  const [courseId, setCourseId] = useState(defaultCourseId);

  useEffect(() => {
    if (defaultCourseId) {
      setCourseId(defaultCourseId);
      setLessonId('');
    }
  }, [defaultCourseId]);
  const [lessonId, setLessonId] = useState('');
  const [search, setSearch] = useState('');
  const [onlyFailures, setOnlyFailures] = useState(false);

  useEffect(() => {
    staffApi('/teacher/videos').then((r) => setVideos(r.data || [])).catch(() => {});
  }, []);

  const lessonsForCourse = useMemo(
    () => videos.filter((v) => !courseId || String(v.courseId) === courseId),
    [videos, courseId],
  );

  const { stats, rows, total, page, setPage, loading, error, reload } = useVideoActivity({
    statsPath: '/teacher/videos/statistics',
    activityPath: '/teacher/videos/tracking',
    filters: { courseId, lessonId, search, onlyFailures },
  });

  return (
    <div className="space-y-4 text-xs">
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3">{error}</div>}
      {stats && <OverviewCards overview={stats.overview} activeSessions={stats.activeSessions} />}

      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <FailureStudentsPanel rows={stats.studentsWithFailures} />
          <ProblemVideosPanel rows={stats.problemVideos} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <select value={courseId} onChange={(e) => { setCourseId(e.target.value); setLessonId(''); }} className="border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
          <option value="">All courses</option>
          {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
        </select>
        <select value={lessonId} onChange={(e) => setLessonId(e.target.value)} className="border border-slate-200 rounded-lg px-2.5 py-2 bg-white max-w-[15rem]">
          <option value="">All lessons</option>
          {lessonsForCourse.map((v) => <option key={v._id} value={v._id}>{v.title}</option>)}
        </select>
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student name or ID" className="pl-8 pr-2.5 py-2 border border-slate-200 rounded-lg bg-white w-56" />
        </div>
        <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
          <input type="checkbox" checked={onlyFailures} onChange={(e) => setOnlyFailures(e.target.checked)} /> Only students with failures
        </label>
        <button type="button" onClick={reload} className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
        <div className="ml-auto"><CsvButton rows={rows} filename="student-video-activity.csv" /></div>
      </div>

      <ActivityTable rows={rows} loading={loading} />
      <Pager total={total} page={page} setPage={setPage} />
      <p className="text-slate-500">
        "Play clicks" counts each time the student pressed Play. "Tech retries" are automatic reconnects by the player and are not student clicks. Token refreshes are not counted. Click a row to see its error log.
      </p>
    </div>
  );
}
