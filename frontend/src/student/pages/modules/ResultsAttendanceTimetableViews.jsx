import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Download, Printer, ChevronLeft, ChevronRight, Calendar, Video, MapPin, ExternalLink, Copy, Check, X, Clock, Link2 } from 'lucide-react';
import { STUDENT_COURSES } from '../../studentData';
import { studentApi } from '../../../utils/videoApi';

export function StudentResultsView({ subtab }) {
  if (subtab === 'certificates') {
    return (
      <div className="space-y-4">
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-600 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>You can download your issued certificates — you cannot request or issue certificates directly.</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {['Top Scorer — Maths Term 1', 'Perfect Attendance — October', 'Merit Award — Science'].map((c) => (
            <div key={c} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
              <div className="font-bold text-slate-900">{c}</div>
              <button type="button" className="w-full py-2 bg-violet-600 text-white rounded-lg font-semibold inline-flex items-center justify-center gap-1">
                <Download className="w-3.5 h-3.5" /> Download PDF
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr><th className="p-3.5">Subject</th><th className="p-3.5">Marks</th><th className="p-3.5">Grade</th><th className="p-3.5">Class Avg</th><th className="p-3.5">Teacher</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {STUDENT_COURSES.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5 font-semibold text-slate-900">{c.name}</td>
                <td className="p-3.5 font-bold text-emerald-700">{c.avgScore}</td>
                <td className="p-3.5 font-bold">{c.avgScore >= 75 ? 'A' : c.avgScore >= 65 ? 'B' : 'C'}</td>
                <td className="p-3.5 text-slate-500">72</td>
                <td className="p-3.5">{c.teacher}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end">
        <button type="button" className="px-4 py-2 bg-violet-600 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5" /> Download Report PDF
        </button>
      </div>
    </div>
  );
}

function AttendanceDonutChart({ present = 112, absent = 8, late = 2, total = 122 }) {
  const presentPct = Math.round((present / total) * 100);
  const size = 180;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const presentStroke = (present / total) * circumference;
  const lateStroke = (late / total) * circumference;
  const absentStroke = (absent / total) * circumference;

  return (
    <div className="flex flex-col items-center justify-center p-2">
      <div className="relative w-[11.25rem] h-[11.25rem]">
        <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth={strokeWidth}
          />
          {/* Present arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#10B981"
            strokeWidth={strokeWidth}
            strokeDasharray={`${presentStroke} ${circumference}`}
            strokeDashoffset={0}
            strokeLinecap="round"
          />
          {/* Late arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#F59E0B"
            strokeWidth={strokeWidth}
            strokeDasharray={`${lateStroke} ${circumference}`}
            strokeDashoffset={-presentStroke}
            strokeLinecap="round"
          />
          {/* Absent arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#EF4444"
            strokeWidth={strokeWidth}
            strokeDasharray={`${absentStroke} ${circumference}`}
            strokeDashoffset={-(presentStroke + lateStroke)}
            strokeLinecap="round"
          />
        </svg>

        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-black text-slate-900 tracking-tight">{presentPct}%</span>
          <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Present</span>
        </div>
      </div>
    </div>
  );
}

export function StudentAttendanceView({ subtab }) {
  if (subtab === 'percentage') {
    return (
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
        <h2 className="text-sm font-bold text-slate-900">Subject-wise Attendance</h2>
        {STUDENT_COURSES.map((c) => (
          <div key={c.id} className="space-y-1">
            <div className="flex justify-between"><span className="font-semibold">{c.name}</span><span className="font-bold text-emerald-700">{c.attendance}%</span></div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-violet-600 rounded-full" style={{ width: `${c.attendance}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Attendance Overview matching wireframe:
  // ┌─ Attendance › Overview ───────────────────────────────────────────┐
  // │ ┌─ Donut chart: 92% present ───────────────────────────────────┐ │
  // │ │  Present 112 · Absent 8 · Late 2 · Total 122                 │ │
  // │ └───────────────────────────────────────────────────────────────┘ │
  return (
    <div className="space-y-4">
      {/* Outer Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Attendance › Overview
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">Academic Year 2026</span>
        </div>

        <div className="p-5 space-y-4">
          {/* Inner Card matching wireframe */}
          <div className="p-5 bg-slate-50/80 rounded-xl border border-slate-200/90 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <span>Donut chart: 92% present</span>
              </h3>
              <span className="text-xs text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                High Attendance
              </span>
            </div>

            {/* Donut Visual and wireframe summary */}
            <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-2">
              <AttendanceDonutChart present={112} absent={8} late={2} total={122} />

              <div className="space-y-3 text-xs w-full sm:w-auto">
                {/* Wireframe summary row: Present 112 · Absent 8 · Late 2 · Total 122 */}
                <div className="p-3 bg-white rounded-lg border border-slate-200 font-semibold text-slate-800 text-center shadow-xs">
                  <span className="text-emerald-700">Present 112</span>
                  <span className="text-slate-300 mx-2">·</span>
                  <span className="text-rose-600">Absent 8</span>
                  <span className="text-slate-300 mx-2">·</span>
                  <span className="text-amber-600">Late 2</span>
                  <span className="text-slate-300 mx-2">·</span>
                  <span className="text-slate-900 font-bold">Total 122</span>
                </div>

                {/* Stat breakdown pills */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2 p-2 bg-emerald-50 border border-emerald-100 rounded-lg">
                    <div>
                      <div className="text-[0.6875rem] text-emerald-800 font-medium">Present Days</div>
                      <div className="font-bold text-emerald-900 text-sm">112 (91.8%)</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-rose-50 border border-rose-100 rounded-lg">
                    <div>
                      <div className="text-[0.6875rem] text-rose-800 font-medium">Absent Days</div>
                      <div className="font-bold text-rose-900 text-sm">8 (6.6%)</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-amber-50 border border-amber-100 rounded-lg">
                    <div>
                      <div className="text-[0.6875rem] text-amber-800 font-medium">Late Arrivals</div>
                      <div className="font-bold text-amber-900 text-sm">2 (1.6%)</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-slate-100 border border-slate-200 rounded-lg">
                    <div>
                      <div className="text-[0.6875rem] text-slate-700 font-medium">Total Sessions</div>
                      <div className="font-bold text-slate-900 text-sm">122 Days</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Attendance log table */}
          <div className="space-y-2 pt-1">
            <h4 className="text-xs font-bold text-slate-900">Recent Attendance Records</h4>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-4 py-3 font-semibold text-slate-800">28 Nov</td>
                    <td className="px-4 py-3">Grade 10-A</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full text-[0.75rem] border border-emerald-200">
                        <span>Present</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400">—</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold text-slate-800">27 Nov</td>
                    <td className="px-4 py-3">Grade 10-A</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-rose-700 font-semibold bg-rose-50 px-2 py-0.5 rounded-full text-[0.75rem] border border-rose-200">
                        <span>Absent</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">Medical reason (Slip submitted)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold text-slate-800">26 Nov</td>
                    <td className="px-4 py-3">Grade 10-A</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-full text-[0.75rem] border border-amber-200">
                        <span>Late</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">Arrived 10 mins late (Bus delay)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const WEEKS_LIST = [
  'Nov 17 – 23',
  'Nov 24 – 30',
  'Dec 01 – 07',
];

const WEEKLY_SCHEDULE_DATA = [
  {
    time: '8-9',
    mon: 'Maths',
    tue: 'Sci',
    wed: 'Maths',
    thu: 'Eng',
    fri: 'Sci',
    sat: '—',
  },
  {
    time: '10-11',
    mon: 'Eng',
    tue: 'Maths',
    wed: 'Sci',
    thu: 'Maths',
    fri: 'ICT',
    sat: '—',
  },
  {
    time: '13-14',
    mon: 'Sci',
    tue: '—',
    wed: 'Eng',
    thu: '—',
    fri: 'Maths',
    sat: '—',
  },
];

function renderSubjectBadge(subj) {
  if (!subj || subj === '—') {
    return <span className="text-slate-300 font-medium">—</span>;
  }
  const colorMap = {
    Maths: 'bg-violet-50 text-violet-700 border-violet-200/80',
    Sci: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    Eng: 'bg-blue-50 text-blue-700 border-blue-200/80',
    ICT: 'bg-amber-50 text-amber-700 border-amber-200/80',
  };
  const color = colorMap[subj] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-semibold border ${color} shadow-xs min-w-[4.6875rem]`}>
      {subj}
    </span>
  );
}

const UPCOMING_CLASSES_DATA = [
  {
    id: 'uc-1',
    when: 'Today 10:00',
    dayGroup: 'today',
    subject: 'Maths',
    teacher: 'Mr. P',
    teacherFull: 'Mr. Perera',
    mode: 'Online',
    location: 'Zoom',
    zoomLink: 'https://zoom.us/j/98765432100',
    meetingId: '987 6543 2100',
    passcode: 'MATH10A',
    topic: 'Quadratic Equations & Functions',
  },
  {
    id: 'uc-2',
    when: 'Today 13:00',
    dayGroup: 'today',
    subject: 'Science',
    teacher: 'Ms. S',
    teacherFull: 'Ms. Silva',
    mode: 'Phys',
    location: 'Room 5',
    roomDetails: 'Room 5, 2nd Floor, Main Academic Building (Opposite Chemistry Lab)',
    topic: 'Acids, Bases and Salts Experiment',
  },
  {
    id: 'uc-3',
    when: 'Tomorrow 08:00',
    dayGroup: 'next3',
    subject: 'English',
    teacher: 'Mrs. K',
    teacherFull: 'Mrs. Kumari',
    mode: 'Phys',
    location: 'Room 2',
    roomDetails: 'Room 2, Ground Floor, Arts Wing',
    topic: 'Formal Letter Writing and Grammar',
  },
  {
    id: 'uc-4',
    when: '02 Dec 11:00',
    dayGroup: 'next3',
    subject: 'ICT',
    teacher: 'Mr. B',
    teacherFull: 'Mr. Bandara',
    mode: 'Online',
    location: 'Zoom',
    zoomLink: 'https://zoom.us/j/12345678900',
    meetingId: '123 4567 8900',
    passcode: 'ICT10B',
    topic: 'Database Management & SQL',
  },
];

const EXAM_TIMETABLE_DATA = [
  {
    id: 'et-1',
    date: '30 Nov',
    subject: 'Maths',
    start: '9:00',
    duration: '2h',
    venue: 'Hall A',
  },
  {
    id: 'et-2',
    date: '02 Dec',
    subject: 'Science',
    start: '9:00',
    duration: '2h',
    venue: 'Hall A',
  },
  {
    id: 'et-3',
    date: '05 Dec',
    subject: 'English',
    start: '10:30',
    duration: '1.5h',
    venue: 'Hall B',
  },
  {
    id: 'et-4',
    date: '08 Dec',
    subject: 'ICT',
    start: '13:00',
    duration: '2h',
    venue: 'Lab 2',
  },
];

export function StudentTimetableView({ subtab }) {
  const [liveClasses, setLiveClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [upcomingFilter, setUpcomingFilter] = useState('all');

  useEffect(() => {
    studentApi('/students/scheduled-classes')
      .then((r) => setLiveClasses(Array.isArray(r.data) ? r.data : []))
      .catch(() => setLiveClasses([]))
      .finally(() => setLoading(false));
  }, []);

  if (subtab === 'exams') {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h2 className="text-sm font-bold text-slate-900">Exam Timetable</h2>
          </div>
          <div className="p-5">
            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
                  <tr>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Subject</th>
                    <th className="px-4 py-3.5">Start</th>
                    <th className="px-4 py-3.5">Duration</th>
                    <th className="px-4 py-3.5">Venue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {EXAM_TIMETABLE_DATA.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-slate-900">{row.date}</td>
                      <td className="px-4 py-3.5">{row.subject}</td>
                      <td className="px-4 py-3.5 font-semibold">{row.start}</td>
                      <td className="px-4 py-3.5">{row.duration}</td>
                      <td className="px-4 py-3.5">{row.venue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const filteredClasses = liveClasses.filter((c) => {
    if (upcomingFilter === 'today') return c.date === todayStr;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/50">
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              {subtab === 'upcoming' ? 'Upcoming Classes' : 'Scheduled Classes'}
            </h2>
            <p className="text-xs text-slate-500">Only classes scheduled by your enrolled teachers are shown here.</p>
          </div>
          <select
            value={upcomingFilter}
            onChange={(e) => setUpcomingFilter(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
          >
            <option value="all">All scheduled</option>
            <option value="today">Today only</option>
          </select>
        </div>

        <div className="p-5">
          <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
                <tr>
                  <th className="px-4 py-3.5">Date &amp; Time</th>
                  <th className="px-4 py-3.5">Subject / Grade</th>
                  <th className="px-4 py-3.5">Teacher</th>
                  <th className="px-4 py-3.5">Topic</th>
                  <th className="px-4 py-3.5">Mode / Location</th>
                  <th className="px-4 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading timetable...</td></tr>
                ) : filteredClasses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No classes scheduled yet.
                      <Link to="/student/learning/subjects" className="text-violet-700 font-semibold ml-1.5 hover:underline">
                        Select Subjects →
                      </Link>
                    </td>
                  </tr>
                ) : filteredClasses.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{c.date}</div>
                      <div className="text-slate-500 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {c.startTime || c.time}{c.endTime ? ` – ${c.endTime}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{c.subjectName}</div>
                      {c.grade && <div className="text-violet-700 font-semibold">{c.grade}</div>}
                    </td>
                    <td className="px-4 py-3.5 font-medium">{c.teacherName}</td>
                    <td className="px-4 py-3.5 text-slate-600">{c.topic || '—'}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1 font-semibold ${c.classType === 'Online' ? 'text-blue-700' : 'text-emerald-700'}`}>
                        {c.classType === 'Online' ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                        {c.classType}
                      </span>
                      {c.location && <div className="text-slate-500">{c.location}</div>}
                      {c.classType === 'Online' && (
                        <Link to="/student/online/live" className="text-blue-600 font-semibold hover:underline block mt-0.5">
                          Live Zoom →
                        </Link>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right capitalize font-semibold text-emerald-700">{c.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-center text-xs text-slate-500 italic flex items-center justify-center gap-1.5 pt-3">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>(read-only; managed by your teacher)</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Legacy helper kept unused to avoid breaking imports if any
function _UnusedStudentTimetableBackup({ subtab }) {
  const [weekIdx, setWeekIdx] = useState(1);
  const [upcomingFilter, setUpcomingFilter] = useState('next3');
  const [zoomModal, setZoomModal] = useState(null);
  const [directionsModal, setDirectionsModal] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  if (subtab === 'upcoming') {
    const filteredClasses = UPCOMING_CLASSES_DATA.filter((c) => {
      if (upcomingFilter === 'today') return c.dayGroup === 'today';
      return true; // 'next3' or 'all'
    });

    return (
      <div className="space-y-4">
        {/* Outer Card matching wireframe */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header & Controls bar */}
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Upcoming Classes
              </h2>
            </div>

            {/* Filter dropdown matching wireframe: [Next 3 days ▾] */}
            <div className="flex items-center gap-2">
              <select
                value={upcomingFilter}
                onChange={(e) => setUpcomingFilter(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-500/20 shadow-xs cursor-pointer"
              >
                <option value="next3">Next 3 days</option>
                <option value="today">Today only</option>
                <option value="all">All upcoming</option>
              </select>
            </div>
          </div>

          {/* Table matching wireframe */}
          <div className="p-5">
            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
                  <tr>
                    <th className="px-4 py-3.5">When</th>
                    <th className="px-4 py-3.5">Subject</th>
                    <th className="px-4 py-3.5">Teacher</th>
                    <th className="px-4 py-3.5">Mode</th>
                    <th className="px-4 py-3.5">Join/Location</th>
                    <th className="px-4 py-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredClasses.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {item.when}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[0.8125rem] font-medium bg-slate-100 text-slate-700">
                          {item.subject}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800" title={item.teacherFull}>
                        {item.teacher}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[0.75rem] font-semibold ${
                          item.mode === 'Online'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {item.mode}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-600">
                        {item.location}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {item.mode === 'Online' ? (
                          <button
                            type="button"
                            onClick={() => setZoomModal(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white shadow-xs transition-colors cursor-pointer"
                          >
                            <span>Join</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDirectionsModal(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 shadow-xs transition-colors cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5 text-slate-500" />
                            <span>Directions</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Zoom Join Modal */}
        {zoomModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 text-xs shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
                    <Video className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{zoomModal.subject} Online Class</h3>
                    <p className="text-[0.75rem] text-slate-500">{zoomModal.when} · {zoomModal.teacherFull}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setZoomModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                  <div className="text-[0.6875rem] text-slate-400 uppercase font-semibold">Lesson Topic</div>
                  <div className="font-semibold text-slate-900 text-xs">{zoomModal.topic}</div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium text-[0.75rem]">Meeting ID:</span>
                    <div className="flex items-center gap-1.5">
                      <code className="bg-white px-2 py-0.5 rounded border border-slate-200 font-mono text-slate-800 font-bold">
                        {zoomModal.meetingId}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(zoomModal.meetingId, 'mid')}
                        className="p-1 rounded text-slate-500 hover:bg-slate-200"
                        title="Copy Meeting ID"
                      >
                        {copiedKey === 'mid' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium text-[0.75rem]">Passcode:</span>
                    <div className="flex items-center gap-1.5">
                      <code className="bg-white px-2 py-0.5 rounded border border-slate-200 font-mono text-slate-800 font-bold">
                        {zoomModal.passcode}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(zoomModal.passcode, 'pwd')}
                        className="p-1 rounded text-slate-500 hover:bg-slate-200"
                        title="Copy Passcode"
                      >
                        {copiedKey === 'pwd' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setZoomModal(null)}
                  className="px-3.5 py-2 border border-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Close
                </button>
                <a
                  href={zoomModal.zoomLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-xs transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Zoom</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Directions Modal */}
        {directionsModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 text-xs shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{directionsModal.subject} Physical Class</h3>
                    <p className="text-[0.75rem] text-slate-500">{directionsModal.when} · {directionsModal.teacherFull}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDirectionsModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                  <div className="text-[0.75rem] text-slate-500 font-semibold uppercase">Room &amp; Venue</div>
                  <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-emerald-600" />
                    <span>{directionsModal.location}</span>
                  </div>
                  <p className="text-slate-700 text-xs leading-relaxed">
                    {directionsModal.roomDetails}
                  </p>
                </div>

                <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 text-emerald-900 text-xs space-y-1">
                  <div className="font-bold">Topic: {directionsModal.topic}</div>
                  <div className="text-[0.75rem] text-emerald-700">Please arrive 5 minutes before scheduled start time.</div>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDirectionsModal(null)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 text-xs cursor-pointer"
                >
                  Got It
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (subtab === 'exams') {
    return (
      <div className="space-y-4">
        {/* Outer Card: ┌─ Exam Timetable ──────────────────────────────────┐ */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Exam Timetable
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Term End Examinations 2026
            </span>
          </div>

          {/* Table matching wireframe */}
          <div className="p-5">
            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
                  <tr>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Subject</th>
                    <th className="px-4 py-3.5">Start</th>
                    <th className="px-4 py-3.5">Duration</th>
                    <th className="px-4 py-3.5">Venue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {EXAM_TIMETABLE_DATA.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {row.date}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[0.8125rem] font-medium bg-slate-100 text-slate-700">
                          {row.subject}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800">
                        {row.start}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {row.duration}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[0.75rem] font-semibold bg-violet-50 text-violet-700 border border-violet-100">
                          {row.venue}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Weekly Timetable matching wireframe:
  // ┌─ Timetable › Weekly ──────────────────────────────────────────────┐
  // │ Week: ◀ Nov 24 – 30 ▶                               [Print]        │
  // │ ┌───────┬──────┬──────┬──────┬──────┬──────┬──────┐               │
  // │ │ Time  │ Mon  │ Tue  │ Wed  │ Thu  │ Fri  │ Sat  │               │
  // │ ├───────┼──────┼──────┼──────┼──────┼──────┼──────┤               │
  // │ │ 8-9   │Maths │Sci   │Maths │Eng   │Sci   │ —    │               │
  // │ │ 10-11 │Eng   │Maths │Sci   │Maths │ICT   │ —    │               │
  // │ │ 13-14 │Sci   │ —    │Eng   │ —    │Maths │ —    │               │
  // │ └───────┴──────┴──────┴──────┴──────┴──────┴──────┘               │
  // │ (read-only; edited by admin/teacher)                               │
  // └───────────────────────────────────────────────────────────────────┘
  return (
    <div className="space-y-4">
      {/* Outer Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header & Controls bar */}
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Timetable › Weekly
            </h2>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Week navigation: Week: ◀ Nov 24 – 30 ▶ */}
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-xs">
              <span className="text-xs font-semibold text-slate-600">Week:</span>
              <button
                type="button"
                disabled={weekIdx === 0}
                onClick={() => setWeekIdx((p) => Math.max(0, p - 1))}
                className="p-1 rounded hover:bg-slate-100 text-slate-600 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer transition-colors"
                title="Previous Week"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-bold text-slate-800 min-w-[5.9375rem] text-center">
                {WEEKS_LIST[weekIdx]}
              </span>
              <button
                type="button"
                disabled={weekIdx === WEEKS_LIST.length - 1}
                onClick={() => setWeekIdx((p) => Math.min(WEEKS_LIST.length - 1, p + 1))}
                className="p-1 rounded hover:bg-slate-100 text-slate-600 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer transition-colors"
                title="Next Week"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Print action button: [Print] */}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Timetable Table */}
        <div className="p-5 space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
            <table className="w-full text-center text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
                <tr>
                  <th className="px-4 py-3.5 text-left border-r border-slate-200/80 bg-slate-100/60 w-24">Time</th>
                  <th className="px-4 py-3.5 border-r border-slate-200/60">Mon</th>
                  <th className="px-4 py-3.5 border-r border-slate-200/60">Tue</th>
                  <th className="px-4 py-3.5 border-r border-slate-200/60">Wed</th>
                  <th className="px-4 py-3.5 border-r border-slate-200/60">Thu</th>
                  <th className="px-4 py-3.5 border-r border-slate-200/60">Fri</th>
                  <th className="px-4 py-3.5">Sat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {WEEKLY_SCHEDULE_DATA.map((row) => (
                  <tr key={row.time} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 text-left font-bold text-slate-900 border-r border-slate-200/80 bg-slate-50/50">
                      {row.time}
                    </td>
                    <td className="px-3 py-3 border-r border-slate-100">
                      {renderSubjectBadge(row.mon)}
                    </td>
                    <td className="px-3 py-3 border-r border-slate-100">
                      {renderSubjectBadge(row.tue)}
                    </td>
                    <td className="px-3 py-3 border-r border-slate-100">
                      {renderSubjectBadge(row.wed)}
                    </td>
                    <td className="px-3 py-3 border-r border-slate-100">
                      {renderSubjectBadge(row.thu)}
                    </td>
                    <td className="px-3 py-3 border-r border-slate-100">
                      {renderSubjectBadge(row.fri)}
                    </td>
                    <td className="px-3 py-3">
                      {renderSubjectBadge(row.sat)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Wireframe footer note: (read-only; edited by admin/teacher) */}
          <div className="text-center text-xs text-slate-500 italic flex items-center justify-center gap-1.5 pt-1">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>(read-only; edited by admin/teacher)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
