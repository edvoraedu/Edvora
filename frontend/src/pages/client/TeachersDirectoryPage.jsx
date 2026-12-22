import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, User, BookOpen, ArrowLeft, GraduationCap } from 'lucide-react';
import API_CONFIG from '../../config/api';
import PublicShell from './PublicShell';
import { usePageMeta } from '../../utils/seo';
import SafeImage from '../../components/SafeImage';
import { useLanguage } from '../../context/LanguageContext';

const GRADE_FILTERS = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];

// Public: all teachers, filterable by search, subject and grade.
export default function TeachersDirectoryPage() {
  const { lang } = useLanguage();
  const si = lang === 'si';
  usePageMeta({ title: 'Our Teachers', description: 'Meet Edvora teachers and filter by subject and grade (Grade 6-10, O/L, A/L). Choose your teacher and register online.', path: '/teachers' });
  const [teachers, setTeachers] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');

  useEffect(() => {
    fetch(`${API_CONFIG.API_URL}/public/teachers`)
      .then((r) => r.json())
      .then((d) => (d.success ? setTeachers(d.data || []) : setError(d.message || 'Error')))
      .catch(() => setError('Unable to load teachers right now.'));
  }, []);

  const subjectOptions = useMemo(() => {
    const set = new Set();
    (teachers || []).forEach((t) => {
      const names = Array.isArray(t.subjectNames) ? t.subjectNames : (t.subjects || []).map((s) => s.name || s);
      names.filter(Boolean).forEach((n) => set.add(String(n)));
      if (t.subjectStream) set.add(String(t.subjectStream));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [teachers]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sub = selectedSubject.trim().toLowerCase();
    const gr = selectedGrade.trim().toLowerCase();
    return (teachers || []).filter((t) => {
      const subjectNames = (Array.isArray(t.subjectNames) ? t.subjectNames : (t.subjects || []).map((s) => s.name || s)).filter(Boolean);
      const grades = Array.isArray(t.grades) ? t.grades : [];
      if (sub && !subjectNames.some((n) => String(n).toLowerCase() === sub) && String(t.subjectStream || '').toLowerCase() !== sub) {
        return false;
      }
      if (gr && !grades.some((g) => String(g).toLowerCase() === gr)) {
        return false;
      }
      if (q && ![t.name, t.nameSinhala, t.nameWeb, t.qualifications, t.bio, t.subjectStream, ...subjectNames, ...grades]
        .some((v) => String(v || '').toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [teachers, search, selectedSubject, selectedGrade]);

  const hasFilters = Boolean(search.trim() || selectedSubject || selectedGrade);

  return (
    <PublicShell>
      <div className="bg-gradient-to-br from-[#1B0D37] via-[#3B1778] to-[#5B21B6] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-12">
          <div className="flex items-center gap-3">
            <Link to="/" className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition" aria-label="Back"><ArrowLeft className="w-4 h-4" /></Link>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{si ? 'අපගේ ගුරුවරුන්' : 'Our Teachers'}</h1>
              <p className="text-xs sm:text-sm text-violet-100/90 mt-0.5">
                {si ? 'විෂය සහ ශ්‍රේණිය අනුව ගුරුවරුන් සොයන්න (Grade 6–10, O/L, A/L)' : 'Filter teachers by subject and grade (Grade 6–10, O/L, A/L)'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 pb-10 space-y-6">

        {/* Filters */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr_1fr] gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={si ? 'ගුරුවරයාගේ නම, විෂය හෝ සුදුසුකම් සොයන්න...' : 'Search teacher name, subject or qualification...'}
                className="flex-1 bg-transparent outline-none text-sm"
              />
            </div>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-700"
            >
              <option value="">{si ? 'සියලුම විෂයයන්' : 'All Subjects'}</option>
              {subjectOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-700"
            >
              <option value="">{si ? 'සියලුම ශ්‍රේණි' : 'All Grades'}</option>
              {GRADE_FILTERS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          {/* Quick Grade Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedGrade('')}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                !selectedGrade ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {si ? 'සියලුම ශ්‍රේණි' : 'All Grades'}
            </button>
            {GRADE_FILTERS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGrade(selectedGrade === g ? '' : g)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                  selectedGrade === g ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {g}
              </button>
            ))}
            {hasFilters && (
              <button
                type="button"
                onClick={() => { setSearch(''); setSelectedSubject(''); setSelectedGrade(''); }}
                className="ml-auto text-xs font-semibold text-violet-700 hover:underline"
              >
                {si ? 'පෙරහන් ඉවත් කරන්න' : 'Clear filters'}
              </button>
            )}
          </div>
        </div>

        {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3 text-sm">{error}</div>}
        {!teachers && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-72 rounded-2xl bg-slate-200 animate-pulse" />)}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {shown.map((t) => {
            const subjectNames = Array.isArray(t.subjectNames) ? t.subjectNames : (t.subjects || []).map((s) => s.name || s).filter(Boolean);
            const grades = Array.isArray(t.grades) ? t.grades : [];
            return (
              <Link key={t._id} to={`/teachers/${t._id}`} className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-violet-300 transition flex flex-col">
                <div className="aspect-square bg-gradient-to-br from-violet-50 to-slate-100 flex items-center justify-center overflow-hidden">
                  <SafeImage
                    src={t.profileImage}
                    width={600}
                    alt={t.nameWeb || t.name}
                    loading="lazy"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition"
                    fallback={<User className="w-16 h-16 text-violet-300" />}
                  />
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <div className="font-bold text-slate-900 text-base leading-snug">{t.nameWeb || t.name}</div>
                  {subjectNames.length > 0 ? (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {subjectNames.slice(0, 3).map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 text-[11px] font-semibold">
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : t.subjectStream ? (
                    <div className="text-xs text-violet-600 font-semibold mt-1">{t.subjectStream}</div>
                  ) : null}
                  {grades.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {grades.map((g) => (
                        <span key={g} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          {g}
                        </span>
                      ))}
                    </div>
                  )}
                  {t.qualifications && (
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2 flex items-start gap-1">
                      <GraduationCap className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                      <span>{t.qualifications}</span>
                    </p>
                  )}
                  {t.bio && <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{t.bio}</p>}
                  <div className="mt-auto pt-3 text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" /> {t.courseCount || 0} {si ? 'පාඨමාලා' : `course${t.courseCount === 1 ? '' : 's'}`}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
        {teachers && !shown.length && <p className="text-center text-slate-500 text-sm py-8">{si ? 'තෝරාගත් පෙරහන් වලට ගැළපෙන ගුරුවරුන් නැත.' : 'No teachers match your selected filters.'}</p>}
      </div>
    </PublicShell>
  );
}
