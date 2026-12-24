import ClassMaterialsField from '../../../components/ClassMaterialsField';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Video,
  Activity,
  Radio,
  ClipboardList,
  Plus,
  RefreshCw,
  Users,
  Edit,
  Trash2,
  X,
  CheckCircle2,
  Layers,
  AlertTriangle,
  ImagePlus,
  Upload,
} from 'lucide-react';
import { staffApi } from '../../../utils/videoApi';
import API_CONFIG from '../../../config/api';
import SafeImage from '../../../components/SafeImage';
import { CLASS_TYPES, classTypeLabel } from '../../../utils/classType';
import TeacherLessonBuilderView from './TeacherLessonBuilderView';
import { TeacherLessonVideosView, TeacherVideoMonitoringView } from './TeacherVideoViews';
import TeacherLiveClassesView from './TeacherLiveClassesView';
import TeacherSimpleAssignmentsView from './TeacherSimpleAssignmentsView';

const MY_CLASSES_TABS = [
  { id: 'courses', label: 'Courses & Lessons', icon: BookOpen },
  { id: 'videos', label: 'Videos & Monitoring', icon: Video },
  { id: 'upcoming', label: 'Live Zoom Classes', icon: Radio },
  { id: 'assignments', label: 'Assignments', icon: ClipboardList },
];

function TeacherVideosHub({ defaultCourseId, initialMode = 'manage' }) {
  const [mode, setMode] = useState(initialMode === 'monitoring' ? 'monitoring' : 'manage');

  useEffect(() => {
    if (initialMode === 'monitoring' || initialMode === 'manage') {
      setMode(initialMode);
    }
  }, [initialMode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setMode('manage')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === 'manage'
              ? 'bg-violet-100 text-violet-700 font-semibold'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Video className="h-3.5 w-3.5" />
          <span>Manage Videos</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('monitoring')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === 'monitoring'
              ? 'bg-violet-100 text-violet-700 font-semibold'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          <span>Student Monitoring</span>
        </button>
      </div>

      {mode === 'monitoring' ? (
        <TeacherVideoMonitoringView defaultCourseId={defaultCourseId} />
      ) : (
        <TeacherLessonVideosView defaultCourseId={defaultCourseId} />
      )}
    </div>
  );
}

const OL_GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11 (O/L)'];
const AL_STREAMS = ['Maths', 'Biology', 'Technology', 'Arts', 'Commerce'];
const CURRENT_YEAR = new Date().getFullYear();
const AL_EXAM_YEARS = [0, 1, 2, 3].map((offset) => String(CURRENT_YEAR + offset));

const EMPTY_COURSE_FORM = {
  subjectId: '',
  title: '',
  level: 'O/L',
  grade: 'Grade 10',
  stream: 'Biology',
  streams: ['Biology'],
  batchYear: String(new Date().getFullYear()),
  classCategory: 'Theory',
  medium: 'English',
  classType: 'Online',
  price: '',
  thumbnail: '',
  description: '',
  materials: [],
  publishNow: true,
};

function resolveDeepTab(moduleId, subtab) {
  if (moduleId === 'assignments') return 'assignments';
  if (moduleId === 'timetable' || subtab === 'upcoming' || subtab === 'create-live') return 'upcoming';
  if (subtab === 'videos' || subtab === 'video-monitoring') return 'videos';
  if (subtab === 'assignments') return 'assignments';
  return null;
}

export default function TeacherClassesHub({ moduleId, subtab }) {
  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [selectedCourse, setSelectedCourse] = useState(null);
  const [activeTab, setActiveTab] = useState('courses');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [form, setForm] = useState(EMPTY_COURSE_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [coursesRes, subjectsRes, yearsRes] = await Promise.all([
        staffApi('/teacher/courses'),
        staffApi('/teacher/my-subjects').catch(() => ({ data: [] })),
        staffApi('/teacher/academic-years').catch(() => ({ data: [] })),
      ]);
      const loadedCourses = coursesRes.data || [];
      setCourses(loadedCourses);
      setSubjects(subjectsRes.data || []);
      setAcademicYears(yearsRes.data || []);

      setSelectedCourse((prev) => {
        if (!prev) return null;
        return loadedCourses.find((c) => c._id === prev._id) || null;
      });
    } catch (err) {
      setError(err.message || 'Failed to load classes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle deep links from Dashboard quick-actions (e.g. /teacher/content/upcoming)
  useEffect(() => {
    const deepTab = resolveDeepTab(moduleId, subtab);
    if (deepTab) {
      setActiveTab(deepTab);
      if (!selectedCourse && courses.length > 0) {
        setSelectedCourse(courses[0]);
      }
    } else if (subtab === 'course-content') {
      setSelectedCourse(null);
      setActiveTab('courses');
    }
  }, [moduleId, subtab, courses]);

  const handleSubjectChange = (subjectId) => {
    const subj = subjects.find((s) => s._id === subjectId);
    setForm((prev) => ({
      ...prev,
      subjectId,
      title: prev.title || (subj ? `${subj.name}${subj.grade ? ` - ${subj.grade}` : ''}` : ''),
      grade: prev.grade || subj?.grade || '',
      price: prev.price !== '' ? prev.price : (subj?.monthlyFee ? String(subj.monthlyFee) : ''),
      description: prev.description || subj?.description || '',
    }));
  };

  const openCreateModal = () => {
    const activeYear = academicYears.find((y) => y.status === 'Active') || academicYears[0];
    setEditingCourse(null);
    setForm({
      ...EMPTY_COURSE_FORM,
      batchYear: activeYear?.year || '',
      publishNow: true,
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (e, course) => {
    e.stopPropagation();
    setEditingCourse(course);
    const isAL = /a\/l|advanced/i.test(course.grade || '');
    setForm({
      subjectId: course.subjectId?._id || course.subjectId || '',
      title: course.title || '',
      level: isAL ? 'A/L' : 'O/L',
      grade: isAL ? 'A/L' : (course.grade === 'O/L' ? 'Grade 11 (O/L)' : course.grade || 'Grade 10'),
      stream: course.stream || 'Biology',
      streams: Array.isArray(course.streams) && course.streams.length > 0
        ? course.streams
        : (course.stream ? [course.stream] : ['Biology']),
      batchYear: course.batchYear || '',
      classCategory: course.classCategory || 'Theory',
      medium: course.medium || 'English',
      classType: course.classType || 'Online',
      price: course.price !== undefined && course.price !== null ? String(course.price) : '',
      thumbnail: course.thumbnail || '',
      description: course.description || '',
      materials: course.materials || [],
      publishNow: course.status === 'published',
    });
    setFormError('');
    setModalOpen(true);
  };

  const uploadThumbnail = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingThumb(true);
    setFormError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token') || '';
      const res = await fetch(`${API_CONFIG.API_URL}/teacher/materials/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Image upload failed');
      setForm((f) => ({ ...f, thumbnail: json.data?.url || '' }));
    } catch (err) {
      setFormError(err.message || 'Could not upload image.');
    } finally {
      setUploadingThumb(false);
    }
  };

  const saveClass = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim()) {
      return setFormError('Please enter a class title.');
    }
    if (!form.description.trim()) {
      return setFormError('Please enter a short description.');
    }
    if (form.level === 'A/L' && !/^\d{4}$/.test(String(form.batchYear || '').trim())) {
      return setFormError('Please enter a valid 4-digit A/L exam year (e.g. 2027).');
    }
    if (form.level === 'A/L' && (!Array.isArray(form.streams) || form.streams.length === 0)) {
      return setFormError('Please select at least one A/L stream.');
    }

    const resolvedGrade =
      form.level === 'A/L'
        ? 'A/L'
        : (form.grade === 'Grade 11 (O/L)' ? 'O/L' : form.grade.trim());
    const resolvedStreams = form.level === 'A/L' ? form.streams : [];
    const resolvedStream = resolvedStreams[0] || '';
    const resolvedCategory = form.level === 'A/L' ? form.classCategory : 'Theory';

    setSaving(true);
    try {
      if (editingCourse) {
        await staffApi(`/teacher/courses/${editingCourse._id}`, {
          method: 'PUT',
          body: {
            title: form.title.trim(),
            description: form.description.trim(),
            grade: resolvedGrade,
            stream: resolvedStream,
            streams: resolvedStreams,
            batchYear: form.batchYear.trim(),
            classCategory: resolvedCategory,
            medium: form.medium,
            classType: form.classType,
            price: Number(form.price || 0),
            thumbnail: form.thumbnail.trim(),
            materials: form.materials,
            status: form.publishNow ? 'published' : 'draft',
          },
        });
        setNotice('Class updated successfully.');
      } else {
        const res = await staffApi('/teacher/courses', {
          method: 'POST',
          body: {
            subjectId: form.subjectId,
            title: form.title.trim(),
            description: form.description.trim(),
            grade: resolvedGrade,
            stream: resolvedStream,
            streams: resolvedStreams,
            batchYear: form.batchYear.trim(),
            classCategory: resolvedCategory,
            medium: form.medium,
            classType: form.classType,
            price: Number(form.price || 0),
            thumbnail: form.thumbnail.trim(),
            materials: form.materials,
          },
        });
        const created = res.data;
        if (form.publishNow && created?._id) {
          await staffApi(`/teacher/courses/${created._id}`, {
            method: 'PUT',
            body: { status: 'published' },
          });
        }
        setNotice('New class created! Click "Open Class" to add lessons, videos, and Zoom links.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.message || 'Could not save class.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (e, course) => {
    e.stopPropagation();
    const nextStatus = course.status === 'published' ? 'draft' : 'published';
    try {
      await staffApi(`/teacher/courses/${course._id}`, {
        method: 'PUT',
        body: { status: nextStatus },
      });
      setNotice(`"${course.title}" is now ${nextStatus}.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not update status.');
    }
  };

  const deleteClass = async (e, course) => {
    e.stopPropagation();
    if (!window.confirm(`Delete class "${course.title}"? This will remove the class.`)) return;
    try {
      await staffApi(`/teacher/courses/${course._id}`, { method: 'DELETE' });
      setNotice(`"${course.title}" deleted.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not delete class.');
    }
  };

  // ==================== LEVEL 2: CLASS WORKSPACE ====================
  if (selectedCourse) {
    return (
      <div className="space-y-4">
        {/* Top Class Header Bar */}
        <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-50 via-white to-indigo-50/60 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedCourse(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to My Classes</span>
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 truncate">{selectedCourse.title}</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[0.75rem] font-semibold ${
                    selectedCourse.status === 'published'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {selectedCourse.status === 'published' ? 'Published' : 'Draft'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedCourse.subjectId?.name || 'Subject'}
                {selectedCourse.grade ? ` · ${selectedCourse.grade}` : ''}
                {(() => {
                  const list = Array.isArray(selectedCourse.streams) && selectedCourse.streams.length > 0
                    ? selectedCourse.streams
                    : (selectedCourse.stream ? [selectedCourse.stream] : []);
                  return list.length > 0 ? ` · ${list.join(', ')}` : '';
                })()}
                {selectedCourse.batchYear ? ` · ${selectedCourse.batchYear}` : ''}
                {` · ${selectedCourse.enrolledStudents?.length || 0} Students`}
                {` · ${selectedCourse.medium || 'English'} · ${classTypeLabel(selectedCourse.classType)}`}
              </p>
            </div>
          </div>
        </div>

        {/* 4 Scoped Workspace Tabs */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-sm">
          {MY_CLASSES_TABS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'courses' && <TeacherLessonBuilderView defaultCourseId={selectedCourse._id} />}
        {activeTab === 'videos' && (
          <TeacherVideosHub
            defaultCourseId={selectedCourse._id}
            initialMode={subtab === 'video-monitoring' ? 'monitoring' : 'manage'}
          />
        )}
        {activeTab === 'upcoming' && <TeacherLiveClassesView defaultCourseId={selectedCourse._id} />}
        {activeTab === 'assignments' && (
          <TeacherSimpleAssignmentsView defaultCourseId={selectedCourse._id} />
        )}
      </div>
    );
  }

  // ==================== LEVEL 1: CLASS DIRECTORY ====================
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Your Classes ({courses.length})</h2>
          <p className="text-xs text-slate-500">
            Create a new class or open an existing class to manage lessons, videos, live Zoom sessions, and assignments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create New Class</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
          Loading your classes...
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <BookOpen className="h-9 w-9 mx-auto text-violet-500" />
          <div className="text-sm font-bold text-slate-900">No classes created yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click &ldquo;Create New Class&rdquo; to set up your first class. Once created, click on the class to add lessons, YouTube videos, live Zoom links, and assignments.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create New Class</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {courses.map((c) => {
            const studentCount = c.enrolledStudents?.length || 0;
            const isPublished = c.status === 'published';
            return (
              <div
                key={c._id}
                onClick={() => {
                  setSelectedCourse(c);
                  setActiveTab('courses');
                }}
                className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-violet-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {c.thumbnail && (
                    <div className="-mx-1 -mt-1 mb-1 overflow-hidden rounded-xl border border-slate-100 bg-slate-100 h-36">
                      <SafeImage
                        src={c.thumbnail}
                        width={800}
                        alt={c.title}
                        className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => togglePublish(e, c)}
                        title={isPublished ? 'Click to set as Draft' : 'Click to Publish'}
                        className={`rounded-full px-2.5 py-0.5 text-[0.75rem] font-semibold transition-colors ${
                          isPublished
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        {isPublished ? 'Published' : 'Draft'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => openEditModal(e, c)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50"
                        title="Edit class"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => deleteClass(e, c)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete class"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-violet-700 transition-colors">
                      {c.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[0.75rem] text-slate-500">
                      {c.subjectId?.name && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                          <Layers className="h-3 w-3 text-violet-500" />
                          {c.subjectId.name}
                        </span>
                      )}
                      {c.grade && (
                        <span className="rounded-md bg-violet-50 px-2 py-0.5 font-medium text-violet-700">
                          {c.grade}
                        </span>
                      )}
                      {(Array.isArray(c.streams) && c.streams.length > 0
                        ? c.streams
                        : (c.stream ? [c.stream] : [])
                      ).map((st) => (
                        <span key={st} className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                          {st}
                        </span>
                      ))}
                      {c.classCategory && (
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                          {c.classCategory}
                        </span>
                      )}
                      {c.batchYear && (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                          {c.batchYear}
                        </span>
                      )}
                      <span>{c.medium || 'English'}</span>
                      <span>·</span>
                      <span>{classTypeLabel(c.classType)}</span>
                    </div>
                    {c.description && (
                      <p className="mt-2 text-xs text-slate-500 line-clamp-2">{c.description}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl bg-slate-50 p-2">
                      <div className="text-sm font-bold text-slate-900 inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-violet-500" />
                        {studentCount}
                      </div>
                      <div className="text-[0.6875rem] text-slate-500">Students</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2">
                      <div className="text-sm font-bold text-slate-900 inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                        {c.totalLessons || 0}
                      </div>
                      <div className="text-[0.6875rem] text-slate-500">Lessons</div>
                    </div>
                  </div>

                  <div className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-50 group-hover:bg-violet-600 group-hover:text-white text-violet-700 py-2 text-xs font-semibold transition-colors">
                    <span>Open Class</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Assigned Subjects Quick Reference */}
      {subjects.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-700 mb-2">
            Your Admin-Assigned Subjects ({subjects.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {subjects.map((s) => (
              <span
                key={s._id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[0.75rem] font-medium text-slate-700"
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                {s.name}
                {s.grade ? ` (${s.grade})` : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Create / Edit Class Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingCourse ? 'Edit Class' : 'Create New Class'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={saveClass} className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Class Title *</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Science - Grade 10 (2026 Batch)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:border-violet-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Level *</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {['O/L', 'A/L'].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            level: lvl,
                            grade: lvl === 'A/L' ? 'A/L' : (OL_GRADES.includes(f.grade) ? f.grade : 'Grade 10'),
                            batchYear: lvl === 'A/L'
                              ? (AL_EXAM_YEARS.includes(String(f.batchYear).replace(/\D/g, ''))
                                  ? String(f.batchYear).replace(/\D/g, '')
                                  : AL_EXAM_YEARS[0])
                              : f.batchYear,
                          }))
                        }
                        className={`rounded-lg border py-2 font-semibold transition-colors ${
                          form.level === lvl
                            ? 'bg-violet-600 text-white border-violet-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                {form.level === 'O/L' ? (
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Grade (6 - 11) *</label>
                    <select
                      value={form.grade}
                      onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:border-violet-500"
                    >
                      {OL_GRADES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">A/L Exam Year *</label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={form.batchYear}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                          setForm((f) => ({ ...f, batchYear: digits }));
                        }}
                        placeholder={`e.g. ${CURRENT_YEAR + 1}`}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 pr-12 focus:outline-none focus:border-violet-500"
                        required
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[0.75rem] font-bold text-violet-600">
                        A/L
                      </span>
                    </div>
                  </div>
                )}

                {form.level === 'A/L' ? (
                  <div className="col-span-2">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-semibold text-slate-600">A/L Stream(s) *</label>
                      <span className="text-[0.75rem] text-slate-400">Select all that apply (e.g. Maths + Biology)</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {AL_STREAMS.map((st) => {
                        const selected = Array.isArray(form.streams) && form.streams.includes(st);
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              setForm((f) => {
                                const current = Array.isArray(f.streams) ? f.streams : [];
                                const next = current.includes(st)
                                  ? current.filter((item) => item !== st)
                                  : [...current, st];
                                return { ...f, streams: next, stream: next[0] || '' };
                              })
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                              selected
                                ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-violet-300 hover:text-violet-700'
                            }`}
                          >
                            {selected && <CheckCircle2 className="h-3.5 w-3.5" />}
                            <span>{st}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Monthly Fee (LKR)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    placeholder="e.g. 2500"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:border-violet-500"
                  />
                </div>

                {form.level === 'O/L' ? (
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Batch / Year</label>
                    <select
                      value={form.batchYear}
                      onChange={(e) => setForm((f) => ({ ...f, batchYear: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:border-violet-500"
                    >
                      <option value="">
                        {academicYears.length === 0 ? 'No academic years created by Admin' : 'Select academic year...'}
                      </option>
                      {academicYears.map((y) => (
                        <option key={y._id || y.year} value={y.year}>
                          {y.year}{y.status === 'Active' ? ' (Active)' : ''}
                        </option>
                      ))}
                      {form.batchYear && !academicYears.some((y) => y.year === form.batchYear) && (
                        <option value={form.batchYear}>{form.batchYear}</option>
                      )}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Class Category</label>
                    <select
                      value={form.classCategory}
                      onChange={(e) => setForm((f) => ({ ...f, classCategory: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:border-violet-500"
                    >
                      <option value="Theory">Theory</option>
                      <option value="Revision">Revision</option>
                      <option value="Paper Class">Paper Class</option>
                    </select>
                  </div>
                )}

                <div>
                  <label htmlFor="class-type" className="block font-semibold text-slate-600 mb-1">Class Type</label>
                  <select
                    id="class-type"
                    value={form.classType}
                    onChange={(e) => setForm((f) => ({ ...f, classType: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:border-violet-500"
                  >
                    {CLASS_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Medium</label>
                  <select
                    value={form.medium}
                    onChange={(e) => setForm((f) => ({ ...f, medium: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:border-violet-500"
                  >
                    <option value="English">English</option>
                    <option value="Sinhala">Sinhala</option>
                    <option value="Tamil">Tamil</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Class Cover Image (optional)</label>
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 space-y-2.5">
                  {form.thumbnail ? (
                    <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white h-32">
                      <SafeImage
                        src={form.thumbnail}
                        width={800}
                        fallback={<div className="h-full flex items-center justify-center text-slate-500">This image is no longer available. Please upload it again.</div>}
                        alt="Class preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, thumbnail: '' }))}
                        className="absolute top-2 right-2 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white p-1"
                        title="Remove image"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-violet-50 hover:border-violet-300 px-3 py-1.5 font-semibold text-violet-700 cursor-pointer">
                      {uploadingThumb ? (
                        <Upload className="h-3.5 w-3.5 animate-pulse" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" />
                      )}
                      <span>{uploadingThumb ? 'Uploading...' : form.thumbnail ? 'Change Image' : 'Upload Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingThumb}
                        onChange={uploadThumbnail}
                      />
                    </label>
                    <input
                      value={form.thumbnail}
                      onChange={(e) => setForm((f) => ({ ...f, thumbnail: e.target.value }))}
                      placeholder="or paste image URL..."
                      className="flex-1 min-w-[10rem] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Description *</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Describe what students will learn in this class..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:border-violet-500"
                  required
                />
              </div>

              <ClassMaterialsField value={form.materials} onChange={(materials) => setForm((f) => ({ ...f, materials }))} />

              <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.publishNow}
                  onChange={(e) => setForm((f) => ({ ...f, publishNow: e.target.checked }))}
                />
                <span>Publish class immediately (visible to students)</span>
              </label>

              {formError && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-rose-700 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-violet-600 hover:bg-violet-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingCourse ? 'Save Changes' : 'Create Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
