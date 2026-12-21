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
  GraduationCap,
  Edit,
  Trash2,
  X,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import API_CONFIG from '../../config/api';
import { useTeacherContext } from '../../context/TeacherContext';
import {
  TEACHER_CLASSES,
  TODAY_CLASSES,
  INITIAL_TASKS,
  RECENT_ACTIVITIES,
} from '../teacherData';

export default function TeacherDashboardPage() {
  const { subtab = 'overview' } = useParams();
  const { state: teacherState, createCourse, updateCourse, deleteCourse } = useTeacherContext();
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [taskFilter, setTaskFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [activityModule, setActivityModule] = useState('All');
  const [statsClass, setStatsClass] = useState('All');
  const [period, setPeriod] = useState('Today');

  // Course management state
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [courseForm, setCourseForm] = useState({
    title: '',
    description: '',
    subjectId: '',
    grade: '',
    medium: 'English',
    classType: 'Online',
    thumbnail: '',
    duration: '',
    enrollmentLimit: null,
    price: 0,
    syllabus: '',
    status: 'draft'
  });

  const toggleTask = (id) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const markAllDone = () => {
    setTasks((prev) => prev.map((t) => ({ ...t, done: true })));
  };

  // Course management handlers
  const handleCreateCourse = () => {
    setEditingCourse(null);
    setCourseForm({
      title: '',
      description: '',
      subjectId: '',
      grade: '',
      medium: 'English',
      classType: 'Online',
      thumbnail: '',
      duration: '',
      enrollmentLimit: null,
      price: 0,
      syllabus: '',
      status: 'draft'
    });
    setShowCourseModal(true);
  };

  const handleEditCourse = (course) => {
    setEditingCourse(course);
    setCourseForm({
      title: course.title || '',
      description: course.description || '',
      subjectId: course.subjectId?._id || '',
      grade: course.grade || '',
      medium: course.medium || 'English',
      classType: course.classType || 'Online',
      thumbnail: course.thumbnail || '',
      duration: course.duration || '',
      enrollmentLimit: course.enrollmentLimit || null,
      price: course.price || 0,
      syllabus: course.syllabus || '',
      status: course.status || 'draft'
    });
    setShowCourseModal(true);
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token') || '';
      const endpoint = editingCourse?._id
        ? `${API_CONFIG.API_URL}/teacher/courses/${editingCourse._id}/cover`
        : `${API_CONFIG.API_URL}/teacher/courses/upload-cover`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Cover upload failed');
      const uploadedUrl = data?.data?.thumbnail || '';
      if (uploadedUrl) {
        setCourseForm((prev) => ({ ...prev, thumbnail: uploadedUrl }));
      }
    } catch (err) {
      alert(err.message || 'Failed to upload cover photo');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    const result = editingCourse
      ? await updateCourse(editingCourse._id, courseForm)
      : await createCourse(courseForm);

    if (result.success) {
      setShowCourseModal(false);
      setEditingCourse(null);
    } else {
      alert(result.message || 'Failed to save course');
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (window.confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      const result = await deleteCourse(courseId);
      if (!result.success) {
        alert(result.message || 'Failed to delete course');
      }
    }
  };

  const handleTogglePublish = async (course) => {
    const newStatus = course.status === 'published' ? 'draft' : 'published';
    const result = await updateCourse(course._id, { status: newStatus });
    if (result.success) {
      // Success - context already updated
    } else {
      alert(result.message || 'Failed to update course status');
    }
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
                          className={`px-2.5 py-0.5 rounded-full text-[0.75rem] font-semibold ${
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
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[0.75rem]">
                            Marked
                          </span>
                        ) : c.attendance === 'Pending' ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[0.75rem]">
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
                  <span className={`px-2 py-0.5 rounded text-[0.6875rem] font-bold ${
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

  // 1.5 My Courses (Teacher Course Management)
  if (subtab === 'courses') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">My Academic Workspace</h1>
            <p className="text-xs text-slate-500">Create and manage your courses, lessons, and learning materials</p>
          </div>
          <button
            onClick={handleCreateCourse}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold shadow-md shadow-violet-950/20 transition-all inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Course</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {teacherState.courses.length === 0 ? (
            <div className="col-span-full bg-white p-10 rounded-xl border border-slate-200 text-center">
              <GraduationCap className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <p className="font-semibold text-slate-600 mb-2">No courses created yet</p>
              <p className="text-xs text-slate-400 mb-4">Start by creating your first course to begin teaching online</p>
              <button
                onClick={handleCreateCourse}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Your First Course
              </button>
            </div>
          ) : (
            teacherState.courses.map((course) => (
              <div key={course._id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                {course.thumbnail ? (
                  <img src={course.thumbnail} alt={course.title} className="w-full h-32 object-cover" />
                ) : (
                  <div className="w-full h-32 bg-gradient-to-br from-violet-100 to-indigo-100 flex items-center justify-center">
                    <GraduationCap className="w-12 h-12 text-violet-300" />
                  </div>
                )}
                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{course.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1">{course.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {course.grade && (
                      <span className="px-2 py-0.5 bg-violet-50 text-violet-700 text-xs rounded-full font-medium">
                        {course.grade}
                      </span>
                    )}
                    {course.classType && (
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-xs rounded-full font-medium">
                        {course.classType}
                      </span>
                    )}
                    {course.subjectId && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded-full font-medium">
                        {course.subjectId.name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{course.enrolledStudents?.length || 0} students enrolled</span>
                    <span className={`px-2 py-0.5 rounded-full font-medium ${
                      course.status === 'published' ? 'bg-emerald-50 text-emerald-700' :
                      course.status === 'draft' ? 'bg-amber-50 text-amber-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {course.status}
                    </span>
                  </div>
                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => handleTogglePublish(course)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 ${
                        course.status === 'published'
                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {course.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      onClick={() => handleEditCourse(course)}
                      className="flex-1 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1"
                    >
                      <Edit className="w-3 h-3" /> Edit
                    </button>
                    <button
                      onClick={() => handleDeleteCourse(course._id)}
                      className="flex-1 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Course Modal */}
        {showCourseModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingCourse ? 'Edit Course' : 'Create New Course'}
                </h2>
                <button
                  onClick={() => setShowCourseModal(false)}
                  className="p-1 hover:bg-slate-100 rounded-lg"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              <form onSubmit={handleSaveCourse} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Course Title *</label>
                  <input
                    type="text"
                    required
                    value={courseForm.title}
                    onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    placeholder="e.g., Advanced Mathematics - Grade 10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
                  <textarea
                    required
                    value={courseForm.description}
                    onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    rows={3}
                    placeholder="Describe what students will learn in this course"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
                    <select
                      required
                      value={courseForm.subjectId}
                      onChange={(e) => setCourseForm({ ...courseForm, subjectId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option value="">Select a subject</option>
                      {teacherState.subjects.map((subject) => (
                        <option key={subject._id} value={subject._id}>{subject.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Grade</label>
                    <input
                      type="text"
                      value={courseForm.grade}
                      onChange={(e) => setCourseForm({ ...courseForm, grade: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      placeholder="e.g., Grade 10, A/L"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Medium</label>
                    <select
                      value={courseForm.medium}
                      onChange={(e) => setCourseForm({ ...courseForm, medium: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option value="English">English</option>
                      <option value="Sinhala">Sinhala</option>
                      <option value="Tamil">Tamil</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Class Type</label>
                    <select
                      value={courseForm.classType}
                      onChange={(e) => setCourseForm({ ...courseForm, classType: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option value="Online">Online</option>
                      <option value="Physical">Physical</option>
                      <option value="Hybrid">Hybrid</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status *</label>
                  <select
                    required
                    value={courseForm.status}
                    onChange={(e) => setCourseForm({ ...courseForm, status: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value="draft">Draft (Not visible to students)</option>
                    <option value="published">Published (Visible on landing page)</option>
                    <option value="archived">Archived</option>
                  </select>
                  <p className="text-xs text-slate-500 mt-1">
                    {courseForm.status === 'draft' && 'Course is hidden from students. Publish when ready.'}
                    {courseForm.status === 'published' && 'Course will be visible on the landing page for enrollment.'}
                    {courseForm.status === 'archived' && 'Course is archived and not visible.'}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subject Cover Photo</label>
                  <div className="flex items-center gap-3">
                    <div className="w-24 h-16 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                      {courseForm.thumbnail ? (
                        <img
                          src={courseForm.thumbnail.startsWith('http') || courseForm.thumbnail.startsWith('data:') ? courseForm.thumbnail : `${API_CONFIG.BASE_URL}${courseForm.thumbnail.startsWith('/') ? '' : '/'}${courseForm.thumbnail}`}
                          alt="Course cover"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100 text-xs font-semibold cursor-pointer border border-violet-200">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingCover ? 'Uploading...' : 'Upload Cover Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={uploadingCover}
                          onChange={handleCoverUpload}
                        />
                      </label>
                      <input
                        type="text"
                        value={courseForm.thumbnail}
                        onChange={(e) => setCourseForm({ ...courseForm, thumbnail: e.target.value })}
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
                        placeholder="Or paste image URL (https://...)"
                      />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Duration</label>
                    <input
                      type="text"
                      value={courseForm.duration}
                      onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      placeholder="e.g., 3 months, 6 months"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Enrollment Limit</label>
                    <input
                      type="number"
                      value={courseForm.enrollmentLimit || ''}
                      onChange={(e) => setCourseForm({ ...courseForm, enrollmentLimit: e.target.value ? parseInt(e.target.value) : null })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      placeholder="Leave empty for unlimited"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price (LKR)</label>
                  <input
                    type="number"
                    value={courseForm.price}
                    onChange={(e) => setCourseForm({ ...courseForm, price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    placeholder="0 for free"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Syllabus</label>
                  <textarea
                    value={courseForm.syllabus}
                    onChange={(e) => setCourseForm({ ...courseForm, syllabus: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    rows={3}
                    placeholder="Course syllabus and learning objectives"
                  />
                </div>
                <div className="flex gap-3 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowCourseModal(false)}
                    className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-sm font-semibold"
                  >
                    {editingCourse ? 'Update Course' : 'Create Course'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 1.1 My Overview (default)
  const pendingCount = teacherState.assignments.filter(a => a.status === 'published').length;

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
              Good morning, {teacherState.teacherUser?.name?.split(' ')[1] || teacherState.teacherUser?.name || 'Teacher'}
            </h1>
            <p className="text-xs sm:text-sm text-purple-100/90 font-medium max-w-xl">
              You have <strong className="text-white">{teacherState.todayClasses.length} scheduled classes today</strong>, and <strong className="text-white underline decoration-amber-400">{pendingCount} pending grading tasks</strong> across {teacherState.classes.length} sections.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/teacher/content/assignments"
              className="px-4 py-2 bg-white text-[#241044] hover:bg-purple-50 rounded-xl text-xs font-bold shadow-md shadow-purple-950/20 transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-violet-700" />
              <span>New Assignment</span>
            </Link>
            <Link
              to="/teacher/content/upcoming"
              className="px-4 py-2 bg-white/15 hover:bg-white/20 backdrop-blur-md border border-white/25 rounded-xl text-xs font-bold text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Live Zoom Classes</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Elevated Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: My Classes */}
        <Link
          to="/teacher/content/course-content"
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
            <div className="text-3xl font-black text-slate-900 tracking-tight">{String(teacherState.classes.length).padStart(2, '0')}</div>
            <div className="text-[0.75rem] font-semibold text-violet-700 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Assigned sections</span>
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
            <div className="text-3xl font-black text-slate-900 tracking-tight">{String(teacherState.students.length).padStart(3, '0')}</div>
            <div className="text-[0.75rem] font-semibold text-emerald-600 mt-1 flex items-center gap-1">
              <span>Enrolled students</span>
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
            <div className="text-[0.75rem] font-semibold text-amber-600 mt-1 flex items-center gap-1">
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
            <div className="text-3xl font-black text-slate-900 tracking-tight">{String(teacherState.todayClasses.length).padStart(2, '0')}</div>
            <div className="text-[0.75rem] font-semibold text-slate-500 mt-1">
              Scheduled for today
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
                  <p className="text-[0.75rem] text-slate-400">Upcoming sessions will appear here automatically</p>
                </div>
              ) : (
                TODAY_CLASSES.map((c) => (
                  <div key={c.id} className="p-4 flex items-center justify-between hover:bg-[#FAF8FE] transition-colors">
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 py-1.5 rounded-xl bg-violet-50 border border-violet-100 text-violet-700 flex flex-col items-center justify-center font-bold text-[0.75rem] shrink-0 font-mono">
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
                          to="/teacher/content/upcoming"
                          className="px-3 py-1.5 bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-lg font-semibold shadow-xs text-xs transition-colors"
                        >
                          Open Class
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg font-bold text-[0.75rem]">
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
                    <p className="text-[0.75rem] text-slate-400">Class performance indicators will show once classes are assigned</p>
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
                      <div className="flex justify-between text-[0.75rem] text-slate-500">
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
                  <p className="text-[0.75rem] text-slate-400">You are all caught up!</p>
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
                      <div className="text-[0.6875rem] text-slate-400 mt-0.5">Due: {t.due}</div>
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
                  <p className="text-[0.75rem] text-slate-400">Actions taken will appear here in real time</p>
                </div>
              ) : (
                RECENT_ACTIVITIES.slice(0, 4).map((a) => (
                  <div key={a.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-[#FAF8FE] transition-colors">
                    <div className="flex items-center gap-2.5 truncate pr-2">
                      <span className="text-base shrink-0">{a.icon}</span>
                      <span className="font-semibold text-slate-800 truncate">{a.what}</span>
                    </div>
                    <span className="text-[0.6875rem] text-slate-400 shrink-0 font-medium">{a.when}</span>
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
