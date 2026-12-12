import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, User, BookOpen, GraduationCap, Globe, PlayCircle, ThumbsUp } from 'lucide-react';
import API_CONFIG from '../../config/api';
import PublicShell from './PublicShell';
import { usePageMeta } from '../../utils/seo';
import { getImageUrl } from '../../utils/imageUtils';

// Public teacher profile: left profile card, right course cards grouped by
// grade / year (layout inspired by the eWings tutor page).
export default function TeacherProfilePage() {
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
      const key = c.grade || 'වෙනත්';
      m.set(key, (m.get(key) || 0) + 1);
    });
    return Array.from(m.entries());
  }, [teacher]);

  const courses = (teacher?.courses || []).filter((c) => group === 'all' || (c.grade || 'වෙනත්') === group);
  const name = teacher ? (teacher.nameWeb || teacher.name) : '';
  const bio = teacher?.bioSinhala || teacher?.bio || '';
  const avatarImg = getImageUrl(teacher?.profileImage);
  const subjectNames = Array.isArray(teacher?.subjectNames)
    ? teacher.subjectNames
    : (teacher?.subjects || []).map((s) => s.name || s).filter(Boolean);
  const grades = Array.isArray(teacher?.grades) ? teacher.grades : [];
  usePageMeta({
    title: name ? `${name} - Courses and Classes` : 'Teacher',
    description: name ? `${name} on Edvora: ${(teacher?.qualifications || '').slice(0, 80)} See all courses, class details and register online.` : undefined,
    image: avatarImg || undefined,
  });
  const intro = teacher?.subjectIntroductionSinhala || teacher?.subjectIntroduction || '';

  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <button type="button" onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-white mb-4" aria-label="ආපසු"><ArrowLeft className="w-5 h-5" /></button>
        {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3 text-sm">{error === 'Teacher not found' ? 'ගුරුවරයා හමු නොවීය.' : error}</div>}
        {!teacher && !error && <div className="h-64 rounded-2xl bg-slate-200 animate-pulse" />}
        {teacher && (
          <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
            <aside className="space-y-3">
              <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-violet-400 to-indigo-500 aspect-[4/3] md:aspect-square flex items-center justify-center">
                {avatarImg ? <img src={avatarImg} alt={name} className="w-full h-full object-cover" /> : <User className="w-16 h-16 text-white" />}
              </div>
              <div className="px-1 space-y-1.5 border-b border-slate-200 pb-3">
                <div className="font-bold text-slate-900">{name}</div>
                {teacher.nameSinhala && <div className="text-sm text-slate-600">{teacher.nameSinhala}</div>}
                <div className="text-sm text-violet-700 font-semibold">{subjectNames.join(', ') || teacher.subjectStream}</div>
                {grades.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {grades.map((g) => (
                      <span key={g} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">
                        {g}
                      </span>
                    ))}
                  </div>
                )}
                {teacher.qualifications && <div className="text-sm text-slate-600 flex gap-1.5"><GraduationCap className="w-4 h-4 mt-0.5 shrink-0" /> {teacher.qualifications}</div>}
              </div>
              {bio && <p className="text-sm text-slate-600 whitespace-pre-line px-1">{bio}</p>}
              <div className="flex gap-2 px-1">
                {teacher.facebookLink && <a href={teacher.facebookLink} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-white border border-slate-200 text-blue-700"><ThumbsUp className="w-4 h-4" /></a>}
                {teacher.youtubeLink && <a href={teacher.youtubeLink} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-white border border-slate-200 text-rose-600"><PlayCircle className="w-4 h-4" /></a>}
                {teacher.websiteLink && <a href={teacher.websiteLink} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700"><Globe className="w-4 h-4" /></a>}
              </div>
            </aside>

            <section className="space-y-4">
              {intro && <div className="bg-white rounded-2xl border border-slate-200 p-4 text-sm text-slate-600 whitespace-pre-line">{intro}</div>}

              {groups.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setGroup('all')} className={`px-4 py-2 rounded-full text-sm font-semibold border ${group === 'all' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-slate-200 text-slate-600'}`}>සියල්ල ({teacher.courses.length})</button>
                  {groups.map(([g, n]) => (
                    <button key={g} type="button" onClick={() => setGroup(g)} className={`px-4 py-2 rounded-full text-sm font-semibold border ${group === g ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-slate-200 text-slate-600'}`}>{g} ({n})</button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900">පාඨමාලා</h2>
                <span className="text-sm font-semibold text-slate-700">{courses.length} පාඨමාලා</span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {courses.map((c) => (
                  <div key={c._id} className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition p-4 flex flex-col">
                    <div className="text-xs font-semibold text-amber-700">{name}</div>
                    <div className="font-bold text-slate-900 text-base mt-0.5">{c.title}</div>
                    <div className="text-sm text-blue-600 font-semibold">{[c.subjectId?.name, c.grade].filter(Boolean).join(' | ')}</div>
                    <div className="text-[11px] uppercase text-slate-500 mt-0.5">{c.classType === 'Physical' ? 'භෞතික පන්තිය' : c.classType === 'Hybrid' ? 'භෞතික + ඔන්ලයින්' : 'ඔන්ලයින් පන්තිය'}{c.medium ? ` · ${c.medium === 'Sinhala' ? 'සිංහල මාධ්‍ය' : c.medium === 'English' ? 'ඉංග්‍රීසි මාධ්‍ය' : 'දෙමළ මාධ්‍ය'}` : ''}</div>
                    {c.description && <p className="text-sm text-slate-600 mt-2 line-clamp-3">{c.description}</p>}
                    <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                      <div className="font-bold text-slate-900">{c.price ? `LKR ${Number(c.price).toLocaleString()}` : 'නොමිලේ'}</div>
                      <Link to={`/student/register?courseId=${c._id}`} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">ලියාපදිංචි වන්න</Link>
                    </div>
                  </div>
                ))}
              </div>
              {!courses.length && (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm"><BookOpen className="w-6 h-6 mx-auto mb-2 text-slate-400" />මෙම ගුරුවරයාගේ පාඨමාලා ළඟදීම.</div>
              )}
            </section>
          </div>
        )}
      </div>
    </PublicShell>
  );
}
