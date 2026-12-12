import React, { useState, useEffect, useRef } from 'react';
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
} from 'lucide-react';
import edvoraLogo from '../../images/logo-badge.png';
import footerBg from '../../../footerbg.avif';
import { getImageUrl } from '../../utils/imageUtils';

const STANDARD_GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];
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

const FEATURES = [
  {
    icon: Radio,
    title: 'Live Online Classes',
    text: 'Join your teacher in real time from home, ask questions and never miss a lesson.',
    tint: '#8B5CF6',
  },
  {
    icon: MonitorPlay,
    title: 'Recorded Lessons',
    text: 'Rewatch any class whenever you need to. Revise at your own pace before exams.',
    tint: '#2563EB',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Video Player',
    text: 'Protected, watermarked lessons so teachers can share their best content with confidence.',
    tint: '#14B8A6',
  },
  {
    icon: ChartLine,
    title: 'Progress Tracking',
    text: 'See what you have watched, how far you have come and what to study next.',
    tint: '#F97316',
  },
  {
    icon: Bell,
    title: 'Instant Updates',
    text: 'Class reminders, schedule changes and announcements delivered straight to you.',
    tint: '#E11D74',
  },
  {
    icon: Wallet,
    title: 'Easy Payments',
    text: 'Keep track of monthly class fees and payment history in one simple place.',
    tint: '#0EA5E9',
  },
];

const STEPS = [
  {
    icon: UserPlus,
    title: 'Create your account',
    text: 'Sign up in a minute with your basic details. No paperwork, no queues.',
  },
  {
    icon: BookOpen,
    title: 'Choose your classes',
    text: 'Browse courses by grade, subject or teacher and enroll in the ones you need.',
  },
  {
    icon: CalendarCheck,
    title: 'Start learning',
    text: 'Once approved, join live classes and watch lessons from any device.',
  },
];

const STATS = [
  { value: 500, suffix: '+', label: 'Active Students' },
  { value: 50, suffix: '+', label: 'Expert Teachers' },
  { value: 1000, suffix: '+', label: 'Video Lessons' },
  { value: 24, suffix: '/7', label: 'Access Anywhere' },
];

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
    <div className="text-center max-w-2xl mx-auto mb-14" data-reveal>
      <h2 className={`text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight leading-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
        {title} <span className="ev-gradient-text sm:whitespace-nowrap">{highlight}</span>
      </h2>
      {text && <p className={`mt-4 text-base sm:text-lg ${dark ? 'text-slate-300' : 'text-slate-600'}`}>{text}</p>}
    </div>
  );
}

function TeacherCard({ teacher }) {
  const stream = getStreamColor(teacher.subjectStream);
  const name = teacher.nameWeb || teacher.name;
  return (
    <div className="ev-teacher-card flex-shrink-0 w-[300px] sm:w-[320px]" style={{ '--ring': stream.ring }}>
      <div className="flex items-center gap-4">
        <div className="relative w-[72px] h-[72px] flex-shrink-0">
          <div className="absolute -inset-[2px] rounded-2xl" style={{ background: stream.accent }} />
          <div className="relative w-full h-full rounded-2xl overflow-hidden bg-white">
            {getImageUrl(teacher.profileImage) ? (
              <img src={getImageUrl(teacher.profileImage)} alt={name} className="w-full h-full object-cover" />
            ) : teacher.classLogo ? (
              <img src={getImageUrl(teacher.classLogo)} alt={`${name} class logo`} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: stream.soft }}>
                <User className="w-8 h-8" style={{ color: stream.accent }} />
              </div>
            )}
          </div>
        </div>
        <div className="min-w-0">
          <h3 className="font-bold text-slate-900 truncate flex items-center gap-1.5">
            <span className="truncate">{name}</span>
            <BadgeCheck className="w-4 h-4 flex-shrink-0 text-violet-600" />
          </h3>
          {teacher.subjectStream && (
            <span
              className="inline-block mt-1.5 px-2.5 py-0.5 text-[11px] font-semibold rounded-full"
              style={{ backgroundColor: stream.soft, color: stream.accent }}
            >
              {teacher.subjectStream}
            </span>
          )}
        </div>
      </div>
      {teacher.qualifications && (
        <p className="mt-4 text-sm text-slate-600 line-clamp-2 min-h-[2.5rem]">{teacher.qualifications}</p>
      )}
      {!teacher.qualifications && teacher.bio && (
        <p className="mt-4 text-sm text-slate-500 line-clamp-2 min-h-[2.5rem]">{teacher.bio}</p>
      )}
      {((Array.isArray(teacher.subjectNames) && teacher.subjectNames.length > 0) || (teacher.subjects && teacher.subjects.length > 0)) && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {(Array.isArray(teacher.subjectNames) && teacher.subjectNames.length > 0
            ? teacher.subjectNames
            : teacher.subjects.map((s) => s.name || s)
          ).slice(0, 3).map((subName) => (
            <span key={subName} className="px-2.5 py-1 bg-violet-50 rounded-lg text-xs font-medium text-violet-700 border border-violet-100">
              {subName}
            </span>
          ))}
        </div>
      )}
      {Array.isArray(teacher.grades) && teacher.grades.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {teacher.grades.map((g) => (
            <span key={g} className="px-2 py-0.5 bg-slate-100 rounded-md text-[11px] font-semibold text-slate-600">
              {g}
            </span>
          ))}
        </div>
      )}
      <Link to={`/teachers/${teacher._id}`} className="ev-teacher-btn mt-5">
        View Profile &amp; Courses
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

function CourseCard({ course, onEnroll, index }) {
  const stream = getStreamColor(course.subjectId?.name);
  return (
    <div className="ev-course-card group" data-reveal style={{ transitionDelay: `${Math.min(index, 5) * 70}ms` }}>
      <div className="relative h-48 overflow-hidden">
        {course.thumbnail ? (
          <img
            src={course.thumbnail}
            alt={course.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center relative"
            style={{ background: `radial-gradient(circle at 30% 20%, ${stream.soft} 0%, #ffffff 70%)` }}
          >
            <div className="ev-course-placeholder" style={{ color: stream.accent }}>
              <BookOpen className="w-10 h-10" />
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        <div className="absolute top-3 left-3 flex gap-2 flex-wrap">
          {course.grade && (
            <span className="px-2.5 py-1 text-[11px] font-bold rounded-full text-white shadow-md" style={{ backgroundColor: stream.accent }}>
              {course.grade}
            </span>
          )}
          {course.classType && (
            <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-white/95 text-emerald-700 shadow-md">
              {course.classType}
            </span>
          )}
        </div>
      </div>
      <div className="p-6 flex flex-col flex-1">
        {course.subjectId && (
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: stream.accent }}>
            <BookOpen className="w-3.5 h-3.5" />
            <span>{course.subjectId.name}</span>
          </div>
        )}
        <h3 className="font-bold text-slate-900 text-lg leading-snug mb-2 group-hover:text-violet-700 transition-colors">{course.title}</h3>
        <p className="text-sm text-slate-500 mb-5 line-clamp-2">{course.description}</p>
        <div className="mt-auto">
          <div className="flex items-center gap-3 pb-5 mb-5 border-b border-slate-100">
            {course.teacherId?.profileImage ? (
              <img src={course.teacherId.profileImage} alt={course.teacherId.name} className="w-9 h-9 rounded-full object-cover ring-2 ring-white shadow" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-violet-50 flex items-center justify-center ring-2 ring-white shadow">
                <User className="w-4 h-4 text-violet-500" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Teacher</p>
              <p className="text-sm font-semibold text-slate-700 truncate">{course.teacherId?.name || 'Edvora Teacher'}</p>
            </div>
          </div>
          <button type="button" onClick={() => onEnroll(course._id)} className="ev-enroll-btn">
            Enroll Now
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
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
  const [filters, setFilters] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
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
    document.documentElement.classList.add('ev-no-scrollbar');
    return () => document.documentElement.classList.remove('ev-no-scrollbar');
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
      const [teachersRes, coursesRes, filtersRes] = await Promise.all([
        fetch(`${API_CONFIG.API_URL}/public/teachers`).then((r) => r.json()),
        fetch(`${API_CONFIG.API_URL}/public/courses`).then((r) => r.json()),
        fetch(`${API_CONFIG.API_URL}/public/filters`).then((r) => r.json()),
      ]);

      if (teachersRes.success) setTeachers(teachersRes.data);
      if (coursesRes.success) setCourses(coursesRes.data);
      if (filtersRes.success) setFilters(filtersRes.data);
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


  const applyFilters = async () => {
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (selectedGrade) params.append('grade', selectedGrade);
      if (selectedSubject) params.append('subject', selectedSubject);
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
  }, [searchTerm, selectedGrade, selectedSubject, selectedTeacher]);

  useScrollReveal([loading, courses.length, teachers.length]);

  const hasActiveFilters = searchTerm || selectedGrade || selectedSubject || selectedTeacher;
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedGrade('');
    setSelectedSubject('');
    setSelectedTeacher('');
  };

  // Duplicate the list so the marquee can loop seamlessly
  const marqueeBase = teachers.length > 0 && teachers.length < 4 ? [...teachers, ...teachers, ...teachers] : teachers;
  const teachersForMarquee = [...marqueeBase, ...marqueeBase];

  const navLinks = [
    { id: 'features', label: 'Features' },
    { id: 'teachers', label: 'Teachers' },
    { id: 'courses', label: 'Courses' },
    { id: 'how-it-works', label: 'How It Works' },
  ];

  return (
    <div lang="en" className="ev-landing min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* ===================== Header ===================== */}
      <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${scrolled ? 'ev-header-solid' : 'ev-header-clear'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-[72px]">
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
              <Link
                to="/student/login"
                className="px-4 py-2 font-semibold rounded-xl text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                Sign In
              </Link>
              <Link to="/student/register" className="ev-btn-primary px-5 py-2.5 text-sm">
                Sign Up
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
            <div className="grid grid-cols-2 gap-2 pt-3">
              <Link to="/student/login" className="text-center px-4 py-2.5 rounded-xl font-semibold text-violet-700 bg-violet-50">
                Sign In
              </Link>
              <Link to="/student/register" className="ev-btn-primary justify-center px-4 py-2.5 text-sm">
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* ===================== Hero ===================== */}
      <section className="ev-hero relative overflow-hidden pt-32 pb-24 lg:pt-40 lg:pb-32">
        <div className="ev-grid absolute inset-0" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-16 items-center">
          {/* Copy */}
          <div className="text-center lg:text-left">
            <h1 className="ev-fade-up text-4xl sm:text-5xl lg:text-[3.25rem] xl:text-[3.9rem] font-extrabold tracking-tight leading-[1.08] text-white" style={{ animationDelay: '0.1s' }}>
              <span className="sm:whitespace-nowrap">Unlock your potential</span>
              <br /> in <RotatingWord />
              <br /> with Edvora
            </h1>

            <p className="ev-fade-up mt-6 text-lg sm:text-xl text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed" style={{ animationDelay: '0.2s' }}>
              Learn from Sri Lanka&apos;s best teachers. Live classes, recorded lessons and progress tracking, all in one place, from anywhere.
            </p>

            <div className="ev-fade-up mt-10 flex flex-col sm:flex-row justify-center lg:justify-start gap-4" style={{ animationDelay: '0.3s' }}>
              <Link to="/student/register" className="ev-btn-primary ev-btn-lg">
                Get Started Free
                <ArrowRight className="w-5 h-5" />
              </Link>
              <button type="button" onClick={() => scrollToId('courses')} className="ev-btn-glass ev-btn-lg">
                <PlayCircle className="w-5 h-5" />
                Browse Courses
              </button>
            </div>

            <div className="ev-fade-up mt-10 flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-3 text-sm text-slate-300" style={{ animationDelay: '0.4s' }}>
              {['Qualified teachers', 'Learn on any device', 'Secure video lessons'].map((t) => (
                <span key={t} className="inline-flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-400/15 flex items-center justify-center">
                    <Check className="w-3 h-3 text-emerald-300" />
                  </span>
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Visual */}
          <div className="relative hidden lg:block h-[560px]" aria-hidden="true">
            <div className="ev-orbit ev-orbit-1" />
            <div className="ev-orbit ev-orbit-2" />

            {/* Main video card */}
            <div className="ev-float-a absolute top-10 left-6 right-10 ev-glass-card p-4">
              <div className="relative rounded-2xl overflow-hidden h-56 bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600">
                <div className="absolute inset-0 ev-grid opacity-40" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center">
                    <PlayCircle className="w-9 h-9 text-violet-700" />
                  </div>
                </div>
                <div className="absolute top-3 left-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur text-white text-xs font-semibold">
                  <span className="ev-live-dot" /> LIVE
                </div>
                <div className="absolute bottom-0 inset-x-0 h-1.5 bg-white/20">
                  <div className="ev-progress w-full h-full bg-gradient-to-r from-teal-300 to-white" />
                </div>
              </div>
              <div className="flex items-center justify-between mt-4 px-1">
                <div>
                  <p className="text-white font-bold">Combined Maths, Grade 13</p>
                  <p className="text-slate-300 text-sm">Live class in progress</p>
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

            {/* Progress card */}
            <div className="ev-float-b absolute -bottom-6 -left-4 w-64 ev-white-card p-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center">
                  <ChartLine className="w-5 h-5 text-orange-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">Weekly progress</p>
                  <p className="text-lg font-extrabold text-slate-900">Keep it up</p>
                </div>
              </div>
              <div className="mt-4 flex items-end gap-2 h-16">
                {[40, 65, 50, 80, 60, 95, 75].map((h, i) => (
                  <div key={i} className="flex-1 rounded-md bg-gradient-to-t from-violet-600 to-blue-400 ev-bar" style={{ height: `${h}%`, animationDelay: `${0.6 + i * 0.08}s` }} />
                ))}
              </div>
            </div>

            {/* Secure card */}
            <div className="ev-float-c absolute bottom-24 right-0 w-60 ev-white-card p-4 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-teal-50 flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-5 h-5 text-teal-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Secure lessons</p>
                <p className="text-xs text-slate-500">Watermarked and protected</p>
              </div>
            </div>

            {/* Enrolled chip */}
            <div className="ev-float-b absolute top-0 right-2 ev-white-card px-4 py-3 flex items-center gap-3" style={{ animationDelay: '1.2s' }}>
              <div className="w-9 h-9 rounded-full bg-emerald-50 flex items-center justify-center">
                <Check className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Enrollment approved</p>
                <p className="text-xs text-slate-500">You can start learning</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
          <div className="ev-stats grid grid-cols-2 md:grid-cols-4" data-reveal>
            {STATS.map((s) => (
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
      <section id="features" className="relative py-24 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            title="Everything you need to"
            highlight="learn better"
            text="A complete learning experience built for Sri Lankan students, teachers and parents."
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="ev-feature group" data-reveal style={{ transitionDelay: `${i * 80}ms`, '--tint': f.tint }}>
                  <div className="ev-feature-icon">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="mt-6 text-xl font-bold text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-slate-600 leading-relaxed">{f.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================== Teachers ===================== */}
      <section id="teachers" className="relative py-24 bg-[#F7F5FF] overflow-hidden scroll-mt-20">
        <div className="ev-dots absolute inset-0 opacity-60" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            title="Meet our"
            highlight="expert teachers"
            text="Browse teachers by subject and grade (Grade 6–10, O/L, A/L)."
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
                      <div key={i} className="w-[320px] h-56 rounded-3xl ev-shimmer hidden md:block first:block" />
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 justify-items-center">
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
      <section id="courses" className="relative py-24 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            title="Discover your"
            highlight="next course"
            text="Find the perfect class by grade, subject or teacher and enroll in minutes."
          />

          {/* Filters */}
          <div className="ev-filter-bar mb-12" data-reveal>
            <div className="grid grid-cols-1 md:grid-cols-[1.6fr_1fr_1fr_1fr] gap-3">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search courses..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="ev-input pl-12"
                />
              </div>
              <select value={selectedGrade} onChange={(e) => setSelectedGrade(e.target.value)} className="ev-input">
                <option value="">All Grades</option>
                {(filters?.grades?.length ? filters.grades : STANDARD_GRADES).map((grade) => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </select>
              <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} className="ev-input">
                <option value="">All Subjects</option>
                {filters?.subjects?.map((subject) => (
                  <option key={subject._id} value={subject._id}>
                    {subject.name}
                  </option>
                ))}
              </select>
              <select value={selectedTeacher} onChange={(e) => setSelectedTeacher(e.target.value)} className="ev-input">
                <option value="">All Teachers</option>
                {filters?.teachers?.map((teacher) => (
                  <option key={teacher._id} value={teacher._id}>
                    {teacher.name}
                  </option>
                ))}
              </select>
            </div>
            {hasActiveFilters && (
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-slate-500">
                  Showing <span className="font-semibold text-slate-800">{courses.length}</span> course{courses.length === 1 ? '' : 's'}
                </span>
                <button type="button" onClick={clearFilters} className="font-semibold text-violet-700 hover:text-violet-900">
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
          ) : courses.length === 0 ? (
            <div className="text-center py-16 px-6 rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50/50" data-reveal>
              <div className="w-16 h-16 mx-auto rounded-2xl bg-white shadow-sm flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-blue-500" />
              </div>
              <p className="mt-5 font-bold text-slate-800 text-lg">No courses match your search</p>
              <p className="mt-2 text-slate-500 text-sm">Try a different grade, subject or teacher.</p>
              {hasActiveFilters && (
                <button type="button" onClick={clearFilters} className="mt-5 font-semibold text-violet-700 hover:text-violet-900">
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {courses.map((course, i) => (
                <CourseCard key={course._id} course={course} onEnroll={handleEnroll} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ===================== How it works ===================== */}
      <section id="how-it-works" className="relative py-24 bg-[#F7F5FF] overflow-hidden scroll-mt-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading title="Start learning in" highlight="three simple steps" />
          <div className="relative grid md:grid-cols-3 gap-10 md:gap-6">
            <div className="ev-steps-line hidden md:block" />
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="relative text-center px-4" data-reveal style={{ transitionDelay: `${i * 150}ms` }}>
                  <div className="ev-step-icon mx-auto">
                    <Icon className="w-7 h-7" />
                    <span className="ev-step-num">{i + 1}</span>
                  </div>
                  <h3 className="mt-6 text-xl font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-2 text-slate-600 leading-relaxed max-w-xs mx-auto">{s.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================== CTA ===================== */}
      <section className="relative py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="ev-cta relative overflow-hidden rounded-[2rem] px-6 py-16 sm:px-16 text-center" data-reveal>
            <div className="ev-grid absolute inset-0 opacity-50" />
            <div className="relative z-10">
              <GraduationCap className="w-14 h-14 mx-auto text-white/90 ev-float-a" />
              <h2 className="mt-6 text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
                Your best results start today
              </h2>
              <p className="mt-4 text-lg text-white/80 max-w-2xl mx-auto">
                Join hundreds of students already learning with Sri Lanka&apos;s top teachers on Edvora.
              </p>
              <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/student/register" className="ev-btn-white ev-btn-lg">
                  Create Free Account
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link to="/student/login" className="ev-btn-glass ev-btn-lg">
                  I already have an account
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
                    <Mail className="w-4 h-4 text-violet-300" />
                  </span>
                  <a href="mailto:info@edvora.lk" className="ev-footer-link">info@edvora.lk</a>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-violet-300" />
                  </span>
                  <span>Colombo, Sri Lanka</span>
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
            <span>Made for Sri Lankan learners</span>
          </div>
        </div>
      </footer>

      <style>{`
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
        [data-reveal] { opacity: 0; transform: translateY(36px); transition: opacity .8s cubic-bezier(.2,.8,.2,1), transform .8s cubic-bezier(.2,.8,.2,1); }
        [data-reveal].ev-in { opacity: 1; transform: none; }

        /* Features */
        .ev-feature {
          position: relative; padding: 2rem; border-radius: 1.5rem; background: #fff; border: 1px solid #EEF0F6; overflow: hidden;
          transition: opacity .8s cubic-bezier(.2,.8,.2,1), transform .5s cubic-bezier(.2,.8,.2,1), box-shadow .4s ease, border-color .4s ease;
        }
        .ev-feature::before {
          content: ''; position: absolute; inset: 0; opacity: 0; transition: opacity .4s ease;
          background: radial-gradient(500px circle at 0% 0%, color-mix(in srgb, var(--tint) 10%, transparent), transparent 60%);
        }
        .ev-feature.ev-in:hover { transform: translateY(-8px); box-shadow: 0 30px 60px -25px color-mix(in srgb, var(--tint) 45%, transparent); border-color: color-mix(in srgb, var(--tint) 30%, #fff); }
        .ev-feature:hover::before { opacity: 1; }
        .ev-feature > * { position: relative; }
        .ev-feature-icon {
          width: 3.5rem; height: 3.5rem; border-radius: 1rem; display: flex; align-items: center; justify-content: center; color: #fff;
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
          background: #fff; border-radius: 1.5rem; padding: 1.5rem; border: 1px solid #ECE8F8;
          box-shadow: 0 10px 30px -18px rgba(76,29,149,0.35); transition: transform .4s cubic-bezier(.2,.8,.2,1), box-shadow .4s ease;
        }
        .ev-teacher-card:hover { transform: translateY(-6px); box-shadow: 0 28px 50px -20px var(--ring); }
        .ev-teacher-btn {
          width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: .5rem; padding: .7rem 1rem; border-radius: .85rem;
          font-weight: 700; font-size: .9rem; color: #5B21B6; background: #F3EEFF; transition: all .3s ease;
        }
        .ev-teacher-btn:hover { color: #fff; background: linear-gradient(135deg,#7C3AED,#2563EB); }

        /* Courses */
        .ev-filter-bar { padding: .75rem; border-radius: 1.4rem; background: #fff; border: 1px solid #ECEAF5; box-shadow: 0 20px 50px -30px rgba(76,29,149,0.35); }
        .ev-input {
          width: 100%; height: 3.25rem; padding-left: 1rem; padding-right: 1rem; border-radius: .95rem; border: 1px solid #E5E7EB; background: #FAFAFD;
          font-weight: 500; color: #1E293B; outline: none; transition: border-color .2s, box-shadow .2s, background .2s;
        }
        .ev-input.pl-12 { padding-left: 3rem; }
        .ev-input:focus { border-color: #8B5CF6; background: #fff; box-shadow: 0 0 0 4px rgba(139,92,246,0.15); }
        .ev-course-card {
          display: flex; flex-direction: column; background: #fff; border-radius: 1.5rem; overflow: hidden; border: 1px solid #EEF0F6;
          box-shadow: 0 10px 30px -20px rgba(15,23,42,0.25);
          transition: opacity .8s cubic-bezier(.2,.8,.2,1), transform .5s cubic-bezier(.2,.8,.2,1), box-shadow .4s ease, border-color .4s ease;
        }
        .ev-course-card.ev-in:hover { transform: translateY(-10px); box-shadow: 0 35px 60px -25px rgba(91,33,182,0.4); border-color: #DDD3FB; }
        .ev-course-placeholder {
          width: 5.5rem; height: 5.5rem; border-radius: 1.5rem; background: #fff; border: 1px solid #E5E7EB; display: flex; align-items: center; justify-content: center;
          transition: transform .6s cubic-bezier(.2,.8,.2,1);
        }
        .ev-course-card:hover .ev-course-placeholder { transform: translateY(-3px); }
        .ev-enroll-btn {
          width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: .4rem; padding: .85rem 1rem; border-radius: .95rem;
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
