import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  RefreshCw,
  CheckCircle2,
  Clock,
  Video,
  MapPin,
  CheckSquare,
  Square,
  Users,
  BookOpen,
  Calendar,
  ListTodo,
  TrendingUp,
  ArrowUpRight,
  Plus,
  AlertCircle,
  FileCheck,
} from 'lucide-react';
import {
  TEACHER_CLASSES,
  TODAY_CLASSES,
  INITIAL_TASKS,
  RECENT_ACTIVITIES,
} from '../teacherData';

export default function TeacherDashboardPage() {
  const { subtab = 'overview' } = useParams();
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [taskFilter, setTaskFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [activityModule, setActivityModule] = useState('All');
  const [statsClass, setStatsClass] = useState('All');
  const [period, setPeriod] = useState('Today');

  const toggleTask = (id) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const markAllDone = () => {
    setTasks((prev) => prev.map((t) => ({ ...t, done: true })));
  };

  // 1.2 Today's Classes
  if (subtab === 'today') {
    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Today&apos;s Classes</h1>
            <p className="text-xs text-slate-500">Date: 2026-11-28 • Assigned teaching sections only</p>
          </div>
          <Link
            to="/teacher/timetable/my-timetable"
            className="px-3.5 py-1.5 bg-white border border-[#EDE5F5] hover:bg-[#FAF8FD] text-slate-700 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs"
          >
            <Calendar className="w-3.5 h-3.5 text-violet-700" /> Week view
          </Link>
        </div>

        <div className="card-premium overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8FD] text-slate-600 border-b border-[#EDE5F5] font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-4">Time</th>
                  <th className="p-4">Class</th>
                  <th className="p-4">Subject</th>
                  <th className="p-4">Mode</th>
                  <th className="p-4">Room / Link</th>
                  <th className="p-4">Attendance</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE5F5] text-slate-700">
                {TODAY_CLASSES.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400">
                      <Calendar className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="font-semibold text-slate-600">No classes scheduled for today</p>
                      <p className="text-xs text-slate-400">Sessions will appear here once allocated to your timetable</p>
                    </td>
                  </tr>
                ) : (
                  TODAY_CLASSES.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF8FE] transition-colors">
                      <td className="p-4 font-mono font-bold text-slate-900">{c.time}</td>
                      <td className="p-4 font-bold text-violet-900">{c.className}</td>
                      <td className="p-4 text-slate-700">{c.subject}</td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            c.mode === 'Online'
                              ? 'bg-violet-50 text-violet-700 border border-violet-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {c.mode}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          {c.mode === 'Online' ? (
                            <Video className="w-3.5 h-3.5 text-violet-600" />
                          ) : (
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          <span>{c.location}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        {c.attendance === 'Marked' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[11px]">
                            Marked
                          </span>
                        ) : c.attendance === 'Pending' ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[11px]">
                            Pending
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">— Upcoming</span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        {c.attendance === 'Pending' && (
                          <Link
                            to="/teacher/attendance/mark"
                            className="px-3 py-1 bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                          >
                            Mark Now
                          </Link>
                        )}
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

  // 1.3 Pending Tasks
  if (subtab === 'tasks') {
    const filtered = tasks.filter((t) => {
      if (taskFilter === 'Open' && t.done) return false;
      if (taskFilter === 'Done' && !t.done) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      return true;
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Pending Tasks</h1>
            <p className="text-xs text-slate-500">
              {tasks.filter((t) => !t.done).length} remaining tasks across your classes
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={taskFilter}
              onChange={(e) => setTaskFilter(e.target.value)}
              className="bg-white border border-[#EDE5F5] rounded-xl px-3 py-1.5 text-xs text-slate-700 font-medium"
            >
              <option value="All">Status: All</option>
              <option value="Open">Status: Open</option>
              <option value="Done">Status: Completed</option>
            </select>
            <button
              type="button"
              onClick={markAllDone}
              className="px-3 py-1.5 bg-[#FAF8FD] hover:bg-violet-50 text-violet-700 border border-violet-200 rounded-xl text-xs font-semibold inline-flex items-center gap-1 shadow-2xs"
            >
              <CheckSquare className="w-3.5 h-3.5" /> Mark all done
            </button>
          </div>
        </div>

        <div className="card-premium divide-y divide-[#EDE5F5]">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-400" />
              <p className="font-bold text-slate-700 text-sm">No tasks in this view</p>
              <p className="text-xs text-slate-400 mt-0.5">All tasks are completed or none match the selected filter</p>
            </div>
          ) : (
            filtered.map((t) => (
              <div
                key={t.id}
                onClick={() => toggleTask(t.id)}
                className="p-4 flex items-center justify-between hover:bg-[#FAF8FE] transition-colors cursor-pointer text-xs"
              >
                <div className="flex items-center gap-3">
                  {t.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className={t.done ? 'line-through text-slate-400 font-medium' : 'text-slate-900 font-semibold'}>
                    {t.title}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    t.priority === 'High'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}>
                    {t.priority}
                  </span>
                  <span className="text-slate-400">{t.due}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // 1.4 Student Statistics
  if (subtab === 'statistics') {
    const classesToShow = TEACHER_CLASSES.filter(
      (c) => statsClass === 'All' || c.name === statsClass
    );
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Student Statistics</h1>
            <p className="text-xs text-slate-500">Class performance and grade distributions</p>
          </div>
          <select
            value={statsClass}
            onChange={(e) => setStatsClass(e.target.value)}
            className="bg-white border border-[#EDE5F5] rounded-xl px-3 py-1.5 text-xs text-slate-700 font-medium"
          >
            <option value="All">All my classes</option>
            {TEACHER_CLASSES.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card-premium p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Enrollment per Class</h2>
            <div className="space-y-3">
              {classesToShow.map((c) => (
                <div key={c.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-800">{c.name} ({c.subject})</span>
                    <span className="text-slate-500 font-medium">{c.students} students</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full progress-dual-violet rounded-full"
                      style={{ width: `${Math.min(100, (c.students / 35) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card-premium p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Average Performance per Class</h2>
            <div className="space-y-3">
              {classesToShow.map((c) => (
                <div key={c.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-800">{c.name} ({c.subject})</span>
                    <span className="text-violet-700 font-extrabold">{c.avgPerf}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${c.avgPerf}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card-premium p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Performance Grade Distribution</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
            {[
              { grade: 'A', count: 12, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
              { grade: 'B', count: 34, color: 'bg-violet-50 text-violet-700 border-violet-200' },
              { grade: 'C', count: 28, color: 'bg-sky-50 text-sky-700 border-sky-200' },
              { grade: 'D', count: 14, color: 'bg-amber-50 text-amber-700 border-amber-200' },
              { grade: 'F', count: 6, color: 'bg-rose-50 text-rose-700 border-rose-200' },
            ].map((g) => (
              <div key={g.grade} className={`p-3.5 rounded-xl border ${g.color}`}>
                <div className="text-xs font-bold uppercase tracking-wider">Grade {g.grade}</div>
                <div className="text-2xl font-black mt-0.5">{g.count}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 1.1 My Overview (default)
  const pendingCount = tasks.filter((t) => !t.done).length;

  return (
    <div className="space-y-6">
      {/* Royal Mesh Hero Banner: Teacher Command Center */}
      <div className="hero-banner-royal p-6 sm:p-7">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-semibold">
              <span>Faculty Portal · Mathematics Department</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Good morning, Mr. Perera
            </h1>
            <p className="text-xs sm:text-sm text-purple-100/90 font-medium max-w-xl">
              You have <strong className="text-white">4 scheduled classes today</strong>, and <strong className="text-white underline decoration-amber-400">{pendingCount} pending grading tasks</strong> across 6 sections.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/teacher/assignments/create"
              className="px-4 py-2 bg-white text-[#241044] hover:bg-purple-50 rounded-xl text-xs font-bold shadow-md shadow-purple-950/20 transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-violet-700" />
              <span>New Assignment</span>
            </Link>
            <Link
              to="/teacher/attendance/mark"
              className="px-4 py-2 bg-white/15 hover:bg-white/20 backdrop-blur-md border border-white/25 rounded-xl text-xs font-bold text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>Mark Attendance</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Elevated Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: My Classes */}
        <Link
          to="/teacher/workspace/classes"
          className="card-premium card-premium-interactive p-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Assigned Classes
            </span>
            <div className="w-9 h-9 rounded-xl chip-icon-violet flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 tracking-tight">06</div>
            <div className="text-[11px] font-semibold text-violet-700 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Grades 10 &amp; 11 Sections</span>
            </div>
          </div>
        </Link>

        {/* Card 2: My Students */}
        <Link
          to="/teacher/students/my-students"
          className="card-premium card-premium-interactive p-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Enrolled Students
            </span>
            <div className="w-9 h-9 rounded-xl chip-icon-emerald flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 tracking-tight">148</div>
            <div className="text-[11px] font-semibold text-emerald-600 mt-1 flex items-center gap-1">
              <span>96.2% Active Rate</span>
            </div>
          </div>
        </Link>

        {/* Card 3: Pending Tasks */}
        <Link
          to="/teacher/dashboard/tasks"
          className="card-premium card-premium-interactive p-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Action Queue
            </span>
            <div className="w-9 h-9 rounded-xl chip-icon-amber flex items-center justify-center">
              <ListTodo className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 tracking-tight">
              {String(pendingCount).padStart(2, '0')}
            </div>
            <div className="text-[11px] font-semibold text-amber-600 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Grading &amp; review items</span>
            </div>
          </div>
        </Link>

        {/* Card 4: Today's Classes */}
        <Link
          to="/teacher/dashboard/today"
          className="card-premium card-premium-interactive p-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Today&apos;s Lectures
            </span>
            <div className="w-9 h-9 rounded-xl chip-icon-violet flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 tracking-tight">04</div>
            <div className="text-[11px] font-semibold text-slate-500 mt-1">
              2 Physical · 2 Zoom Live
            </div>
          </div>
        </Link>
      </div>

      {/* Asymmetric 8-col Teaching Hub + 4-col Action Sidebar Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Today's Schedule & Class Statistics */}
        <div className="lg:col-span-8 space-y-6">
          {/* Today's Teaching Schedule */}
          <div className="card-premium overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDE5F5] bg-[#FAF8FD] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">Today&apos;s Teaching Schedule</h2>
              </div>
              <Link to="/teacher/dashboard/today" className="text-xs text-[#6D28D9] font-bold hover:underline inline-flex items-center gap-1">
                <span>All Sections</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-[#EDE5F5] text-xs">
              {TODAY_CLASSES.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <Calendar className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="font-semibold text-slate-600">No classes scheduled for today</p>
                  <p className="text-[11px] text-slate-400">Upcoming sessions will appear here automatically</p>
                </div>
              ) : (
                TODAY_CLASSES.map((c) => (
                  <div key={c.id} className="p-4 flex items-center justify-between hover:bg-[#FAF8FE] transition-colors">
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 py-1.5 rounded-xl bg-violet-50 border border-violet-100 text-violet-700 flex flex-col items-center justify-center font-bold text-[11px] shrink-0 font-mono">
                        {c.time}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">
                          {c.subject} · <span className="text-violet-700">{c.className}</span>
                        </div>
                        <div className="text-slate-500 text-xs mt-0.5 flex items-center gap-2">
                          <span>{c.location}</span>
                          <span>•</span>
                          <span className={c.mode === 'Online' ? 'text-violet-600 font-semibold' : 'text-slate-600'}>
                            {c.mode}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {c.attendance === 'Pending' ? (
                        <Link
                          to="/teacher/attendance/mark"
                          className="px-3 py-1.5 bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-lg font-semibold shadow-xs text-xs transition-colors"
                        >
                          Mark Attendance
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg font-bold text-[11px]">
                          Marked
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Student Academic Snapshot */}
          <div className="card-premium overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDE5F5] bg-[#FAF8FD] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">Class Academic Health</h2>
              </div>
              <Link to="/teacher/dashboard/statistics" className="text-xs text-[#6D28D9] font-bold hover:underline inline-flex items-center gap-1">
                <span>View Full Analytics</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {TEACHER_CLASSES.length === 0 ? (
                  <div className="col-span-full py-8 text-center text-slate-400">
                    <GraduationCap className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="font-semibold text-slate-600 text-xs">No assigned classes yet</p>
                    <p className="text-[11px] text-slate-400">Class performance indicators will show once classes are assigned</p>
                  </div>
                ) : (
                  TEACHER_CLASSES.slice(0, 4).map((c) => (
                    <div key={c.id} className="p-3.5 rounded-xl border border-[#EDE5F5] bg-white space-y-2 hover:border-violet-200 transition-colors">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-900">{c.name} ({c.subject})</span>
                        <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                          {c.avgPerf}% Avg
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${c.avgPerf}%` }} />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>{c.students} Students</span>
                        <span>Target: 80%+</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Action Tasks & Activity */}
        <div className="lg:col-span-4 space-y-6">
          {/* Quick Action Checklist */}
          <div className="card-premium overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDE5F5] bg-[#FAF8FD] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">Daily Action Queue</h2>
              </div>
              <Link to="/teacher/dashboard/tasks" className="text-xs text-[#6D28D9] font-bold hover:underline">
                Manage
              </Link>
            </div>

            <div className="divide-y divide-[#EDE5F5]">
              {tasks.length === 0 ? (
                <div className="p-6 text-center text-slate-400">
                  <CheckCircle2 className="w-7 h-7 mx-auto mb-1.5 text-emerald-400" />
                  <p className="font-semibold text-slate-600 text-xs">No pending tasks</p>
                  <p className="text-[11px] text-slate-400">You are all caught up!</p>
                </div>
              ) : (
                tasks.slice(0, 5).map((t) => (
                  <div
                    key={t.id}
                    onClick={() => toggleTask(t.id)}
                    className="p-3.5 flex items-start gap-3 hover:bg-[#FAF8FE] transition-colors cursor-pointer text-xs"
                  >
                    <div className="mt-0.5">
                      {t.done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className={t.done ? 'line-through text-slate-400 font-medium' : 'text-slate-900 font-semibold'}>
                        {t.title}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Due: {t.due}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Teaching Activities */}
          <div className="card-premium overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDE5F5] bg-[#FAF8FD] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">Recent Activity Stream</h2>
              </div>
              <Link to="/teacher/dashboard/activities" className="text-xs text-[#6D28D9] font-bold hover:underline">
                All
              </Link>
            </div>

            <div className="divide-y divide-[#EDE5F5]">
              {RECENT_ACTIVITIES.length === 0 ? (
                <div className="p-6 text-center text-slate-400">
                  <Clock className="w-7 h-7 mx-auto mb-1.5 text-slate-300" />
                  <p className="font-semibold text-slate-600 text-xs">No recent activity</p>
                  <p className="text-[11px] text-slate-400">Actions taken will appear here in real time</p>
                </div>
              ) : (
                RECENT_ACTIVITIES.slice(0, 4).map((a) => (
                  <div key={a.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-[#FAF8FE] transition-colors">
                    <div className="flex items-center gap-2.5 truncate pr-2">
                      <span className="text-base shrink-0">{a.icon}</span>
                      <span className="font-semibold text-slate-800 truncate">{a.what}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 font-medium">{a.when}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
