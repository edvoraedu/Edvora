import React, { useEffect, useMemo, useState } from 'react';
import { classTypeLabel } from '../../utils/classType';
import { classFeeLabel } from '../../utils/classFee';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, User, BookOpen, GraduationCap, Globe, PlayCircle, ThumbsUp, BadgeCheck, ChevronRight, Layers } from 'lucide-react';
import API_CONFIG from '../../config/api';
import PublicShell from './PublicShell';
import { usePageMeta } from '../../utils/seo';
import { getImageUrl } from '../../utils/imageUtils';
import SafeImage from '../../components/SafeImage';
import { useLanguage } from '../../context/LanguageContext';

// Public teacher profile: left profile card, right course cards grouped by
// grade / year (layout inspired by the eWings tutor page).
export default function TeacherProfilePage() {
  const { lang } = useLanguage();
  const si = lang === 'si';
  const { id } = useParams();
  const navigate = useNavigate();
  const [teacher, setTeacher] = useState(null);
  const [error, setError] = useState('');
  const [group, setGroup] = useState('all');

  useEffect(() => {
    fetch(`${API_CONFIG.API_URL}/public/teachers/${id}`)
      .then((r) => r.json())
      .then((d) => (d.success ? setTeacher(d.data) : setError(d.message || 'Not found')))
      .catch(() => setError('තොරතුරු ලබාගත නොහැකි විය.'));
  }, [id]);

  const groups = useMemo(() => {
    const m = new Map();
    (teacher?.courses || []).forEach((c) => {
      const key = c.grade || (si ? 'වෙනත්' : 'Other');
      m.set(key, (m.get(key) || 0) + 1);
    });
    return Array.from(m.entries());
  }, [teacher, si]);

  const courses = (teacher?.courses || []).filter((c) => group === 'all' || (c.grade || (si ? 'වෙනත්' : 'Other')) === group);
  const name = teacher ? (teacher.nameWeb || teacher.name) : '';
  const bio = si
    ? (teacher?.bioSinhala || teacher?.bio || '')
    : (teacher?.bio || teacher?.bioSinhala || '');
  const avatarImg = getImageUrl(teacher?.profileImage, 600);
  const subjectNames = Array.isArray(teacher?.subjectNames)
    ? teacher.subjectNames
    : (teacher?.subjects || []).map((s) => s.name || s).filter(Boolean);
  const grades = Array.isArray(teacher?.grades) ? teacher.grades : [];
  usePageMeta({
    title: name ? `${name} - Courses and Classes` : 'Teacher',
    description: name ? `${name} on Edvora: ${(teacher?.qualifications || '').slice(0, 80)} See all courses, class details and register online.` : undefined,
    image: avatarImg || undefined,
  });
  const intro = si
    ? (teacher?.subjectIntroductionSinhala || teacher?.subjectIntroduction || '')
    : (teacher?.subjectIntroduction || teacher?.subjectIntroductionSinhala || '');
  const initials = (name || 'T').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

  return (
    <PublicShell>
      {/* Top Hero Banner */}
      <div className="relative bg-gradient-to-br from-[#1B0D37] via-[#3B1778] to-[#5B21B6] text-white overflow-hidden">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, #a78bfa 0%, transparent 55%)' }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-14">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white/90 backdrop-blur-xs transition mb-4"
            aria-label={si ? 'ආපසු' : 'Back'}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{si ? 'ආපසු' : 'Back'}</span>
          </button>
          {teacher && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-violet-100 text-xs font-semibold backdrop-blur-xs">
                <BadgeCheck className="w-3.5 h-3.5 text-amber-300" />
                {si ? 'සත්‍යාපිත Edvora ගුරුවරයා' : 'Verified Edvora Educator'}
              </span>
              {teacher.subjectStream && (
                <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-xs font-semibold">
                  {teacher.subjectStream}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 pb-12 relative z-10">
        {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm shadow-sm">{error === 'Teacher not found' ? (si ? 'ගුරුවරයා හමු නොවීය.' : 'Teacher not found.') : error}</div>}
        {!teacher && !error && <div className="h-64 rounded-2xl bg-slate-200 animate-pulse" />}
        {teacher && (
          <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-6 items-start">
            <aside className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-5 space-y-4">
              <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-violet-500 to-indigo-600 aspect-[4/3] lg:aspect-square flex items-center justify-center shadow-inner">
                <SafeImage
                  src={teacher.profileImage}
                  width={600}
                  alt={name}
                  className="w-full h-full object-cover object-top"
                  fallback={<span className="text-4xl font-extrabold text-white tracking-tight">{initials}</span>}
                />
              </div>
              <div className="space-y-2 border-b border-slate-100 pb-4">
                <h1 className="font-extrabold text-lg text-slate-900 leading-snug flex items-center gap-1.5">
                  <span>{name}</span>
                  <BadgeCheck className="w-4 h-4 text-violet-600 shrink-0" />
                </h1>
                {teacher.nameSinhala && <div className="text-sm font-medium text-slate-600">{teacher.nameSinhala}</div>}
                {subjectNames.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {subjectNames.map((sub) => (
                      <span key={sub} className="px-2.5 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-100 text-xs font-semibold">
                        {sub}
                      </span>
                    ))}
                  </div>
                )}
                {grades.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {grades.map((g) => (
                      <span key={g} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">
                        {g}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {teacher.qualifications && (
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-xs text-slate-700 flex gap-2 leading-relaxed">
                  <GraduationCap className="w-4 h-4 text-violet-600 mt-0.5 shrink-0" />
                  <span>{teacher.qualifications}</span>
                </div>
              )}
              {bio && <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">{bio}</p>}
              {(teacher.facebookLink || teacher.youtubeLink || teacher.websiteLink) && (
                <div className="flex gap-2 pt-1">
                  {teacher.facebookLink && <a href={teacher.facebookLink} target="_blank" rel="noreferrer" className="p-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 text-blue-700 transition"><ThumbsUp className="w-4 h-4" /></a>}
                  {teacher.youtubeLink && <a href={teacher.youtubeLink} target="_blank" rel="noreferrer" className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 border border-slate-200 text-rose-600 transition"><PlayCircle className="w-4 h-4" /></a>}
                  {teacher.websiteLink && <a href={teacher.websiteLink} target="_blank" rel="noreferrer" className="p-2 rounded-xl bg-slate-50 hover:bg-violet-50 border border-slate-200 text-slate-700 transition"><Globe className="w-4 h-4" /></a>}
                </div>
              )}
            </aside>

            <section className="space-y-5">
              {/* Quick Highlights */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{si ? 'පාඨමාලා' : 'Courses'}</div>
                  <div className="mt-1 text-xl font-extrabold text-slate-900">{(teacher.courses || []).length}</div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{si ? 'ශ්‍රේණි' : 'Grades'}</div>
                  <div className="mt-1 text-sm font-bold text-slate-800 truncate">{grades.join(', ') || 'All'}</div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm col-span-2 sm:col-span-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{si ? 'විෂය ධාරාව' : 'Stream'}</div>
                  <div className="mt-1 text-sm font-bold text-violet-700 truncate">{teacher.subjectStream || subjectNames[0] || 'Edvora'}</div>
                </div>
              </div>

              {intro && (
                <div className="bg-white rounded-2xl border border-slate-200/80 border-l-4 border-l-violet-600 p-5 shadow-sm space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-700">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{si ? 'පන්තිය පිළිබඳව' : 'About This Class'}</span>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{intro}</p>
                </div>
              )}

              {groups.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setGroup('all')} className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${group === 'all' ? 'bg-violet-600 text-white border-violet-600 shadow-sm' : 'bg-white border-slate-200 text-slate-600 hover:border-violet-300'}`}>{si ? 'සියල්ල' : 'All'} ({teacher.courses.length})</button>
                  {groups.map(([g, n]) => (
                    <button key={g} type="button" onClick={() => setGroup(g)} className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${group === g ? 'bg-violet-600 text-white border-violet-600 shadow-sm' : 'bg-white border-slate-200 text-slate-600 hover:border-violet-300'}`}>{g} ({n})</button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between">
                <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-violet-600" />
                  <span>{si ? 'පවතින පාඨමාලා' : 'Available Courses'}</span>
                </h2>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-100">
                  {courses.length} {si ? 'පාඨමාලා' : `Course${courses.length === 1 ? '' : 's'}`}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {courses.map((c) => {
                  return (
                    <div key={c._id} className="bg-white rounded-2xl border border-slate-200/80 hover:border-violet-300 hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col group">
                      <div className="relative h-36 overflow-hidden">
                        <SafeImage
                          src={c.thumbnail}
                          width={800}
                          alt={c.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          fallback={(
                          <div className="w-full h-full bg-gradient-to-br from-violet-600 via-indigo-700 to-slate-900 p-4 flex flex-col justify-end relative">
                            <BookOpen className="absolute right-4 bottom-4 w-14 h-14 text-white/15 -rotate-12" />
                            <span className="text-[10px] font-bold uppercase tracking-widest text-violet-200">{c.grade || 'Edvora'}</span>
                            <p className="text-white font-extrabold text-base leading-snug line-clamp-1">{c.subjectId?.name || c.title}</p>
                          </div>
                          )}
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                        </SafeImage>
                        <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
                          {c.grade && <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-slate-900 text-[11px] font-bold shadow-sm">{c.grade}</span>}
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/95 text-white text-[11px] font-bold shadow-sm">
                            {si
                              ? (c.classType === 'Physical' ? 'භෞතික' : c.classType === 'Hybrid' ? 'භෞතික සහ ඔන්ලයින්' : 'ඔන්ලයින්')
                              : classTypeLabel(c.classType)}
                          </span>
                        </div>
                      </div>
                      <div className="p-4 flex flex-col flex-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-violet-600">{[c.subjectId?.name, c.medium ? (si ? (c.medium === 'Sinhala' ? 'සිංහල මාධ්‍ය' : c.medium === 'English' ? 'ඉංග්‍රීසි මාධ්‍ය' : 'දෙමළ මාධ්‍ය') : `${c.medium} Medium`) : ''].filter(Boolean).join(' · ')}</div>
                        <div className="font-bold text-slate-900 text-base mt-0.5 group-hover:text-violet-700 transition-colors">{c.title}</div>
                        {c.description && <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">{c.description}</p>}
                        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div className="font-extrabold text-slate-900 text-sm">{classFeeLabel(c.price, si ? 'si' : 'en')}</div>
                          <Link
                            to={`/student/register?courseId=${c._id}`}
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold shadow-sm transition"
                          >
                            <span>{si ? 'ලියාපදිංචි වන්න' : 'Enroll Now'}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {!courses.length && (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
                  <BookOpen className="w-7 h-7 mx-auto mb-2 text-slate-400" />
                  {si ? 'මෙම ගුරුවරයාගේ පාඨමාලා ළඟදීම.' : 'Courses coming soon for this teacher.'}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </PublicShell>
  );
}
