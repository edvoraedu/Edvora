import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Eye, Edit, RefreshCw, X, CheckCircle2 } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const DEFAULT_SUBJECTS = ['Maths', 'Science', 'English', 'ICT', 'Sinhala', 'History', 'Commerce', 'Tamil Literature'];

const getInstituteSubjects = () => {
  try {
    const raw = localStorage.getItem('edvora_subjects');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed.map((s) => s.name);
    }
  } catch {
    // ignore
  }
  return DEFAULT_SUBJECTS;
};

export default function EnrollmentManagementView() {
  const instituteSubjects = getInstituteSubjects();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewItem, setViewItem] = useState(null);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('Grade 10');
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [regStatus, setRegStatus] = useState('Active');
  const [notice, setNotice] = useState('');

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/manage?includePending=true`, { noRedirect: true });
      const data = await res.json();
      if (res.ok && data.success) {
        setStudents(data.data || []);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const openEnrollModal = (student = null) => {
    const target = student || students[0];
    if (target) {
      setSelectedStudentId(target._id);
      setSelectedGrade(target.grade || 'Grade 10');
      const subs = target.subject
        ? target.subject.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
      setSelectedSubjects(subs);
      setPaymentStatus(target.paymentStatus || 'Pending');
      setRegStatus(target.registrationStatus || 'Active');
    }
    setEnrollOpen(true);
  };

  const toggleSub = (sub) => {
    setSelectedSubjects((prev) =>
      prev.includes(sub) ? prev.filter((x) => x !== sub) : [...prev, sub]
    );
  };

  const handleSaveEnrollment = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/manage/${selectedStudentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade: selectedGrade,
          selectedSubjects,
          paymentStatus,
          registrationStatus: regStatus,
        }),
        noRedirect: true,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice(`Enrollment updated for ${data.data?.name || 'student'}.`);
        setEnrollOpen(false);
        fetchStudents();
      }
    } catch {
      // ignore
    }
  };

  const filtered = students.filter((s) => {
    if (statusFilter !== 'All' && s.registrationStatus !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Admissions &amp; Enrollment › Enrollment Management
          </h1>
          <p className="text-xs text-slate-500">
            Manage student class/subject enrollments, fee status, and active status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchStudents}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => openEnrollModal()}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Enroll Student
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3 text-xs">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
        >
          <option value="All">Status: All</option>
          <option value="Pending">Pending</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Enrolled On</th>
                <th className="p-3.5">Fee Status</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-slate-900">{s.name}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${
                        s.studentMode === 'physical'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : 'bg-sky-50 text-sky-700 border border-sky-200'
                      }`}>
                        {s.studentMode === 'physical' ? 'Physical' : 'Online'}
                      </span>
                    </div>
                    <div className="text-[0.75rem] text-slate-500">
                      <span className="font-mono text-indigo-600 font-semibold">{s.studentId}</span> · {s.grade || '—'} · {s.subject || 'No subjects'}
                    </div>
                  </td>
                  <td className="p-3.5 text-slate-500">
                    {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="p-3.5">
                    {s.studentMode === 'physical' ? (
                      <span className="px-2 py-0.5 rounded-full font-semibold text-[0.75rem] bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Offline (Physical)
                      </span>
                    ) : (
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold text-[0.75rem] ${
                          s.paymentStatus === 'Paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {s.paymentStatus === 'Paid' ? 'Paid' : 'Pending'}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold text-[0.75rem] ${
                        s.registrationStatus === 'Active'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {s.registrationStatus || 'Active'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setViewItem(s)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                        title="View Enrollment"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEnrollModal(s)}
                        className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                        title="Update Enrollment"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    No enrolled students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Modal */}
      {viewItem && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-2.5 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">{viewItem.name}</h2>
              <button type="button" onClick={() => setViewItem(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div><strong>Student ID:</strong> {viewItem.studentId}</div>
            <div><strong>Grade:</strong> {viewItem.grade || '—'}</div>
            <div><strong>Subjects:</strong> {viewItem.subject || '—'}</div>
            <div><strong>Fee Status:</strong> {viewItem.paymentStatus || 'Pending'}</div>
            <div><strong>Status:</strong> {viewItem.registrationStatus || 'Active'}</div>
          </div>
        </div>
      )}

      {/* Enroll / Update Enrollment Modal */}
      {enrollOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEnrollment} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">Enroll / Update Student</h2>
              <button type="button" onClick={() => setEnrollOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Student</label>
              <select
                value={selectedStudentId}
                onChange={(e) => {
                  const found = students.find((x) => x._id === e.target.value);
                  if (found) openEnrollModal(found);
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold"
              >
                {students.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.studentId})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Grade</label>
                <select value={selectedGrade} onChange={(e) => setSelectedGrade(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-2">
                  {Array.from({ length: 13 }, (_, i) => `Grade ${i + 1}`).map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fee Status</label>
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-2">
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select value={regStatus} onChange={(e) => setRegStatus(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-2">
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Enrolled Subjects</label>
              <div className="flex flex-wrap gap-2">
                {instituteSubjects.map((sub) => (
                  <label key={sub} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
                    <input type="checkbox" checked={selectedSubjects.includes(sub)} onChange={() => toggleSub(sub)} />
                    <span>{sub}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEnrollOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">Save Enrollment</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
