import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  BookOpen,
  FileText,
  Clock,
  ClipboardCheck,
  Video,
  MapPin,
  CreditCard,
  TrendingUp,
  ArrowUpRight,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import API_CONFIG from '../../config/api';
import { useStudent } from '../../context/StudentContext';

export default function StudentDashboardPage() {
  const { subtab = 'overview' } = useParams();
  const { courses, assignments, studentUser } = useStudent();
  const [period, setPeriod] = useState('This week');
  const [paidCards, setPaidCards] = useState([]);

  useEffect(() => {
    let studentCode = '';
    try {
      const stored = JSON.parse(localStorage.getItem('studentUser') || localStorage.getItem('user') || '{}');
      studentCode = stored?.studentId || '';
    } catch {
      // ignore
    }
    const url = studentCode
      ? `${API_CONFIG.API_URL}/students/finance/payments?studentIdNumber=${encodeURIComponent(studentCode)}`
      : `${API_CONFIG.API_URL}/students/finance/payments`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && Array.isArray(d.data)) setPaidCards(d.data.slice(0, 3));
      })
      .catch(() => {});
  }, []);

  // 1.2 My Progress
  if (subtab === 'progress') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">My Progress</h1>
            <p className="text-xs text-slate-500">Course completion &amp; milestones across your enrolled subjects</p>
          </div>
          <div className="flex gap-2 text-xs">
            <select className="bg-white border border-[#EDE5F5] rounded-xl px-3 py-1.5 font-medium"><option>All courses</option></select>
            <select className="bg-white border border-[#EDE5F5] rounded-xl px-3 py-1.5 font-medium"><option>This term</option></select>
          </div>
        </div>

        <div className="card-premium overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8FD] text-slate-600 border-b border-[#EDE5F5] font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-4">Course</th>
                  <th className="p-4">Modules Done</th>
                  <th className="p-4">Lessons Done</th>
                  <th className="p-4">Avg Score</th>
                  <th className="p-4">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE5F5]">
                {courses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-10 text-center text-slate-400">
                      <p className="font-semibold text-slate-600">No courses enrolled yet</p>
                      <p className="text-xs text-slate-400">Enroll in courses to track your progress</p>
                    </td>
                  </tr>
                ) : (
                  courses.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF8FE] transition-colors">
                      <td className="p-4 font-bold text-slate-900">{c.title}</td>
                      <td className="p-4 text-slate-600">0/0</td>
                      <td className="p-4 text-slate-600">0/0</td>
                      <td className="p-4 font-bold text-violet-700">-</td>
                      <td className="p-4 w-48">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full progress-dual-violet rounded-full" style={{ width: `${c.progress}%` }} />
                          </div>
                          <span className="font-bold text-slate-800">{c.progress}%</span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 1.3 Upcoming Classes
  if (subtab === 'upcoming') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">Upcoming Classes</h1>
          <select className="bg-white border border-[#EDE5F5] rounded-xl px-3 py-1.5 text-xs font-medium"><option>Next 7 days</option></select>
        </div>
        <div className="card-premium overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8FD] text-slate-600 border-b border-[#EDE5F5] font-bold uppercase tracking-wider">
                <tr><th className="p-4">When</th><th className="p-4">Subject</th><th className="p-4">Teacher</th><th className="p-4">Mode</th><th className="p-4 text-right">Join / Location</th></tr>
              </thead>
              <tbody className="divide-y divide-[#EDE5F5]">
                {STUDENT_UPCOMING_CLASSES.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAF8FE] transition-colors">
                    <td className="p-4 font-bold text-slate-900">{c.when}</td>
                    <td className="p-4 font-semibold text-violet-900">{c.subject}</td>
                    <td className="p-4 text-slate-600">{c.teacher}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        c.mode === 'Online'
                          ? 'bg-violet-50 text-violet-700 border border-violet-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {c.mode}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {c.mode === 'Online' ? (
                        <Link to="/student/timetable/upcoming" className="px-3 py-1.5 bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-lg font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors">
                          <Video className="w-3.5 h-3.5" /> Join {c.location}
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-violet-600" /> {c.location}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 1.4 Pending Assignments
  if (subtab === 'assignments') {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Pending Assignments</h1>
        <div className="card-premium overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8FD] text-slate-600 border-b border-[#EDE5F5] font-bold uppercase tracking-wider">
                <tr><th className="p-4">Title</th><th className="p-4">Subject</th><th className="p-4">Due</th><th className="p-4">Status</th><th className="p-4 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-[#EDE5F5]">
                {STUDENT_ASSIGNMENTS.map((a) => (
                  <tr key={a.id} className="hover:bg-[#FAF8FE] transition-colors">
                    <td className="p-4 font-bold text-slate-900">{a.title}</td>
                    <td className="p-4 text-slate-700 font-medium">{a.subject}</td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1.5 text-slate-700 font-semibold">
                        <span>{a.urgency === 'red' ? '' : a.urgency === 'yellow' ? '' : ''}</span>
                        <span>{a.due}</span>
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700">
                        {a.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <Link to="/student/assignments/pending" className="px-3.5 py-1.5 bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-lg font-semibold inline-flex items-center gap-1 shadow-xs transition-colors">
                        {a.status === 'Draft saved' ? 'Continue' : 'Submit now'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 1.1 Learning Overview (Default Luxury SaaS Dashboard)
  return (
    <div className="space-y-6">
      {/* Royal Mesh Hero Banner: Seamless bridge from Dark Sidebar to Canvas */}
      <div className="hero-banner-royal p-6 sm:p-7">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-semibold">
              <span>Academic Year 2026 · Term 1 Active</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
<<<<<<< HEAD
              Welcome back, {studentUser?.name?.split(' ')[0] || 'Student'} 👋
=======
              Welcome back, Nimal
>>>>>>> b201ceef4661b987c278dc9be4bae45d6e242a76
            </h1>
            <p className="text-xs sm:text-sm text-purple-100/90 font-medium max-w-xl">
              {studentUser?.grade || 'Grade'} · {studentUser?.batch || 'Batch'} · You have <strong className="text-white underline decoration-emerald-400">{assignments.filter(a => !a.submission).length} assignments due</strong>.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="bg-white/15 hover:bg-white/20 backdrop-blur-md border border-white/25 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-white/40 cursor-pointer transition-colors"
            >
              <option className="text-slate-800" value="This week">This week</option>
              <option className="text-slate-800" value="This month">This month</option>
              <option className="text-slate-800" value="This term">This term</option>
            </select>
            <Link
              to="/student/timetable/weekly"
              className="px-4 py-2 bg-white text-[#241044] hover:bg-purple-50 rounded-xl text-xs font-bold shadow-md shadow-purple-950/20 transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-violet-700" />
              <span>Timetable</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Elevated Stat / KPI Cards with Dual-Tone Glow Chips */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Courses */}
        <Link
          to="/student/learning/courses"
          className="card-premium card-premium-interactive p-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Enrolled Courses
            </span>
            <div className="w-9 h-9 rounded-xl chip-icon-violet flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 tracking-tight">{String(courses.length).padStart(2, '0')}</div>
            <div className="text-[11px] font-semibold text-violet-700 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Active Curriculum Subjects</span>
            </div>
          </div>
        </Link>

        {/* Card 2: Pending Work */}
        <Link
          to="/student/assignments/pending"
          className="card-premium card-premium-interactive p-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pending Work
            </span>
            <div className="w-9 h-9 rounded-xl chip-icon-rose flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 tracking-tight">{String(assignments.filter(a => !a.submission).length).padStart(2, '0')}</div>
            <div className="text-[11px] font-semibold text-rose-600 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Pending submissions</span>
            </div>
          </div>
        </Link>

        {/* Card 3: Upcoming Classes */}
        <Link
          to="/student/timetable/upcoming"
          className="card-premium card-premium-interactive p-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Upcoming Classes
            </span>
            <div className="w-9 h-9 rounded-xl chip-icon-amber flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 tracking-tight">04</div>
            <div className="text-[11px] font-semibold text-amber-600 mt-1 flex items-center gap-1">
              <span>Next: Maths · Today 10:00</span>
            </div>
          </div>
        </Link>

        {/* Card 4: Attendance */}
        <Link
          to="/student/attendance/overview"
          className="card-premium card-premium-interactive p-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Attendance
            </span>
            <div className="w-9 h-9 rounded-xl chip-icon-emerald flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline justify-between">
              <div className="text-3xl font-black text-slate-900 tracking-tight">92%</div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Excellent
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: '92%' }} />
            </div>
          </div>
        </Link>
      </div>

      {/* Asymmetric 8-col Main + 4-col Action Sidebar Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Course Progress & Upcoming Classes */}
        <div className="lg:col-span-8 space-y-6">
          {/* Subject Progress Section */}
          <div className="card-premium overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDE5F5] bg-[#FAF8FD] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">Subject Progress</h2>
              </div>
              <Link to="/student/dashboard/progress" className="text-xs text-[#6D28D9] font-bold hover:underline inline-flex items-center gap-1">
                <span>View Full Curriculum</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-5 space-y-4">
              {courses.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <p className="font-semibold text-slate-600">No courses enrolled yet</p>
                  <p className="text-xs text-slate-400">Enroll in courses to track your progress</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {courses.map((c) => (
                    <div key={c.id} className="p-3.5 rounded-xl border border-[#EDE5F5] bg-white hover:border-violet-200 transition-colors space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-900">{c.title}</span>
                        <span className="font-extrabold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-md border border-violet-100">
                          {c.progress}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full progress-dual-violet rounded-full transition-all duration-500" style={{ width: `${c.progress}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Today & Upcoming Classes */}
          <div className="card-premium overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDE5F5] bg-[#FAF8FD] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">Upcoming Classes Schedule</h2>
              </div>
              <Link to="/student/timetable/upcoming" className="text-xs text-[#6D28D9] font-bold hover:underline inline-flex items-center gap-1">
                <span>Full Timetable</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-[#EDE5F5] text-xs">
              <div className="p-4 text-center text-slate-400">
                <p className="font-semibold text-slate-600">No upcoming classes scheduled</p>
                <p className="text-xs text-slate-400">Check your timetable for class schedules</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Deadline Radar & Monthly Class Cards */}
        <div className="lg:col-span-4 space-y-6">
          {/* Deadline Radar */}
          <div className="card-premium overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDE5F5] bg-[#FAF8FD] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">Deadline Radar</h2>
              </div>
              <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                Action Required
              </span>
            </div>

            <div className="divide-y divide-[#EDE5F5] text-xs">
<<<<<<< HEAD
              {assignments.length === 0 ? (
                <div className="p-4 text-center text-slate-400">
                  <p className="font-semibold text-slate-600">No pending assignments</p>
                  <p className="text-xs text-slate-400">All caught up!</p>
=======
              {STUDENT_ASSIGNMENTS.map((a) => (
                <div key={a.id} className="p-4 space-y-2 hover:bg-[#FAF8FE] transition-colors">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-slate-900 leading-snug">{a.title}</span>
                    <span className="text-[10px] font-semibold text-slate-500 shrink-0 ml-2">{a.subject}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                      <span>{a.urgency === 'red' ? '' : a.urgency === 'yellow' ? '' : ''}</span>
                      <span>Due: {a.due}</span>
                    </span>
                    <Link
                      to="/student/assignments/pending"
                      className="px-2.5 py-1 text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg font-bold text-[11px] transition-colors"
                    >
                      Submit
                    </Link>
                  </div>
>>>>>>> b201ceef4661b987c278dc9be4bae45d6e242a76
                </div>
              ) : (
                assignments.slice(0, 5).map((a) => {
                  const dueDate = new Date(a.dueDate);
                  const now = new Date();
                  const daysLeft = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
                  const urgency = daysLeft <= 1 ? 'red' : daysLeft <= 3 ? 'yellow' : 'green';
                  const status = a.submission ? a.submission.status : 'Not started';

                  return (
                    <div key={a.id} className="p-4 space-y-2 hover:bg-[#FAF8FE] transition-colors">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-slate-900 leading-snug">{a.title}</span>
                        <span className="text-[10px] font-semibold text-slate-500 shrink-0 ml-2">{a.courseTitle}</span>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                          <span>{urgency === 'red' ? '🔴' : urgency === 'yellow' ? '🟡' : '🟢'}</span>
                          <span>Due: {dueDate.toLocaleDateString()}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700">
                          {status}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Monthly Class Card & Fee Badge */}
          <div className="card-premium p-5 space-y-3.5 bg-gradient-to-br from-[#241044] via-[#352052] to-[#4C1D95] text-white">
            <div className="flex items-center justify-between">
              <span className="font-extrabold uppercase text-[10px] tracking-widest text-[#C4B5FD]">STUDENT CLASS PASS</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 font-bold text-[10px]">
                ACTIVE PASS
              </span>
            </div>
            <div>
              <div className="text-xs text-purple-200">Enrolled Student</div>
              <div className="text-base font-black tracking-tight text-white mt-0.5">
                {studentUser?.name || 'Student'} · {studentUser?.grade || 'Grade'}
              </div>
              <div className="text-[11px] text-purple-200/80 font-mono mt-0.5">
                ID: {studentUser?.studentId || 'N/A'} · {studentUser?.batch || 'Batch'}
              </div>
            </div>
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="text-purple-200">Term 2 Fee Status</span>
<<<<<<< HEAD
              <span className="font-bold text-white bg-white/10 px-2 py-0.5 rounded">
                {studentUser?.paymentStatus === 'Paid' ? '🟢 Paid in Full' : '🟡 Pending'}
              </span>
=======
              <span className="font-bold text-white bg-white/10 px-2 py-0.5 rounded">Paid in Full</span>
>>>>>>> b201ceef4661b987c278dc9be4bae45d6e242a76
            </div>
            <Link
              to="/student/payments/fees"
              className="w-full py-2 bg-white text-[#241044] hover:bg-purple-50 font-bold rounded-xl text-xs text-center block transition-colors shadow-sm"
            >
              View Fee Details &amp; Receipts
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
