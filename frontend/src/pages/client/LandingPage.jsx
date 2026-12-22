import React, { useState, useEffect, useRef } from 'react';
import ZoraCredit from '../../components/common/ZoraCredit';
import { Link, useNavigate } from 'react-router-dom';
import API_CONFIG from '../../config/api';
import {
  Search,
  GraduationCap,
  BookOpen,
  Users,
  ChevronRight,
  User,
  MapPin,
  ArrowRight,
  Mail,
  Phone,
  ShieldCheck,
  MonitorPlay,
  Radio,
  ChartLine,
  Bell,
  Wallet,
  UserPlus,
  CalendarCheck,
  Menu,
  X,
  Check,
  BadgeCheck,
  PlayCircle,
  Smartphone,
  Calculator,
  Microscope,
  TrendingUp,
  Palette,
  Cpu,
} from 'lucide-react';
import edvoraLogo from '../../images/logo-badge.png';
import LanguageToggle from '../../components/LanguageToggle';
import { useLanguage } from '../../context/LanguageContext';
import footerBg from '../../../footerbg.avif';
import { getImageUrl } from '../../utils/imageUtils';

const STANDARD_GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];
const OL_GRADES = ['6', '7', '8', '9', '10', '11'];
const COURSE_MEDIUMS = ['Sinhala', 'English', 'Tamil'];
const CURRENT_YEAR = new Date().getFullYear();
const AL_EXAM_YEARS = [0, 1, 2, 3].map((offset) => String(CURRENT_YEAR + offset));
const AL_CATEGORIES = ['Theory', 'Revision', 'Paper Class'];
// Same streams the super admin picks when creating an A/L subject (Grades & Subjects)
const AL_STREAM_CARDS = [
  { value: 'Physical Science', label: 'Physical Science', icon: Calculator, accent: '#2563EB', soft: '#EFF6FF', border: '#BFDBFE' },
  { value: 'Biological Science', label: 'Biological Science', icon: Microscope, accent: '#059669', soft: '#ECFDF5', border: '#A7F3D0' },
  { value: 'Commerce', label: 'Commerce', icon: TrendingUp, accent: '#EA580C', soft: '#FFF7ED', border: '#FED7AA' },
  { value: 'Arts', label: 'Arts', icon: Palette, accent: '#E11D74', soft: '#FDF2F8', border: '#FBCFE8' },
  { value: 'Technology', label: 'Technology', icon: Cpu, accent: '#7C3AED', soft: '#F5F3FF', border: '#DDD6FE' },
  { value: 'Common', label: 'Common', icon: BookOpen, accent: '#0891B2', soft: '#ECFEFF', border: '#A5F3FC' },
];
// Older stream names that map onto the subject streams above
const LEGACY_STREAM_ALIASES = { maths: 'physical science', math: 'physical science', biology: 'biological science', bio: 'biological science' };
const SUBJECT_DOT_COLORS = ['#7C3AED', '#0EA5E9', '#14B8A6', '#F97316', '#E11D74', '#6366F1'];

const matchesGradeNumber = (rawGrade, num) => {
  if (!rawGrade || !num) return false;
  const match = String(rawGrade).trim().toLowerCase().match(/^(?:grade\s*)?([6-9]|1[0-3])$/);
  return Boolean(match && match[1] === String(num));
};

const isAlGrade = (rawGrade) => /^(a\/l|al|grade\s*1[23]|1[23])$/i.test(String(rawGrade || '').trim());
const isOlGrade = (rawGrade) => /^(o\/l|ol|grade\s*([6-9]|1[01])|[6-9]|1[01])$/i.test(String(rawGrade || '').trim());
const extractYearDigits = (rawYear) => String(rawYear || '').replace(/\D/g, '');

// A/L streams of a course come from its subject: the stream(s) the super admin
// picked when creating the subject in Grades & Subjects. Only when the subject
// has no stream do the course's own streams count; otherwise it is "Other".
const KNOWN_STREAM_KEYS = AL_STREAM_CARDS.map((st) => st.value.toLowerCase());
const normaliseStreams = (list) => Array.from(new Set((list || [])
  .flatMap((st) => String(st || '').split(','))
  .map((st) => st.trim().toLowerCase())
  .map((st) => LEGACY_STREAM_ALIASES[st] || st)
  .filter((st) => KNOWN_STREAM_KEYS.includes(st))));
const getCourseStreams = (course) => {
  const sub = course?.subjectId;
  const fromSubject = normaliseStreams([
    ...(Array.isArray(course?.subjectStreams) ? course.subjectStreams : []),
    ...(Array.isArray(sub?.streams) ? sub.streams : []),
    sub?.stream,
  ]);
  if (fromSubject.length > 0) return fromSubject;
  return normaliseStreams(Array.isArray(course?.streams) && course.streams.length > 0 ? course.streams : [course?.stream]);
};
const OTHER_STREAM = 'Other';

// Same spelling rules as backend/utils/registrationSubjects.js
const subjectKey = (v) => String(v || '').toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{M}\p{N}]/gu, '');

// Length of the longest spelling of the subject found as whole words in a class title
// ("SFT 2028 Theory", "2029 Engineering Technology"), 0 when there is none
const titleMatchLength = (title, subject) => {
  const words = String(title || '').split(/[^\p{L}\p{M}\p{N}&]+/u).filter(Boolean);
  let best = 0;
  for (let i = 0; i < words.length; i += 1) {
    for (let j = i + 1; j <= words.length; j += 1) {
      const key = subjectKey(words.slice(i, j).join(''));
      if (key.length > best && subject.keys.includes(key)) best = key.length;
    }
  }
  return best;
};

// Many classes have no subject set, only a title. The longest match wins, so
// "Bio System Technology" is not taken for Biology ("Bio").
const courseHasSubject = (course, subject, fixedStreams) => {
  if (course?.subjectId?.name) return subject.keys.includes(subjectKey(course.subjectId.name));
  const own = getCourseStreams(course);
  const inOwnStream = own.length === 0 || fixedStreams.some((st) => own.includes(st.value.toLowerCase())
    && st.subjects.some((s) => s.label === subject.label));
  const length = inOwnStream ? titleMatchLength(course?.title, subject) : 0;
  return length > 0 && fixedStreams.every((st) => st.subjects.every((s) => titleMatchLength(course.title, s) <= length));
};
import { usePageMeta } from '../../utils/seo';

// Subject stream accents
const streamColors = {
  Commerce: { soft: '#FFF4E8', accent: '#F97316', ring: 'rgba(249,115,22,0.35)' },
  Science: { soft: '#E8F6FE', accent: '#0EA5E9', ring: 'rgba(14,165,233,0.35)' },
  Technology: { soft: '#F3EDFF', accent: '#8B5CF6', ring: 'rgba(139,92,246,0.35)' },
  Arts: { soft: '#FDEEF4', accent: '#E11D74', ring: 'rgba(225,29,116,0.35)' },
  default: { soft: '#F1F5F9', accent: '#6366F1', ring: 'rgba(99,102,241,0.35)' },
};

const getStreamColor = (stream) => {
  if (!stream) return streamColors.default;
  const key = Object.keys(streamColors).find((k) => stream.toLowerCase().includes(k.toLowerCase()));
  return streamColors[key] || streamColors.default;
};

const ROTATING_WORDS = ['Commerce', 'Science', 'Technology', 'Arts', 'O/L & A/L'];

const FEATURES_I18N = {
  en: [
    {
      icon: Radio,
      title: 'Live Online Classes',
      text: 'Join live interactive classes from home, ask questions directly, and never miss a lesson.',
      tint: '#8B5CF6',
    },
    {
      icon: MonitorPlay,
      title: 'Recorded Lessons',
      text: 'Rewatch any missed class anytime and revise at your own pace before exams.',
      tint: '#2563EB',
    },
    {
      icon: ShieldCheck,
      title: 'Secure Video Player',
      text: 'Watch lessons safely with watermarked, protected streaming built for Sri Lankan data packages.',
      tint: '#14B8A6',
    },
    {
      icon: ChartLine,
      title: 'Progress Tracking',
      text: 'Track watched lessons, attendance, and exam marks in one clean dashboard.',
      tint: '#F97316',
    },
    {
      icon: Bell,
      title: 'Instant Updates',
      text: 'Receive class schedules, SMS alerts, and important announcements immediately.',
      tint: '#E11D74',
    },
    {
      icon: Wallet,
      title: 'Easy Payments',
      text: 'Upload monthly payment slips and track your fee status without any hassle.',
      tint: '#0EA5E9',
    },
  ],
  si: [
    {
      icon: Radio,
      title: 'සජීවී ඔන්ලයින් පන්ති',
      text: 'ගෙදර ඉඳන්ම ගුරුවරයා එක්ක Live සම්බන්ධ වෙලා ප්‍රශ්න අහන්න, පාඩමක්වත් මගහරින්න එපා.',
      tint: '#8B5CF6',
    },
    {
      icon: MonitorPlay,
      title: 'පටිගත කළ පාඩම්',
      text: 'මගහැරුණු පන්ති ඕනෑම වෙලාවක නැවත බලන්න. විභාගයට කලින් ඔබේ වේගයෙන් පුනරීක්ෂණය කරන්න.',
      tint: '#2563EB',
    },
    {
      icon: ShieldCheck,
      title: 'ආරක්ෂිත වීඩියෝ පද්ධතිය',
      text: 'Watermark සහ ආරක්ෂිත player එකක් හරහා ගුරුවරුන්ගේ පාඩම් විශ්වාසයෙන් නරඹන්න.',
      tint: '#14B8A6',
    },
    {
      icon: ChartLine,
      title: 'ප්‍රගතිය බලන්න',
      text: 'ඔබ බලපු පාඩම්, පැමිණීම සහ විභාග ලකුණු එකම තැනකින් පහසුවෙන් බලාගන්න.',
      tint: '#F97316',
    },
    {
      icon: Bell,
      title: 'ක්ෂණික දැනුම්දීම්',
      text: 'පන්ති වේලාවන්, වෙනස්වීම් සහ වැදගත් නිවේදන එසැණින් SMS මගින් ඔබ වෙත ලැබේ.',
      tint: '#E11D74',
    },
    {
      icon: Wallet,
      title: 'පහසු ගෙවීම්',
      text: 'මාසික පන්ති ගාස්තු slip upload කරලා payment history එක කිසිම කරදරයක් නැතුව බලාගන්න.',
      tint: '#0EA5E9',
    },
  ],
};

const STEPS_I18N = {
  en: [
    {
      icon: UserPlus,
      title: '1. Create an Account',
      text: 'Register in under a minute with your basic details — no paperwork required.',
    },
    {
      icon: BookOpen,
      title: '2. Choose Your Subjects',
      text: 'Filter by Grade, A/L Stream, Subject, or Teacher and select your classes.',
    },
    {
      icon: CalendarCheck,
      title: '3. Start Learning',
      text: 'Once approved, join Live Zoom classes and watch Recorded lessons from any device.',
    },
  ],
  si: [
    {
      icon: UserPlus,
      title: '1. ගිණුමක් සාදන්න',
      text: 'ඔබේ මූලික විස්තර දාලා විනාඩියෙන් register වෙන්න. කිසිම ලියකියවිලි කරදරයක් නෑ.',
    },
    {
      icon: BookOpen,
      title: '2. විෂයයන් තෝරාගන්න',
      text: 'ඔබේ Grade එක, Stream එක, විෂය හෝ ගුරුවරයා අනුව අවශ්‍ය පන්ති තෝරගෙන enroll වෙන්න.',
    },
    {
      icon: CalendarCheck,
      title: '3. ඉගෙනීම අරඹන්න',
      text: 'Approve වුණ ගමන් ඕනෑම device එකකින් Live පන්ති වලට සහ Recorded පාඩම් වලට සම්බන්ධ වෙන්න.',
    },
  ],
};

const STATS_I18N = {
  en: [
    { value: 500, suffix: '+', label: 'Active Students' },
    { value: 50, suffix: '+', label: 'Expert Teachers' },
    { value: 1000, suffix: '+', label: 'Video Lessons' },
    { value: 24, suffix: '/7', label: 'Anytime Access' },
  ],
  si: [
    { value: 500, suffix: '+', label: 'සක්‍රිය සිසුන්' },
    { value: 50, suffix: '+', label: 'ප්‍රවීණ ගුරුවරු' },
    { value: 1000, suffix: '+', label: 'වීඩියෝ පාඩම්' },
    { value: 24, suffix: '/7', label: 'ඕනෑම වෙලාවක' },
  ],
};

/* Reveal elements with [data-reveal] as they scroll into view */
function useScrollReveal(deps = []) {
  useEffect(() => {
    const els = document.querySelectorAll('[data-reveal]:not(.ev-in)');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('ev-in'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            el.classList.add('ev-in');
            io.unobserve(el);
            // Drop the stagger delay once revealed so hover effects respond instantly
            setTimeout(() => { el.style.transitionDelay = '0s'; }, 1200);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/* Number that counts up once it becomes visible */
function CountUp({ end, suffix = '', duration = 1800 }) {
  const [value, setValue] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    let raf;
    let started = false;
    const run = () => {
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setValue(Math.round(end * eased));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          started = true;
          run();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(node);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [end, duration]);

  return (
    <span ref={ref}>
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}

function RotatingWord() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % ROTATING_WORDS.length), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="ev-rotator">
      <span key={index} className="ev-rotator-word ev-gradient-text">
        {ROTATING_WORDS[index]}
      </span>
    </span>
  );
}

function SectionHeading({ title, highlight, text, dark = false }) {
  return (
    <div className="text-center max-w-2xl mx-auto mb-10" data-reveal>
      <h2 className={`text-2xl sm:text-3xl lg:text-[2.25rem] font-extrabold tracking-tight leading-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
        {title} <span className="ev-gradient-text sm:whitespace-nowrap">{highlight}</span>
      </h2>
      {text && <p className={`mt-2.5 text-sm sm:text-base ${dark ? 'text-slate-300' : 'text-slate-600'}`}>{text}</p>}
    </div>
  );
}

function TeacherCard({ teacher }) {
  const stream = getStreamColor(teacher.subjectStream);
  const name = teacher.nameWeb || teacher.name;
  const initials = (name || 'T').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-violet-200 transition-all duration-300 w-full h-full flex flex-col"
      style={{ '--ring': stream.ring }}
    >
      <div className="flex items-center gap-3.5">
        <div className="relative w-16 h-16 flex-shrink-0 rounded-2xl p-[2px]" style={{ background: `linear-gradient(135deg, ${stream.accent}, #7c3aed)` }}>
          <div className="w-full h-full rounded-[14px] overflow-hidden bg-white">
            {getImageUrl(teacher.profileImage) ? (
              <img src={getImageUrl(teacher.profileImage, 200)} alt={name} className="w-full h-full object-cover object-top" />
            ) : teacher.classLogo ? (
              <img src={getImageUrl(teacher.classLogo, 200)} alt={`${name} class logo`} className="w-full h-full object-cover" />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center font-extrabold text-base tracking-tight"
                style={{ background: `linear-gradient(135deg, ${stream.soft} 0%, #ffffff 100%)`, color: stream.accent }}
              >
                {initials}
              </div>
            )}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-slate-900 text-[15px] leading-snug truncate flex items-center gap-1.5">
            <span className="truncate">{name}</span>
            <BadgeCheck className="w-4 h-4 flex-shrink-0 text-violet-600" />
          </h3>
          {teacher.subjectStream && (
            <span
              className="inline-block mt-1 px-2.5 py-0.5 text-[11px] font-semibold rounded-full"
              style={{ backgroundColor: stream.soft, color: stream.accent }}
            >
              {teacher.subjectStream}
            </span>
          )}
        </div>
      </div>

      <p className="mt-3.5 text-xs text-slate-600 leading-relaxed line-clamp-2 min-h-[2.25rem]">
        {teacher.qualifications || teacher.bio || ''}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {((Array.isArray(teacher.subjectNames) && teacher.subjectNames.length > 0) || (teacher.subjects && teacher.subjects.length > 0)) &&
          (Array.isArray(teacher.subjectNames) && teacher.subjectNames.length > 0
            ? teacher.subjectNames
            : teacher.subjects.map((s) => s.name || s)
          ).slice(0, 3).map((subName) => (
            <span key={subName} className="px-2.5 py-0.5 bg-violet-50 rounded-md text-[11px] font-semibold text-violet-700 border border-violet-100">
              {subName}
            </span>
          ))}
        {Array.isArray(teacher.grades) && teacher.grades.slice(0, 3).map((g) => (
          <span key={g} className="px-2 py-0.5 bg-slate-100 rounded-md text-[11px] font-semibold text-slate-600">
            {g}
          </span>
        ))}
      </div>

      <Link
        to={`/teachers/${teacher._id}`}
        className="mt-auto pt-4"
      >
        <span className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-50 hover:bg-violet-600 text-slate-700 hover:text-white border border-slate-200/80 hover:border-violet-600 text-xs font-semibold transition-all duration-200">
          View Profile &amp; Courses
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </Link>
    </div>
  );
}

function CourseCard({ course, onEnroll, index, lang = 'en' }) {
  const stream = getStreamColor(course.subjectId?.name || course.title);
  const teacherPhoto = getImageUrl(course.teacherId?.profileImage || course.teacherId?.classLogo || '', 100);
  const teacherDisplay = course.teacherId?.nameWeb || course.teacherId?.name || (lang === 'si' ? 'Edvora ගුරුවරයා' : 'Edvora Teacher');
  const subjectLabel = course.subjectId?.name || course.title;
  const alYearDigits = extractYearDigits(course.batchYear);
  const gradeBadge = isAlGrade(course.grade) && alYearDigits ? `${alYearDigits} A/L` : course.grade;
  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group"
      data-reveal
      style={{ transitionDelay: `${Math.min(index, 5) * 60}ms` }}
    >
      <div className="relative h-40 overflow-hidden">
        {course.thumbnail ? (
          <>
            <img
              src={getImageUrl(course.thumbnail, 800)}
              loading="lazy"
              alt={course.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-900/10 to-transparent" />
          </>
        ) : (
          <div
            className="w-full h-full relative flex flex-col justify-end p-4 overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${stream.accent} 0%, #1e1b4b 100%)`,
            }}
          >
            <div
              className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full opacity-15"
              style={{ backgroundColor: '#ffffff' }}
            />
            <BookOpen className="absolute right-4 bottom-4 w-16 h-16 text-white/15 -rotate-12 transition-transform duration-500 group-hover:scale-110" />
            <div className="relative z-10">
              <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-white/75 mb-0.5">
                {course.grade || 'Edvora'}
              </span>
              <p className="text-white font-extrabold text-lg leading-tight line-clamp-2 drop-shadow-xs">
                {subjectLabel}
              </p>
            </div>
          </div>
        )}
        <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap z-10">
          {gradeBadge && (
            <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-white/95 text-slate-900 shadow-sm backdrop-blur-xs">
              {gradeBadge}
            </span>
          )}
          {course.classType && (
            <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-emerald-500/95 text-white shadow-sm">
              {course.classType}
            </span>
          )}
        </div>
      </div>
      <div className="p-4 flex flex-col flex-1">
        {course.subjectId && (
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: stream.accent }}>
            <BookOpen className="w-3 h-3" />
            <span>{course.subjectId.name}</span>
          </div>
        )}
        <h3 className="font-bold text-slate-900 text-base leading-snug mb-1 group-hover:text-violet-700 transition-colors">{course.title}</h3>
        <p className="text-xs text-slate-500 mb-4 line-clamp-2 leading-relaxed">{course.description}</p>
        <div className="mt-auto">
          <div className="flex items-center gap-2.5 pb-3 mb-3 border-b border-slate-100">
            {teacherPhoto ? (
              <img src={teacherPhoto} alt={teacherDisplay} className="w-8 h-8 rounded-full object-cover object-top ring-2 ring-violet-100 shadow-xs shrink-0" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-violet-50 flex items-center justify-center ring-2 ring-violet-100 shrink-0 text-xs font-bold text-violet-600">
                {teacherDisplay.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">{lang === 'si' ? 'ගුරුවරයා' : 'Teacher'}</p>
              <p className="text-xs font-semibold text-slate-800 truncate">{teacherDisplay}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onEnroll(course._id)}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold shadow-sm hover:shadow-md transition-all"
          >
            {lang === 'si' ? 'ලියාපදිංචි වන්න' : 'Enroll Now'}
            <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </div>
  );
}

function CourseSkeleton() {
  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-slate-100">
      <div className="h-48 ev-shimmer" />
      <div className="p-6 space-y-3">
        <div className="h-3 w-24 rounded ev-shimmer" />
        <div className="h-5 w-3/4 rounded ev-shimmer" />
        <div className="h-3 w-full rounded ev-shimmer" />
        <div className="h-11 w-full rounded-xl ev-shimmer mt-6" />
      </div>
    </div>
  );
}

export default function LandingPage() {
  usePageMeta({ path: '/' });
  const navigate = useNavigate();
  const [teachers, setTeachers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [filters, setFilters] = useState(null);
  // Streams with a set subject list (Biology, Maths, Technology), as on the registration form
  const [fixedStreams, setFixedStreams] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  // A/L is selected by default so the courses section opens on the A/L streams
  const DEFAULT_GRADE = 'A/L';
  const [selectedGrade, setSelectedGrade] = useState(DEFAULT_GRADE);
  const [selectedOlGrade, setSelectedOlGrade] = useState('');
  const [selectedAlYear, setSelectedAlYear] = useState('');
  const [selectedAlStream, setSelectedAlStream] = useState('');
  const [selectedAlCategory, setSelectedAlCategory] = useState('');
  const [selectedMedium, setSelectedMedium] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherSubject, setTeacherSubject] = useState('');
  const [teacherGrade, setTeacherGrade] = useState('');
  const [loading, setLoading] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  // Hide the page scrollbar while the landing page is shown (scrolling still works)
  useEffect(() => {
    // ev-fluid scales the whole landing page up on large / high-resolution screens
    document.documentElement.classList.add('ev-no-scrollbar', 'ev-fluid');
    return () => document.documentElement.classList.remove('ev-no-scrollbar', 'ev-fluid');
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [teachersRes, coursesRes, filtersRes, optionsRes] = await Promise.all([
        fetch(`${API_CONFIG.API_URL}/public/teachers`).then((r) => r.json()),
        fetch(`${API_CONFIG.API_URL}/public/courses`).then((r) => r.json()),
        fetch(`${API_CONFIG.API_URL}/public/filters`).then((r) => r.json()),
        // Without it the streams fall back to the subjects of their published classes
        fetch(`${API_CONFIG.API_URL}/public/registration-options`).then((r) => r.json()).catch(() => ({})),
      ]);

      if (teachersRes.success) setTeachers(teachersRes.data);
      if (coursesRes.success) {
        setCourses(coursesRes.data);
        setAllCourses(coursesRes.data);
      }
      if (filtersRes.success) setFilters(filtersRes.data);
      if (optionsRes.success) setFixedStreams(optionsRes.data.streams.filter((s) => s.fixed));
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = (courseId) => {
    navigate(`/student/register?courseId=${courseId}`);
  };

  const scrollToId = (id) => {
    setMobileOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };


  const isCourseOfSubject = (course, subject) => courseHasSubject(course, subject, fixedStreams);
  const fixedSubjectsOf = (streamKey) => fixedStreams.find((s) => s.value.toLowerCase() === streamKey)?.subjects || [];
  // A subject picked inside a fixed stream is filtered here, not by the API, because its
  // classes may use another spelling (Combined Maths / Combined Mathematics)
  const selectedFixedSubject = selectedGrade === 'A/L' && selectedAlStream
    ? fixedSubjectsOf(selectedAlStream.toLowerCase()).find((s) => s.label === selectedSubject)
    : undefined;

  const applyFilters = async () => {
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      const effectiveGrade = selectedGrade === 'O/L' && selectedOlGrade ? `Grade ${selectedOlGrade}` : selectedGrade;
      if (effectiveGrade) params.append('grade', effectiveGrade);
      if (selectedGrade === 'A/L' && selectedAlYear) params.append('batchYear', selectedAlYear);
      if (selectedGrade === 'A/L' && selectedAlCategory) params.append('classCategory', selectedAlCategory);
      if (selectedMedium) params.append('medium', selectedMedium);
      if (selectedSubject && !selectedFixedSubject) params.append('subject', selectedSubject);
      if (selectedTeacher) params.append('teacher', selectedTeacher);

      const response = await fetch(`${API_CONFIG.API_URL}/public/courses?${params}`);
      const data = await response.json();
      if (data.success) setCourses(data.data);
    } catch (error) {
      console.error('Error filtering courses:', error);
    }
  };

  useEffect(() => {
    applyFilters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, selectedGrade, selectedOlGrade, selectedAlYear, selectedAlStream, selectedAlCategory, selectedMedium, selectedSubject, selectedTeacher]);

  useScrollReveal([loading, courses.length, teachers.length]);

  const hasActiveFilters = searchTerm || (selectedGrade && selectedGrade !== DEFAULT_GRADE) || selectedOlGrade || selectedAlYear || selectedAlStream || selectedAlCategory || selectedMedium || selectedSubject || selectedTeacher;
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedGrade(DEFAULT_GRADE);
    setSelectedOlGrade('');
    setSelectedAlYear('');
    setSelectedAlStream('');
    setSelectedAlCategory('');
    setSelectedMedium('');
    setSelectedSubject('');
    setSelectedTeacher('');
  };

  // Live course counts per O/L grade (6-11) & total O/L courses
  const { olGradeCounts, olTotalCount } = (() => {
    const counts = {};
    let total = 0;
    for (const c of allCourses) {
      if (!isOlGrade(c.grade)) continue;
      total += 1;
      for (const g of OL_GRADES) {
        if (matchesGradeNumber(c.grade, g)) {
          counts[g] = (counts[g] || 0) + 1;
          break;
        }
      }
    }
    return { olGradeCounts: counts, olTotalCount: total };
  })();

  // Compute available O/L subjects from course titles (for selected grade or All O/L) + live counts
  const olGradeSubjects = (() => {
    if (selectedGrade !== 'O/L') return [];
    const byKey = new Map();

    for (const c of allCourses) {
      const matchesScope = selectedOlGrade
        ? matchesGradeNumber(c.grade, selectedOlGrade)
        : isOlGrade(c.grade);
      if (!matchesScope) continue;
      const label = String(c.title || c.subjectId?.name || '').trim();
      if (!label) continue;
      const key = label.toLowerCase();
      const existing = byKey.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        byKey.set(key, { _id: label, name: label, count: 1 });
      }
    }

    return Array.from(byKey.values()).sort((a, b) => (b.count - a.count) || a.name.localeCompare(b.name));
  })();

  // Dynamic list of A/L exam years + live counts (only years that have published A/L courses)
  const { alTimelineYears, alYearCounts, alTotalCount } = (() => {
    const counts = {};
    let total = 0;
    for (const c of allCourses) {
      if (!isAlGrade(c.grade)) continue;
      total += 1;
      const digits = extractYearDigits(c.batchYear);
      if (/^\d{4}$/.test(digits)) {
        counts[digits] = (counts[digits] || 0) + 1;
      }
    }
    const years = Object.keys(counts).sort((a, b) => Number(a) - Number(b));
    return { alTimelineYears: years, alYearCounts: counts, alTotalCount: total };
  })();

  // The streams set on the subject, plus every fixed stream that lists the subject
  // (Physics belongs to both Biology and Maths)
  const streamsOfCourse = (course) => Array.from(new Set([
    ...getCourseStreams(course),
    ...fixedStreams
      .filter((st) => st.subjects.some((sub) => isCourseOfSubject(course, sub)))
      .map((st) => st.value.toLowerCase()),
  ]));

  // Count published A/L courses per stream (for selected year or All A/L)
  const alStreamCounts = (() => {
    const counts = {};
    for (const c of allCourses) {
      if (!isAlGrade(c.grade)) continue;
      if (selectedAlYear && extractYearDigits(c.batchYear) !== selectedAlYear) continue;
      const uniqueStreams = streamsOfCourse(c);
      if (uniqueStreams.length === 0) counts[OTHER_STREAM.toLowerCase()] = (counts[OTHER_STREAM.toLowerCase()] || 0) + 1;
      for (const st of uniqueStreams) {
        counts[st] = (counts[st] || 0) + 1;
      }
    }
    return counts;
  })();

  const courseInStream = (course, streamKey) => {
    const list = streamsOfCourse(course);
    return streamKey === OTHER_STREAM.toLowerCase() ? list.length === 0 : list.includes(streamKey);
  };

  // Courses to show in the grid (A/L stream filtering happens here, so courses
  // without a stream set still land in the right stream)
  const displayCourses = selectedGrade === 'A/L' && selectedAlStream
    ? courses.filter((c) => courseInStream(c, selectedAlStream.toLowerCase())
      && (!selectedFixedSubject || isCourseOfSubject(c, selectedFixedSubject)))
    : courses;

  // Default view groups courses: O/L classes, then A/L main streams only
  const browseByLevel = !searchTerm && !selectedSubject && !selectedTeacher && !selectedMedium && !selectedAlCategory
    && (selectedGrade === '' || (selectedGrade === 'A/L' && !selectedAlStream));
  const alStreamGroups = [...AL_STREAM_CARDS, { value: OTHER_STREAM, label: 'Other Subjects', icon: BookOpen, accent: '#475569', soft: '#F8FAFC', border: '#E2E8F0' }]
    .map((st) => {
      const key = st.value.toLowerCase();
      const inStream = allCourses.filter((c) => isAlGrade(c.grade)
        && (!selectedAlYear || extractYearDigits(c.batchYear) === selectedAlYear)
        && courseInStream(c, key));
      const fixed = fixedSubjectsOf(key).map((s) => s.label);
      const names = Array.from(new Set(inStream.map((c) => String(c.subjectId?.name || c.title || '').trim()).filter(Boolean)));
      const subjectsText = fixed.length > 0
        ? fixed.join(', ')
        : names.slice(0, 4).join(', ') + (names.length > 4 ? ` and ${names.length - 4} more` : '');
      const teacherCount = new Set(inStream.map((c) => String(c.teacherId?._id || c.teacherId || '')).filter(Boolean)).size;
      return { ...st, count: inStream.length, subjectsText, teacherCount };
    })
    .filter((st) => st.value !== OTHER_STREAM || st.count > 0);
  const olCoursesForBrowse = allCourses.filter((c) => isOlGrade(c.grade));
  const openAlStream = (value) => {
    setSelectedGrade('A/L');
    setSelectedOlGrade('');
    setSelectedAlStream(value);
    setSelectedSubject('');
    document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Subjects of the selected A/L stream + live counts (for selected year or All A/L): the fixed
  // list in its own order, or the course titles for streams without one
  const alStreamSubjects = (() => {
    if (selectedGrade !== 'A/L' || !selectedAlStream) return [];
    const targetStream = selectedAlStream.toLowerCase();
    const fixed = fixedSubjectsOf(targetStream);
    if (fixed.length > 0) {
      const alCourses = allCourses.filter((c) => isAlGrade(c.grade)
        && (!selectedAlYear || extractYearDigits(c.batchYear) === selectedAlYear));
      return fixed.map((sub) => ({
        _id: sub.label,
        name: sub.label,
        count: alCourses.filter((c) => isCourseOfSubject(c, sub)).length,
      }));
    }
    const byKey = new Map();

    for (const c of allCourses) {
      if (!isAlGrade(c.grade)) continue;
      if (selectedAlYear && extractYearDigits(c.batchYear) !== selectedAlYear) continue;
      if (!courseInStream(c, targetStream)) continue;
      const label = String(c.title || c.subjectId?.name || '').trim();
      if (!label) continue;
      const key = label.toLowerCase();
      const existing = byKey.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        byKey.set(key, { _id: label, name: label, count: 1 });
      }
    }

    return Array.from(byKey.values()).sort((a, b) => (b.count - a.count) || a.name.localeCompare(b.name));
  })();

  // Duplicate the list so the marquee can loop seamlessly
  const marqueeBase = teachers.length > 0 && teachers.length < 4 ? [...teachers, ...teachers, ...teachers] : teachers;
  const teachersForMarquee = [...marqueeBase, ...marqueeBase];

  const { lang, t } = useLanguage();
  const navLinks = [
    { id: 'features', label: lang === 'si' ? 'විශේෂාංග' : 'Features' },
    { id: 'teachers', label: t('nav.teachers', 'Teachers') },
    { id: 'courses', label: t('nav.courses', 'Courses') },
    { id: 'how-it-works', label: t('nav.howItWorks', 'How It Works') },
  ];

  return (
    <div lang={lang} className="ev-landing min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* ===================== Header ===================== */}
      <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${scrolled ? 'ev-header-solid' : 'ev-header-clear'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-[4.5rem]">
            <Link to="/" className="flex items-center gap-3 group">
              <img src={edvoraLogo} alt="Edvora" className="h-11 w-11 object-contain transition-transform duration-300 group-hover:scale-105" />
              <span className="text-xl font-extrabold tracking-tight text-white">
                Edvora
              </span>
            </Link>

            <nav className="ev-nav-pill hidden lg:flex items-center gap-1">
              {navLinks.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => scrollToId(l.id)}
                  className="ev-nav-link text-slate-300 hover:text-white"
                >
                  {l.label}
                </button>
              ))}
            </nav>

            <div className="hidden sm:flex items-center gap-3">
              <LanguageToggle variant="dark" />
              <Link
                to="/student/login"
                className="px-4 py-2 font-semibold rounded-xl text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                {t('nav.signIn', 'Sign In')}
              </Link>
              <Link to="/student/register" className="ev-btn-primary px-5 py-2.5 text-sm">
                {t('nav.signUp', 'Sign Up')}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMobileOpen((o) => !o)}
              className="sm:hidden p-2 rounded-xl text-white hover:bg-white/10"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <div className={`sm:hidden overflow-hidden transition-all duration-300 ${mobileOpen ? 'max-h-96' : 'max-h-0'}`}>
          <div className="mx-4 mb-4 p-4 rounded-2xl bg-white shadow-2xl border border-slate-100 space-y-1">
            {navLinks.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => scrollToId(l.id)}
                className="block w-full text-left px-3 py-2.5 rounded-xl font-medium text-slate-700 hover:bg-violet-50"
              >
                {l.label}
              </button>
            ))}
            <div className="pt-2 flex justify-center">
              <LanguageToggle variant="light" />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-3">
              <Link to="/student/login" className="text-center px-4 py-2.5 rounded-xl font-semibold text-violet-700 bg-violet-50">
                {t('nav.signIn', 'Sign In')}
              </Link>
              <Link to="/student/register" className="ev-btn-primary justify-center px-4 py-2.5 text-sm">
                {t('nav.signUp', 'Sign Up')}
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* ===================== Hero ===================== */}
      <section
        className="ev-hero relative overflow-hidden pt-32 pb-24 lg:pt-40 lg:pb-32"
        style={{
          backgroundImage: "linear-gradient(180deg, rgba(18, 10, 46, 0.55) 0%, rgba(11, 6, 32, 0.78) 100%), url('/hero-bg.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="ev-grid absolute inset-0" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-16 items-center">
          {/* Copy */}
          <div className="text-center lg:text-left">
            <h1 className="ev-fade-up text-4xl sm:text-5xl lg:text-[3.1rem] xl:text-[3.5rem] font-extrabold tracking-tight leading-[1.15] text-white" style={{ animationDelay: '0.1s' }}>
              {lang === 'si' ? (
                <>
                  <span className="sm:whitespace-nowrap">Edvora සමඟ ඔබේ</span>
                  <br /> <RotatingWord /> ගමන
                  <br /> අදම අරඹන්න
                </>
              ) : (
                <>
                  <span className="sm:whitespace-nowrap">Start Your</span>{' '}
                  <RotatingWord />
                  <br /> Learning Journey
                  <br /> with Edvora
                </>
              )}
            </h1>

            <p className="ev-fade-up mt-5 text-base sm:text-lg text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed" style={{ animationDelay: '0.2s' }}>
              {lang === 'si'
                ? 'ලංකාවේ හොඳම ගුරුවරුන්ගෙන් Online ඉගෙන ගන්න. Live පන්ති, Recorded පාඩම් සහ ඔබේ ප්‍රගතිය එකම තැනකින්, ඕනෑම තැනක සිට බලාගන්න.'
                : 'Learn online from Sri Lanka’s top educators. Join live Zoom classes, watch recorded lessons, and track your progress anywhere, anytime.'}
            </p>

            <div className="ev-fade-up mt-8 flex flex-col sm:flex-row justify-center lg:justify-start gap-3.5" style={{ animationDelay: '0.3s' }}>
              <Link to="/student/register" className="ev-btn-primary ev-btn-lg">
                {lang === 'si' ? 'නොමිලේ ලියාපදිංචි වන්න' : 'Register Free'}
                <ArrowRight className="w-5 h-5" />
              </Link>
              <button type="button" onClick={() => scrollToId('courses')} className="ev-btn-glass ev-btn-lg">
                <PlayCircle className="w-5 h-5" />
                {lang === 'si' ? 'පාඨමාලා බලන්න' : 'Browse Courses'}
              </button>
            </div>

            <div className="ev-fade-up mt-8 flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-3 text-sm text-slate-300" style={{ animationDelay: '0.4s' }}>
              {(lang === 'si'
                ? ['ප්‍රවීණ ගුරුවරු', 'ඕනෑම Device එකකින්', 'ආරක්ෂිත වීඩියෝ පාඩම්']
                : ['Qualified Teachers', 'Any Device Access', 'Protected Video Lessons']
              ).map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-400/15 flex items-center justify-center">
                    <Check className="w-3 h-3 text-emerald-300" />
                  </span>
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* Visual */}
          <div className="relative hidden lg:flex items-center justify-center" aria-hidden="true">
            {/* Main video card */}
            <div className="w-full max-w-lg ev-glass-card p-4">
              <div className="relative rounded-2xl overflow-hidden h-72 bg-slate-900">
                <video
                  src="/hero.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur text-white text-xs font-semibold">
                  <span className="ev-live-dot" /> LIVE
                </div>
                <div className="absolute bottom-0 inset-x-0 h-1.5 bg-white/20">
                  <div className="ev-progress w-full h-full bg-gradient-to-r from-teal-300 to-white" />
                </div>
              </div>
              <div className="flex items-center justify-between mt-4 px-1">
                <div>
                  <p className="text-white font-bold">Edvora</p>
                  <p className="text-slate-300 text-sm">{lang === 'si' ? 'සජීවී පන්තිය පැවැත්වෙමින්' : 'Live class in progress'}</p>
                </div>
                <div className="flex -space-x-2">
                  {['#8B5CF6', '#2563EB', '#14B8A6', '#F97316'].map((c) => (
                    <span key={c} className="w-8 h-8 rounded-full border-2 border-[#1a1040] flex items-center justify-center" style={{ background: c }}>
                      <User className="w-4 h-4 text-white" />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
          <div className="ev-stats grid grid-cols-2 md:grid-cols-4" data-reveal>
            {(STATS_I18N[lang] || STATS_I18N.en).map((s) => (
              <div key={s.label} className="ev-stat">
                <div className="text-3xl sm:text-4xl font-extrabold text-white">
                  <CountUp end={s.value} suffix={s.suffix} />
                </div>
                <div className="mt-1 text-sm text-slate-300">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        <svg className="absolute bottom-0 left-0 w-full text-white" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" d="M0,64 C240,16 480,0 720,16 C960,32 1200,72 1440,48 L1440,80 L0,80 Z" />
        </svg>
      </section>

      {/* ===================== Features ===================== */}
      <section id="features" className="relative py-16 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            title={lang === 'si' ? 'හොඳින් ඉගෙන ගැනීමට' : 'Everything you need to'}
            highlight={lang === 'si' ? 'අවශ්‍ය සියල්ල' : 'learn better'}
            text={lang === 'si'
              ? 'ශ්‍රී ලාංකික සිසුන්, ගුරුවරුන් සහ දෙමාපියන් සඳහාම නිර්මාණය කළ සම්පූර්ණ ඉගෙනුම් අත්දැකීම.'
              : 'A complete learning experience built for Sri Lankan students, teachers, and parents.'}
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(FEATURES_I18N[lang] || FEATURES_I18N.en).map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="ev-feature group" data-reveal style={{ transitionDelay: `${i * 60}ms`, '--tint': f.tint }}>
                  <div className="ev-feature-icon">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{f.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================== Teachers ===================== */}
      <section id="teachers" className="relative py-16 bg-[#F7F5FF] overflow-hidden scroll-mt-20">
        <div className="ev-dots absolute inset-0 opacity-60" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            title={lang === 'si' ? 'අපගේ ප්‍රවීණ' : 'Meet our'}
            highlight={lang === 'si' ? 'ගුරු මණ්ඩලය' : 'expert teachers'}
            text={lang === 'si'
              ? 'විෂය සහ ශ්‍රේණිය (Grade 6–10, O/L, A/L) අනුව ගුරුවරුන් සොයන්න.'
              : 'Browse teachers by subject and grade (Grade 6–10, O/L, A/L).'}
          />

          {/* Teacher Filters */}
          {(() => {
            const teacherSubjectOptions = Array.from(
              new Set(
                teachers.flatMap((t) => [
                  ...(Array.isArray(t.subjectNames) ? t.subjectNames : (t.subjects || []).map((s) => s.name || s)),
                  t.subjectStream,
                ]).filter(Boolean)
              )
            ).sort((a, b) => a.localeCompare(b));

            const hasTeacherFilter = Boolean(teacherSearch.trim() || teacherSubject || teacherGrade);
            const filteredTeachers = teachers.filter((t) => {
              const sNames = (Array.isArray(t.subjectNames) ? t.subjectNames : (t.subjects || []).map((s) => s.name || s)).filter(Boolean);
              const tGrades = Array.isArray(t.grades) ? t.grades : [];
              if (teacherSubject && !sNames.some((n) => String(n).toLowerCase() === teacherSubject.toLowerCase()) && String(t.subjectStream || '').toLowerCase() !== teacherSubject.toLowerCase()) {
                return false;
              }
              if (teacherGrade && !tGrades.some((g) => String(g).toLowerCase() === teacherGrade.toLowerCase())) {
                return false;
              }
              if (teacherSearch.trim()) {
                const q = teacherSearch.trim().toLowerCase();
                if (![t.name, t.nameWeb, t.nameSinhala, t.qualifications, t.bio, t.subjectStream, ...sNames, ...tGrades]
                  .some((v) => String(v || '').toLowerCase().includes(q))) {
                  return false;
                }
              }
              return true;
            });

            return (
              <>
                {teachers.length > 0 && (
                  <div className="ev-filter-bar mb-8 space-y-3" data-reveal>
                    <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr_1fr] gap-3">
                      <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                        <input
                          type="text"
                          placeholder="Search teachers or subjects..."
                          value={teacherSearch}
                          onChange={(e) => setTeacherSearch(e.target.value)}
                          className="ev-input pl-12"
                        />
                      </div>
                      <select value={teacherSubject} onChange={(e) => setTeacherSubject(e.target.value)} className="ev-input">
                        <option value="">All Subjects</option>
                        {teacherSubjectOptions.map((sub) => (
                          <option key={sub} value={sub}>{sub}</option>
                        ))}
                      </select>
                      <select value={teacherGrade} onChange={(e) => setTeacherGrade(e.target.value)} className="ev-input">
                        <option value="">All Grades</option>
                        {STANDARD_GRADES.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {STANDARD_GRADES.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setTeacherGrade(teacherGrade === g ? '' : g)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                            teacherGrade === g
                              ? 'bg-violet-600 text-white border-violet-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                      {hasTeacherFilter && (
                        <button
                          type="button"
                          onClick={() => { setTeacherSearch(''); setTeacherSubject(''); setTeacherGrade(''); }}
                          className="ml-auto text-xs font-semibold text-violet-700 hover:text-violet-900"
                        >
                          Clear filters
                        </button>
                      )}
                      <Link to="/teachers" className={`${hasTeacherFilter ? '' : 'ml-auto'} text-xs font-semibold text-violet-700 hover:underline inline-flex items-center gap-1`}>
                        View all teachers <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}

                {loading ? (
                  <div className="flex gap-6 justify-center">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="w-[20rem] h-56 rounded-3xl ev-shimmer hidden md:block first:block" />
                    ))}
                  </div>
                ) : teachers.length === 0 ? (
                  <div className="max-w-md mx-auto text-center px-6 py-12 rounded-3xl bg-white border border-violet-100 shadow-sm" data-reveal>
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-violet-50 flex items-center justify-center">
                      <Users className="w-8 h-8 text-violet-500" />
                    </div>
                    <p className="mt-5 font-bold text-slate-800 text-lg">Our teacher line-up is coming soon</p>
                    <p className="mt-2 text-slate-500 text-sm">New teachers are joining Edvora. Create your account now to be the first to know.</p>
                    <Link to="/student/register" className="ev-btn-primary mt-6 px-5 py-2.5 text-sm">
                      Join Edvora
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                ) : filteredTeachers.length === 0 ? (
                  <div className="max-w-md mx-auto text-center px-6 py-10 rounded-3xl bg-white border border-violet-100 shadow-sm">
                    <p className="font-bold text-slate-800">No teachers found for this filter</p>
                    <p className="mt-1 text-sm text-slate-500">Try a different subject or grade.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 justify-items-center items-stretch">
                    {filteredTeachers.map((teacher) => (
                      <TeacherCard key={teacher._id} teacher={teacher} />
                    ))}
                  </div>
                )}
              </>
            );
          })()}
        </div>
      </section>

      {/* ===================== Courses ===================== */}
      <section id="courses" className="relative py-16 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            title={lang === 'si' ? 'ඔබේ ඊළඟ' : 'Discover your'}
            highlight={lang === 'si' ? 'පාඨමාලාව තෝරන්න' : 'next course'}
            text={lang === 'si'
              ? 'ශ්‍රේණිය, විෂය හෝ ගුරුවරයා අනුව ඔබට ගැළපෙන පන්තිය පහසුවෙන් සොයාගන්න.'
              : 'Find the perfect class by grade, subject or teacher and enroll in minutes.'}
          />

          {/* Filters */}
          <div className="ev-filter-bar mb-12" data-reveal>
            <div className="grid grid-cols-1 md:grid-cols-[1.2fr_2fr_1fr] gap-3">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder={lang === 'si' ? 'පාඨමාලා සොයන්න...' : 'Search courses...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="ev-input pl-12"
                />
              </div>
              <div
                role="group"
                aria-label="Course level filter"
                className="flex items-center gap-1 min-h-[2.85rem] p-1 rounded-[0.8rem] border border-[#E5E7EB] bg-[#FAFAFD]"
              >
                {[
                  { value: '', label: lang === 'si' ? 'සියල්ල' : 'All' },
                  { value: 'O/L', label: lang === 'si' ? 'සාමාන්‍ය පෙළ (O/L)' : 'Ordinary Level (O/L)' },
                  { value: 'A/L', label: lang === 'si' ? 'උසස් පෙළ (A/L)' : 'Advanced Level (A/L)' },
                ].map((opt) => {
                  const active = selectedGrade === opt.value;
                  return (
                    <button
                      key={opt.value || 'all'}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        const next = active && opt.value ? '' : opt.value;
                        setSelectedGrade(next);
                        if (next !== 'O/L') setSelectedOlGrade('');
                        if (next !== 'A/L') {
                          setSelectedAlYear('');
                          setSelectedAlStream('');
                          setSelectedAlCategory('');
                        }
                        if (next !== selectedGrade) {
                          setSelectedSubject('');
                          setSelectedMedium('');
                        }
                      }}
                      className={`${opt.value ? 'flex-[1.5]' : 'flex-[0.7]'} h-full px-2.5 py-2 rounded-[0.6rem] text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <select value={selectedTeacher} onChange={(e) => setSelectedTeacher(e.target.value)} className="ev-input">
                <option value="">All Teachers</option>
                {filters?.teachers?.map((teacher) => (
                  <option key={teacher._id} value={teacher._id}>
                    {teacher.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Udemy-Style O/L Underline Grade Tabs + Topic Pills (shown when O/L is selected) */}
            <div
              className={`grid transition-all duration-300 ease-out ${
                selectedGrade === 'O/L'
                  ? 'grid-rows-[1fr] opacity-100 mt-3'
                  : 'grid-rows-[0fr] opacity-0 pointer-events-none mt-0'
              }`}
              aria-hidden={selectedGrade !== 'O/L'}
            >
              <div className="overflow-hidden">
                <div className="pt-1">
                  {/* Row 1: Clean Underline Grade Tabs */}
                  <div
                    role="tablist"
                    aria-label="Select O/L grade"
                    className="flex items-center gap-1 sm:gap-2 border-b border-slate-200/90 overflow-x-auto"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedOlGrade === ''}
                      tabIndex={selectedGrade === 'O/L' ? 0 : -1}
                      onClick={() => {
                        setSelectedOlGrade('');
                        setSelectedSubject('');
                      }}
                      className={`relative shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm transition-colors cursor-pointer border-b-2 -mb-px ${
                        selectedOlGrade === ''
                          ? 'border-violet-600 text-violet-700 font-bold'
                          : 'border-transparent text-slate-600 hover:text-slate-900 font-semibold'
                      }`}
                    >
                      <span>{lang === 'si' ? 'සියලුම O/L' : 'All O/L'}</span>
                      {olTotalCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                            selectedOlGrade === ''
                              ? 'bg-violet-100 text-violet-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {olTotalCount}
                        </span>
                      )}
                    </button>

                    {OL_GRADES.map((g) => {
                      const active = selectedOlGrade === g;
                      const count = olGradeCounts[g] || 0;
                      return (
                        <button
                          key={g}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          tabIndex={selectedGrade === 'O/L' ? 0 : -1}
                          onClick={() => {
                            setSelectedOlGrade(active ? '' : g);
                            setSelectedSubject('');
                          }}
                          className={`relative shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm transition-colors cursor-pointer border-b-2 -mb-px ${
                            active
                              ? 'border-violet-600 text-violet-700 font-bold'
                              : count > 0
                                ? 'border-transparent text-slate-700 hover:text-violet-700 font-semibold'
                                : 'border-transparent text-slate-400 hover:text-slate-600 font-medium'
                          }`}
                        >
                          <span>{lang === 'si' ? `${g} ශ්‍රේණිය` : `Grade ${g}`}</span>
                          {count > 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                                active
                                  ? 'bg-violet-100 text-violet-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Row 2: Udemy-Style Topic Pills (Subjects) + Medium Filter */}
                  <div className="pt-3 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        tabIndex={selectedGrade === 'O/L' ? 0 : -1}
                        aria-pressed={selectedSubject === ''}
                        onClick={() => setSelectedSubject('')}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          selectedSubject === ''
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200/80'
                        }`}
                      >
                        {lang === 'si' ? 'සියලුම විෂයන්' : 'All Subjects'}
                      </button>

                      {olGradeSubjects.length > 0 ? (
                        olGradeSubjects.map((sub) => {
                          const active = selectedSubject === sub._id;
                          return (
                            <button
                              key={sub._id}
                              type="button"
                              tabIndex={selectedGrade === 'O/L' ? 0 : -1}
                              aria-pressed={active}
                              onClick={() => setSelectedSubject(active ? '' : sub._id)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                                active
                                  ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                                  : sub.count > 0
                                    ? 'bg-slate-50 text-slate-800 border-slate-200 hover:border-violet-300 hover:bg-violet-50/70 hover:text-violet-800'
                                    : 'bg-white text-slate-400 border-slate-200/80 hover:border-slate-300 hover:text-slate-600'
                              }`}
                            >
                              <span>{sub.name}</span>
                              {sub.count > 0 && (
                                <span
                                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                                    active
                                      ? 'bg-white/20 text-white'
                                      : 'bg-white text-slate-500 border border-slate-200/80'
                                  }`}
                                >
                                  {sub.count}
                                </span>
                              )}
                            </button>
                          );
                        })
                      ) : (
                        <span className="text-xs text-slate-400 italic px-1">
                          {selectedOlGrade
                            ? (lang === 'si'
                                ? `${selectedOlGrade} ශ්‍රේණිය සඳහා විෂයන් තවමත් නැත`
                                : `No subjects for Grade ${selectedOlGrade} yet`)
                            : (lang === 'si' ? 'O/L විෂයන් තවමත් නැත' : 'No O/L subjects yet')}
                        </span>
                      )}
                    </div>

                    {/* Medium quick toggle */}
                    <div className="flex items-center gap-1 bg-slate-100/80 p-0.5 rounded-full border border-slate-200/80">
                      {COURSE_MEDIUMS.map((m) => {
                        const active = selectedMedium === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            tabIndex={selectedGrade === 'O/L' ? 0 : -1}
                            aria-pressed={active}
                            onClick={() => setSelectedMedium(active ? '' : m)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                              active
                                ? 'bg-violet-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {m}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Udemy-Style A/L Underline Year Tabs + Stream Topic Pills + Stream Subjects (shown when A/L is selected) */}
            <div
              className={`grid transition-all duration-300 ease-out ${
                selectedGrade === 'A/L'
                  ? 'grid-rows-[1fr] opacity-100 mt-3'
                  : 'grid-rows-[0fr] opacity-0 pointer-events-none mt-0'
              }`}
              aria-hidden={selectedGrade !== 'A/L'}
            >
              <div className="overflow-hidden">
                <div className="pt-1">
                  {/* Row 1: Clean Underline Exam Year Tabs */}
                  <div
                    role="tablist"
                    aria-label="Select A/L exam year"
                    className="flex items-center gap-1 sm:gap-2 border-b border-slate-200/90 overflow-x-auto"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedAlYear === ''}
                      tabIndex={selectedGrade === 'A/L' ? 0 : -1}
                      onClick={() => {
                        setSelectedAlYear('');
                        setSelectedSubject('');
                      }}
                      className={`relative shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm transition-colors cursor-pointer border-b-2 -mb-px ${
                        selectedAlYear === ''
                          ? 'border-violet-600 text-violet-700 font-bold'
                          : 'border-transparent text-slate-600 hover:text-slate-900 font-semibold'
                      }`}
                    >
                      <span>{lang === 'si' ? 'සියලුම A/L' : 'All A/L'}</span>
                      {alTotalCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                            selectedAlYear === ''
                              ? 'bg-violet-100 text-violet-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {alTotalCount}
                        </span>
                      )}
                    </button>

                    {alTimelineYears.map((yr) => {
                      const active = selectedAlYear === yr;
                      const count = alYearCounts[yr] || 0;
                      return (
                        <button
                          key={yr}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          tabIndex={selectedGrade === 'A/L' ? 0 : -1}
                          onClick={() => {
                            setSelectedAlYear(active ? '' : yr);
                            setSelectedSubject('');
                          }}
                          className={`relative shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm transition-colors cursor-pointer border-b-2 -mb-px ${
                            active
                              ? 'border-violet-600 text-violet-700 font-bold'
                              : 'border-transparent text-slate-700 hover:text-violet-700 font-semibold'
                          }`}
                        >
                          <span>{yr} A/L</span>
                          {count > 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                                active
                                  ? 'bg-violet-100 text-violet-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Row 2: Udemy-Style Stream Topic Pills + Theory/Revision/Paper Toggle */}
                  <div className="pt-3 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Select A/L stream">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                        {lang === 'si' ? 'ප්‍රධාන විෂය ධාරා:' : 'Main Streams:'}
                      </span>
                      <button
                        type="button"
                        tabIndex={selectedGrade === 'A/L' ? 0 : -1}
                        aria-pressed={selectedAlStream === ''}
                        onClick={() => {
                          setSelectedAlStream('');
                          setSelectedSubject('');
                        }}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          selectedAlStream === ''
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200/80'
                        }`}
                      >
                        {lang === 'si' ? 'සියලුම විෂය ධාරා' : 'All Streams'}
                      </button>

                      {AL_STREAM_CARDS.map((st) => {
                        const Icon = st.icon;
                        const active = selectedAlStream === st.value;
                        const count = alStreamCounts[st.value.toLowerCase()] || 0;
                        return (
                          <button
                            key={st.value}
                            type="button"
                            tabIndex={selectedGrade === 'A/L' ? 0 : -1}
                            aria-pressed={active}
                            onClick={() => {
                              setSelectedAlStream(active ? '' : st.value);
                              setSelectedSubject('');
                            }}
                            style={
                              active
                                ? { backgroundColor: st.accent, borderColor: st.accent, color: '#FFFFFF' }
                                : undefined
                            }
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                              active
                                ? 'shadow-xs'
                                : count > 0
                                  ? 'bg-slate-50 text-slate-800 border-slate-200 hover:border-violet-300 hover:bg-violet-50/70 hover:text-violet-800'
                                  : 'bg-white text-slate-400 border-slate-200/80 hover:border-slate-300 hover:text-slate-600'
                            }`}
                          >
                            <Icon
                              className="w-3.5 h-3.5 shrink-0"
                              style={{ color: active ? '#FFFFFF' : (count > 0 ? st.accent : '#94A3B8') }}
                            />
                            <span>{st.label}</span>
                            {count > 0 && (
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                                  active
                                    ? 'bg-white/20 text-white'
                                    : 'bg-white text-slate-500 border border-slate-200/80'
                                }`}
                              >
                                {count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Theory / Revision / Paper quick toggle */}
                    <div className="flex items-center gap-1 bg-slate-100/80 p-0.5 rounded-full border border-slate-200/80">
                      {AL_CATEGORIES.map((cat) => {
                        const active = selectedAlCategory === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            tabIndex={selectedGrade === 'A/L' ? 0 : -1}
                            aria-pressed={active}
                            onClick={() => setSelectedAlCategory(active ? '' : cat)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                              active
                                ? 'bg-violet-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {cat === 'Paper Class' ? 'Paper' : cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Row 3 (On-demand): Stream Subjects + Medium Toggle (shown when a stream is selected) */}
                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      selectedAlStream
                        ? 'grid-rows-[1fr] opacity-100 mt-3'
                        : 'grid-rows-[0fr] opacity-0 pointer-events-none mt-0'
                    }`}
                    aria-hidden={!selectedAlStream}
                  >
                    <div className="overflow-hidden">
                      <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-500 mr-0.5">
                            {lang === 'si' ? `${selectedAlStream} විෂයන්:` : `${selectedAlStream}:`}
                          </span>
                          <button
                            type="button"
                            tabIndex={selectedGrade === 'A/L' && selectedAlStream ? 0 : -1}
                            aria-pressed={selectedSubject === ''}
                            onClick={() => setSelectedSubject('')}
                            className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                              selectedSubject === ''
                                ? 'bg-slate-900 text-white shadow-xs'
                                : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200/80'
                            }`}
                          >
                            {lang === 'si' ? 'සියලුම විෂයන්' : 'All Subjects'}
                          </button>
                          {alStreamSubjects.length > 0 ? (
                            alStreamSubjects.map((sub) => {
                              const active = selectedSubject === sub._id;
                              return (
                                <button
                                  key={sub._id}
                                  type="button"
                                  tabIndex={selectedGrade === 'A/L' && selectedAlStream ? 0 : -1}
                                  aria-pressed={active}
                                  onClick={() => setSelectedSubject(active ? '' : sub._id)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                                    active
                                      ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                                      : sub.count > 0
                                        ? 'bg-slate-50 text-slate-800 border-slate-200 hover:border-violet-300 hover:bg-violet-50/70 hover:text-violet-800'
                                        : 'bg-white text-slate-400 border-slate-200/80 hover:border-slate-300 hover:text-slate-600'
                                  }`}
                                >
                                  <span>{sub.name}</span>
                                  {sub.count > 0 && (
                                    <span
                                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                                        active
                                          ? 'bg-white/20 text-white'
                                          : 'bg-white text-slate-500 border border-slate-200/80'
                                      }`}
                                    >
                                      {sub.count}
                                    </span>
                                  )}
                                </button>
                              );
                            })
                          ) : (
                            <span className="text-xs text-slate-400 italic px-1">
                              {lang === 'si'
                                ? `${selectedAlStream} සඳහා විෂයන් තවමත් නැත`
                                : `No subjects for ${selectedAlStream} yet`}
                            </span>
                          )}
                        </div>

                        {/* Medium quick toggle */}
                        <div className="flex items-center gap-1 bg-slate-100/80 p-0.5 rounded-full border border-slate-200/80">
                          {COURSE_MEDIUMS.map((m) => {
                            const active = selectedMedium === m;
                            return (
                              <button
                                key={m}
                                type="button"
                                tabIndex={selectedGrade === 'A/L' && selectedAlStream ? 0 : -1}
                                aria-pressed={active}
                                onClick={() => setSelectedMedium(active ? '' : m)}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                                  active
                                    ? 'bg-violet-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {m}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {hasActiveFilters && (
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-500 mr-1">
                    Showing <span className="font-semibold text-slate-800">{displayCourses.length}</span> course{displayCourses.length === 1 ? '' : 's'}
                  </span>
                  {selectedGrade && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGrade('');
                        setSelectedOlGrade('');
                        setSelectedAlYear('');
                        setSelectedAlStream('');
                        setSelectedAlCategory('');
                        setSelectedMedium('');
                        setSelectedSubject('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/80 hover:bg-violet-100 cursor-pointer"
                    >
                      <span>{selectedGrade}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {selectedOlGrade && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOlGrade('');
                        setSelectedSubject('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/80 hover:bg-violet-100 cursor-pointer"
                    >
                      <span>Grade {selectedOlGrade}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {selectedAlYear && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAlYear('');
                        setSelectedAlStream('');
                        setSelectedAlCategory('');
                        setSelectedSubject('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/80 hover:bg-violet-100 cursor-pointer"
                    >
                      <span>{selectedAlYear} A/L</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {selectedAlStream && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAlStream('');
                        setSelectedSubject('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/80 hover:bg-violet-100 cursor-pointer"
                    >
                      <span>{selectedAlStream}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {selectedSubject && (
                    <button
                      type="button"
                      onClick={() => setSelectedSubject('')}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/80 hover:bg-violet-100 cursor-pointer"
                    >
                      <span>
                        {olGradeSubjects.find((s) => s._id === selectedSubject)?.name
                          || alStreamSubjects.find((s) => s._id === selectedSubject)?.name
                          || (filters?.subjects || []).find((s) => String(s._id) === String(selectedSubject))?.name
                          || selectedSubject}
                      </span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {selectedMedium && (
                    <button
                      type="button"
                      onClick={() => setSelectedMedium('')}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 cursor-pointer"
                    >
                      <span>{selectedMedium}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {selectedAlCategory && (
                    <button
                      type="button"
                      onClick={() => setSelectedAlCategory('')}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 cursor-pointer"
                    >
                      <span>{selectedAlCategory}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <button type="button" onClick={clearFilters} className="font-semibold text-violet-700 hover:text-violet-900 cursor-pointer">
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[0, 1, 2].map((i) => (
                <CourseSkeleton key={i} />
              ))}
            </div>
          ) : browseByLevel ? (
            <div className="space-y-12">
              {selectedGrade === '' && olCoursesForBrowse.length > 0 && (
                <div>
                  <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                    <div>
                      <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">Ordinary Level (O/L)</h3>
                      <p className="text-sm text-slate-500 mt-1">Grade 6 to 11 classes</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedGrade('O/L')}
                      className="text-sm font-semibold text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      View all O/L classes <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {olCoursesForBrowse.slice(0, 6).map((course, i) => (
                      <CourseCard key={course._id} course={course} onEnroll={handleEnroll} index={i} lang={lang} />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-5">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">Advanced Level (A/L)</h3>
                  <p className="text-sm text-slate-500 mt-1">Pick your stream to see its subjects and teachers</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {alStreamGroups.map((st) => {
                    const Icon = st.icon;
                    return (
                      <button
                        key={st.value}
                        type="button"
                        onClick={() => openAlStream(st.value)}
                        className="group text-left rounded-2xl border bg-white p-6 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
                        style={{ borderColor: st.border }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div
                            className="w-12 h-12 rounded-xl flex items-center justify-center"
                            style={{ backgroundColor: st.soft, color: st.accent }}
                          >
                            <Icon className="w-6 h-6" />
                          </div>
                          <span
                            className="px-2.5 py-1 rounded-full text-xs font-semibold"
                            style={{ backgroundColor: st.soft, color: st.accent }}
                          >
                            {st.count} {st.count === 1 ? 'class' : 'classes'}
                          </span>
                        </div>
                        <h4 className="mt-4 text-lg font-extrabold text-slate-900">
                          {st.value === OTHER_STREAM || st.value === 'Common' ? st.label : `${st.label} Stream`}
                        </h4>
                        <p className="mt-1 text-sm text-slate-500 min-h-[2.5rem]">
                          {st.subjectsText || 'Classes coming soon'}
                        </p>
                        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
                          <span className="text-slate-500">
                            {st.teacherCount} {st.teacherCount === 1 ? 'teacher' : 'teachers'}
                          </span>
                          <span className="font-semibold inline-flex items-center gap-1" style={{ color: st.accent }}>
                            View subjects <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : displayCourses.length === 0 ? (
            <div className="text-center py-16 px-6 rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50/50" data-reveal>
              <div className="w-16 h-16 mx-auto rounded-2xl bg-white shadow-sm flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-blue-500" />
              </div>
              <p className="mt-5 font-bold text-slate-800 text-lg">
                {selectedFixedSubject ? `${selectedFixedSubject.label} classes coming soon` : 'No courses match your search'}
              </p>
              <p className="mt-2 text-slate-500 text-sm">Try a different grade, subject or teacher.</p>
              {hasActiveFilters && (
                <button type="button" onClick={clearFilters} className="mt-5 font-semibold text-violet-700 hover:text-violet-900">
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayCourses.map((course, i) => (
                <CourseCard key={course._id} course={course} onEnroll={handleEnroll} index={i} lang={lang} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ===================== How it works ===================== */}
      <section id="how-it-works" className="relative py-14 bg-[#F7F5FF] overflow-hidden scroll-mt-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            title={lang === 'si' ? 'පියවර 3කින්' : 'Start learning in'}
            highlight={lang === 'si' ? 'ඉගෙනීම අරඹන්න' : 'three simple steps'}
          />
          <div className="grid md:grid-cols-3 gap-5">
            {(STEPS_I18N[lang] || STEPS_I18N.en).map((s, i) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.title}
                  className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md hover:border-violet-200 transition-all text-left flex flex-col"
                  data-reveal
                  style={{ transitionDelay: `${i * 100}ms` }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-extrabold tracking-widest uppercase text-violet-500 bg-violet-50 px-2.5 py-1 rounded-full">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{s.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================== CTA ===================== */}
      <section className="relative py-14 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="ev-cta relative overflow-hidden rounded-3xl px-6 py-10 sm:px-12 text-center shadow-xl" data-reveal>
            <div className="ev-grid absolute inset-0 opacity-40" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white/90 text-xs font-semibold mb-4 backdrop-blur-xs">
                <GraduationCap className="w-4 h-4" />
                <span>Edvora LMS</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
                {lang === 'si' ? 'ඔබේ විශිෂ්ට ප්‍රතිඵල අදම අරඹන්න' : 'Your best results start today'}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-white/80 max-w-xl mx-auto">
                {lang === 'si'
                  ? 'ශ්‍රී ලංකාවේ ප්‍රවීණ ගුරුවරුන් සමඟ Edvora හි ඉගෙන ගන්නා සිසුන් සමඟ ඔබත් එක්වන්න.'
                  : "Join hundreds of students already learning with Sri Lanka's top teachers on Edvora."}
              </p>
              <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
                <Link to="/student/register" className="ev-btn-white ev-btn-lg">
                  {lang === 'si' ? 'නොමිලේ ගිණුමක් හදන්න' : 'Create Free Account'}
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link to="/student/login" className="ev-btn-glass ev-btn-lg">
                  {lang === 'si' ? 'මට දැනටමත් ගිණුමක් ඇත' : 'I already have an account'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== Footer ===================== */}
      <footer
        className="relative bg-[#0B0620] text-white pt-20 pb-10 overflow-hidden bg-cover bg-no-repeat"
        style={{ backgroundImage: `url(${footerBg})`, backgroundPosition: 'right center' }}
      >
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(90deg, rgba(11,6,32,0.96) 0%, rgba(11,6,32,0.88) 45%, rgba(11,6,32,0.6) 100%)' }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr_1fr] gap-12">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <img src={edvoraLogo} alt="Edvora" className="h-12 w-12 object-contain" />
                <span className="text-2xl font-extrabold tracking-tight">Edvora</span>
              </div>
              <p className="text-slate-400 leading-relaxed max-w-sm">
                Empowering students with quality education through innovative learning solutions.
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-5 text-white">Quick Links</h4>
              <ul className="space-y-3 text-slate-400">
                <li>
                  <Link to="/student/login" className="ev-footer-link">Sign In</Link>
                </li>
                <li>
                  <Link to="/student/register" className="ev-footer-link">Sign Up</Link>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToId('courses')} className="ev-footer-link">Browse Courses</button>
                </li>
                <li>
                  <Link to="/admin/login" className="ev-footer-link">Admin Portal</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-5 text-white">Contact</h4>
              <ul className="space-y-4 text-slate-400">
                <li className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                    <Phone className="w-4 h-4 text-violet-300" />
                  </span>
                  <a href="tel:0741315024" className="ev-footer-link">074 131 5024</a>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                    <Mail className="w-4 h-4 text-violet-300" />
                  </span>
                  <a href="mailto:edvoraeduofficial@gmail.com" className="ev-footer-link">edvoraeduofficial@gmail.com</a>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-violet-300" />
                  </span>
                  <span>Kandy, Sri Lanka</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                    <Smartphone className="w-4 h-4 text-violet-300" />
                  </span>
                  <span>Available on any device</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/10 mt-14 pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-500 text-sm">
            <span>&copy; {new Date().getFullYear()} Edvora. All rights reserved.</span>
            <ZoraCredit variant="dark" showPhone />
          </div>
        </div>
      </footer>

      <style>{`
        /* Responsive scaling: everything on this page is sized in rem, so growing the
           root font size on wide screens scales text, spacing and the content width
           together instead of leaving a small block in the middle of a big monitor. */
        html.ev-fluid { font-size: 16px; }
        @media (min-width: 1700px) { html.ev-fluid { font-size: clamp(16px, 0.94vw, 30px); } }
        html.ev-fluid body { overflow-x: hidden; }
        html.ev-no-scrollbar { scrollbar-width: none; -ms-overflow-style: none; }
        html.ev-no-scrollbar::-webkit-scrollbar, html.ev-no-scrollbar body::-webkit-scrollbar { display: none; width: 0; height: 0; }
        .ev-landing { font-family: var(--app-font, 'Plus Jakarta Sans', 'Noto Sans Sinhala', system-ui, sans-serif); }
        .ev-landing h1, .ev-landing h2, .ev-landing h3 { letter-spacing: -0.02em; }

        /* Header */
        .ev-header-clear { background: transparent; border-bottom: 1px solid transparent; }
        .ev-header-solid {
          background: rgba(11,6,32,0.92);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          border-bottom: 1px solid rgba(255,255,255,0.08);
          box-shadow: 0 12px 32px -16px rgba(0,0,0,0.6);
        }
        .ev-nav-pill {
          padding: .3rem; border-radius: 999px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
        }
        .ev-nav-link {
          padding: .5rem 1.1rem; border-radius: 999px; font-weight: 600; font-size: .9rem; transition: color .2s, background .2s;
        }
        .ev-nav-link:hover { background: rgba(255,255,255,0.08); }

        /* Buttons */
        .ev-btn-primary {
          display: inline-flex; align-items: center; gap: .5rem; font-weight: 700; border-radius: 0.9rem; color: #fff;
          background: #6D28D9; transition: transform .25s ease, background .25s ease;
        }
        .ev-btn-primary:hover { transform: translateY(-1px); background: #5B21B6; }
        .ev-btn-lg { padding: 1rem 1.75rem; font-size: 1.05rem; justify-content: center; }
        .ev-btn-glass {
          display: inline-flex; align-items: center; gap: .6rem; font-weight: 700; border-radius: 0.9rem; color: #fff;
          background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.22);
          transition: background .25s ease, transform .25s ease, border-color .25s ease;
        }
        .ev-btn-glass:hover { background: rgba(255,255,255,0.16); transform: translateY(-2px); border-color: rgba(255,255,255,0.4); }
        .ev-btn-white {
          display: inline-flex; align-items: center; gap: .5rem; font-weight: 800; border-radius: 0.9rem; color: #5B21B6; background: #fff;
          box-shadow: 0 14px 34px -12px rgba(0,0,0,0.45); transition: transform .25s ease, box-shadow .25s ease;
        }
        .ev-btn-white:hover { transform: translateY(-2px); box-shadow: 0 20px 44px -12px rgba(0,0,0,0.5); }

        /* Gradient text */
        .ev-gradient-text {
          background: linear-gradient(90deg,#A78BFA 0%,#60A5FA 40%,#2DD4BF 70%,#A78BFA 100%);
          background-size: 100% auto; -webkit-background-clip: text; background-clip: text; color: transparent;
        }
        section:not(.ev-hero) .ev-gradient-text { background-image: linear-gradient(90deg,#7C3AED 0%,#2563EB 45%,#0D9488 75%,#7C3AED 100%); }
        @keyframes ev-shine { to { background-position: 200% center; } }

        .ev-rotator { display: inline-block; position: relative; vertical-align: baseline; max-width: 100%; }
        .ev-rotator-word { display: inline-block; animation: ev-word-in .6s cubic-bezier(.2,.8,.2,1) both; }
        @keyframes ev-word-in {
          from { opacity: 0; transform: translateY(0.35em); }
          to { opacity: 1; transform: none; }
        }

        /* Hero */
        .ev-hero { background: linear-gradient(180deg, #120A2E 0%, #0B0620 100%); }
        .ev-grid {
          background-image: linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px);
          background-size: 56px 56px;
          -webkit-mask-image: radial-gradient(ellipse at center, #000 30%, transparent 75%);
          mask-image: radial-gradient(ellipse at center, #000 30%, transparent 75%);
        }

        .ev-fade-up { animation: ev-fade-up .9s cubic-bezier(.2,.8,.2,1) both; }
        @keyframes ev-fade-up { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: none; } }

        .ev-glass-card {
          background: linear-gradient(145deg, rgba(255,255,255,0.14), rgba(255,255,255,0.05));
          border: 1px solid rgba(255,255,255,0.18); border-radius: 1.75rem;
          background-color: rgba(30,20,70,0.82);
          box-shadow: 0 30px 80px -20px rgba(0,0,0,0.6);
        }
        .ev-white-card { background: #fff; border-radius: 1.25rem; box-shadow: 0 25px 60px -15px rgba(15,10,50,0.55); }
        .ev-float-a { animation: ev-float 7s ease-in-out infinite, ev-pop .9s cubic-bezier(.2,.8,.2,1) .2s both; }
        .ev-float-b { animation: ev-float 6s ease-in-out infinite 1s, ev-pop .9s cubic-bezier(.2,.8,.2,1) .5s both; }
        .ev-float-c { animation: ev-float 8s ease-in-out infinite .5s, ev-pop .9s cubic-bezier(.2,.8,.2,1) .8s both; }
        @keyframes ev-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
        @keyframes ev-pop { from { opacity: 0; scale: .9; } to { opacity: 1; scale: 1; } }

        @media (prefers-reduced-motion: reduce) {
          .ev-landing *, .ev-landing *::before, .ev-landing *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
        }
        .ev-orbit { position: absolute; border-radius: 50%; border: 1px dashed rgba(167,139,250,0.25); left: 50%; top: 50%; translate: -50% -50%; }
        .ev-orbit-1 { width: 560px; height: 560px; animation: ev-spin 60s linear infinite; }
        .ev-orbit-2 { width: 420px; height: 420px; border-color: rgba(96,165,250,0.2); animation: ev-spin 45s linear infinite reverse; }
        @keyframes ev-spin { to { rotate: 360deg; } }

        .ev-live-dot { width: 8px; height: 8px; border-radius: 50%; background: #F43F5E; }
        @keyframes ev-ping { 0% { box-shadow: 0 0 0 0 rgba(244,63,94,0.7); } 70% { box-shadow: 0 0 0 10px rgba(244,63,94,0); } 100% { box-shadow: 0 0 0 0 rgba(244,63,94,0); } }
        .ev-play-pulse { animation: ev-play 2.4s ease-in-out infinite; }
        @keyframes ev-play { 0%,100% { box-shadow: 0 0 0 0 rgba(255,255,255,0.5); } 50% { box-shadow: 0 0 0 18px rgba(255,255,255,0); } }
        .ev-progress { transform-origin: left; animation: ev-progress 6s ease-in-out infinite; }
        @keyframes ev-progress { from { transform: scaleX(.08); } to { transform: scaleX(.92); } }
        .ev-bar { transform-origin: bottom; animation: ev-bar 1s cubic-bezier(.2,.8,.2,1) both; }
        @keyframes ev-bar { from { transform: scaleY(0); } to { transform: scaleY(1); } }

        .ev-stats {
          border-radius: 1.5rem; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12);
        }
        .ev-stat { padding: 1.75rem 1rem; text-align: center; position: relative; }
        .ev-stat + .ev-stat::before { content: ''; position: absolute; left: 0; top: 25%; bottom: 25%; width: 1px; background: rgba(255,255,255,0.12); }
        @media (max-width: 767px) { .ev-stat:nth-child(3)::before { display: none; } }

        /* Reveal on scroll */
        [data-reveal] { opacity: 1; transform: none; transition: opacity .6s cubic-bezier(.2,.8,.2,1), transform .6s cubic-bezier(.2,.8,.2,1); }
        [data-reveal].ev-in { opacity: 1; transform: none; }

        /* Features */
        .ev-feature {
          position: relative; padding: 1.35rem; border-radius: 1.15rem; background: #fff; border: 1px solid #EEF0F6; overflow: hidden;
          transition: opacity .8s cubic-bezier(.2,.8,.2,1), transform .4s cubic-bezier(.2,.8,.2,1), box-shadow .35s ease, border-color .35s ease;
        }
        .ev-feature::before {
          content: ''; position: absolute; inset: 0; opacity: 0; transition: opacity .4s ease;
          background: radial-gradient(400px circle at 0% 0%, color-mix(in srgb, var(--tint) 9%, transparent), transparent 60%);
        }
        .ev-feature.ev-in:hover { transform: translateY(-4px); box-shadow: 0 20px 40px -22px color-mix(in srgb, var(--tint) 40%, transparent); border-color: color-mix(in srgb, var(--tint) 30%, #fff); }
        .ev-feature:hover::before { opacity: 1; }
        .ev-feature > * { position: relative; }
        .ev-feature-icon {
          width: 2.75rem; height: 2.75rem; border-radius: .85rem; display: flex; align-items: center; justify-content: center; color: #fff;
          background: var(--tint); transition: transform .3s ease;
        }
        .ev-feature:hover .ev-feature-icon { transform: translateY(-2px); }

        /* Teachers */
        .ev-dots { background-image: radial-gradient(#DDD3FB 1px, transparent 1px); background-size: 22px 22px; -webkit-mask-image: linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent); mask-image: linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent); }
        .ev-marquee { -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); }
        .ev-marquee-track { width: max-content; animation-name: ev-marquee; animation-timing-function: linear; animation-iteration-count: infinite; }
        .ev-marquee:hover .ev-marquee-track { animation-play-state: paused; }
        @keyframes ev-marquee { from { transform: translateX(0); } to { transform: translateX(calc(-50% - 0.75rem)); } }
        .ev-teacher-card {
          background: #fff; border-radius: 1.15rem; padding: 1.15rem; border: 1px solid #ECE8F8;
          box-shadow: 0 8px 24px -16px rgba(76,29,149,0.3); transition: transform .35s cubic-bezier(.2,.8,.2,1), box-shadow .35s ease;
        }
        .ev-teacher-card:hover { transform: translateY(-4px); box-shadow: 0 22px 42px -20px var(--ring); }
        .ev-teacher-btn {
          width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: .5rem; padding: .6rem .9rem; border-radius: .75rem;
          font-weight: 700; font-size: .82rem; color: #5B21B6; background: #F3EEFF; transition: all .3s ease;
        }
        .ev-teacher-btn:hover { color: #fff; background: linear-gradient(135deg,#7C3AED,#2563EB); }

        /* Courses */
        .ev-filter-bar { padding: .65rem; border-radius: 1.15rem; background: #fff; border: 1px solid #ECEAF5; box-shadow: 0 16px 40px -28px rgba(76,29,149,0.3); }
        .ev-input {
          width: 100%; height: 2.85rem; padding-left: 1rem; padding-right: 1rem; border-radius: .8rem; border: 1px solid #E5E7EB; background: #FAFAFD;
          font-size: .875rem; font-weight: 500; color: #1E293B; outline: none; transition: border-color .2s, box-shadow .2s, background .2s;
        }
        .ev-input.pl-12 { padding-left: 2.75rem; }
        .ev-input:focus { border-color: #8B5CF6; background: #fff; box-shadow: 0 0 0 3px rgba(139,92,246,0.15); }
        .ev-course-card {
          display: flex; flex-direction: column; background: #fff; border-radius: 1.15rem; overflow: hidden; border: 1px solid #EEF0F6;
          box-shadow: 0 8px 24px -18px rgba(15,23,42,0.22);
          transition: opacity .8s cubic-bezier(.2,.8,.2,1), transform .4s cubic-bezier(.2,.8,.2,1), box-shadow .35s ease, border-color .35s ease;
        }
        .ev-course-card.ev-in:hover { transform: translateY(-5px); box-shadow: 0 24px 48px -22px rgba(91,33,182,0.35); border-color: #DDD3FB; }
        .ev-course-placeholder {
          width: 4.25rem; height: 4.25rem; border-radius: 1.1rem; background: #fff; border: 1px solid #E5E7EB; display: flex; align-items: center; justify-content: center;
          transition: transform .5s cubic-bezier(.2,.8,.2,1);
        }
        .ev-course-card:hover .ev-course-placeholder { transform: translateY(-2px); }
        .ev-enroll-btn {
          width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: .4rem; padding: .65rem .9rem; border-radius: .75rem;
          font-weight: 700; color: #fff; background: #EA580C;
          transition: transform .25s ease, background .25s ease;
        }
        .ev-enroll-btn:hover { transform: translateY(-1px); background: #C2410C; }

        .ev-shimmer { background: linear-gradient(90deg,#F1F0F7 0%,#E6E3F2 40%,#F1F0F7 80%); background-size: 200% 100%; animation: ev-shimmer 1.4s ease-in-out infinite; }
        @keyframes ev-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

        /* Steps */
        .ev-steps-line { position: absolute; top: 2.5rem; left: 18%; right: 18%; height: 2px; background: repeating-linear-gradient(90deg,#C4B5FD 0 10px,transparent 10px 20px); }
        .ev-step-icon {
          position: relative; width: 5rem; height: 5rem; border-radius: 1.5rem; display: flex; align-items: center; justify-content: center; color: #fff;
          background: #5B21B6; transition: transform .3s ease;
        }
        .ev-step-icon:hover { transform: translateY(-3px); }
        .ev-step-num {
          position: absolute; top: -.6rem; right: -.6rem; width: 1.9rem; height: 1.9rem; border-radius: 999px; background: #fff; color: #6D28D9;
          font-size: .85rem; font-weight: 800; display: flex; align-items: center; justify-content: center; border: 1px solid #DDD6FE;
        }

        /* CTA */
        .ev-cta { background: linear-gradient(135deg,#4C1D95 0%,#3730A3 55%,#1E40AF 100%); box-shadow: 0 40px 80px -30px rgba(67,56,202,0.65); }

        .ev-footer-link { position: relative; transition: color .2s; }
        .ev-footer-link:hover { color: #fff; }

        @media (prefers-reduced-motion: reduce) {
          .ev-landing *, .ev-landing *::before, .ev-landing *::after { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
          [data-reveal] { opacity: 1; transform: none; }
        }
      `}</style>
    </div>
  );
}
