import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Play, Download, Eye, Search, Video, X, Copy, ExternalLink, Check } from 'lucide-react';
import { STUDENT_COURSES } from '../../studentData';
import ProtectedYouTubePlayer from '../../../components/ProtectedYouTubePlayer';

export function LearningView({ subtab }) {
  const [search, setSearch] = useState('');
  const [selectedMod, setSelectedMod] = useState('M2: Geometry 60%');

  if (subtab === 'classes') {
    return (
      <div className="space-y-4">
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-800 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Read-only — cannot join or leave classes (admin controls enrollments).</span>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
              <tr><th className="p-3.5">Class</th><th className="p-3.5">Subject</th><th className="p-3.5">Teacher</th><th className="p-3.5">Schedule</th><th className="p-3.5">Attendance</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {STUDENT_COURSES.map((c) => (
                <tr key={c.id}><td className="p-3.5 font-semibold">10-A</td><td className="p-3.5 font-semibold text-slate-900">{c.name}</td><td className="p-3.5">{c.teacher}</td><td className="p-3.5">{c.schedule}</td><td className="p-3.5 font-semibold text-emerald-700">{c.attendance}%</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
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
    const mods = ['M1: Algebra 100%', 'M2: Geometry 60%', 'M3: Trigonometry 0%'];
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
          <div className="font-bold text-slate-500 uppercase">Modules (Maths)</div>
          {mods.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedMod(m)}
              className={`w-full text-left px-3 py-2 rounded-lg font-semibold ${selectedMod === m ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-slate-50'}`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="md:col-span-2 bg-white p-4 rounded-xl border border-slate-200 space-y-3 text-xs">
          <div className="font-bold text-slate-900">Lessons in {selectedMod}</div>
          <div className="divide-y divide-slate-100">
            <div className="py-2.5 flex justify-between"><span>2.1 Intro</span><Link to="/student/online/recorded" className="text-emerald-600 font-semibold">View</Link></div>
            <div className="py-2.5 flex justify-between"><span>2.2 Angles</span><Link to="/student/online/continue" className="text-emerald-600 font-semibold">Open</Link></div>
            <div className="py-2.5 flex justify-between text-slate-400"><span>2.3 Triangles</span><span>Locked</span></div>
          </div>
        </div>
      </div>
    );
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

  // Enrolled Courses & Subjects
  const filtered = STUDENT_COURSES.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="space-y-4">
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
        <select className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"><option>All: In progress</option><option>Completed</option></select>
        <div className="relative w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search courses..." className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((c) => (
          <div key={c.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mt-1">{c.name}</h3>
              <p className="text-[11px] text-slate-500">{c.lessonsDone}/{c.lessonsTotal} lessons</p>
              <div className="w-full h-2 bg-slate-100 rounded-full mt-3 overflow-hidden">
                <div className="h-full bg-violet-600 rounded-full" style={{ width: `${c.progress}%` }} />
              </div>
              <div className="text-[11px] font-bold text-emerald-700 mt-1">{c.progress}%</div>
            </div>
            <Link to="/student/learning/course-progress" className="w-full text-center py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold">
              {subtab === 'subjects' ? 'Open' : 'Continue'}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function OnlineView({ subtab }) {
  const [activeVideo, setActiveVideo] = useState(null);
  const [notes, setNotes] = useState('');
  const [joiningSession, setJoiningSession] = useState(null);
  const [copiedField, setCopiedField] = useState('');

  const handleCopy = (label, value) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(label);
    setTimeout(() => setCopiedField(''), 1800);
  };

  if (subtab === 'live' || subtab === 'upcoming-live') {
    let createdLiveSessions = [];
    try {
      const raw = localStorage.getItem('edvora_upcoming_live_sessions');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) createdLiveSessions = parsed;
      }
    } catch {
      // ignore
    }

    const defaultSessions = [
      {
        id: 'def-live-1',
        subject: 'Maths',
        classCode: '10-A',
        title: 'Algebra Live',
        when: '15m',
        status: 'Starting soon',
        zoomLink: 'https://zoom.us/j/84512349012',
        meetingId: '845 1234 9012',
        passcode: 'EDV2026',
      },
      {
        id: 'def-live-2',
        subject: 'Science',
        classCode: '10-A',
        title: 'Chemistry Live',
        when: '2h',
        status: 'Upcoming',
        zoomLink: 'https://zoom.us/j/89145672310',
        meetingId: '891 4567 2310',
        passcode: 'SCI10A',
      },
    ];

    const allSessions = [
      ...createdLiveSessions.map((s) => ({
        ...s,
        status: s.status || 'Upcoming',
        zoomLink: s.zoomLink || 'https://zoom.us/j/84500001111',
        meetingId: s.meetingId || '845 0000 1111',
        passcode: s.passcode || 'EDVORA',
      })),
      ...defaultSessions,
    ];

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
              <tr>
                <th className="p-3.5">Subject</th>
                <th className="p-3.5">Title</th>
                <th className="p-3.5">Starts / Meeting</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Join</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allSessions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-semibold">
                    {s.subject} {s.classCode ? `(${s.classCode})` : ''}
                  </td>
                  <td className="p-3.5">{s.title}</td>
                  <td className="p-3.5">
                    <div>{s.when}</div>
                    {(s.meetingId || s.passcode) && (
                      <div className="text-[11px] text-slate-500">
                        {s.meetingId ? `ID: ${s.meetingId}` : ''}
                        {s.meetingId && s.passcode ? ' · ' : ''}
                        {s.passcode ? `Pass: ${s.passcode}` : ''}
                      </div>
                    )}
                  </td>
                  <td
                    className={`p-3.5 font-semibold ${
                      s.status === 'Starting soon' ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {s.status === 'Starting soon' ? 'Starting soon' : 'Upcoming'}
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setCopiedField('');
                        setJoiningSession(s);
                      }}
                      className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1"
                    >
                      <Video className="w-3 h-3" /> Join
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {joiningSession && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Join Live Class · {joiningSession.title}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {joiningSession.subject} {joiningSession.classCode ? `(${joiningSession.classCode})` : ''} · {joiningSession.when}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setJoiningSession(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Zoom Link</div>
                    <div className="font-semibold text-violet-700 truncate">
                      {joiningSession.zoomLink || 'Not provided'}
                    </div>
                  </div>
                  {joiningSession.zoomLink && (
                    <button
                      type="button"
                      onClick={() => handleCopy('link', joiningSession.zoomLink)}
                      className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                    >
                      {copiedField === 'link' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      {copiedField === 'link' ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Meeting ID</div>
                      <div className="font-mono font-bold text-slate-900 truncate">
                        {joiningSession.meetingId || '—'}
                      </div>
                    </div>
                    {joiningSession.meetingId && (
                      <button
                        type="button"
                        onClick={() => handleCopy('id', joiningSession.meetingId)}
                        className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 shrink-0"
                        title="Copy Meeting ID"
                      >
                        {copiedField === 'id' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Passcode</div>
                      <div className="font-mono font-bold text-slate-900 truncate">
                        {joiningSession.passcode || '—'}
                      </div>
                    </div>
                    {joiningSession.passcode && (
                      <button
                        type="button"
                        onClick={() => handleCopy('pass', joiningSession.passcode)}
                        className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 shrink-0"
                        title="Copy Passcode"
                      >
                        {copiedField === 'pass' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setJoiningSession(null)}
                  className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700"
                >
                  Close
                </button>
                {joiningSession.zoomLink && (
                  <a
                    href={joiningSession.zoomLink}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>Open Zoom</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (subtab === 'continue') {
    return (
      <div className="space-y-3 text-xs">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-4">
          <div>
            <div className="font-bold text-slate-900 text-sm">Maths · Module 2 · Lesson 2.2 — Angles</div>
            <div className="text-slate-500 mt-1">You watched 6 of 12 minutes.</div>
          </div>
          <Link to="/student/online/recorded" className="px-4 py-2 bg-violet-600 text-white rounded-lg font-semibold shrink-0">▶ Resume</Link>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-4">
          <div>
            <div className="font-bold text-slate-900 text-sm">Science · Module 1 · Lesson 1.3 — Notes</div>
            <div className="text-slate-500 mt-1">Not started yet.</div>
          </div>
          <Link to="/student/materials/pdfs" className="px-4 py-2 border border-slate-200 rounded-lg font-semibold shrink-0">Open</Link>
        </div>
      </div>
    );
  }

  // Recorded Lessons & Lesson History
  let publishedYouTube = [];
  try {
    const raw = localStorage.getItem('edvora_published_lessons');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) publishedYouTube = parsed;
    }
  } catch {
    // ignore
  }

  const videos = [
    ...publishedYouTube,
    { id: '2.1', title: '2.1 Angles', duration: '12m', status: '' },
    { id: '2.2', title: '2.2 Triangles', duration: '18m', status: '' },
    { id: '2.3', title: '2.3 Trigonometry', duration: '15m', status: '' },
  ];

  return (
    <div className="space-y-4">
      {activeVideo && (
        <div className="bg-white p-5 rounded-xl border border-emerald-200 shadow-sm space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-slate-900">▶ Playing: {activeVideo.title}</span>
            <button type="button" onClick={() => setActiveVideo(null)} className="text-slate-500 hover:text-slate-800 font-semibold">Close</button>
          </div>
          {activeVideo.videoId ? (
            <ProtectedYouTubePlayer urlOrId={activeVideo.videoId} title={activeVideo.title} />
          ) : (
            <div className="h-44 bg-slate-900 rounded-xl flex items-center justify-center text-white">Video Player ({activeVideo.duration})</div>
          )}
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Write personal lesson notes here..." className="w-full border border-slate-200 rounded-lg p-2.5" />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {videos.map((v) => (
          <div key={v.id} onClick={() => setActiveVideo(v)} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden cursor-pointer hover:border-emerald-400">
            <div className="h-28 bg-slate-900 flex items-center justify-center text-white"><Play className="w-7 h-7 text-emerald-400" /></div>
            <div className="p-4 flex items-center justify-between text-xs">
              <div><div className="font-bold text-slate-900">{v.title}</div><div className="text-slate-500">{v.duration}</div></div>
              <span>{v.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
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
