import React, { useCallback, useEffect, useState } from 'react';
import { Radio, RefreshCw, Video, Clock, AlertTriangle, CalendarClock, Paperclip, ExternalLink } from 'lucide-react';
import API_CONFIG from '../../../config/api';
import { studentApi } from '../../../utils/videoApi';
import { getImageUrl } from '../../../utils/imageUtils';
import { useLanguage } from '../../../context/LanguageContext';
import SafeImage from '../../../components/SafeImage';

// Student: live Zoom classes of the teachers the student is enrolled with.
// The Zoom link is never sent to the browser in the list: "Join" asks the
// server for a single-use ticket that redirects straight to Zoom.

const fmt = (d) => new Date(d).toLocaleString('si-LK', { weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });

const STATE = {
  live: ['Live Now', 'සජීවීයි', 'bg-rose-600 text-white'],
  upcoming: ['Upcoming', 'ඉදිරියේදී', 'bg-blue-50 text-blue-700 border border-blue-200'],
  ended: ['Ended', 'අවසන්', 'bg-slate-100 text-slate-500'],
  cancelled: ['Cancelled', 'අවලංගුයි', 'bg-amber-50 text-amber-700 border border-amber-200'],
};

export default function StudentLiveClassesView() {
  const { lang } = useLanguage();
  const si = lang === 'si';
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState('');
  const [joinError, setJoinError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await studentApi('/students/live-classes');
      setList(r.data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000); // keep "live now" states fresh
    return () => clearInterval(t);
  }, [load]);

  const join = async (lc) => {
    setJoinError('');
    setJoining(lc._id);
    // Open the window now (inside the click) so popup blockers allow it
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
      setJoinError(e.message);
      load();
    } finally {
      setJoining('');
    }
  };

  if (loading && !list.length) {
    return <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-xs text-slate-500"><RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" /> {si ? 'සජීවී පන්ති පූරණය වෙමින්...' : 'Loading live classes...'}</div>;
  }

  const live = list.filter((l) => l.state === 'live');
  const upcoming = list.filter((l) => l.state === 'upcoming' || l.state === 'cancelled');
  const past = list.filter((l) => l.state === 'ended').reverse();

  const Card = ({ lc }) => {
    const [labelEn, labelSi, cls] = STATE[lc.state] || STATE.upcoming;
    const label = si ? labelSi : labelEn;
    return (
      <div className={`bg-white rounded-xl border shadow-sm p-4 space-y-3 ${lc.state === 'live' ? 'border-rose-300' : 'border-slate-200'}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-bold text-slate-900 text-sm">{lc.title}</div>
            <div className="text-slate-500">{[lc.subject, lc.courseTitle].filter(Boolean).join(' · ')}</div>
          </div>
          <span className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold whitespace-nowrap inline-flex items-center gap-1 ${cls}`}>
            {lc.state === 'live' && <Radio className="w-3 h-3 animate-pulse" />}{label}
          </span>
        </div>
        {lc.teacher && (
          <div className="flex items-center gap-2">
            <SafeImage
              src={lc.teacher.profileImage}
              width={200}
              className="w-8 h-8 rounded-full object-cover"
              fallback={<div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center">{(lc.teacher.name || '?').charAt(0)}</div>}
            />
            <span className="font-semibold text-slate-700">{lc.teacher.nameSinhala || lc.teacher.name}</span>
          </div>
        )}
        <div className="text-slate-600 space-y-1">
          <div className="flex items-center gap-1.5"><CalendarClock className="w-3.5 h-3.5" /> {fmt(lc.startAt)}</div>
          <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {lc.durationMinutes} min</div>
          {lc.topic && (
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-violet-50 text-violet-700 font-semibold text-[0.75rem]">
              Main Topic: {lc.topic}
            </div>
          )}
          {lc.description && <p className="whitespace-pre-line text-slate-500">{lc.description}</p>}
          {(lc.materials || []).length > 0 && (
            <div className="pt-1.5 flex flex-wrap gap-1.5">
              {lc.materials.map((m, i) => (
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
        </div>
        {lc.state === 'live' && (
          <button type="button" disabled={joining === lc._id} onClick={() => join(lc)} className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60">
            <Video className="w-4 h-4" /> {joining === lc._id ? (si ? 'සම්බන්ධ වෙමින්...' : 'Joining...') : (si ? 'සජීවී පන්තියට එක්වන්න' : 'Join Live Class')}
          </button>
        )}
        {lc.state === 'upcoming' && (
          <div className="text-[0.75rem] text-slate-500">{si ? `"Join" බොත්තම ${fmt(lc.joinOpensAt)} ට විවෘත වේ.` : `"Join" button will open at ${fmt(lc.joinOpensAt)}.`}</div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="flex items-center justify-between">
        <p className="text-slate-500">{si ? 'ඔබ ලියාපදිංචි වූ ගුරුවරුන්ගේ සජීවී Zoom පන්ති. පන්තිය ආරම්භ වූ විට "Join" ඔබන්න.' : 'Live Zoom classes from your enrolled teachers. Click "Join" when class starts.'}</p>
        <button type="button" onClick={load} className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5" /> {si ? 'නැවුම් කරන්න' : 'Refresh'}</button>
      </div>
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg p-3">{error}</div>}
      {joinError && <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {joinError}</div>}

      {live.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-bold text-rose-600 text-sm">{si ? 'දැන් සජීවීයි' : 'Live Now'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{live.map((l) => <Card key={l._id} lc={l} />)}</div>
        </section>
      )}
      <section className="space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">{si ? 'ඉදිරි පන්ති' : 'Upcoming Classes'}</h3>
        {upcoming.length ? (() => {
          const groups = new Map();
          upcoming.forEach((l) => {
            const key = String(l.topic || '').trim() || (si ? 'පොදු' : 'General');
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(l);
          });
          return Array.from(groups.entries()).map(([topicName, items]) => (
            <div key={topicName} className="space-y-2">
              <div className="text-xs font-bold text-violet-800 bg-violet-50 border border-violet-200 rounded-lg px-3 py-1.5 inline-flex items-center gap-1.5">
                {si ? 'ප්‍රධාන මාතෘකාව:' : 'Main Topic:'} {topicName} <span className="text-violet-500 font-normal">({items.length})</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {items.map((l) => <Card key={l._id} lc={l} />)}
              </div>
            </div>
          ));
        })()
          : <div className="bg-white p-6 rounded-xl border border-slate-200 text-center text-slate-500">{si ? 'ඉදිරි සජීවී පන්ති කාලසටහන්ගත කර නොමැත.' : 'No upcoming live classes scheduled.'}</div>}
      </section>
      {past.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-bold text-slate-500 text-sm">{si ? 'පසුගිය දින 14' : 'Past 14 Days'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{past.map((l) => <Card key={l._id} lc={l} />)}</div>
        </section>
      )}
    </div>
  );
}
