import { isClassOpenTo } from '../../../utils/classType';
import { classFeeLabel } from '../../../utils/classFee';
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
  FileText,
  Paperclip,
  ExternalLink,
  Send,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import RecordedLessonsView from './RecordedLessonsView';
import StudentLiveClassesView from './StudentLiveClassesView';
import SecureVideoPlayer from '../../../components/SecureVideoPlayer';
import API_CONFIG from '../../../config/api';
import { studentApi, studentImageUrl, formatDuration } from '../../../utils/videoApi';
import { resilientFetch } from '../../../utils/resilientFetch';
import { getImageUrl } from '../../../utils/imageUtils';

const GRADE_FILTERS = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];
const OL_GRADE_FILTERS = [
  { value: 'Grade 6', label: 'Grade 6' },
  { value: 'Grade 7', label: 'Grade 7' },
  { value: 'Grade 8', label: 'Grade 8' },
  { value: 'Grade 9', label: 'Grade 9' },
  { value: 'Grade 10', label: 'Grade 10' },
  { value: 'O/L', label: 'Grade 11 / O/L' },
];
const OL_NORMALIZED_SET = new Set(['6', '7', '8', '9', '10', 'o/l', 'all']);
const DEFAULT_AL_STREAMS = ['Maths', 'Biology', 'Commerce', 'Technology', 'Arts'];

const normalizeGrade = (val) => {
  const s = String(val || '').trim().toLowerCase();
  if (!s) return '';
  if (/^(o\/l|ol|ordinary\s*level|g\.?c\.?e\.?\s*o\/l|grade\s*11|11)$/.test(s)) return 'o/l';
  if (/^(a\/l|al|advanced\s*level|g\.?c\.?e\.?\s*a\/l|grade\s*1[23]|1[23])$/.test(s)) return 'a/l';
  return s.replace(/^grade\s+/i, '');
};

const mapGradeToken = (num) => {
  if (num === 11) return 'o/l';
  if (num === 12 || num === 13) return 'a/l';
  return String(num);
};

const extractNormalizedGrades = (rawList, rawStr = '') => {
  const tokens = new Set();
  const sources = [
    ...(Array.isArray(rawList) ? rawList : []),
    ...(rawStr ? [rawStr] : []),
  ];

  sources.forEach((entry) => {
    const str = String(entry || '').trim().toLowerCase();
    if (!str) return;
    if (/^all(\s+grades)?$/i.test(str)) {
      tokens.add('all');
      return;
    }
    if (/(o\/l|ordinary\s*level|\bol\b)/i.test(str)) tokens.add('o/l');
    if (/(a\/l|advanced\s*level|\bal\b)/i.test(str)) tokens.add('a/l');

    // Expand numeric ranges like "6-10" or "6–11"
    const rangeRegex = /\b(\d{1,2})\s*[-–—to]+\s*(\d{1,2})\b/gi;
    let rm;
    while ((rm = rangeRegex.exec(str)) !== null) {
      const a = parseInt(rm[1], 10);
      const b = parseInt(rm[2], 10);
      if (a >= 1 && b <= 13 && a <= b) {
        for (let n = a; n <= b; n += 1) tokens.add(mapGradeToken(n));
      }
    }

    // Extract standalone grade numbers (e.g. "Grade 6, Grade 7", "6, 8", "12/13")
    const numRegex = /\b(\d{1,2})\b/g;
    let nm;
    while ((nm = numRegex.exec(str)) !== null) {
      const n = parseInt(nm[1], 10);
      if (n >= 1 && n <= 13) tokens.add(mapGradeToken(n));
    }

    const single = normalizeGrade(str);
    if (single && !/[,\s]/.test(single)) tokens.add(single);
  });

  return Array.from(tokens);
};

const AL_STREAM_SYNONYMS = {
  maths: ['maths', 'math', 'mathematics', 'combined maths', 'physical science', 'physical'],
  biology: ['biology', 'bio', 'biological science', 'bio science'],
  technology: ['technology', 'tech', 'engineering technology', 'bio systems technology', 'biosystems technology', 'et', 'bst', 'sft'],
  arts: ['arts', 'art', 'humanities'],
  commerce: ['commerce', 'business', 'accounting'],
};

const AL_STREAM_SUBJECT_REGEX = {
  maths: /\b(combined\s*math|math|mathematics|physics|chemistry|ict|science)\b/i,
  biology: /\b(biology|bio|chemistry|physics|agriculture|science)\b/i,
  technology: /\b(technology|tech|sft|science for technology|engineering tech|bio\s*systems|et|bst|ict)\b/i,
  arts: /\b(arts?|sinhala|history|geography|political|buddhist|media|logic|english|japanese|tamil|drama|music|dancing|home\s*econ|christian|islam|hindu)\b/i,
  commerce: /\b(commerce|accounting|business|econ|economics|statistics|ict)\b/i,
};

const matchesAlStream = (item, selectedStream) => {
  const st = String(selectedStream || '').trim().toLowerCase();
  if (!st) return true;
  const aliases = AL_STREAM_SYNONYMS[st] || [st];
  const rawStreams = [
    ...(Array.isArray(item.streams) ? item.streams : []),
    ...String(item.stream || '').split(','),
  ]
    .map((x) => String(x || '').trim().toLowerCase())
    .filter(Boolean);

  if (rawStreams.length > 0) {
    if (rawStreams.includes('common')) return true;
    return rawStreams.some((rs) => aliases.some((al) => rs === al || rs.includes(al) || al.includes(rs)));
  }

  // Fallback: infer by subject name if stream metadata wasn't tagged on the subject record
  const rx = AL_STREAM_SUBJECT_REGEX[st];
  if (rx && rx.test(String(item.name || ''))) return true;
  return false;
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
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[0.75rem] hover:bg-rose-100"
      >
        <Lock className="w-3 h-3" /> Registration Fee Required
      </Link>
    );
  }
  if (access?.code === 'MONTHLY_PAYMENT_REQUIRED') {
    return (
      <Link
        to="/student/payments/fees"
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[0.75rem] hover:bg-rose-100"
      >
        <Lock className="w-3 h-3" /> Monthly Fee Required
      </Link>
    );
  }
  if (access?.code === 'VIEW_LIMIT_REACHED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[0.75rem]">
        <Lock className="w-3 h-3" /> Views Finished (Locked)
      </span>
    );
  }
  if (targetStart && now < new Date(targetStart).getTime()) {
    const diff = new Date(targetStart).getTime() - now;
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-mono font-semibold text-[0.75rem]">
        <Timer className="w-3 h-3" /> Opens in {formatCountdown(diff)}
      </span>
    );
  }
  if (targetEnd) {
    const diff = new Date(targetEnd).getTime() - now;
    if (diff <= 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[0.75rem]">
          <Lock className="w-3 h-3" /> Time Expired (Locked)
        </span>
      );
    }
    const urgent = diff < 24 * 3600 * 1000;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono font-semibold text-[0.75rem] ${
        urgent
          ? 'bg-amber-50 text-amber-800 border-amber-300'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
      }`}>
        <Timer className="w-3 h-3" /> {formatCountdown(diff)} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[0.75rem]">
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
        <span className="absolute bottom-1.5 right-1.5 bg-black/75 text-white text-[0.6875rem] px-1.5 py-0.5 rounded">
          {formatDuration(lesson.durationSeconds)}
        </span>
      )}
      {lesson.topic && (
        <span className="absolute top-1.5 left-1.5 bg-violet-600/90 text-white text-[0.6875rem] px-2 py-0.5 rounded font-semibold">
          {lesson.topic}
        </span>
      )}
    </div>
  );
}

function StudentSubjectsAndCoursesView({ subtab, catalogOnly = false }) {
  const [myProfile, setMyProfile] = useState(null);
  const [myCourses, setMyCourses] = useState([]);
  const [pendingCourses, setPendingCourses] = useState([]);
  const [videoLibrary, setVideoLibrary] = useState([]);
  const [scheduledClasses, setScheduledClasses] = useState([]);
  const [liveClasses, setLiveClasses] = useState([]);
  const [assignmentsList, setAssignmentsList] = useState([]);
  const [allSubjects, setAllSubjects] = useState([]);
  const [allTeachers, setAllTeachers] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [viewMode, setViewMode] = useState(catalogOnly ? 'browse' : 'my'); // 'my' | 'browse'
  const [selectedSubjectKey, setSelectedSubjectKey] = useState(null);
  const [classroomTab, setClassroomTab] = useState('videos'); // 'videos' | 'live' | 'materials' | 'assignments'
  const [playingVideo, setPlayingVideo] = useState(null); // { lesson, course }
  const [joiningLiveId, setJoiningLiveId] = useState('');
  const [liveJoinError, setLiveJoinError] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('all'); // 'all' | 'pending' | 'submitted'
  const [submitModal, setSubmitModal] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [submittingAssignment, setSubmittingAssignment] = useState(false);

  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState(''); // '' | 'O/L' | 'A/L'
  const [gradeFilter, setGradeFilter] = useState('');
  const [streamFilter, setStreamFilter] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('');

  // My Subjects search & filter state
  const [mySearch, setMySearch] = useState('');
  const [myGradeFilter, setMyGradeFilter] = useState('');
  const [myStreamFilter, setMyStreamFilter] = useState('');
  const [myTeacherFilter, setMyTeacherFilter] = useState('');
  const [myContentFilter, setMyContentFilter] = useState('all'); // 'all' | 'videos' | 'live' | 'materials' | 'assignments'
  const [lessonSearch, setLessonSearch] = useState('');
  const [lessonTopicFilter, setLessonTopicFilter] = useState('all');

  useEffect(() => {
    setViewMode(catalogOnly ? 'browse' : 'my');
  }, [catalogOnly]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, myCoursesRes, vidRes, schRes, liveRes, assignRes, subjRes, teachersRes, pubCoursesRes] = await Promise.all([
        studentApi('/students/me').catch(() => null),
        studentApi('/students/courses').catch(() => null),
        studentApi('/students/videos/library').catch(() => null),
        studentApi('/students/scheduled-classes').catch(() => null),
        studentApi('/students/live-classes').catch(() => null),
        studentApi('/students/assignments').catch(() => null),
        resilientFetch(`${API_CONFIG.API_URL}/subjects`).then((r) => r.json()).catch(() => ({})),
        resilientFetch(`${API_CONFIG.API_URL}/public/teachers`).then((r) => r.json()).catch(() => ({})),
        resilientFetch(`${API_CONFIG.API_URL}/public/courses`).then((r) => r.json()).catch(() => ({})),
      ]);
      if (meRes?.data?.user) setMyProfile(meRes.data.user);
      if (Array.isArray(myCoursesRes?.data)) setMyCourses(myCoursesRes.data);
      if (Array.isArray(myCoursesRes?.pendingCourses)) setPendingCourses(myCoursesRes.pendingCourses);
      if (Array.isArray(vidRes?.data)) setVideoLibrary(vidRes.data);
      if (Array.isArray(schRes?.data)) setScheduledClasses(schRes.data);
      if (Array.isArray(liveRes?.data)) setLiveClasses(liveRes.data);
      if (Array.isArray(assignRes?.data)) setAssignmentsList(assignRes.data);
      if (Array.isArray(subjRes?.data)) setAllSubjects(subjRes.data);
      if (Array.isArray(teachersRes?.data)) setAllTeachers(teachersRes.data);
      if (Array.isArray(pubCoursesRes?.data)) setAllCourses(pubCoursesRes.data);
    } finally {
      setLoading(false);
    }
  }, []);

  const joinLiveSession = async (lc) => {
    setLiveJoinError('');
    setJoiningLiveId(lc._id);
    const win = window.open('about:blank', '_blank');
    try {
      const r = await studentApi(`/students/live-classes/${lc._id}/join`, { method: 'POST' });
      const url = `${API_CONFIG.BASE_URL}${r.data.path}`;
      if (win) {
        win.opener = null;
        win.location.replace(url);
      } else {
        window.location.assign(url);
      }
    } catch (e) {
      if (win) win.close();
      setLiveJoinError(e.message || 'Could not join live class.');
      loadAll();
    } finally {
      setJoiningLiveId('');
    }
  };

  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    if (!submitModal || !submissionText.trim()) return;
    setSubmittingAssignment(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await studentApi(`/students/assignments/${submitModal._id}/submit`, {
        method: 'POST',
        body: { textSubmission: submissionText.trim() },
      });
      setMsg({ type: 'ok', text: res.message || 'Assignment submitted successfully!' });
      setSubmitModal(null);
      setSubmissionText('');
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'Failed to submit assignment.' });
    } finally {
      setSubmittingAssignment(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const alStreams = DEFAULT_AL_STREAMS;

  const isPhysicalStudent = myProfile?.studentMode === 'physical';

  const pendingSubjectIds = useMemo(() => {
    const ids = new Set();
    pendingCourses.forEach((pc) => {
      if (pc?.subjectId) ids.add(String(pc.subjectId));
    });
    return ids;
  }, [pendingCourses]);

  const pendingSubjectNames = useMemo(() => {
    const names = new Set();
    pendingCourses.forEach((pc) => {
      if (pc?.subjectName) names.add(String(pc.subjectName).toLowerCase().trim());
      if (pc?.title) names.add(String(pc.title).toLowerCase().trim());
    });
    return names;
  }, [pendingCourses]);

  const enrolledSubjectIds = useMemo(() => {
    const ids = new Set((myProfile?.subjects || []).map((s) => String(s._id || s)));
    myCourses.forEach((c) => {
      if (c?.subjectId?._id) ids.add(String(c.subjectId._id));
      else if (c?.subjectId && typeof c.subjectId === 'string') ids.add(String(c.subjectId));
    });
    return ids;
  }, [myProfile, myCourses]);

  const enrolledSubjectNames = useMemo(() => {
    const names = new Set();
    (myProfile?.subjects || []).forEach((s) => { if (s?.name) names.add(s.name.toLowerCase().trim()); });
    (myProfile?.enrolledSubjects || []).forEach((es) => { if (es?.subjectName) names.add(es.subjectName.toLowerCase().trim()); });
    String(myProfile?.subject || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean).forEach((n) => names.add(n));
    myCourses.forEach((c) => {
      const subName = c?.subjectId?.name || c?.subject || c?.title;
      if (subName) names.add(String(subName).toLowerCase().trim());
    });
    return names;
  }, [myProfile, myCourses]);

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
    myCourses.forEach((c) => {
      const subName = c?.subjectId?.name || c?.subject || c?.title;
      if (subName) {
        addCard({
          name: subName,
          grade: c?.grade || c?.subjectId?.grade || '',
          stream: c?.subjectId?.stream || '',
          teacherName: c?.teacherId?.name || '',
          subjectId: c?.subjectId?._id || (typeof c?.subjectId === 'string' ? c.subjectId : ''),
        });
      }
    });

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
        const lTeacher = String(lc.teacher?.name || lc.teacherName || '').toLowerCase();
        return lSub.includes(key) || (tLow && lTeacher && lTeacher.includes(tLow));
      });

      // Collect the materials of this subject's classes, lessons and live classes
      const matMap = new Map();
      myCourses.forEach((c) => {
        const subject = String(c.subjectId?.name || '').toLowerCase().trim();
        const title = String(c.title || '').toLowerCase().trim();
        if (subject ? subject !== key : !title.includes(key)) return;
        (c.materials || []).forEach((m) => {
          matMap.set(`${m.url}::${m.name}`, { name: m.name, url: m.url, source: c.title, topic: '', kind: 'Class Material' });
        });
      });
      videos.forEach(({ lesson }) => {
        (lesson.materials || []).forEach((m) => {
          if (!m?.url) return;
          const mk = `${m.url}::${m.name || ''}`;
          if (!matMap.has(mk)) {
            matMap.set(mk, {
              name: m.name || 'Study Material',
              url: m.url,
              source: lesson.title || 'Lesson',
              topic: lesson.topic || '',
              kind: 'Lesson Material',
            });
          }
        });
      });
      lives.forEach((lc) => {
        (lc.materials || []).forEach((m) => {
          if (!m?.url) return;
          const mk = `${m.url}::${m.name || ''}`;
          if (!matMap.has(mk)) {
            matMap.set(mk, {
              name: m.name || 'Class Material',
              url: m.url,
              source: lc.title || 'Live Class',
              topic: lc.topic || '',
              kind: 'Live Class Material',
            });
          }
        });
      });
      const materials = Array.from(matMap.values());

      // Match real assignments for this subject's courses
      const matchedCourseIds = new Set(videos.map(({ course }) => String(course._id)));
      const assignments = assignmentsList.filter((a) => {
        const cid = String(a.courseId?._id || a.courseId || '');
        const cTitle = String(a.courseId?.title || a.title || '').toLowerCase();
        return matchedCourseIds.has(cid) || cTitle.includes(key) || (myCourses.length === 1 && matchedCourseIds.size > 0);
      });

      return { ...card, videos, scheduled, lives, materials, assignments };
    });
  }, [myProfile, allSubjects, videoLibrary, scheduledClasses, liveClasses, assignmentsList, myCourses]);

  const activeSubjectCard = useMemo(
    () => mySubjectCards.find((c) => c.key === selectedSubjectKey) || null,
    [mySubjectCards, selectedSubjectKey]
  );

  const myGradeOptions = useMemo(
    () => Array.from(new Set(mySubjectCards.map((c) => c.grade).filter(Boolean))),
    [mySubjectCards]
  );

  const myTeacherOptions = useMemo(
    () => Array.from(new Set(mySubjectCards.map((c) => c.teacherName).filter(Boolean))),
    [mySubjectCards]
  );

  const filteredMySubjects = useMemo(() => {
    const q = mySearch.trim().toLowerCase();
    const mgr = normalizeGrade(myGradeFilter);
    return mySubjectCards.filter((card) => {
      if (mgr) {
        const cardGrades = extractNormalizedGrades([], card.grade);
        if (cardGrades.length === 0 || (!cardGrades.includes('all') && !cardGrades.includes(mgr))) return false;
      }
      if (mgr === 'a/l' && myStreamFilter && !matchesAlStream(card, myStreamFilter)) return false;
      if (myTeacherFilter && card.teacherName !== myTeacherFilter) return false;
      if (myContentFilter === 'videos' && card.videos.length === 0) return false;
      if (myContentFilter === 'live' && card.lives.length + card.scheduled.length === 0) return false;
      if (myContentFilter === 'materials' && card.materials.length === 0) return false;
      if (myContentFilter === 'assignments' && card.assignments.length === 0) return false;
      if (q) {
        const hay = `${card.name} ${card.teacherName} ${card.grade} ${card.stream}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mySubjectCards, mySearch, myGradeFilter, myStreamFilter, myTeacherFilter, myContentFilter]);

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
        pending: pendingSubjectIds.has(String(s._id)) || pendingSubjectNames.has((s.name || '').toLowerCase().trim()),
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
            pending: pendingSubjectNames.has(nameKey),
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
    const lv = normalizeGrade(levelFilter);
    const gr = normalizeGrade(gradeFilter);
    const st = streamFilter.trim().toLowerCase();
    return subjectCatalog.filter((item) => {
      if (teacherFilter && item.teacherId !== teacherFilter) return false;
      const itemGrades = extractNormalizedGrades(item.gradesList, item.grade);
      if (lv === 'o/l') {
        if (gr) {
          if (itemGrades.length === 0 || (!itemGrades.includes('all') && !itemGrades.includes(gr))) return false;
        } else if (!itemGrades.some((g) => OL_NORMALIZED_SET.has(g))) {
          return false;
        }
      } else if (lv === 'a/l') {
        if (itemGrades.length === 0 || (!itemGrades.includes('all') && !itemGrades.includes('a/l'))) return false;
        if (st && !matchesAlStream(item, st)) return false;
      } else if (gr) {
        if (itemGrades.length === 0 || (!itemGrades.includes('all') && !itemGrades.includes(gr))) return false;
      }
      if (q && ![item.name, item.teacherName, item.grade, item.stream].some((v) => String(v || '').toLowerCase().includes(q))) return false;
      return true;
    });
  }, [subjectCatalog, search, levelFilter, gradeFilter, streamFilter, teacherFilter]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    const lv = normalizeGrade(levelFilter);
    const gr = normalizeGrade(gradeFilter);
    return allCourses.filter((c) => {
      if (!isClassOpenTo(c, isPhysicalStudent ? 'physical' : 'online')) return false;
      const tid = String(c.teacherId?._id || c.teacherId || '');
      if (teacherFilter && tid !== teacherFilter) return false;
      const cGrades = extractNormalizedGrades([], c.grade);
      if (lv === 'o/l') {
        if (gr) {
          if (cGrades.length === 0 || (!cGrades.includes('all') && !cGrades.includes(gr))) return false;
        } else if (!cGrades.some((g) => OL_NORMALIZED_SET.has(g))) {
          return false;
        }
      } else if (lv === 'a/l') {
        if (cGrades.length === 0 || (!cGrades.includes('all') && !cGrades.includes('a/l'))) return false;
      } else if (gr) {
        if (cGrades.length === 0 || (!cGrades.includes('all') && !cGrades.includes(gr))) return false;
      }
      if (q && ![c.title, c.subjectId?.name, c.teacherId?.name, c.grade].some((v) => String(v || '').toLowerCase().includes(q))) return false;
      return true;
    });
  }, [allCourses, search, levelFilter, gradeFilter, teacherFilter, isPhysicalStudent]);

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
      if (res?.pending) {
        setPendingCourses((prev) => [
          ...prev,
          { subjectId: item.subjectId || null, subjectName: item.name, title: item.name },
        ]);
      }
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

  // ==================== UNIFIED SUBJECT CLASSROOM VIEW ====================
  if (activeSubjectCard) {
    const allTopicNames = Array.from(
      new Set(activeSubjectCard.videos.map((e) => String(e.lesson?.topic || '').trim() || 'General'))
    );
    const lq = lessonSearch.trim().toLowerCase();
    const filteredClassroomVideos = activeSubjectCard.videos.filter(({ lesson, course }) => {
      const tKey = String(lesson?.topic || '').trim() || 'General';
      if (lessonTopicFilter !== 'all' && tKey !== lessonTopicFilter) return false;
      if (lq) {
        const hay = `${lesson?.title || ''} ${tKey} ${course?.title || ''} ${lesson?.description || ''}`.toLowerCase();
        if (!hay.includes(lq)) return false;
      }
      return true;
    });

    const topicGroups = new Map();
    filteredClassroomVideos.forEach((entry) => {
      const tKey = String(entry.lesson?.topic || '').trim() || 'General';
      if (!topicGroups.has(tKey)) topicGroups.set(tKey, []);
      topicGroups.get(tKey).push(entry);
    });

    const filteredAssignments = activeSubjectCard.assignments.filter((a) => {
      const isSubmitted = Boolean(a.submission && a.submission.status !== 'draft');
      if (assignmentFilter === 'pending') return !isSubmitted;
      if (assignmentFilter === 'submitted') return isSubmitted;
      return true;
    });

    const classroomTabs = [
      { id: 'videos', label: 'Recorded Lessons', count: activeSubjectCard.videos.length, icon: Video },
      { id: 'live', label: 'Live & Classes', count: activeSubjectCard.lives.length + activeSubjectCard.scheduled.length, icon: Radio },
      { id: 'materials', label: 'Class Materials', count: activeSubjectCard.materials.length, icon: BookOpen },
      { id: 'assignments', label: 'Assignments', count: activeSubjectCard.assignments.length, icon: FileText },
    ];

    return (
      <div className="space-y-5 text-xs">
        <button
          type="button"
          onClick={() => {
            setSelectedSubjectKey(null);
            setClassroomTab('videos');
            setLiveJoinError('');
          }}
          className="inline-flex items-center gap-1.5 text-violet-700 font-bold hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Subjects
        </button>

        {msg.text && (
          <div className={`p-3 rounded-xl border font-semibold flex items-center justify-between gap-2 ${
            msg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}>
            <span className="flex items-center gap-2">
              {msg.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
              {msg.text}
            </span>
            <button type="button" onClick={() => setMsg({ type: '', text: '' })}><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Subject Hero */}
        <div className="rounded-2xl p-6 text-white bg-gradient-to-r from-[#241044] via-[#4C1D95] to-[#6D28D9] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {activeSubjectCard.grade && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[0.75rem] font-bold">
                  {activeSubjectCard.grade}
                </span>
              )}
              {activeSubjectCard.stream && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-[#241044] text-[0.75rem] font-bold">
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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="px-3.5 py-2 rounded-xl bg-white/15 backdrop-blur">
              <div className="text-lg font-black">{activeSubjectCard.videos.length}</div>
              <div className="text-[0.6875rem] uppercase text-purple-100">Videos</div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-white/15 backdrop-blur">
              <div className="text-lg font-black">{activeSubjectCard.lives.length + activeSubjectCard.scheduled.length}</div>
              <div className="text-[0.6875rem] uppercase text-purple-100">Live / Class</div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-white/15 backdrop-blur">
              <div className="text-lg font-black">{activeSubjectCard.materials.length}</div>
              <div className="text-[0.6875rem] uppercase text-purple-100">Materials</div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-white/15 backdrop-blur">
              <div className="text-lg font-black">{activeSubjectCard.assignments.length}</div>
              <div className="text-[0.6875rem] uppercase text-purple-100">Tasks</div>
            </div>
          </div>
        </div>

        {/* 4 Unified Classroom Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
          {classroomTabs.map((tab) => {
            const Icon = tab.icon;
            const active = classroomTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setClassroomTab(tab.id)}
                className={`flex-1 min-w-[8.125rem] px-3.5 py-2.5 rounded-xl font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[0.6875rem] font-bold ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Recorded Lessons (Grouped by Main Topic) */}
        {classroomTab === 'videos' && (
          <div className="space-y-4">
            {activeSubjectCard.videos.length > 0 && (
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[12.5rem]">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={lessonSearch}
                    onChange={(e) => setLessonSearch(e.target.value)}
                    placeholder="Search lesson title or topic..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:bg-white focus:outline-none focus:border-violet-400"
                  />
                </div>
                {allTopicNames.length > 1 && (
                  <select
                    value={lessonTopicFilter}
                    onChange={(e) => setLessonTopicFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-violet-400"
                  >
                    <option value="all">All Topics ({allTopicNames.length})</option>
                    {allTopicNames.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                )}
                {(lessonSearch || lessonTopicFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => { setLessonSearch(''); setLessonTopicFilter('all'); }}
                    className="text-[0.75rem] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}

            {activeSubjectCard.videos.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 space-y-2">
                <Video className="w-7 h-7 mx-auto text-slate-300" />
                <p className="font-semibold text-slate-700">No recorded lesson videos for {activeSubjectCard.name} yet.</p>
                <p className="text-[0.75rem] text-slate-400">Once your teacher uploads lessons, they will appear here automatically.</p>
              </div>
            ) : filteredClassroomVideos.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 space-y-2">
                <Search className="w-6 h-6 mx-auto text-slate-300" />
                <p className="font-semibold text-slate-700">No lessons match your search or topic filter.</p>
              </div>
            ) : (
              Array.from(topicGroups.entries()).map(([topicName, groupVideos]) => (
                <div key={topicName} className="space-y-2.5">
                  <div className="text-xs font-bold text-violet-800 bg-violet-50 border border-violet-200 rounded-lg px-3 py-1.5 inline-flex items-center gap-1.5">
                    Main Topic: {topicName} <span className="text-violet-500 font-normal">({groupVideos.length})</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {groupVideos.map(({ lesson, course }) => {
                      const access = lesson.access || {};
                      const locked = Boolean(access.locked);
                      const maxViews = Number(access.maxViews || 0);
                      const viewsUsed = Number(access.viewsUsed || 0);
                      const viewsLeft = access.viewsLeft;
                      const mats = Array.isArray(lesson.materials) ? lesson.materials : [];
                      return (
                        <div key={lesson._id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                          <SubjectVideoThumb lesson={lesson} locked={locked} />
                          <div className="p-4 space-y-2.5 flex-1 flex flex-col">
                            <div>
                              <div className="font-bold text-slate-900 text-sm leading-snug">{lesson.title}</div>
                              <div className="text-[0.75rem] text-slate-500 mt-0.5">{course.title}</div>
                            </div>

                            <div>
                              <LiveCountdown access={access} />
                            </div>

                            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-1 text-[0.75rem] text-slate-600">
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

                            {mats.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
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

                            <div className="mt-auto pt-1">
                              <button
                                type="button"
                                disabled={locked}
                                onClick={() => setPlayingVideo({ lesson, course })}
                                className={`w-full py-2 rounded-lg font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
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
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 2: Live Zoom Classes & Scheduled Classes */}
        {classroomTab === 'live' && (
          <div className="space-y-5">
            {liveJoinError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {liveJoinError}
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Radio className="w-4 h-4 text-rose-600" />
                Live Zoom Classes
              </h3>
              {activeSubjectCard.lives.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-500">
                  No live Zoom classes scheduled for {activeSubjectCard.name} yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeSubjectCard.lives.map((lc) => {
                    const isLive = lc.state === 'live';
                    const isEnded = lc.state === 'ended' || lc.state === 'cancelled';
                    return (
                      <div key={lc._id} className={`bg-white rounded-xl border shadow-sm p-4 space-y-3 ${isLive ? 'border-rose-300 ring-1 ring-rose-100' : 'border-slate-200'}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900 text-sm">{lc.title}</div>
                            <div className="text-slate-500 mt-0.5 inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5" /> {fmtDateTime(lc.startAt)}
                              {lc.durationMinutes ? ` · ${lc.durationMinutes} min` : ''}
                            </div>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[0.75rem] font-bold shrink-0 inline-flex items-center gap-1 ${
                            isLive
                              ? 'bg-rose-600 text-white'
                              : isEnded
                                ? 'bg-slate-100 text-slate-500'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}>
                            {isLive && <Radio className="w-3 h-3 animate-pulse" />}
                            {isLive ? 'Live Now' : lc.state === 'ended' ? 'Ended' : lc.state === 'cancelled' ? 'Cancelled' : 'Upcoming'}
                          </span>
                        </div>
                        {lc.topic && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-violet-50 text-violet-700 font-semibold text-[0.75rem]">
                            Topic: {lc.topic}
                          </div>
                        )}
                        {lc.description && <p className="text-slate-500 whitespace-pre-line">{lc.description}</p>}
                        {!isEnded && (
                          <button
                            type="button"
                            disabled={joiningLiveId === lc._id || !lc.canJoin}
                            onClick={() => joinLiveSession(lc)}
                            className={`w-full py-2 rounded-lg font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                              lc.canJoin
                                ? isLive
                                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                  : 'bg-blue-600 hover:bg-blue-700 text-white'
                                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                            }`}
                          >
                            <Video className="w-4 h-4" />
                            {joiningLiveId === lc._id
                              ? 'Opening Zoom...'
                              : lc.canJoin
                                ? 'Join Live Class (Zoom)'
                                : 'Join opens 15 min before start'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600" />
                Scheduled Classes
              </h3>
              {activeSubjectCard.scheduled.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-500">
                  No regular classes scheduled for this subject yet.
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
          </div>
        )}

        {/* TAB 3: Class Materials */}
        {classroomTab === 'materials' && (
          <div className="space-y-3">
            {activeSubjectCard.materials.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 space-y-2">
                <BookOpen className="w-7 h-7 mx-auto text-slate-300" />
                <p className="font-semibold text-slate-700">No class materials for {activeSubjectCard.name} yet.</p>
                <p className="text-[0.75rem] text-slate-400">Google Drive links, tutes and notes from your teacher will appear here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeSubjectCard.materials.map((m, idx) => (
                  <div key={`${m.url}-${idx}`} className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center shrink-0">
                        <Paperclip className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{m.name}</div>
                        <div className="text-[0.75rem] text-slate-500 truncate mt-0.5">
                          {m.kind} · {m.source}{m.topic ? ` (${m.topic})` : ''}
                        </div>
                      </div>
                    </div>
                    <a
                      href={getImageUrl(m.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" /> Open
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Assignments */}
        {classroomTab === 'assignments' && (
          <div className="space-y-4">
            {activeSubjectCard.assignments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'submitted', label: 'Submitted / Graded' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setAssignmentFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                      assignmentFilter === f.id
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {filteredAssignments.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 space-y-2">
                <FileText className="w-7 h-7 mx-auto text-slate-300" />
                <p className="font-semibold text-slate-700">No assignments found for {activeSubjectCard.name}.</p>
                <p className="text-[0.75rem] text-slate-400">Homework and assignments published by your teacher will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAssignments.map((a) => {
                  const sub = a.submission;
                  const isSubmitted = Boolean(sub && sub.status !== 'draft');
                  const isGraded = Boolean(sub && sub.status === 'graded');
                  return (
                    <div key={a._id} className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{a.title}</div>
                          <div className="text-[0.75rem] text-slate-500 mt-0.5">
                            Due: {fmtDateTime(a.dueDate)} · Max Marks: {a.maxMarks || 100}
                          </div>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[0.75rem] font-bold border ${
                          isGraded
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isSubmitted
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}>
                          {isGraded ? `Graded (${sub.marks ?? '-'}/${a.maxMarks || 100})` : isSubmitted ? 'Submitted' : 'Pending'}
                        </span>
                      </div>
                      {(a.description || a.instructions) && (
                        <p className="text-slate-600 whitespace-pre-line">{a.description || a.instructions}</p>
                      )}
                      {sub?.feedback && (
                        <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 text-emerald-900">
                          <div className="font-bold text-[0.75rem] mb-0.5">Teacher Feedback:</div>
                          <p>{sub.feedback}</p>
                        </div>
                      )}
                      {!isSubmitted && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSubmissionText('');
                              setSubmitModal(a);
                            }}
                            className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" /> Submit Assignment
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Submit Assignment Modal */}
        {submitModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
            <form onSubmit={handleSubmitAssignment} className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div>
                  <div className="font-bold text-slate-900 text-sm">Submit Assignment</div>
                  <div className="text-[0.75rem] text-slate-500">{submitModal.title}</div>
                </div>
                <button type="button" onClick={() => setSubmitModal(null)} className="p-1 rounded hover:bg-slate-200">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Your Answer / Notes</label>
                  <textarea
                    required
                    rows={5}
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    placeholder="Type your assignment answer or paste link to your work..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setSubmitModal(null)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold text-slate-600 hover:bg-slate-50">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingAssignment || !submissionText.trim()}
                    className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-lg font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" /> {submittingAssignment ? 'Submitting...' : 'Submit'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Secure Video Player Modal */}
        {playingVideo && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{playingVideo.lesson.title}</div>
                  <div className="text-[0.75rem] text-slate-500">{playingVideo.course.title}</div>
                </div>
                <button
                  type="button"
                  onClick={() => { setPlayingVideo(null); loadAll(); }}
                  className="p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 bg-slate-950 space-y-2.5">
                <SecureVideoPlayer
                  lessonId={playingVideo.lesson._id}
                  title={playingVideo.lesson.title}
                />
                <p className="text-[0.75rem] text-slate-400 flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-violet-400 shrink-0" />
                  <span>Screen recording or screenshot attempts immediately blur &amp; lock the video and log your Student ID. · තිරය පටිගත කිරීම තහනම්ය.</span>
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const liveNowClasses = liveClasses.filter((lc) => lc.state === 'live');
  const totalVideosCount = mySubjectCards.reduce((sum, c) => sum + c.videos.length, 0);
  const totalLiveAndTasks = mySubjectCards.reduce((sum, c) => sum + c.lives.length + c.assignments.length, 0);
  const CARD_THEMES = [
    { bar: 'from-violet-600 to-purple-500', icon: 'bg-violet-50 text-violet-600 border-violet-100' },
    { bar: 'from-indigo-600 to-blue-500', icon: 'bg-indigo-50 text-indigo-600 border-indigo-100' },
    { bar: 'from-fuchsia-600 to-violet-500', icon: 'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100' },
    { bar: 'from-teal-600 to-emerald-500', icon: 'bg-teal-50 text-teal-600 border-teal-100' },
  ];

  // ==================== MAIN "MY SUBJECTS" + INLINE "+ ADD SUBJECT" VIEW ====================
  return (
    <div className="space-y-5 text-xs">
      {msg.text && (
        <div className={`p-3.5 rounded-xl border font-semibold flex items-center justify-between gap-2 ${
          msg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'
        }`}>
          <span className="flex items-center gap-2">
            {msg.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <X className="w-4 h-4 shrink-0" />}
            <span>{msg.text}</span>
          </span>
          <button type="button" onClick={() => setMsg({ type: '', text: '' })} className="cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
      )}

      {liveJoinError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {liveJoinError}
        </div>
      )}

      {/* Live Now Quick Join Strip */}
      {liveNowClasses.length > 0 && (
        <div className="bg-gradient-to-r from-rose-600 to-pink-600 text-white rounded-2xl p-4 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-2 font-bold text-sm">
              <Radio className="w-4 h-4 animate-pulse" /> Live Class in Progress Now
            </div>
            <div className="text-rose-100">
              {liveNowClasses.map((l) => `${l.title}${l.subject ? ` (${l.subject})` : ''}`).join(' · ')}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {liveNowClasses.map((lc) => (
              <button
                key={lc._id}
                type="button"
                disabled={joiningLiveId === lc._id}
                onClick={() => joinLiveSession(lc)}
                className="px-4 py-2 bg-white text-rose-700 hover:bg-rose-50 rounded-xl font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Video className="w-4 h-4" />
                {joiningLiveId === lc._id ? 'Opening...' : `Join ${lc.subject || 'Live'}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Royal Classroom Hub Hero Banner */}
      <div className="rounded-2xl p-5 sm:p-6 text-white bg-gradient-to-r from-[#241044] via-[#4C1D95] to-[#6D28D9] shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur text-[0.75rem] font-bold text-purple-100">
            <BookOpen className="w-3 h-3" />
            {viewMode === 'my' ? 'Personal Learning Hub' : 'Edvora Subject Catalog'}
          </span>
          <h2 className="text-lg sm:text-xl font-black tracking-tight !text-white" style={{ color: '#ffffff' }}>
            {viewMode === 'my' ? 'Your Enrolled Classrooms' : 'Explore & Add New Subjects'}
          </h2>
          <p className="text-xs text-purple-100/90 max-w-lg leading-relaxed">
            {viewMode === 'my'
              ? 'Open any subject below to watch recorded lessons, join live Zoom classes, download tutes, and submit assignments.'
              : 'Filter by grade, A/L stream, or teacher and add new subjects directly to your personal classroom.'}
          </p>
        </div>

        <div className="flex flex-wrap items-stretch gap-2.5">
          <div className="px-4 py-2.5 rounded-xl bg-white/12 backdrop-blur border border-white/15 min-w-[6.25rem]">
            <div className="text-[0.6875rem] uppercase tracking-wider text-purple-200 font-semibold">Subjects</div>
            <div className="mt-0.5 text-base font-black text-white">{mySubjectCards.length}</div>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-white/12 backdrop-blur border border-white/15 min-w-[6.25rem]">
            <div className="text-[0.6875rem] uppercase tracking-wider text-purple-200 font-semibold">Videos</div>
            <div className="mt-0.5 text-base font-black text-white">{totalVideosCount}</div>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-white/12 backdrop-blur border border-white/15 min-w-[6.875rem]">
            <div className="text-[0.6875rem] uppercase tracking-wider text-purple-200 font-semibold">Live &amp; Tasks</div>
            <div className="mt-0.5 text-base font-black text-white">{totalLiveAndTasks}</div>
          </div>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            title="Refresh subjects"
            className="px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 text-white inline-flex items-center justify-center cursor-pointer transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Clean 2-Tab Navigation Bar: My Subjects | Add New Subject */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('my')}
            className={`px-4 py-2 rounded-xl font-bold inline-flex items-center gap-2 transition cursor-pointer ${
              viewMode === 'my'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>My Subjects</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[0.6875rem] font-bold ${
              viewMode === 'my' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {mySubjectCards.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('browse')}
            className={`px-4 py-2 rounded-xl font-bold inline-flex items-center gap-2 transition cursor-pointer ${
              viewMode === 'browse'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Add New Subject</span>
          </button>
        </div>
        <span className="text-[0.75rem] font-semibold text-slate-500 px-2">
          {viewMode === 'my'
            ? `Showing ${filteredMySubjects.length} of ${mySubjectCards.length} subject${mySubjectCards.length === 1 ? '' : 's'}`
            : `Showing ${filteredSubjects.length} subject${filteredSubjects.length === 1 ? '' : 's'}`}
        </span>
      </div>

      {/* SUB-TAB 1: My Selected Subjects Cards */}
      {viewMode === 'my' && (
        <div className="space-y-4">
          {/* Search & Filter Bar for My Subjects */}
          {mySubjectCards.length > 0 && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="relative md:col-span-2">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={mySearch}
                    onChange={(e) => setMySearch(e.target.value)}
                    placeholder="Search my subjects by name, teacher, or grade..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-8 py-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400 transition"
                  />
                  {mySearch && (
                    <button
                      type="button"
                      onClick={() => setMySearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <select
                  value={myGradeFilter}
                  onChange={(e) => {
                    setMyGradeFilter(e.target.value);
                    if (normalizeGrade(e.target.value) !== 'a/l') setMyStreamFilter('');
                  }}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-violet-400"
                >
                  <option value="">All Grades</option>
                  {myGradeOptions.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <select
                  value={myTeacherFilter}
                  onChange={(e) => setMyTeacherFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-violet-400"
                >
                  <option value="">All Teachers</option>
                  {myTeacherOptions.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              {normalizeGrade(myGradeFilter) === 'a/l' && (
                <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-violet-50/70 border border-violet-200/80">
                  <span className="text-[0.75rem] font-extrabold text-violet-900 px-1">A/L Stream:</span>
                  <button
                    type="button"
                    onClick={() => setMyStreamFilter('')}
                    className={`px-3 py-1 rounded-full border font-bold text-[0.75rem] transition cursor-pointer ${
                      !myStreamFilter
                        ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                        : 'bg-white text-violet-800 border-violet-200 hover:bg-violet-100/60'
                    }`}
                  >
                    All Streams
                  </button>
                  {alStreams.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setMyStreamFilter(myStreamFilter === st ? '' : st)}
                      className={`px-3 py-1 rounded-full border font-bold text-[0.75rem] transition cursor-pointer ${
                        myStreamFilter === st
                          ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                          : 'bg-white text-violet-800 border-violet-200 hover:bg-violet-100/60'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: 'All Subjects' },
                    { id: 'videos', label: 'Has Videos' },
                    { id: 'live', label: 'Has Live / Classes' },
                    { id: 'materials', label: 'Has Tutes' },
                    { id: 'assignments', label: 'Has Tasks' },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setMyContentFilter(pill.id)}
                      className={`px-3 py-1.5 rounded-full border font-bold text-[0.75rem] transition cursor-pointer ${
                        myContentFilter === pill.id
                          ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
                {(mySearch || myGradeFilter || myStreamFilter || myTeacherFilter || myContentFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setMySearch('');
                      setMyGradeFilter('');
                      setMyStreamFilter('');
                      setMyTeacherFilter('');
                      setMyContentFilter('all');
                    }}
                    className="text-[0.75rem] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            </div>
          )}

          {loading ? (
            <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-violet-600" />
              Loading your classrooms…
            </div>
          ) : mySubjectCards.length > 0 ? (
            filteredMySubjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredMySubjects.map((card, idx) => {
                const theme = CARD_THEMES[idx % CARD_THEMES.length];
                const liveTotal = card.lives.length + card.scheduled.length;
                return (
                  <div
                    key={card.key}
                    onClick={() => {
                      setSelectedSubjectKey(card.key);
                      setClassroomTab('videos');
                      setLessonSearch('');
                      setLessonTopicFilter('all');
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedSubjectKey(card.key);
                        setClassroomTab('videos');
                        setLessonSearch('');
                        setLessonTopicFilter('all');
                      }
                    }}
                    className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-violet-300 transition overflow-hidden flex flex-col group cursor-pointer"
                  >
                    <div className={`h-1.5 w-full bg-gradient-to-r ${theme.bar}`} />

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${theme.icon}`}>
                              <BookOpen className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-base font-extrabold text-slate-900 group-hover:text-violet-700 transition truncate">
                                {card.name}
                              </h3>
                              <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                {card.grade && (
                                  <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-100 font-bold text-[0.6875rem]">
                                    {card.grade}
                                  </span>
                                )}
                                {card.stream && (
                                  <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-100 font-bold text-[0.6875rem]">
                                    {card.stream}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {card.teacherName && (
                          <div className="flex items-center gap-2 text-[0.8125rem] text-slate-600 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate font-medium">{card.teacherName}</span>
                          </div>
                        )}

                        <div className="grid grid-cols-4 gap-2 text-center">
                          <div className={`rounded-xl py-2 border ${card.videos.length > 0 ? 'bg-violet-50/60 border-violet-100' : 'bg-slate-50/80 border-slate-100'}`}>
                            <div className={`text-sm font-black ${card.videos.length > 0 ? 'text-violet-700' : 'text-slate-700'}`}>{card.videos.length}</div>
                            <div className="text-[0.6875rem] font-semibold text-slate-500">Videos</div>
                          </div>
                          <div className={`rounded-xl py-2 border ${liveTotal > 0 ? 'bg-rose-50/60 border-rose-100' : 'bg-slate-50/80 border-slate-100'}`}>
                            <div className={`text-sm font-black ${liveTotal > 0 ? 'text-rose-700' : 'text-slate-700'}`}>{liveTotal}</div>
                            <div className="text-[0.6875rem] font-semibold text-slate-500">Live</div>
                          </div>
                          <div className={`rounded-xl py-2 border ${card.materials.length > 0 ? 'bg-emerald-50/60 border-emerald-100' : 'bg-slate-50/80 border-slate-100'}`}>
                            <div className={`text-sm font-black ${card.materials.length > 0 ? 'text-emerald-700' : 'text-slate-700'}`}>{card.materials.length}</div>
                            <div className="text-[0.6875rem] font-semibold text-slate-500">Tutes</div>
                          </div>
                          <div className={`rounded-xl py-2 border ${card.assignments.length > 0 ? 'bg-amber-50/60 border-amber-100' : 'bg-slate-50/80 border-slate-100'}`}>
                            <div className={`text-sm font-black ${card.assignments.length > 0 ? 'text-amber-700' : 'text-slate-700'}`}>{card.assignments.length}</div>
                            <div className="text-[0.6875rem] font-semibold text-slate-500">Tasks</div>
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100">
                        <div className="w-full py-2.5 px-3 rounded-xl bg-violet-50 group-hover:bg-gradient-to-r group-hover:from-violet-600 group-hover:to-purple-600 text-violet-700 group-hover:text-white font-bold inline-flex items-center justify-center gap-2 transition">
                          <Play className="w-3.5 h-3.5" />
                          <span>Open Classroom</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            ) : (
              <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500 space-y-2.5">
                <Search className="w-7 h-7 mx-auto text-slate-300" />
                <p className="font-bold text-slate-800 text-sm">No subjects match your search or filter</p>
                <p className="text-xs text-slate-500">Try clearing filters or searching with another subject or teacher name.</p>
                <button
                  type="button"
                  onClick={() => {
                    setMySearch('');
                    setMyGradeFilter('');
                    setMyTeacherFilter('');
                    setMyContentFilter('all');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            )
          ) : (
            <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 mx-auto flex items-center justify-center">
                <BookOpen className="w-6 h-6" />
              </div>
              <p className="font-bold text-slate-800 text-sm">You haven&apos;t enrolled in any subjects yet</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">Browse our catalog to select your grade, stream, and teachers.</p>
              <button
                type="button"
                onClick={() => setViewMode('browse')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white rounded-xl font-bold shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Your First Subject
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: Browse & Add New Subjects */}
      {viewMode === 'browse' && (
        <div className="space-y-5">
          {/* Filter Bar Card */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative md:col-span-2">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search subject, grade, or teacher name..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400 transition"
                />
              </div>
              <select
                value={levelFilter}
                onChange={(e) => {
                  const next = e.target.value;
                  setLevelFilter(next);
                  setGradeFilter('');
                  setStreamFilter('');
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-violet-400"
              >
                <option value="">Select Level (O/L or A/L)</option>
                <option value="O/L">O/L (Grade 6 – 11)</option>
                <option value="A/L">A/L (Streams)</option>
              </select>
              <select
                value={teacherFilter}
                onChange={(e) => setTeacherFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-violet-400"
              >
                <option value="">All Teachers</option>
                {allTeachers.map((t) => <option key={t._id} value={t._id}>{t.nameWeb || t.name}</option>)}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[0.75rem] font-bold text-slate-500 mr-1">Level:</span>
                {['O/L', 'A/L'].map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => {
                      const next = levelFilter === lv ? '' : lv;
                      setLevelFilter(next);
                      setGradeFilter('');
                      setStreamFilter('');
                    }}
                    className={`px-3.5 py-1.5 rounded-full border font-bold text-[0.75rem] transition cursor-pointer ${
                      levelFilter === lv
                        ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
              {(search || levelFilter || gradeFilter || streamFilter || teacherFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setLevelFilter('');
                    setGradeFilter('');
                    setStreamFilter('');
                    setTeacherFilter('');
                  }}
                  className="text-[0.75rem] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>

            {/* O/L Grade 6–11 Pill Bar */}
            {levelFilter === 'O/L' && (
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-sky-50/75 border border-sky-200/80">
                <span className="text-[0.75rem] font-extrabold text-sky-900 px-1">O/L Grades (6–11):</span>
                <button
                  type="button"
                  onClick={() => setGradeFilter('')}
                  className={`px-3 py-1.5 rounded-full border font-bold text-[0.75rem] transition cursor-pointer ${
                    !gradeFilter
                      ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                      : 'bg-white text-sky-800 border-sky-200 hover:bg-sky-100/70'
                  }`}
                >
                  All (6–11)
                </button>
                {OL_GRADE_FILTERS.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => setGradeFilter(gradeFilter === g.value ? '' : g.value)}
                    className={`px-3 py-1.5 rounded-full border font-bold text-[0.75rem] transition cursor-pointer ${
                      gradeFilter === g.value
                        ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                        : 'bg-white text-sky-800 border-sky-200 hover:bg-sky-100/70'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            )}

            {/* A/L Stream Pill Bar (visible whenever A/L is selected) */}
            {levelFilter === 'A/L' && (
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-violet-50/75 border border-violet-200/80">
                <span className="text-[0.75rem] font-extrabold text-violet-900 px-1">A/L Stream:</span>
                <button
                  type="button"
                  onClick={() => setStreamFilter('')}
                  className={`px-3 py-1.5 rounded-full border font-bold text-[0.75rem] transition cursor-pointer ${
                    !streamFilter
                      ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                      : 'bg-white text-violet-800 border-violet-200 hover:bg-violet-100/70'
                  }`}
                >
                  All Streams
                </button>
                {alStreams.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStreamFilter(streamFilter === st ? '' : st)}
                    className={`px-3 py-1.5 rounded-full border font-bold text-[0.75rem] transition cursor-pointer ${
                      streamFilter === st
                        ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                        : 'bg-white text-violet-800 border-violet-200 hover:bg-violet-100/70'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Subject Catalog Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredSubjects.map((item) => (
              <div
                key={item.key}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition overflow-hidden flex flex-col"
              >
                <div className={`h-1.5 w-full ${item.enrolled ? 'bg-emerald-500' : 'bg-gradient-to-r from-violet-600 to-purple-500'}`} />

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          item.enrolled ? 'bg-emerald-50 text-emerald-600' : 'bg-violet-50 text-violet-600'
                        }`}>
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-extrabold text-slate-900 text-sm truncate">{item.name}</h4>
                          <div className="flex flex-wrap items-center gap-1 mt-0.5">
                            {item.grade && (
                              <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-bold text-[0.6875rem]">
                                {item.grade}
                              </span>
                            )}
                            {item.stream && (
                              <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-bold text-[0.6875rem]">
                                {item.stream}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      {item.enrolled ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[0.6875rem] shrink-0">
                          Enrolled
                        </span>
                      ) : item.pending ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[0.6875rem] shrink-0">
                          Pending Verification
                        </span>
                      ) : null}
                    </div>

                    {item.teacherName && (
                      <div className="flex items-center gap-2 text-[0.8125rem] text-slate-600 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate font-medium">{item.teacherName}</span>
                      </div>
                    )}

                    <div className="pt-0.5">
                      {isPhysicalStudent ? (
                        <div className="text-[0.8125rem] font-semibold text-indigo-700">
                          Physical Class · Fees managed offline (Requires Verification)
                        </div>
                      ) : item.price > 0 ? (
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-black text-slate-900">LKR {item.price.toLocaleString()}</span>
                          <span className="text-[0.75rem] text-slate-400 font-medium">/ month</span>
                        </div>
                      ) : (
                        <div className="text-[0.8125rem] font-semibold text-slate-500">
                          Standard Monthly Class
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={item.enrolled || item.pending || busyKey === item.key}
                      onClick={() => enrollSubject(item)}
                      className={`w-full py-2.5 px-3 rounded-xl font-bold inline-flex items-center justify-center gap-1.5 transition ${
                        item.enrolled
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                          : item.pending
                            ? 'bg-amber-50 text-amber-800 border border-amber-200 cursor-default'
                            : 'bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-sm cursor-pointer disabled:opacity-50'
                      }`}
                    >
                      {item.enrolled ? (
                        <><CheckCircle2 className="w-4 h-4" /> Already Selected</>
                      ) : item.pending ? (
                        <><Clock className="w-4 h-4" /> Pending Verification</>
                      ) : busyKey === item.key ? (
                        isPhysicalStudent ? 'Submitting Request...' : 'Adding Subject...'
                      ) : (
                        <><Plus className="w-4 h-4" /> {isPhysicalStudent ? 'Request Access' : 'Select Subject'}</>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {filteredSubjects.length === 0 && (
              <div className="md:col-span-2 xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400 space-y-2">
                <Search className="w-7 h-7 mx-auto text-slate-300" />
                <p className="font-bold text-slate-700 text-sm">No matching subjects found</p>
                <p className="text-xs">Try clearing filters or searching with a different keyword.</p>
              </div>
            )}
          </div>

          {filteredCourses.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-extrabold text-slate-900">Available Courses ({filteredCourses.length})</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredCourses.map((c) => {
                  const isEnrolled = enrolledCourseIds.has(String(c._id));
                  return (
                    <div key={c._id} className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition overflow-hidden flex flex-col">
                      <div className={`h-1.5 w-full ${isEnrolled ? 'bg-emerald-500' : 'bg-gradient-to-r from-blue-600 to-indigo-500'}`} />
                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-2.5">
                          <div className="font-extrabold text-slate-900 text-sm">{c.title}</div>
                          <div className="text-violet-700 font-bold text-[0.75rem]">{[c.subjectId?.name, c.grade].filter(Boolean).join(' · ')}</div>
                          <div className="flex items-center gap-2 text-[0.8125rem] text-slate-600 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate font-medium">{c.teacherId?.name || 'Teacher'}</span>
                          </div>
                          {c.price > 0 && (
                            <div className="text-lg font-black text-slate-900">{classFeeLabel(c.price)}</div>
                          )}
                        </div>
                        <div className="pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            disabled={isEnrolled || busyKey === `course-${c._id}`}
                            onClick={() => enrollCourse(c)}
                            className={`w-full py-2.5 px-3 rounded-xl font-bold inline-flex items-center justify-center gap-1.5 transition ${
                              isEnrolled
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-sm cursor-pointer disabled:opacity-50'
                            }`}
                          >
                            {isEnrolled ? <><CheckCircle2 className="w-4 h-4" /> Enrolled</> : busyKey === `course-${c._id}` ? 'Enrolling...' : <><Plus className="w-4 h-4" /> Enroll Course</>}
                          </button>
                        </div>
                      </div>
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
          <div className="font-bold text-slate-500 uppercase text-[0.75rem] tracking-wider">Your Courses</div>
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
                  <span className="font-black text-[0.75rem] text-violet-700 shrink-0">{c.avgPct}%</span>
                </div>
                <div className="h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                  <div className="h-full bg-violet-600 rounded-full" style={{ width: `${c.avgPct}%` }} />
                </div>
                <div className="text-[0.75rem] text-slate-500">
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
                  <div className="text-[0.75rem] text-slate-500">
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
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[0.6875rem] font-semibold">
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
                            <span className="text-[0.75rem] font-semibold text-slate-600">{pct}%</span>
                            {l.access?.maxViews > 0 && (
                              <span className="text-[0.75rem] text-slate-400">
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
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[0.75rem]"
                              >
                                <Lock className="w-3 h-3" /> Pay to Unlock
                              </Link>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 font-semibold text-[0.75rem]">
                                <Lock className="w-3 h-3" /> Locked
                              </span>
                            )
                          ) : done ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[0.75rem]">
                              <CheckCircle2 className="w-3 h-3" /> Completed
                            </span>
                          ) : (
                            <Link
                              to="/student/online/recorded"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 font-semibold text-[0.75rem]"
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
