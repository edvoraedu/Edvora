import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlayCircle, Radio, BookOpen, Users, ArrowRight, IdCard, Lock, CalendarClock } from 'lucide-react';
import { studentApi } from '../../utils/videoApi';
import { useLanguage } from '../../context/LanguageContext';
import SafeImage from '../../components/SafeImage';

// Student home: real data only. Shows the student's ID, their
// teachers, live classes and videos to continue.

const fmt = (d) => new Date(d).toLocaleString('en-GB', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

const readStudent = () => {
  try {
    return JSON.parse(localStorage.getItem('studentUser') || '{}') || {};
  } catch {
    return {};
  }
};

export default function StudentHomeView() {
  const { lang } = useLanguage();
  const si = lang === 'si';
  const student = readStudent();
  const [library, setLibrary] = useState(null);
  // Approved classes, with or without lesson videos
  const [classes, setClasses] = useState(null);
  const [live, setLive] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    studentApi('/students/videos/library').then((r) => setLibrary(r.data || [])).catch((e) => { setLibrary([]); setError(e.message); });
    studentApi('/students/courses').then((r) => setClasses((r.data || []).filter((c) => c.status !== 'archived'))).catch((e) => { setClasses([]); setError(e.message); });
    studentApi('/students/live-classes').then((r) => setLive(r.data || [])).catch(() => {});
  }, []);

  const teachers = useMemo(() => {
    const m = new Map();
    (classes || []).forEach((c) => {
      const teacher = c.teacherId;
      if (!teacher?._id) return;
      const key = String(teacher._id);
      if (!m.has(key)) m.set(key, { ...teacher, courses: [] });
      m.get(key).courses.push(c.title);
    });
    return Array.from(m.values());
  }, [classes]);

  const allLessons = useMemo(() => (library || []).flatMap((c) => c.lessons.map((l) => ({ ...l, courseTitle: c.title }))), [library]);
  const continueList = allLessons.filter((l) => !l.access?.locked && l.progress && l.progress.completionPercentage > 0 && !l.progress.isCompleted).slice(0, 4);
  const newest = [...allLessons].filter((l) => !l.access?.locked).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 4);
  const liveNow = live.filter((l) => l.state === 'live');
  const upcoming = live.filter((l) => l.state === 'upcoming').slice(0, 3);
  const openVideos = allLessons.filter((l) => !l.access?.locked).length;

  return (
    <div className="space-y-5 text-xs">
      <div className="rounded-2xl p-5 bg-gradient-to-br from-[#1E3A8A] via-[#2563EB] to-[#3B82F6] text-white flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="text-sm opacity-80">{si ? 'ආයුබෝවන්,' : 'Welcome back,'}</div>
          <div className="text-xl font-bold">{student.name || (si ? 'ශිෂ්‍යයා' : 'Student')}</div>
          <div className="mt-1 opacity-80">{si ? 'අද දිනයේත් හොඳින් ඉගෙන ගනිමු.' : 'Ready to continue learning today?'}</div>
        </div>
        <Link to="/student/account/profile" className="bg-white/15 hover:bg-white/25 transition-colors rounded-xl px-4 py-3 flex items-center gap-3">
          <IdCard className="w-6 h-6" />
          <div>
            <div className="text-[0.75rem] opacity-80">{si ? 'ශිෂ්‍ය අංකය (Student ID)' : 'Student ID'}</div>
            <div className="font-mono font-bold text-base">{student.studentId || '-'}</div>
            <div className="text-[0.75rem] underline underline-offset-2">{si ? 'මගේ හැඳුනුම්පත බලන්න' : 'View my ID card'}</div>
          </div>
        </Link>
      </div>

      {liveNow.length > 0 && (
        <Link to="/student/learning/subjects" className="block bg-rose-600 text-white rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-2 font-bold text-sm"><Radio className="w-4 h-4 animate-pulse" /> {si ? 'දැන් සජීවී පන්තියක් පවතී' : 'Live Class in Progress'}</div>
          <div className="opacity-90 mt-1">{liveNow.map((l) => l.title).join(', ')} · {si ? 'Join කිරීමට මෙතන ඔබන්න' : 'Click here to join'}</div>
        </Link>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          [si ? 'මගේ ගුරුවරුන්' : 'My Teachers', classes && teachers.length, Users, 'text-blue-600 bg-blue-50'],
          [si ? 'පාඨමාලා' : 'Courses', classes && classes.length, BookOpen, 'text-violet-600 bg-violet-50'],
          [si ? 'නැරඹිය හැකි වීඩියෝ' : 'Available Videos', library && openVideos, PlayCircle, 'text-emerald-600 bg-emerald-50'],
          [si ? 'ඉදිරි සජීවී පන්ති' : 'Upcoming Live Classes', live.filter((l) => l.state === 'upcoming').length, CalendarClock, 'text-rose-600 bg-rose-50'],
        ].map(([label, value, Icon, cls]) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <span className={`w-10 h-10 rounded-lg flex items-center justify-center ${cls}`}>{React.createElement(Icon, { className: 'w-5 h-5' })}</span>
            <div><div className="text-slate-500">{label}</div><div className="text-lg font-bold text-slate-900">{value ?? '-'}</div></div>
          </div>
        ))}
      </div>

      {error && <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3">{error}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 space-y-4">
          <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">
                {continueList.length
                  ? (si ? 'නැවත නැරඹීම ආරම්භ කරන්න' : 'Continue Watching')
                  : (si ? 'අලුත්ම පාඩම් වීඩියෝ' : 'Latest Lesson Videos')}
              </h3>
              <Link to="/student/learning/subjects" className="text-blue-600 font-semibold inline-flex items-center gap-1">
                {si ? 'මගේ විෂයයන්' : 'Open My Subjects'} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {(continueList.length ? continueList : newest).length ? (
              <div className="divide-y divide-slate-100">
                {(continueList.length ? continueList : newest).map((l) => (
                  <Link key={l._id} to="/student/learning/subjects" className="flex items-center gap-3 py-2 hover:bg-slate-50 rounded-lg px-1">
                    <PlayCircle className="w-6 h-6 text-blue-600 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 truncate">{l.title}</div>
                      <div className="text-slate-500 truncate">{l.courseTitle}{l.topic ? ` · ${l.topic}` : ''}</div>
                    </div>
                    {l.progress?.completionPercentage > 0 && <span className="text-slate-500">{l.progress.completionPercentage}%</span>}
                    {l.access?.viewsLeft != null && <span className="text-slate-400 inline-flex items-center gap-1"><Lock className="w-3 h-3" /> {l.access.viewsLeft}</span>}
                  </Link>
                ))}
              </div>
            ) : <p className="text-slate-500">{library ? (si ? 'තවම පාඩම් වීඩියෝ නොමැත. ඔබගේ ලියාපදිංචිය අනුමත කළ පසු ගුරුවරයාගේ වීඩියෝ මෙහි දිස්වනු ඇත.' : 'No lesson videos yet. Once your registration is approved, your teacher’s videos will appear here.') : (si ? 'පූරණය වෙමින්...' : 'Loading...')}</p>}
          </section>

          <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">{si ? 'ඉදිරි සජීවී පන්ති' : 'Upcoming Live Classes'}</h3>
              <Link to="/student/learning/subjects" className="text-blue-600 font-semibold inline-flex items-center gap-1">{si ? 'මගේ විෂයයන්' : 'Open My Subjects'} <ArrowRight className="w-3.5 h-3.5" /></Link>
            </div>
            {upcoming.length ? upcoming.map((l) => (
              <div key={l._id} className="flex items-center gap-3 py-1.5">
                <Radio className="w-5 h-5 text-rose-500" />
                <div className="flex-1 min-w-0"><div className="font-semibold text-slate-900 truncate">{l.title}</div><div className="text-slate-500">{l.teacher?.nameSinhala || l.teacher?.name} · {fmt(l.startAt)}</div></div>
              </div>
            )) : <p className="text-slate-500">{si ? 'ඉදිරි සජීවී පන්ති කාලසටහන්ගත කර නොමැත.' : 'No upcoming live classes scheduled.'}</p>}
          </section>
        </div>

        <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">{si ? 'මගේ ගුරුවරුන්' : 'My Teachers'}</h3>
            <Link to="/teachers" className="text-blue-600 font-semibold">{si ? 'සියලුම ගුරුවරුන්' : 'All Teachers'}</Link>
          </div>
          {teachers.length ? teachers.map((t) => (
            <Link key={t._id} to={`/teachers/${t._id}`} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50">
              <SafeImage
                src={t.profileImage}
                width={200}
                className="w-11 h-11 rounded-full object-cover"
                fallback={<div className="w-11 h-11 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center">{(t.name || '?').charAt(0)}</div>}
              />
              <div className="min-w-0">
                <div className="font-semibold text-slate-900">{t.nameSinhala || t.name}</div>
                <div className="text-slate-500 truncate">{t.courses.join(', ')}</div>
              </div>
            </Link>
          )) : <p className="text-slate-500">{classes ? (si ? 'ඔබ තවම කිසිදු ගුරුවරයෙකුගේ පාඨමාලාවකට ලියාපදිංචි වී නොමැත.' : 'You are not enrolled with any teacher course yet.') : (si ? 'පූරණය වෙමින්...' : 'Loading...')}</p>}
        </section>
      </div>
    </div>
  );
}
