import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Eye, Plus, Upload, Edit, Trash2, Lock, Play, FileText, Video, Link2, Search, X, ShieldCheck } from 'lucide-react';
import { TEACHER_CLASSES, TEACHER_STUDENTS } from '../../teacherData';
import ProtectedYouTubePlayer, { extractYouTubeId } from '../../../components/ProtectedYouTubePlayer';

export function WorkspaceView({ subtab }) {
  const location = useLocation();
  const [search, setSearch] = useState('');
  const [detailTab, setDetailTab] = useState('Overview');
  const activeClass = location.state?.classItem || TEACHER_CLASSES[0];

  if (subtab === 'batches') {
    const batches = [
      { batch: '2026-A', grade: 10, classes: 2, students: 58 },
      { batch: '2025-B', grade: 11, classes: 1, students: 32 },
      { batch: '2027-A', grade: 9, classes: 1, students: 28 },
    ];
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr>
              <th className="p-3.5">Batch</th>
              <th className="p-3.5">Grade</th>
              <th className="p-3.5">Classes I Teach</th>
              <th className="p-3.5">Total Students</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {batches.map((b) => (
              <tr key={b.batch} className="hover:bg-slate-50">
                <td className="p-3.5 font-semibold text-slate-900">{b.batch}</td>
                <td className="p-3.5">Grade {b.grade}</td>
                <td className="p-3.5">{b.classes}</td>
                <td className="p-3.5">{b.students}</td>
                <td className="p-3.5 text-right">
                  <Link to="/teacher/workspace/classes" className="text-violet- font-semibold hover:underline inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (subtab === 'subjects') {
    const subjects = [
      { subject: 'Maths', medium: 'Sinhala', grades: '9–11', classes: 4, students: 118 },
      { subject: 'Science', medium: 'English', grades: '10', classes: 1, students: 30 },
    ];
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr>
              <th className="p-3.5">Subject</th>
              <th className="p-3.5">Medium</th>
              <th className="p-3.5">Grades</th>
              <th className="p-3.5">Classes</th>
              <th className="p-3.5">Students</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {subjects.map((s) => (
              <tr key={s.subject} className="hover:bg-slate-50">
                <td className="p-3.5 font-semibold text-slate-900">{s.subject}</td>
                <td className="p-3.5">{s.medium}</td>
                <td className="p-3.5">{s.grades}</td>
                <td className="p-3.5">{s.classes}</td>
                <td className="p-3.5">{s.students}</td>
                <td className="p-3.5 text-right">
                  <Link to="/teacher/content/course-content" className="text-violet- font-semibold hover:underline inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> Content
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (subtab === 'courses') {
    const courses = [
      { title: 'Mathematics — Grade 10', students: 58, lessons: 18 },
      { title: 'Mathematics — Grade 11', students: 32, lessons: 22 },
      { title: 'Science — Grade 10 (English)', students: 30, lessons: 14 },
    ];
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {courses.map((c) => (
          <div key={c.title} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mt-2">{c.title}</h3>
              <p className="text-xs text-slate-500 mt-1">{c.students} students · {c.lessons} lessons</p>
            </div>
            <Link
              to="/teacher/content/course-content"
              state={{ courseTitle: c.title }}
              className="w-full text-center py-2 bg-violet- hover:bg-violet- text-white rounded-lg text-xs font-semibold"
            >
              Open Course
            </Link>
          </div>
        ))}
      </div>
    );
  }

  if (subtab === 'class-details') {
    const classStudents = TEACHER_STUDENTS.filter((s) => s.className === activeClass.name);
    return (
      <div className="space-y-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Class Details · {activeClass.name} {activeClass.subject}
            </h2>
            <Link
              to="/teacher/workspace/classes"
              className="text-xs font-semibold text-violet- hover:underline inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to My Classes
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {['Overview', 'Students', 'Timetable', 'Resources'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setDetailTab(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  detailTab === t ? 'bg-violet- text-white' : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {detailTab === 'Overview' && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-slate-700 uppercase">Overview</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-white rounded-lg border border-slate-200">
                  Subject: <strong className="text-slate-900">{activeClass.subject}</strong>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200">
                  Mode: <strong className="text-slate-900">{activeClass.mode}</strong>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200">
                  Students: <strong className="text-slate-900">{activeClass.students}</strong>
                </div>
              </div>
            </div>
          )}

          {detailTab === 'Students' && (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Student Name</th>
                    <th className="p-3">Attendance</th>
                    <th className="p-3">Avg Mark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classStudents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-slate-400">No students listed for {activeClass.name}.</td>
                    </tr>
                  ) : (
                    classStudents.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono text-violet- font-semibold">{s.id}</td>
                        <td className="p-3 font-semibold text-slate-900">{s.name}</td>
                        <td className="p-3">{s.attendance}%</td>
                        <td className="p-3">{s.avgMark}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {detailTab === 'Timetable' && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-white rounded-lg border border-slate-200">
                Schedule: <strong className="text-slate-900">{activeClass.schedule}</strong>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-200">
                Room / Link: <strong className="text-slate-900">{activeClass.room}</strong>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-200">
                Mode: <strong className="text-slate-900">{activeClass.mode}</strong>
              </div>
            </div>
          )}

          {detailTab === 'Resources' && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-600">
                Manage lessons, documents, and study materials for <strong>{activeClass.name} {activeClass.subject}</strong>.
              </span>
              <Link
                to="/teacher/content/course-content"
                className="px-3 py-1.5 bg-violet- text-white rounded-lg font-semibold shrink-0"
              >
                Open Course Content
              </Link>
            </div>
          )}

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="text-xs font-bold text-slate-700 uppercase">Quick actions</div>
            <div className="flex flex-wrap gap-2">
              <Link to="/teacher/attendance/mark" className="px-3.5 py-2 bg-violet- hover:bg-violet- text-white rounded-lg text-xs font-semibold">Mark Attendance</Link>
              <Link to="/teacher/assignments/create" className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold">Create Assignment</Link>
              <Link to="/teacher/content/materials" className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold">Upload Material</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'student-lists') {
    const filtered = TEACHER_STUDENTS.filter((s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) || s.id.toLowerCase().includes(search.toLowerCase())
    );
    return (
      <div className="space-y-4">
        <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs"
            />
          </div>
          <select className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <option>Sort: Name</option>
            <option>Avg Mark</option>
          </select>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
              <tr>
                <th className="p-3.5">#</th>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">ID</th>
                <th className="p-3.5">Attendance %</th>
                <th className="p-3.5">Avg Mark</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s, idx) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="p-3.5">{idx + 1}</td>
                  <td className="p-3.5 font-semibold text-slate-900">{s.name}</td>
                  <td className="p-3.5 text-slate-500">{s.id}</td>
                  <td className="p-3.5">{s.attendance}%</td>
                  <td className="p-3.5 font-semibold text-violet-">{s.avgMark}</td>
                  <td className="p-3.5 text-right">
                    <Link to="/teacher/students/profiles" className="text-violet- font-semibold hover:underline">View profile</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Default: My Classes (read-only)
  const filteredClasses = TEACHER_CLASSES.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.subject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="bg-violet- border border-violet- rounded-xl px-4 py-2.5 text-xs text-violet- flex items-center gap-2">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span><strong>Read-only scope:</strong> Only classes assigned to you appear here. Class creation/deletion is managed by Super Admin.</span>
      </div>
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <select className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <option>Subject: All</option>
            <option>Maths</option>
            <option>Science</option>
          </select>
          <select className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <option>Type: All</option>
            <option>Physical</option>
            <option>Online</option>
          </select>
        </div>
        <div className="relative w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search class..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs"
          />
        </div>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr>
              <th className="p-3.5">Class</th>
              <th className="p-3.5">Subject</th>
              <th className="p-3.5">Students</th>
              <th className="p-3.5">Schedule</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredClasses.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="p-3.5 font-bold text-slate-900">{c.name}</td>
                <td className="p-3.5">{c.subject}</td>
                <td className="p-3.5">{c.students}</td>
                <td className="p-3.5 text-slate-500">{c.schedule}</td>
                <td className="p-3.5 text-right">
                  <Link to="/teacher/workspace/class-details" state={{ classItem: c }} className="text-violet- font-semibold hover:underline">
                    Details
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const DEFAULT_MODULES = ['Module 1: Algebra', 'Module 2: Geometry', 'Module 3: Trigonometry'];
const MODULES_STORAGE_KEY = 'edvora_teacher_modules';

export function ContentView({ subtab }) {
  const navigate = useNavigate();
  const location = useLocation();
  const selectedCourseFromNav = location.state?.courseTitle || '';
  const [modules, setModules] = useState(() => {
    try {
      const raw = localStorage.getItem(MODULES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_MODULES;
  });
  const [selectedModule, setSelectedModule] = useState(modules[0] || DEFAULT_MODULES[0]);
  const [lessonType, setLessonType] = useState('Document');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonCourse, setLessonCourse] = useState(selectedCourseFromNav || 'Mathematics — Grade 10');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [showYoutubePreview, setShowYoutubePreview] = useState(false);
  const [uploadedDoc, setUploadedDoc] = useState(null);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);
  const [docTextPreview, setDocTextPreview] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [moduleForm, setModuleForm] = useState({
    course: selectedCourseFromNav || 'Mathematics — Grade 10',
    title: '',
    description: '',
  });

  const openAddModuleModal = () => {
    setModuleForm({
      course: selectedCourseFromNav || 'Mathematics — Grade 10',
      title: '',
      description: '',
    });
    setModuleModalOpen(true);
  };

  const handleCreateModule = (e) => {
    e.preventDefault();
    const trimmed = moduleForm.title.trim();
    if (!trimmed) return;
    const label = trimmed.toLowerCase().startsWith('module')
      ? trimmed
      : `Module ${modules.length + 1}: ${trimmed}`;
    const next = [...modules, label];
    setModules(next);
    setSelectedModule(label);
    try {
      localStorage.setItem(MODULES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setModuleForm({ course: 'Maths – Grade 10', title: '', description: '' });
    setModuleModalOpen(false);
  };

  const handleDocumentSelect = (file) => {
    if (!file) return;
    if (uploadedDoc?.url) URL.revokeObjectURL(uploadedDoc.url);
    const url = URL.createObjectURL(file);
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const sizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    setUploadedDoc({
      name: file.name,
      type: file.type,
      ext,
      sizeLabel,
      url,
    });

    if (ext === 'txt' || file.type.startsWith('text/')) {
      const reader = new FileReader();
      reader.onload = () => setDocTextPreview(String(reader.result || ''));
      reader.readAsText(file);
    } else {
      setDocTextPreview('');
    }
  };

  const clearUploadedDoc = () => {
    if (uploadedDoc?.url) URL.revokeObjectURL(uploadedDoc.url);
    setUploadedDoc(null);
    setDocPreviewOpen(false);
    setDocTextPreview('');
  };

  if (subtab === 'create-lesson') {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Create New Lesson</h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <Link
              to="/teacher/workspace/courses"
              className="px-2.5 py-1.5 bg-violet- hover:bg-violet- text-violet- rounded-lg text-xs font-semibold inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Assigned Courses
            </Link>
            <Link
              to="/teacher/content/course-content"
              className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
            >
              Course Content
            </Link>
          </div>
        </div>
        {savedMsg && <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs">{savedMsg}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Course</label>
            <select
              value={lessonCourse}
              onChange={(e) => setLessonCourse(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            >
              <option value="Mathematics — Grade 10">Mathematics — Grade 10</option>
              <option value="Mathematics — Grade 11">Mathematics — Grade 11</option>
              <option value="Science — Grade 10 (English)">Science — Grade 10 (English)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Module</label>
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            >
              {modules.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Title</label>
            <input
              type="text"
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              placeholder="e.g. 1.3 Quadratic Equations"
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
        </div>
        <div className="text-xs">
          <label className="block font-semibold text-slate-600 mb-1">Type</label>
          <div className="flex flex-wrap gap-3">
            {['Document', 'Link'].map((t) => (
              <label key={t} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="radio" name="ltype" checked={lessonType === t} onChange={() => setLessonType(t)} />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </div>
        {lessonType === 'Document' ? (
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Upload Document (PDF, Word, PowerPoint, Excel, Text)
              </label>
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleDocumentSelect(file);
                }}
                className="block border-2 border-dashed border-slate-300 hover:border-violet- bg-slate-50/60 rounded-xl p-6 text-center cursor-pointer transition-colors"
              >
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt"
                  className="hidden"
                  onChange={(e) => handleDocumentSelect(e.target.files?.[0])}
                />
                <Upload className="w-6 h-6 mx-auto text-violet- mb-1.5" />
                <div className="font-semibold text-slate-700">
                  Click to upload or drag &amp; drop a document
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Supported: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT
                </div>
              </label>
            </div>

            {uploadedDoc && (
              <div className="p-3 rounded-xl bg-violet-/70 border border-violet- flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-violet- text-white flex items-center justify-center font-bold text-[10px] uppercase shrink-0">
                    {uploadedDoc.ext || 'DOC'}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{uploadedDoc.name}</div>
                    <div className="text-[11px] text-slate-500">{uploadedDoc.sizeLabel}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDocPreviewOpen(true)}
                    className="px-3 py-1.5 bg-white border border-violet- hover:bg-violet- text-violet- rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={clearUploadedDoc}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                    title="Remove file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Description / Notes (Optional)</label>
              <textarea
                rows={3}
                placeholder="Add instructions or summary for students..."
                className="w-full border border-slate-200 rounded-lg p-3"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                YouTube Link (Protected): Students can watch this video inside the LMS only — copying or sharing the link is disabled.
              </span>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">YouTube Video Link *</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => {
                    setYoutubeUrl(e.target.value);
                    setShowYoutubePreview(false);
                  }}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-2"
                />
                {extractYouTubeId(youtubeUrl) && (
                  <button
                    type="button"
                    onClick={() => setShowYoutubePreview((v) => !v)}
                    className="px-3 py-2 bg-violet- hover:bg-violet- text-violet- rounded-lg font-semibold inline-flex items-center gap-1 shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" /> {showYoutubePreview ? 'Hide Preview' : 'Preview Player'}
                  </button>
                )}
              </div>
              {youtubeUrl.trim() && !extractYouTubeId(youtubeUrl) && (
                <p className="text-[11px] text-rose-600 mt-1">
                  Please enter a valid YouTube link (youtube.com or youtu.be).
                </p>
              )}
            </div>

            {showYoutubePreview && extractYouTubeId(youtubeUrl) && (
              <ProtectedYouTubePlayer urlOrId={youtubeUrl} title={lessonTitle || 'Lesson Preview'} />
            )}
          </div>
        )}
        <div className="flex items-center justify-between pt-2">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700">
            <input type="checkbox" defaultChecked /> Publish now
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setSavedMsg('Lesson saved as draft.');
              }}
              className="px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-semibold"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => {
                if (lessonType === 'Link') {
                  const vid = extractYouTubeId(youtubeUrl);
                  if (!vid) {
                    setSavedMsg('Please enter a valid YouTube link before publishing.');
                    return;
                  }
                  try {
                    const existing = JSON.parse(localStorage.getItem('edvora_published_lessons') || '[]');
                    const entry = {
                      id: `yt-${Date.now()}`,
                      title: lessonTitle.trim() || 'YouTube Lesson',
                      course: lessonCourse,
                      module: selectedModule,
                      type: 'YouTube',
                      videoId: vid,
                      duration: 'Protected Video',
                      status: '',
                    };
                    localStorage.setItem('edvora_published_lessons', JSON.stringify([entry, ...existing]));
                  } catch {
                    // ignore
                  }
                }
                setSavedMsg('Lesson published to assigned students!');
              }}
              className="px-3.5 py-2 bg-violet- text-white rounded-lg text-xs font-semibold"
            >
              Publish
            </button>
          </div>
        </div>

        {docPreviewOpen && uploadedDoc && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-3xl w-full p-5 space-y-3 text-xs shadow-2xl max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">{uploadedDoc.name}</h3>
                  <span className="text-[11px] text-slate-500">
                    {uploadedDoc.ext?.toUpperCase()} · {uploadedDoc.sizeLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={uploadedDoc.url}
                    download={uploadedDoc.name}
                    className="px-3 py-1.5 bg-violet- hover:bg-violet- text-white rounded-lg text-xs font-semibold"
                  >
                    Download
                  </a>
                  <button
                    type="button"
                    onClick={() => setDocPreviewOpen(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-[380px] overflow-auto rounded-xl border border-slate-200 bg-slate-50">
                {uploadedDoc.ext === 'pdf' || uploadedDoc.type === 'application/pdf' ? (
                  <iframe
                    src={uploadedDoc.url}
                    title={uploadedDoc.name}
                    className="w-full h-[65vh] rounded-xl"
                  />
                ) : docTextPreview ? (
                  <pre className="p-4 text-xs text-slate-800 whitespace-pre-wrap font-sans">
                    {docTextPreview}
                  </pre>
                ) : (
                  <div className="h-[320px] flex flex-col items-center justify-center p-6 text-center space-y-3">
                    <FileText className="w-12 h-12 text-violet-" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">{uploadedDoc.name}</div>
                      <p className="text-xs text-slate-500 mt-1">
                        Inline browser preview is available for PDF &amp; TXT files. For Word/Office files, click Download or Open to view locally.
                      </p>
                    </div>
                    <a
                      href={uploadedDoc.url}
                      target="_blank"
                      rel="noreferrer"
                      download={uploadedDoc.name}
                      className="px-4 py-2 bg-violet- hover:bg-violet- text-white rounded-lg text-xs font-semibold"
                    >
                      Open / Download File
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (subtab === 'videos') {
    const videos = [
      { title: '1.1 Intro to Algebra', duration: '14:20', course: 'Maths G10' },
      { title: '1.2 Factorizing Quadratics', duration: '22:10', course: 'Maths G10' },
      { title: '2.1 Circle Theorems', duration: '18:45', course: 'Maths G11' },
    ];
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {videos.map((v) => (
          <div key={v.title} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="h-32 bg-slate-900 flex items-center justify-center text-white">
              <Play className="w-8 h-8 text-violet-" />
            </div>
            <div className="p-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-slate-900">{v.title}</div>
                <div className="text-[11px] text-slate-500">{v.course} · {v.duration}</div>
              </div>
              <button type="button" className="px-2.5 py-1 border border-slate-200 rounded text-[11px] font-semibold">Edit</button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (subtab === 'materials') {
    return (
      <div className="space-y-4">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <select className="border border-slate-200 rounded-lg px-2.5 py-2"><option>Maths – Grade 10</option><option>Science – Grade 10</option></select>
            <input type="text" placeholder="Material Title" className="border border-slate-200 rounded-lg px-2.5 py-2" />
            <select className="border border-slate-200 rounded-lg px-2.5 py-2"><option>PDF</option><option>Slides</option><option>Worksheet</option></select>
          </div>
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center text-xs text-slate-500 hover:border-violet- cursor-pointer">
            <Upload className="w-6 h-6 mx-auto text-violet- mb-2" />
            Drag &amp; drop file here, or click to browse
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'course-content') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/teacher/workspace/courses"
            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Assigned Courses
          </Link>
          <Link
            to="/teacher/content/create-lesson"
            className="px-3 py-1.5 bg-violet- hover:bg-violet- text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Create New Lesson
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="text-xs font-bold text-slate-500 uppercase mb-2">
            Modules ({selectedCourseFromNav || 'Maths G10'})
          </div>
          {modules.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedModule(m)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold ${
                selectedModule === m ? 'bg-violet- text-violet-' : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              ▸ {m}
            </button>
          ))}
          <button
            type="button"
            onClick={openAddModuleModal}
            className="mt-2 w-full inline-flex items-center justify-center gap-1 py-2 border border-dashed border-slate-300 rounded-lg text-xs font-semibold text-slate-600 hover:border-violet- hover:text-violet-"
          >
            <Plus className="w-3.5 h-3.5" /> Add Module
          </button>
        </div>
        <div className="md:col-span-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Lessons in {selectedModule}</h3>
            <Link to="/teacher/content/create-lesson" className="px-3 py-1.5 bg-violet- text-white rounded-lg text-xs font-semibold">
              + Add Lesson
            </Link>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {[
              { icon: FileText, title: '1.1 Introduction & Basics' },
              { icon: Video, title: '1.2 Video Walkthrough' },
              { icon: Link2, title: '1.3 Practice Worksheet PDF' },
            ].map((l) => {
              const Icon = l.icon;
              return (
                <div key={l.title} className="py-3 flex items-center justify-between">
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <Icon className="w-4 h-4 text-violet-" /> {l.title}
                  </span>
                  <div className="flex gap-2 text-slate-400">
                    <Eye className="w-3.5 h-3.5 hover:text-violet- cursor-pointer" />
                    <Edit className="w-3.5 h-3.5 hover:text-amber-600 cursor-pointer" />
                    <Trash2 className="w-3.5 h-3.5 hover:text-rose-600 cursor-pointer" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {moduleModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateModule} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">Create New Module</h3>
              <button
                type="button"
                onClick={() => setModuleModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Course</label>
              {selectedCourseFromNav ? (
                <input
                  type="text"
                  value={selectedCourseFromNav}
                  readOnly
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 text-slate-700 font-semibold cursor-not-allowed"
                />
              ) : (
                <select
                  value={moduleForm.course}
                  onChange={(e) => setModuleForm((p) => ({ ...p, course: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="Mathematics — Grade 10">Mathematics — Grade 10</option>
                  <option value="Mathematics — Grade 11">Mathematics — Grade 11</option>
                  <option value="Science — Grade 10 (English)">Science — Grade 10 (English)</option>
                </select>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Module Title *</label>
              <input
                type="text"
                required
                value={moduleForm.title}
                onChange={(e) => setModuleForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Probability & Statistics"
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Description (Optional)</label>
              <textarea
                rows={3}
                value={moduleForm.description}
                onChange={(e) => setModuleForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Brief overview of topics covered in this module..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModuleModalOpen(false)}
                className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-violet- hover:bg-violet- text-white rounded-lg font-semibold"
              >
                Create Module
              </button>
            </div>
          </form>
        </div>
      )}
      </div>
    );
  }

  // Default table for lessons, pdfs, past-papers, resources
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
          <tr>
            <th className="p-3.5">Title / Item</th>
            <th className="p-3.5">Course / Subject</th>
            <th className="p-3.5">Category</th>
            <th className="p-3.5">Status</th>
            <th className="p-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {[
            { title: 'Algebra Unit 1 Notes', course: 'Maths G10', cat: subtab.toUpperCase(), status: 'Published' },
            { title: '2024 Term 1 Past Paper', course: 'Maths G11', cat: subtab.toUpperCase(), status: 'Published' },
            { title: 'Geometry Formula Sheet', course: 'Maths G10', cat: subtab.toUpperCase(), status: 'Draft' },
          ].map((row) => (
            <tr key={row.title} className="hover:bg-slate-50">
              <td className="p-3.5 font-semibold text-slate-900">{row.title}</td>
              <td className="p-3.5">{row.course}</td>
              <td className="p-3.5 text-slate-500">{row.cat}</td>
              <td className="p-3.5">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${row.status === 'Published' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {row.status}
                </span>
              </td>
              <td className="p-3.5 text-right text-slate-400 space-x-2">
                <button type="button" className="text-xs font-medium hover:text-violet-700">View</button>
                <button type="button" className="text-xs font-medium hover:text-amber-600">Edit</button>
                <button type="button" className="text-xs font-medium hover:text-rose-600">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
