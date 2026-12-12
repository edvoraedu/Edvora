import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, User, BookOpen, ArrowLeft } from 'lucide-react';
import API_CONFIG from '../../config/api';
import PublicShell from './PublicShell';
import { usePageMeta } from '../../utils/seo';

// Public: all teachers, with photo, subject and number of courses.
export default function TeachersDirectoryPage() {
  usePageMeta({ title: 'Our Teachers', description: 'Meet Edvora teachers and see the O/L and A/L courses each teacher offers. Choose your teacher and register online.', path: '/teachers' });
  const [teachers, setTeachers] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch(`${API_CONFIG.API_URL}/public/teachers`)
      .then((r) => r.json())
      .then((d) => (d.success ? setTeachers(d.data || []) : setError(d.message || 'Error')))
      .catch(() => setError('ගුරුවරුන්ගේ තොරතුරු ලබාගත නොහැකි විය.'));
  }, []);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (teachers || []).filter((t) => !q || [t.name, t.nameSinhala, t.nameWeb, t.subjectStream, ...(t.subjects || []).map((s) => s.name)]
      .some((v) => String(v || '').toLowerCase().includes(q)));
  }, [teachers, search]);

  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center gap-3">
          <Link to="/" className="p-2 rounded-lg hover:bg-white" aria-label="ආපසු"><ArrowLeft className="w-5 h-5" /></Link>
          <h1 className="text-2xl font-bold text-slate-900 flex-1 text-center sm:text-left">ගුරුවරයා තෝරන්න</h1>
        </div>
        <div className="max-w-md flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ගුරුවරයා හෝ විෂය සොයන්න..." className="flex-1 outline-none text-sm" />
        </div>
        {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3 text-sm">{error}</div>}
        {!teachers && !error && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, i) => <div key={i} className="h-60 rounded-2xl bg-slate-200 animate-pulse" />)}
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {shown.map((t) => (
            <Link key={t._id} to={`/teachers/${t._id}`} className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-blue-300 transition">
              <div className="aspect-square bg-gradient-to-br from-blue-50 to-slate-100 flex items-center justify-center overflow-hidden">
                {t.profileImage
                  ? <img src={t.profileImage} alt={t.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                  : <User className="w-14 h-14 text-blue-300" />}
              </div>
              <div className="p-3">
                <div className="font-bold text-slate-900 text-sm leading-snug">{t.nameWeb || t.name}</div>
                {t.nameSinhala && <div className="text-xs text-slate-500">{t.nameSinhala}</div>}
                <div className="text-xs text-blue-600 font-semibold mt-1">{(t.subjects || []).map((s) => s.name).slice(0, 2).join(', ') || t.subjectStream}</div>
                <div className="text-[11px] text-slate-500 mt-1 inline-flex items-center gap-1"><BookOpen className="w-3 h-3" /> පාඨමාලා {t.courseCount || 0}</div>
              </div>
            </Link>
          ))}
        </div>
        {teachers && !shown.length && <p className="text-center text-slate-500 text-sm">ගුරුවරුන් හමු නොවීය.</p>}
      </div>
    </PublicShell>
  );
}
