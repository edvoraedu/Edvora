import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  Play,
  Download,
  Eye,
  Search,
  Video,
  X,
  Check,
  Plus,
  CheckCircle2,
  BookOpen,
  User,
  Clock,
  Calendar,
  MapPin,
  ArrowLeft,
  Radio,
  Timer,
} from 'lucide-react';
import RecordedLessonsView from './RecordedLessonsView';
import StudentLiveClassesView from './StudentLiveClassesView';
import SecureVideoPlayer from '../../../components/SecureVideoPlayer';
import API_CONFIG from '../../../config/api';
import { studentApi, studentImageUrl, formatDuration } from '../../../utils/videoApi';

const GRADE_FILTERS = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];
const DEFAULT_AL_STREAMS = ['Physical Science', 'Biological Science', 'Commerce', 'Arts', 'Technology', 'Common'];

const normalizeGrade = (val) => {
  const s = String(val || '').trim().toLowerCase();
  if (!s) return '';
  if (/^(o\/l|ol|grade\s*11|11)$/.test(s)) return 'o/l';
  if (/^(a\/l|al|grade\s*1[23]|1[23])$/.test(s)) return 'a/l';
  return s.replace(/^grade\s+/i, '');
};

const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const formatCountdown = (ms) => {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return days > 0 ? `${days}d ${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s` : `${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
};

function LiveCountdown({ access }) {
  const [now, setNow] = useState(() => Date.now());
  const targetStart = access?.specialAccess?.startsAt || access?.accessStartAt || null;
  const targetEnd = access?.specialAccess?.endsAt || access?.accessEndAt || null;

  useEffect(() => {
    if (!targetStart && !targetEnd) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [targetStart, targetEnd]);

  if (access?.code === 'REGISTRATION_PAYMENT_REQUIRED') {
    return (
      <Link
        to="/student/payments/fees"
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px] hover:bg-rose-100"
      >
        <Lock className="w-3 h-3" /> Registration Fee Required
      </Link>
    );
  }
  if (access?.code === 'MONTHLY_PAYMENT_REQUIRED') {
    return (
      <Link
        to="/student/payments/fees"
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px] hover:bg-rose-100"
      >
        <Lock className="w-3 h-3" /> Monthly Fee Required
      </Link>
    );
  }
  if (access?.code === 'VIEW_LIMIT_REACHED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px]">
        <Lock className="w-3 h-3" /> Views Finished (Locked)
      </span>
    );
  }
  if (targetStart && now < new Date(targetStart).getTime()) {
    const diff = new Date(targetStart).getTime() - now;
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-mono font-semibold text-[11px]">
        <Timer className="w-3 h-3" /> Opens in {formatCountdown(diff)}
      </span>
    );
  }
  if (targetEnd) {
    const diff = new Date(targetEnd).getTime() - now;
    if (diff <= 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px]">
          <Lock className="w-3 h-3" /> Time Expired (Locked)
        </span>
      );
    }
    const urgent = diff < 24 * 3600 * 1000;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono font-semibold text-[11px] ${
        urgent
          ? 'bg-amber-50 text-amber-800 border-amber-300'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
      }`}>
        <Timer className="w-3 h-3" /> {formatCountdown(diff)} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[11px]">
      <Clock className="w-3 h-3" /> No expiry limit
    </span>
  );
}

function SubjectVideoThumb({ lesson, locked }) {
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
    <div className="relative h-36 bg-slate-900 flex items-center justify-center overflow-hidden rounded-t-xl">
      {src && (
        <img
          src={src}
          alt=""
          draggable="false"
          className={`absolute inset-0 w-full h-full object-cover ${locked ? 'opacity-30 grayscale' : 'opacity-85'}`}
        />
      )}
      <span className="relative w-11 h-11 rounded-full bg-black/55 flex items-center justify-center">
        {locked ? <Lock className="w-5 h-5 text-white" /> : <Play className="w-5 h-5 text-white ml-0.5" />}
      </span>
      {lesson.durationSeconds > 0 && (
        <span className="absolute bottom-1.5 right-1.5 bg-black/75 text-white text-[10px] px-1.5 py-0.5 rounded">
          {formatDuration(lesson.durationSeconds)}
        </span>
      )}
      {lesson.topic && (
        <span className="absolute top-1.5 left-1.5 bg-violet-600/90 text-white text-[10px] px-2 py-0.5 rounded font-semibold">
          {lesson.topic}
        </span>
      )}
    </div>
  );
}

function StudentSubjectsAndCoursesView({ subtab, catalogOnly = false }) {
  const [myProfile, setMyProfile] = useState(null);
  const [myCourses, setMyCourses] = useState([]);
  const [videoLibrary, setVideoLibrary] = useState([]);
  const [scheduledClasses, setScheduledClasses] = useState([]);
  const [liveClasses, setLiveClasses] = useState([]);
  const [allSubjects, setAllSubjects] = useState([]);
  const [allTeachers, setAllTeachers] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [selectedSubjectKey, setSelectedSubjectKey] = useState(null);
  const [playingVideo, setPlayingVideo] = useState(null); // { lesson, course }
  const [showBrowser, setShowBrowser] = useState(false);

  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [streamFilter, setStreamFilter] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, myCoursesRes, vidRes, schRes, liveRes, subjRes, teachersRes, pubCoursesRes] = await Promise.all([
        studentApi('/students/me').catch(() => null),
        studentApi('/students/courses').catch(() => null),
        studentApi('/students/videos/library').catch(() => null),
        studentApi('/students/scheduled-classes').catch(() => null),
        studentApi('/students/live-classes').catch(() => null),
        fetch(`${API_CONFIG.API_URL}/subjects`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_CONFIG.API_URL}/public/teachers`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_CONFIG.API_URL}/public/courses`).then((r) => r.json()).catch(() => ({})),
      ]);
      if (meRes?.data?.user) setMyProfile(meRes.data.user);
      if (Array.isArray(myCoursesRes?.data)) setMyCourses(myCoursesRes.data);
      if (Array.isArray(vidRes?.data)) setVideoLibrary(vidRes.data);
      if (Array.isArray(schRes?.data)) setScheduledClasses(schRes.data);
      if (Array.isArray(liveRes?.data)) setLiveClasses(liveRes.data);
      if (Array.isArray(subjRes?.data)) setAllSubjects(subjRes.data);
      if (Array.isArray(teachersRes?.data)) setAllTeachers(teachersRes.data);
      if (Array.isArray(pubCoursesRes?.data)) setAllCourses(pubCoursesRes.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const alStreams = useMemo(() => {
    const set = new Set(DEFAULT_AL_STREAMS);
    allSubjects.forEach((s) => {
      if (s.stream && s.stream.trim()) set.add(s.stream.trim());
    });
    return Array.from(set);
  }, [allSubjects]);

  const enrolledSubjectIds = useMemo(
    () => new Set((myProfile?.subjects || []).map((s) => String(s._id || s))),
    [myProfile]
  );

  const enrolledSubjectNames = useMemo(() => {
    const names = new Set();
    (myProfile?.subjects || []).forEach((s) => { if (s?.name) names.add(s.name.toLowerCase().trim()); });
    (myProfile?.enrolledSubjects || []).forEach((es) => { if (es?.subjectName) names.add(es.subjectName.toLowerCase().trim()); });
    String(myProfile?.subject || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean).forEach((n) => names.add(n));
    return names;
  }, [myProfile]);

  const enrolledCourseIds = useMemo(
    () => new Set(myCourses.map((c) => String(c._id))),
    [myCourses]
  );

  // Build rich "My Subjects" cards with matched videos, scheduled classes & live classes
  const mySubjectCards = useMemo(() => {
    const map = new Map();
    const addCard = ({ name, grade = '', stream = '', teacherName = '', subjectId = '' }) => {
      const cleanName = String(name || '').trim();
      if (!cleanName) return;
      const key = cleanName.toLowerCase();
      if (!map.has(key)) {
        const subDoc = allSubjects.find((s) => (subjectId && String(s._id) === String(subjectId)) || s.name?.toLowerCase().trim() === key);
        map.set(key, {
          key,
          subjectId: subjectId || subDoc?._id || '',
          name: cleanName,
          grade: grade || subDoc?.grade || myProfile?.grade || '',
          stream: stream || subDoc?.stream || (normalizeGrade(grade || subDoc?.grade || myProfile?.grade) === 'a/l' ? myProfile?.stream || '' : ''),
          teacherName: teacherName || subDoc?.conductedBy?.name || '',
        });
      }
    };

    (myProfile?.subjects || []).forEach((s) => {
      if (s && s.name) addCard({ name: s.name, subjectId: s._id });
    });
    (myProfile?.enrolledSubjects || []).forEach((es) => {
      if (es?.subjectName) addCard({ name: es.subjectName, teacherName: es.teacherName, subjectId: es.subjectId });
    });
    String(myProfile?.subject || '').split(',').map((x) => x.trim()).filter(Boolean).forEach((n) => addCard({ name: n }));

    return Array.from(map.values()).map((card) => {
      const key = card.key;
      const tLow = String(card.teacherName || '').toLowerCase().trim();

      const videos = [];
      videoLibrary.forEach((course) => {
        const cSub = String(course.subject || course.title || '').toLowerCase();
        const cTeacher = String(course.teacher?.name || '').toLowerCase();
        const matchesSub = cSub.includes(key) || key.includes(cSub);
        const matchesTeacher = tLow && cTeacher && (cTeacher.includes(tLow) || tLow.includes(cTeacher));
        if (matchesSub || matchesTeacher || videoLibrary.length === 1) {
          (course.lessons || []).forEach((lesson) => {
            videos.push({ lesson, course });
          });
        }
      });

      const scheduled = scheduledClasses.filter((c) => {
        const cSub = String(c.subjectName || '').toLowerCase().trim();
        const cTeacher = String(c.teacherName || '').toLowerCase().trim();
        return cSub === key || cSub.includes(key) || (tLow && cTeacher === tLow);
      });

      const lives = liveClasses.filter((lc) => {
        const lSub = String(lc.subject || lc.courseTitle || lc.title || '').toLowerCase();
        const lTeacher = String(lc.teacherName || '').toLowerCase();
        return lSub.includes(key) || (tLow && lTeacher && lTeacher.includes(tLow));
      });

      return { ...card, videos, scheduled, lives };
    });
  }, [myProfile, allSubjects, videoLibrary, scheduledClasses, liveClasses]);

  const activeSubjectCard = useMemo(
    () => mySubjectCards.find((c) => c.key === selectedSubjectKey) || null,
    [mySubjectCards, selectedSubjectKey]
  );

  // Merge catalog subjects (Subject + GradeSubject) with teachers' assigned subjects cleanly (NO duplicates).
  // One card per (grade, subject name, teacher). If a catalog subject has no teacher yet and a teacher
  // teaches that same subject & grade, enrich the catalog card with that teacher (keeping official fee/streams/id).
  const subjectCatalog = useMemo(() => {
    const items = [];
    const getStreamsArr = (rawStreams, rawStreamStr) => {
      if (Array.isArray(rawStreams) && rawStreams.length) return rawStreams.map((x) => String(x).trim()).filter(Boolean);
      return String(rawStreamStr || '').split(',').map((x) => x.trim()).filter(Boolean);
    };

    // 1. Add official catalog subjects first
    allSubjects.filter((s) => s.status !== 'inactive').forEach((s) => {
      const tid = s.conductedBy?._id ? String(s.conductedBy._id) : '';
      const streamsArr = getStreamsArr(s.streams, s.stream);
      items.push({
        key: `subj-${s._id}`,
        subjectId: s._id,
        name: String(s.name || '').trim(),
        grade: String(s.grade || '').trim(),
        gradesList: s.grade ? [String(s.grade).trim()] : [],
        streams: streamsArr,
        stream: streamsArr.join(', '),
        medium: s.medium || '',
        teacherId: tid,
        teacherName: s.conductedBy?.name || '',
        price: Number(s.monthlyFee || s.price || 0),
        enrolled: enrolledSubjectIds.has(String(s._id)) || enrolledSubjectNames.has((s.name || '').toLowerCase().trim()),
      });
    });

    // 2. Merge teachers' teachingAssignments (preferred) or legacy subjects
    allTeachers.forEach((t) => {
      const tid = String(t._id);
      const tName = t.nameWeb || t.name || 'Teacher';
      const assignments = Array.isArray(t.teachingAssignments) && t.teachingAssignments.length > 0
        ? t.teachingAssignments
        : (Array.isArray(t.subjectNames) ? t.subjectNames : (t.subjects || []).map((s) => s.name || s).filter(Boolean)).map((subName) => ({
            grade: '',
            gradesList: Array.isArray(t.grades) ? t.grades : [],
            streams: getStreamsArr(null, t.subjectStream),
            subjects: [subName],
          }));

      assignments.forEach((asgn, aIdx) => {
        const asgnGrades = asgn.gradesList?.length
          ? asgn.gradesList
          : (asgn.grade ? [asgn.grade] : (Array.isArray(t.grades) ? t.grades : []));
        const asgnStreams = getStreamsArr(asgn.streams, t.subjectStream);

        (asgn.subjects || []).forEach((subName, sIdx) => {
          const cleanName = String(subName || '').trim();
          if (!cleanName) return;
          const nameKey = cleanName.toLowerCase();

          // Check if this exact (teacher, subject) is already present
          const exactSameTeacher = items.find(
            (i) => i.name.toLowerCase() === nameKey && i.teacherId === tid
          );
          if (exactSameTeacher) {
            if (!exactSameTeacher.streams.length && asgnStreams.length) {
              exactSameTeacher.streams = asgnStreams;
              exactSameTeacher.stream = asgnStreams.join(', ');
            }
            return;
          }

          // Check if there is an UNASSIGNED catalog card matching (name + overlapping grade)
          const normAsgnGrades = asgnGrades.map(normalizeGrade).filter(Boolean);
          const unassignedCatalog = items.find((i) => {
            if (i.teacherId) return false;
            if (i.name.toLowerCase() !== nameKey) return false;
            const iGrade = normalizeGrade(i.grade);
            if (!iGrade || !normAsgnGrades.length) return true;
            return normAsgnGrades.includes(iGrade);
          });

          if (unassignedCatalog) {
            // Enrich existing catalog card with this teacher — NO duplicate card!
            unassignedCatalog.teacherId = tid;
            unassignedCatalog.teacherName = tName;
            if (!unassignedCatalog.streams.length && asgnStreams.length) {
              unassignedCatalog.streams = asgnStreams;
              unassignedCatalog.stream = asgnStreams.join(', ');
            }
            return;
          }

          // Otherwise, check if a different teacher already exists for the same unassigned grade
          items.push({
            key: `pub-${tid}-${aIdx}-${sIdx}`,
            subjectId: '',
            name: cleanName,
            grade: asgn.grade || asgnGrades.join(', '),
            gradesList: asgnGrades,
            streams: asgnStreams,
            stream: asgnStreams.join(', '),
            teacherId: tid,
            teacherName: tName,
            price: 0,
            enrolled: enrolledSubjectNames.has(nameKey),
          });
        });
      });
    });

    // Fallback display label for cards that still have no assigned teacher
    return items.map((i) => ({
      ...i,
      teacherName: i.teacherName || 'Teacher not assigned yet',
    }));
  }, [allSubjects, allTeachers, enrolledSubjectIds, enrolledSubjectNames]);

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const gr = normalizeGrade(gradeFilter);
    const st = streamFilter.trim().toLowerCase();
    return subjectCatalog.filter((item) => {
      if (teacherFilter && item.teacherId !== teacherFilter) return false;
      if (gr) {
        const itemGrades = item.gradesList?.length
          ? item.gradesList.map(normalizeGrade)
          : [normalizeGrade(item.grade)].filter(Boolean);
        if (itemGrades.length > 0 && !itemGrades.includes(gr)) return false;
      }
      if (gr === 'a/l' && st) {
        const itemStreams = (item.streams || []).map((x) => x.toLowerCase());
        const match = itemStreams.length > 0 && (itemStreams.includes(st) || itemStreams.includes('common'));
        if (!match) return false;
      }
      if (q && ![item.name, item.teacherName, item.grade, item.stream].some((v) => String(v || '').toLowerCase().includes(q))) return false;
      return true;
    });
  }, [subjectCatalog, search, gradeFilter, streamFilter, teacherFilter]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    const gr = normalizeGrade(gradeFilter);
    return allCourses.filter((c) => {
      const tid = String(c.teacherId?._id || c.teacherId || '');
      if (teacherFilter && tid !== teacherFilter) return false;
      if (gr && c.grade && normalizeGrade(c.grade) !== gr) return false;
      if (q && ![c.title, c.subjectId?.name, c.teacherId?.name, c.grade].some((v) => String(v || '').toLowerCase().includes(q))) return false;
      return true;
    });
  }, [allCourses, search, gradeFilter, teacherFilter]);

  const enrollSubject = async (item) => {
    setBusyKey(item.key);
    setMsg({ type: '', text: '' });
    try {
      const res = await studentApi('/students/enroll-subject', {
        method: 'POST',
        body: item.subjectId
          ? { subjectId: item.subjectId }
          : { subjectName: item.name, teacherName: item.teacherName },
      });
      setMsg({ type: 'ok', text: res.message || `${item.name} selected!` });
      loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'Could not select subject.' });
    } finally {
      setBusyKey('');
    }
  };

  const enrollCourse = async (course) => {
    setBusyKey(`course-${course._id}`);
    setMsg({ type: '', text: '' });
    try {
      const res = await studentApi(`/students/courses/${course._id}/enroll`, { method: 'POST' });
      setMsg({ type: 'ok', text: res.message || `Enrolled in ${course.title}!` });
      loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'Could not enroll in course.' });
    } finally {
      setBusyKey('');
    }
  };

  // ==================== A-Z SUBJECT DETAIL VIEW ====================
  if (activeSubjectCard) {
    return (
      <div className="space-y-6 text-xs">
        <button
          type="button"
          onClick={() => setSelectedSubjectKey(null)}
          className="inline-flex items-center gap-1.5 text-violet-700 font-bold hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Subjects
        </button>

        {/* Subject Hero */}
        <div className="rounded-2xl p-6 text-white bg-gradient-to-r from-[#241044] via-[#4C1D95] to-[#6D28D9] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {activeSubjectCard.grade && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
                  {activeSubjectCard.grade}
                </span>
              )}
              {activeSubjectCard.stream && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-[#241044] text-[11px] font-bold">
                  {activeSubjectCard.stream} Stream
                </span>
              )}
            </div>
            <h2 className="text-2xl font-black tracking-tight !text-white" style={{ color: '#ffffff' }}>
              {activeSubjectCard.name}
            </h2>
            {activeSubjectCard.teacherName && (
              <p className="!text-purple-100 inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: '#f3e8ff' }}>
                <User className="w-3.5 h-3.5" /> {activeSubjectCard.teacherName}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5 text-center">
            <div className="px-4 py-2 rounded-xl bg-white/15 backdrop-blur">
              <div className="text-lg font-black">{activeSubjectCard.videos.length}</div>
              <div className="text-[10px] uppercase text-purple-100">Videos</div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-white/15 backdrop-blur">
              <div className="text-lg font-black">{activeSubjectCard.scheduled.length}</div>
              <div className="text-[10px] uppercase text-purple-100">Classes</div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-white/15 backdrop-blur">
              <div className="text-lg font-black">{activeSubjectCard.lives.length}</div>
              <div className="text-[10px] uppercase text-purple-100">Live Zoom</div>
            </div>
          </div>
        </div>

        {/* 1. Recorded Lesson Videos with Countdown & Click Limit */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Video className="w-4 h-4 text-violet-600" />
            Lesson Videos (Time Period, Countdown &amp; Clicks)
          </h3>
          {activeSubjectCard.videos.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-500">
              No lesson videos added for this subject yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {activeSubjectCard.videos.map(({ lesson, course }) => {
                const access = lesson.access || {};
                const locked = Boolean(access.locked);
                const maxViews = Number(access.maxViews || 0);
                const viewsUsed = Number(access.viewsUsed || 0);
                const viewsLeft = access.viewsLeft;
                return (
                  <div key={lesson._id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                    <SubjectVideoThumb lesson={lesson} locked={locked} />
                    <div className="p-4 space-y-2.5 flex-1 flex flex-col">
                      <div>
                        <div className="font-bold text-slate-900 text-sm leading-snug">{lesson.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{course.title}</div>
                      </div>

                      {/* Live Countdown */}
                      <div>
                        <LiveCountdown access={access} />
                      </div>

                      {/* Time Period Details */}
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-1 text-[11px] text-slate-600">
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-slate-500">Open From:</span>
                          <span className="font-medium text-slate-800">{fmtDateTime(access.accessStartAt)}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-slate-500">Watch Until:</span>
                          <span className="font-medium text-slate-800">{fmtDateTime(access.specialAccess?.endsAt || access.accessEndAt)}</span>
                        </div>
                        <div className="flex justify-between gap-2 pt-1 border-t border-slate-200">
                          <span className="font-semibold text-slate-500 inline-flex items-center gap-1">
                            <Eye className="w-3 h-3" /> Clicks / Views:
                          </span>
                          <span className="font-bold text-violet-700">
                            {maxViews > 0 ? `${viewsUsed} / ${maxViews} used (${viewsLeft} left)` : `${viewsUsed} used (Unlimited)`}
                          </span>
                        </div>
                      </div>

                      <div className="mt-auto pt-1">
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => setPlayingVideo({ lesson, course })}
                          className={`w-full py-2 rounded-lg font-bold inline-flex items-center justify-center gap-1.5 transition ${
                            locked
                              ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                              : 'bg-violet-600 hover:bg-violet-700 text-white shadow-sm'
                          }`}
                        >
                          {locked ? <><Lock className="w-3.5 h-3.5" /> Locked</> : <><Play className="w-3.5 h-3.5" /> Watch Video</>}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Scheduled Classes */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600" />
            Scheduled Classes
          </h3>
          {activeSubjectCard.scheduled.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-500">
              No classes scheduled for this subject yet.
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                  <tr>
                    <th className="p-3">Date &amp; Time</th>
                    <th className="p-3">Topic</th>
                    <th className="p-3">Mode / Location</th>
                    <th className="p-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeSubjectCard.scheduled.map((c) => (
                    <tr key={c._id}>
                      <td className="p-3 font-semibold text-slate-900 whitespace-nowrap">
                        {c.date}
                        <div className="text-slate-500 font-normal">{c.startTime || c.time}{c.endTime ? ` – ${c.endTime}` : ''}</div>
                      </td>
                      <td className="p-3 text-slate-700">{c.topic || '—'}</td>
                      <td className="p-3">
                        <span className={`inline-flex items-center gap-1 font-semibold ${c.classType === 'Online' ? 'text-blue-700' : 'text-emerald-700'}`}>
                          {c.classType === 'Online' ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                          {c.classType}
                        </span>
                        {c.location && <div className="text-slate-500">{c.location}</div>}
                      </td>
                      <td className="p-3 text-right capitalize font-semibold text-emerald-700">{c.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 3. Live Zoom Classes */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Radio className="w-4 h-4 text-blue-600" />
            Live Zoom Classes
          </h3>
          {activeSubjectCard.lives.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-500">
              No live Zoom classes scheduled for this subject yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeSubjectCard.lives.map((lc) => (
                <div key={lc._id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{lc.title}</div>
                    <div className="text-slate-500 mt-0.5">{fmtDateTime(lc.startAt)}</div>
                    {lc.topic && <div className="text-violet-700 font-semibold mt-0.5">{lc.topic}</div>}
                  </div>
                  <Link
                    to="/student/online/live"
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shrink-0"
                  >
                    Open Live
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Secure Video Player Modal */}
        {playingVideo && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{playingVideo.lesson.title}</div>
                  <div className="text-[11px] text-slate-500">{playingVideo.course.title}</div>
                </div>
                <button
                  type="button"
                  onClick={() => { setPlayingVideo(null); loadAll(); }}
                  className="p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 bg-slate-950">
                <SecureVideoPlayer
                  lessonId={playingVideo.lesson._id}
                  title={playingVideo.lesson.title}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== MAIN "MY SUBJECTS" + BROWSE VIEW ====================
  return (
    <div className="space-y-6 text-xs">
      {msg.text && (
        <div className={`p-3 rounded-xl border font-semibold flex items-center gap-2 ${
          msg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'
        }`}>
          {msg.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <X className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* My Selected Subjects Cards (hidden on /student/courses/all) */}
      {!catalogOnly && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                My Subjects
              </h2>
              <p className="text-slate-500">Your selected subjects. Click any subject to view all its videos, countdown timers, click limits, and scheduled classes.</p>
            </div>
            <Link
              to="/student/courses/all"
              className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Browse All Courses
            </Link>
          </div>

          {loading ? (
            <div className="bg-white p-6 rounded-xl border border-slate-200 text-slate-500">Loading your subjects...</div>
          ) : mySubjectCards.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {mySubjectCards.map((card) => (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => setSelectedSubjectKey(card.key)}
                  className="text-left bg-white p-5 rounded-2xl border border-slate-200 hover:border-violet-400 hover:shadow-md transition flex flex-col gap-3 group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="flex flex-wrap justify-end gap-1">
                      {card.grade && (
                        <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-semibold text-[10px]">
                          {card.grade}
                        </span>
                      )}
                      {card.stream && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[10px]">
                          {card.stream}
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 group-hover:text-violet-700 transition">
                      {card.name}
                    </h3>
                    {card.teacherName && (
                      <div className="text-slate-500 mt-0.5 inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5" /> {card.teacherName}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                    <div className="bg-slate-50 rounded-lg py-1.5">
                      <div className="font-bold text-slate-900">{card.videos.length}</div>
                      <div className="text-[10px] text-slate-500">Videos</div>
                    </div>
                    <div className="bg-slate-50 rounded-lg py-1.5">
                      <div className="font-bold text-slate-900">{card.scheduled.length}</div>
                      <div className="text-[10px] text-slate-500">Classes</div>
                    </div>
                    <div className="bg-slate-50 rounded-lg py-1.5">
                      <div className="font-bold text-slate-900">{card.lives.length}</div>
                      <div className="text-[10px] text-slate-500">Live</div>
                    </div>
                  </div>
                  <div className="text-violet-700 font-bold text-xs pt-0.5">
                    Open A–Z View →
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500 space-y-3">
              <p>You haven&apos;t selected any subjects yet.</p>
              <Link
                to="/student/courses/all"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Browse All Courses
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Browse & Select All Edvora Subjects (shown on /student/courses/all) */}
      {catalogOnly && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-slate-900 text-sm">
                All Edvora Courses &amp; Subjects (Grade 6–10, O/L, A/L Streams)
              </div>
              <Link
                to="/student/learning/subjects"
                className="text-xs font-semibold text-violet-700 hover:underline"
              >
                Go to My Subjects ({mySubjectCards.length}) →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search subject or teacher..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2"
                />
              </div>
              <select
                value={gradeFilter}
                onChange={(e) => {
                  setGradeFilter(e.target.value);
                  if (normalizeGrade(e.target.value) !== 'a/l') setStreamFilter('');
                }}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-medium"
              >
                <option value="">All Grades</option>
                {GRADE_FILTERS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
              {normalizeGrade(gradeFilter) === 'a/l' ? (
                <select
                  value={streamFilter}
                  onChange={(e) => setStreamFilter(e.target.value)}
                  className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 font-semibold text-blue-900"
                >
                  <option value="">All A/L Streams</option>
                  {alStreams.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              ) : (
                <select
                  value={teacherFilter}
                  onChange={(e) => setTeacherFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-medium"
                >
                  <option value="">All Teachers</option>
                  {allTeachers.map((t) => <option key={t._id} value={t._id}>{t.nameWeb || t.name}</option>)}
                </select>
              )}
              {normalizeGrade(gradeFilter) === 'a/l' && (
                <select
                  value={teacherFilter}
                  onChange={(e) => setTeacherFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-medium"
                >
                  <option value="">All Teachers</option>
                  {allTeachers.map((t) => <option key={t._id} value={t._id}>{t.nameWeb || t.name}</option>)}
                </select>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => { setGradeFilter(''); setStreamFilter(''); }}
                className={`px-3 py-1 rounded-full border font-semibold ${!gradeFilter ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200'}`}
              >
                All
              </button>
              {GRADE_FILTERS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    const next = gradeFilter === g ? '' : g;
                    setGradeFilter(next);
                    if (normalizeGrade(next) !== 'a/l') setStreamFilter('');
                  }}
                  className={`px-3 py-1 rounded-full border font-semibold ${gradeFilter === g ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200'}`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSubjects.map((item) => (
              <div key={item.key} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-slate-900 text-sm">{item.name}</div>
                    {item.stream && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[10px]">
                        {item.stream}
                      </span>
                    )}
                  </div>
                  <div className="text-slate-500 mt-1 flex items-center gap-1">
                    <User className="w-3.5 h-3.5" /> {item.teacherName}
                  </div>
                  {item.grade && <div className="text-violet-700 font-semibold mt-1">{item.grade}</div>}
                  {item.price > 0 && <div className="text-slate-700 font-semibold mt-1">LKR {item.price.toLocaleString()}/mo</div>}
                </div>
                <button
                  type="button"
                  disabled={item.enrolled || busyKey === item.key}
                  onClick={() => enrollSubject(item)}
                  className={`w-full py-2 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                    item.enrolled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                      : 'bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50'
                  }`}
                >
                  {item.enrolled ? <><Check className="w-3.5 h-3.5" /> Selected</> : busyKey === item.key ? 'Adding...' : <><Plus className="w-3.5 h-3.5" /> Select Subject</>}
                </button>
              </div>
            ))}
            {filteredSubjects.length === 0 && (
              <div className="sm:col-span-2 lg:col-span-3 bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-500">
                No subjects found for this filter.
              </div>
            )}
          </div>

          {filteredCourses.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Available Courses ({filteredCourses.length})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCourses.map((c) => {
                  const isEnrolled = enrolledCourseIds.has(String(c._id));
                  return (
                    <div key={c._id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between gap-3">
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{c.title}</div>
                        <div className="text-violet-700 font-semibold mt-0.5">{[c.subjectId?.name, c.grade].filter(Boolean).join(' · ')}</div>
                        <div className="text-slate-500 mt-1">{c.teacherId?.name || 'Teacher'}</div>
                        {c.price > 0 && <div className="text-slate-700 font-semibold mt-1">LKR {Number(c.price).toLocaleString()}</div>}
                      </div>
                      <button
                        type="button"
                        disabled={isEnrolled || busyKey === `course-${c._id}`}
                        onClick={() => enrollCourse(c)}
                        className={`w-full py-2 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 ${
                          isEnrolled
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                            : 'bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50'
                        }`}
                      >
                        {isEnrolled ? <><Check className="w-3.5 h-3.5" /> Enrolled</> : busyKey === `course-${c._id}` ? 'Enrolling...' : <><Plus className="w-3.5 h-3.5" /> Enroll Course</>}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StudentMyClassesView() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    studentApi('/students/scheduled-classes')
      .then((r) => setClasses(Array.isArray(r.data) ? r.data : []))
      .catch((e) => setError(e.message || 'Unable to load classes'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4 text-xs">
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-amber-800 flex items-center gap-2">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span>Classes scheduled by your teachers appear here.</span>
      </div>
      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl">{error}</div>}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr>
              <th className="p-3.5">Date &amp; Time</th>
              <th className="p-3.5">Subject / Grade</th>
              <th className="p-3.5">Teacher</th>
              <th className="p-3.5">Topic</th>
              <th className="p-3.5">Mode / Location</th>
              <th className="p-3.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-500">Loading classes...</td></tr>
            ) : classes.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-500">No scheduled classes yet. Select your subjects first.</td></tr>
            ) : classes.map((c) => (
              <tr key={c._id}>
                <td className="p-3.5 whitespace-nowrap font-semibold text-slate-900">
                  {c.date}
                  <div className="text-slate-500 font-normal">{c.startTime || c.time}{c.endTime ? ` – ${c.endTime}` : ''}</div>
                </td>
                <td className="p-3.5 font-semibold text-slate-900">
                  {c.subjectName}
                  {c.grade && <div className="text-violet-700">{c.grade}</div>}
                </td>
                <td className="p-3.5">{c.teacherName}</td>
                <td className="p-3.5 text-slate-600">{c.topic || '—'}</td>
                <td className="p-3.5">
                  <span className={`font-semibold ${c.classType === 'Online' ? 'text-blue-700' : 'text-emerald-700'}`}>{c.classType}</span>
                  {c.location && <div className="text-slate-500">{c.location}</div>}
                  {c.classType === 'Online' && (
                    <Link to="/student/online/live" className="text-blue-600 font-semibold hover:underline block mt-0.5">Live Zoom →</Link>
                  )}
                </td>
                <td className="p-3.5 text-right capitalize font-semibold text-emerald-700">{c.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StudentCourseProgressView() {
  const [library, setLibrary] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    studentApi('/students/videos/library')
      .then((res) => {
        if (!active) return;
        const list = res?.data || [];
        setLibrary(list);
        if (list.length > 0) setSelectedCourseId(String(list[0]._id));
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Could not load course progress.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const courseStats = useMemo(() => library.map((c) => {
    const lessons = Array.isArray(c.lessons) ? c.lessons : [];
    const total = lessons.length;
    const completed = lessons.filter((l) => l.progress?.isCompleted || (l.progress?.completionPercentage || 0) >= 90).length;
    const avgPct = total > 0
      ? Math.round(lessons.reduce((sum, l) => sum + Math.min(100, Number(l.progress?.completionPercentage || 0)), 0) / total)
      : 0;
    const watchedSec = lessons.reduce((sum, l) => sum + Number(l.progress?.totalWatchDuration || 0), 0);
    return {
      ...c,
      id: String(c._id),
      lessons,
      total,
      completed,
      avgPct,
      watchedSec,
    };
  }), [library]);

  const totalLessons = courseStats.reduce((s, c) => s + c.total, 0);
  const totalCompleted = courseStats.reduce((s, c) => s + c.completed, 0);
  const overallPct = totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0;
  const activeCourse = courseStats.find((c) => c.id === selectedCourseId) || courseStats[0] || null;

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
        Loading your course progress...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-xs font-semibold">
        {error}
      </div>
    );
  }

  if (courseStats.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500 space-y-3">
        <p>No enrolled courses with lesson videos yet.</p>
        <Link
          to="/student/courses/all"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold"
        >
          Browse All Courses
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-xs">
      {/* Overall KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-slate-500 font-medium">Courses</div>
          <div className="text-xl font-black text-slate-900 mt-0.5">{courseStats.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-slate-500 font-medium">Total Lessons</div>
          <div className="text-xl font-black text-slate-900 mt-0.5">{totalLessons}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-emerald-700 font-medium">Completed</div>
          <div className="text-xl font-black text-emerald-600 mt-0.5">{totalCompleted}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-violet-700 font-medium">Overall Progress</span>
            <span className="font-black text-violet-700">{overallPct}%</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-violet-600 rounded-full transition-all" style={{ width: `${overallPct}%` }} />
          </div>
        </div>
      </div>

      {/* Course Selector + Lesson Progress List */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
          <div className="font-bold text-slate-500 uppercase text-[11px] tracking-wider">Your Courses</div>
          {courseStats.map((c) => {
            const active = activeCourse?.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCourseId(c.id)}
                className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-violet-50 border-violet-300 text-violet-900'
                    : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold truncate">{c.title}</span>
                  <span className="font-black text-[11px] text-violet-700 shrink-0">{c.avgPct}%</span>
                </div>
                <div className="h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                  <div className="h-full bg-violet-600 rounded-full" style={{ width: `${c.avgPct}%` }} />
                </div>
                <div className="text-[11px] text-slate-500">
                  {c.completed} / {c.total} lessons completed
                </div>
              </button>
            );
          })}
        </div>

        <div className="md:col-span-2 bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          {activeCourse ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{activeCourse.title}</div>
                  <div className="text-[11px] text-slate-500">
                    {activeCourse.teacher?.name ? `${activeCourse.teacher.name} · ` : ''}
                    {activeCourse.completed} of {activeCourse.total} completed ({activeCourse.avgPct}%)
                  </div>
                </div>
                <Link
                  to="/student/online/recorded"
                  className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold"
                >
                  Open Recorded Lessons
                </Link>
              </div>

              {activeCourse.lessons.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  No lesson videos uploaded for this course yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activeCourse.lessons.map((l) => {
                    const pct = Math.min(100, Math.round(Number(l.progress?.completionPercentage || 0)));
                    const done = Boolean(l.progress?.isCompleted) || pct >= 90;
                    const locked = Boolean(l.access?.locked);
                    const needsPay = l.access?.code === 'REGISTRATION_PAYMENT_REQUIRED' || l.access?.code === 'MONTHLY_PAYMENT_REQUIRED';
                    return (
                      <div key={l._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900 truncate">{l.title}</span>
                            {l.topic && (
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                {l.topic}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-36 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${done ? 'bg-emerald-500' : 'bg-violet-600'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-semibold text-slate-600">{pct}%</span>
                            {l.access?.maxViews > 0 && (
                              <span className="text-[11px] text-slate-400">
                                · {l.access.viewsUsed || 0}/{l.access.maxViews} views
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0">
                          {locked ? (
                            needsPay ? (
                              <Link
                                to="/student/payments/fees"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px]"
                              >
                                <Lock className="w-3 h-3" /> Pay to Unlock
                              </Link>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 font-semibold text-[11px]">
                                <Lock className="w-3 h-3" /> Locked
                              </span>
                            )
                          ) : done ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">
                              <CheckCircle2 className="w-3 h-3" /> Completed
                            </span>
                          ) : (
                            <Link
                              to="/student/online/recorded"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 font-semibold text-[11px]"
                            >
                              <Play className="w-3 h-3" /> {pct > 0 ? 'Continue' : 'Watch'}
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function LearningView({ subtab }) {
  if (subtab === 'classes') {
    return <StudentMyClassesView />;
  }

  if (subtab === 'batches') {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr><th className="p-3.5">Batch</th><th className="p-3.5">Grade</th><th className="p-3.5">Courses</th><th className="p-3.5">Teachers</th><th className="p-3.5">Duration</th><th className="p-3.5">Status</th></tr>
          </thead>
          <tbody>
            <tr><td className="p-3.5 font-semibold">2026-A</td><td className="p-3.5">10</td><td className="p-3.5">6</td><td className="p-3.5">4</td><td className="p-3.5">Jan–Dec</td><td className="p-3.5 text-emerald-600 font-semibold">Active</td></tr>
          </tbody>
        </table>
      </div>
    );
  }

  if (subtab === 'course-progress') {
    return <StudentCourseProgressView />;
  }

  if (subtab === 'history') {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr><th className="p-3.5">Date</th><th className="p-3.5">Course</th><th className="p-3.5">Lesson Viewed</th><th className="p-3.5">Duration</th><th className="p-3.5">Quiz Taken</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr><td className="p-3.5">28 Nov</td><td className="p-3.5 font-semibold">Maths</td><td className="p-3.5">2.2 Angles</td><td className="p-3.5">12m</td><td className="p-3.5">—</td></tr>
            <tr><td className="p-3.5">27 Nov</td><td className="p-3.5 font-semibold">Maths</td><td className="p-3.5">2.1 Intro</td><td className="p-3.5">8m</td><td className="p-3.5 text-emerald-700 font-semibold">Quiz 2 (78%)</td></tr>
          </tbody>
        </table>
      </div>
    );
  }

  return <StudentSubjectsAndCoursesView subtab={subtab} />;
}

export function CoursesCatalogView({ subtab }) {
  return <StudentSubjectsAndCoursesView subtab={subtab || 'all'} catalogOnly />;
}

export function OnlineView({ subtab }) {
  if (subtab === 'live' || subtab === 'upcoming-live') {
    return <StudentLiveClassesView />;
  }

  return <RecordedLessonsView />;
}

export function MaterialsView({ subtab }) {
  const items = [
    { title: 'Geo-1 Geometry Notes', subject: 'Maths', type: 'PDF', size: '2MB', date: '2d ago' },
    { title: 'Chemistry Equations Pack', subject: 'Science', type: 'PDF', size: '1MB', date: '5d ago' },
    { title: '2024 Past Paper (Sinhala)', subject: 'Maths', type: 'Past Paper', size: '3.4MB', date: '1w ago' },
  ];

  return (
    <div className="space-y-4">
      {subtab === 'downloaded' && (
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-600 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Cached on this device — clearing frees local space.</span>
        </div>
      )}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr><th className="p-3.5">Title</th><th className="p-3.5">Subject</th><th className="p-3.5">Type</th><th className="p-3.5">Size</th><th className="p-3.5 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.title} className="hover:bg-slate-50">
                <td className="p-3.5 font-semibold text-slate-900">{item.title}</td>
                <td className="p-3.5">{item.subject}</td>
                <td className="p-3.5">{item.type}</td>
                <td className="p-3.5 text-slate-500">{item.size}</td>
                <td className="p-3.5 text-right space-x-2">
                  <button type="button" className="inline-flex items-center gap-1 px-2 py-1 border border-slate-200 rounded hover:bg-slate-50"><Eye className="w-3 h-3" /> View</button>
                  <button type="button" className="inline-flex items-center gap-1 px-2 py-1 bg-violet-600 text-white rounded"><Download className="w-3 h-3" /> Down</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
