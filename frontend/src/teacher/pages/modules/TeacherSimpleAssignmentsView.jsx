import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  Trash2,
  ChevronRight,
  ChevronDown,
  Upload,
  Paperclip,
  ExternalLink,
  CheckCircle2,
  X,
  ClipboardList,
  Calendar,
} from 'lucide-react';
import { staffApi } from '../../../utils/videoApi';
import API_CONFIG from '../../../config/api';
import { getImageUrl } from '../../../utils/imageUtils';

const EMPTY_FORM = {
  courseId: '',
  title: '',
  dueDate: '',
  maxMarks: '20',
  description: '',
  attachments: [],
};

export default function TeacherSimpleAssignmentsView({ defaultCourseId = '' } = {}) {
  const [courses, setCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM, courseId: defaultCourseId });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [expandedId, setExpandedId] = useState(null);
  const [submissionsByAssign, setSubmissionsByAssign] = useState({});
  const [loadingSubsId, setLoadingSubsId] = useState(null);
  const [gradeDrafts, setGradeDrafts] = useState({});
  const [savingGradeId, setSavingGradeId] = useState(null);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = defaultCourseId ? `?courseId=${encodeURIComponent(defaultCourseId)}` : '';
      const [assignRes, coursesRes] = await Promise.all([
        staffApi(`/teacher/assignments${qs}`),
        defaultCourseId ? Promise.resolve({ data: [] }) : staffApi('/teacher/courses').catch(() => ({ data: [] })),
      ]);
      setAssignments(assignRes.data || []);
      if (!defaultCourseId) {
        const list = coursesRes.data || [];
        setCourses(list);
        setForm((f) => (f.courseId ? f : { ...f, courseId: list[0]?._id || '' }));
      }
    } catch (err) {
      setError(err.message || 'Could not load assignments');
    } finally {
      setLoading(false);
    }
  }, [defaultCourseId]);

  useEffect(() => {
    setForm((f) => ({ ...f, courseId: defaultCourseId || f.courseId }));
    loadAssignments();
  }, [defaultCourseId, loadAssignments]);

  const loadSubmissions = async (assignmentId) => {
    setLoadingSubsId(assignmentId);
    try {
      const res = await staffApi(`/teacher/assignments/${assignmentId}/submissions`);
      const rows = res.data || [];
      setSubmissionsByAssign((prev) => ({ ...prev, [assignmentId]: rows }));
      setGradeDrafts((prev) => {
        const next = { ...prev };
        rows.forEach((s) => {
          next[s._id] = {
            marks: s.marks !== null && s.marks !== undefined ? String(s.marks) : '',
            feedback: s.feedback || '',
          };
        });
        return next;
      });
    } catch (err) {
      setError(err.message || 'Could not load submissions');
    } finally {
      setLoadingSubsId(null);
    }
  };

  const toggleExpand = (assignmentId) => {
    if (expandedId === assignmentId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(assignmentId);
    loadSubmissions(assignmentId);
  };

  const uploadAttachment = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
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
      if (!res.ok || !json.success) throw new Error(json.message || 'Upload failed');
      setForm((f) => ({
        ...f,
        attachments: [
          ...f.attachments,
          {
            fileName: json.data?.name || file.name,
            fileUrl: json.data?.url || '',
            fileType: json.data?.mimetype || '',
          },
        ],
      }));
    } catch (err) {
      setError(err.message || 'Could not upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    const courseId = defaultCourseId || form.courseId;
    if (!courseId) return setError('Please select a class first.');
    if (!form.title.trim()) return setError('Please enter an assignment title.');
    if (!form.dueDate) return setError('Please select a due date.');

    setSaving(true);
    try {
      await staffApi('/teacher/assignments', {
        method: 'POST',
        body: {
          courseId,
          title: form.title.trim(),
          description: form.description.trim(),
          dueDate: form.dueDate,
          maxMarks: Number(form.maxMarks || 100),
          attachments: form.attachments,
        },
      });
      setNotice('Assignment created!');
      setForm({ ...EMPTY_FORM, courseId });
      setCreateOpen(false);
      await loadAssignments();
    } catch (err) {
      setError(err.message || 'Could not create assignment');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (e, assignment) => {
    e.stopPropagation();
    if (!window.confirm(`Delete assignment "${assignment.title}"?`)) return;
    try {
      await staffApi(`/teacher/assignments/${assignment._id}`, { method: 'DELETE' });
      if (expandedId === assignment._id) setExpandedId(null);
      setNotice('Assignment deleted.');
      await loadAssignments();
    } catch (err) {
      setError(err.message || 'Could not delete assignment');
    }
  };

  const saveMark = async (assignmentId, submission) => {
    const draft = gradeDrafts[submission._id] || {};
    if (draft.marks === '' || draft.marks === undefined) {
      return setError('Enter marks before saving.');
    }
    setSavingGradeId(submission._id);
    setError('');
    try {
      await staffApi(`/teacher/assignment-submissions/${submission._id}/grade`, {
        method: 'PUT',
        body: {
          marks: Number(draft.marks),
          feedback: draft.feedback || '',
        },
      });
      setNotice(`Marks saved for ${submission.studentId?.name || 'student'}.`);
      await loadSubmissions(assignmentId);
    } catch (err) {
      setError(err.message || 'Could not save marks');
    } finally {
      setSavingGradeId(null);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Assignments ({assignments.length})</h3>
          <p className="text-xs text-slate-500">
            Create an assignment, then click on it to view student submissions and add marks directly.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAssignments}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 px-4 py-2 font-semibold text-white shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{createOpen ? 'Close Form' : 'Create Assignment'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-medium text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 font-medium text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Simple Create Form */}
      {createOpen && (
        <form onSubmit={handleCreate} className="rounded-2xl border border-violet-200 bg-white p-5 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h4 className="text-sm font-bold text-slate-900">New Assignment</h4>
            <button type="button" onClick={() => setCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {!defaultCourseId && (
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Class *</label>
                <select
                  value={form.courseId}
                  onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:border-violet-500"
                  required
                >
                  <option value="">Select class...</option>
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>{c.title}</option>
                  ))}
                </select>
              </div>
            )}

            <div className={defaultCourseId ? 'sm:col-span-1' : ''}>
              <label className="block font-semibold text-slate-600 mb-1">Assignment Title *</label>
              <input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Unit 1 Worksheet"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:border-violet-500"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Due Date *</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:border-violet-500"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Max Marks</label>
              <input
                type="number"
                min="1"
                value={form.maxMarks}
                onChange={(e) => setForm((f) => ({ ...f, maxMarks: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Instructions / Notes (optional)</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Write instructions for students..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-600 inline-flex items-center gap-1">
                <Paperclip className="h-3.5 w-3.5 text-violet-600" /> Attachment (optional):
              </span>
              {form.attachments.map((att, idx) => (
                <span key={idx} className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[0.75rem]">
                  <span>{att.fileName}</span>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, attachments: f.attachments.filter((_, i) => i !== idx) }))}
                    className="text-rose-500"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-violet-50 px-3 py-1.5 font-semibold text-violet-700 cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload File'}</span>
              <input type="file" className="hidden" disabled={uploading} onChange={uploadAttachment} />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-violet-600 hover:bg-violet-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Create Assignment'}
            </button>
          </div>
        </form>
      )}

      {/* Assignments List + Inline Submissions & Marks */}
      {loading && assignments.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-400">
          Loading assignments...
        </div>
      ) : assignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
          <ClipboardList className="h-8 w-8 mx-auto text-violet-500" />
          <div className="font-bold text-slate-800">No assignments yet</div>
          <p className="text-slate-500">Click &ldquo;Create Assignment&rdquo; above to add one for your students.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {assignments.map((a) => {
            const isOpen = expandedId === a._id;
            const subs = submissionsByAssign[a._id] || [];
            const isLoadingSubs = loadingSubsId === a._id;

            return (
              <div
                key={a._id}
                className={`rounded-2xl border bg-white overflow-hidden transition-all ${
                  isOpen ? 'border-violet-300 shadow-sm' : 'border-slate-200'
                }`}
              >
                {/* Compact Row Header */}
                <div
                  onClick={() => toggleExpand(a._id)}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-violet-600 shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{a.title}</div>
                      <div className="text-[0.75rem] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-slate-400" />
                          Due: {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '—'}
                        </span>
                        <span>·</span>
                        <span>Max Marks: {a.maxMarks || 100}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-lg bg-violet-50 text-violet-700 px-3 py-1.5 font-semibold">
                      {isOpen ? 'Hide Submissions' : 'Submissions & Marks'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, a)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete assignment"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Expanded Inline Submissions & Grading */}
                {isOpen && (
                  <div className="border-t border-slate-100 bg-slate-50/60 p-4 space-y-3">
                    {a.description && (
                      <p className="text-slate-600 bg-white rounded-xl border border-slate-200 px-3 py-2">
                        {a.description}
                      </p>
                    )}

                    {isLoadingSubs ? (
                      <div className="py-4 text-center text-slate-400">Loading student submissions...</div>
                    ) : subs.length === 0 ? (
                      <div className="py-6 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
                        No students have submitted this assignment yet.
                      </div>
                    ) : (
                      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                        <table className="w-full text-left">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                            <tr>
                              <th className="p-3">Student</th>
                              <th className="p-3">Submission</th>
                              <th className="p-3">Marks (/{a.maxMarks || 100})</th>
                              <th className="p-3">Note (optional)</th>
                              <th className="p-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {subs.map((s) => {
                              const draft = gradeDrafts[s._id] || { marks: '', feedback: '' };
                              const isGraded = s.status === 'graded' && s.marks !== null && s.marks !== undefined;
                              return (
                                <tr key={s._id} className="hover:bg-slate-50/70">
                                  <td className="p-3">
                                    <div className="font-semibold text-slate-900">
                                      {s.studentId?.name || 'Student'}
                                    </div>
                                    <div className="text-[0.75rem] text-slate-400">
                                      {s.studentId?.studentId || s.studentId?.email || ''}
                                    </div>
                                  </td>
                                  <td className="p-3 space-y-1">
                                    {(s.attachments || []).map((att, idx) => (
                                      <a
                                        key={idx}
                                        href={getImageUrl(att.fileUrl || att.url)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-violet-700 hover:underline font-medium mr-2"
                                      >
                                        {att.fileName || 'View File'} <ExternalLink className="h-3 w-3" />
                                      </a>
                                    ))}
                                    {s.textSubmission && (
                                      <div className="text-[0.75rem] text-slate-600 max-w-xs truncate">
                                        {s.textSubmission}
                                      </div>
                                    )}
                                    {(!s.attachments || s.attachments.length === 0) && !s.textSubmission && (
                                      <span className="text-slate-400">—</span>
                                    )}
                                  </td>
                                  <td className="p-3">
                                    <input
                                      type="number"
                                      min="0"
                                      max={a.maxMarks || 100}
                                      value={draft.marks}
                                      onChange={(e) =>
                                        setGradeDrafts((prev) => ({
                                          ...prev,
                                          [s._id]: { ...draft, marks: e.target.value },
                                        }))
                                      }
                                      placeholder="0"
                                      className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-900 focus:outline-none focus:border-violet-500"
                                    />
                                  </td>
                                  <td className="p-3">
                                    <input
                                      type="text"
                                      value={draft.feedback}
                                      onChange={(e) =>
                                        setGradeDrafts((prev) => ({
                                          ...prev,
                                          [s._id]: { ...draft, feedback: e.target.value },
                                        }))
                                      }
                                      placeholder="Optional note..."
                                      className="w-44 rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-violet-500"
                                    />
                                  </td>
                                  <td className="p-3 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-2">
                                      {isGraded && (
                                        <span className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-emerald-700">
                                          <CheckCircle2 className="h-3.5 w-3.5" /> Graded
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        disabled={savingGradeId === s._id}
                                        onClick={() => saveMark(a._id, s)}
                                        className="rounded-lg bg-violet-600 hover:bg-violet-700 px-3 py-1.5 font-semibold text-white disabled:opacity-50"
                                      >
                                        {savingGradeId === s._id ? 'Saving...' : 'Save'}
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
