import React, { useState, useEffect } from 'react';
import { Search, Eye, Edit, Ban, CheckCircle2, X, ChevronLeft, ChevronRight, Clock, Check, XCircle, Copy, Key, Lock } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const INITIAL_USERS = [];

const STORAGE_KEY = 'edvora_all_users';
const PAGE_SIZE = 5;

export default function AllUsersView() {
  const [users, setUsers] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [pendingEnrollments, setPendingEnrollments] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [pendingError, setPendingError] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [page, setPage] = useState(1);
  const [viewUser, setViewUser] = useState(null);
  const [editUser, setEditUser] = useState(null);
  const [notice, setNotice] = useState('');
  const [approveModal, setApproveModal] = useState(null);
  const [credentialsModal, setCredentialsModal] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);

  const fetchPendingEnrollments = async () => {
    try {
      const [enrollRes, regRes, allRegRes, overviewRes, teachersRes] = await Promise.all([
        authenticatedFetch(`${API_CONFIG.API_URL}/super-admin/enrollments/pending`, { noRedirect: true }),
        authenticatedFetch(`${API_CONFIG.API_URL}/super-admin/registrations?status=Pending&limit=100`, { noRedirect: true }),
        authenticatedFetch(`${API_CONFIG.API_URL}/super-admin/registrations?status=all&limit=200`, { noRedirect: true }).catch(() => null),
        authenticatedFetch(`${API_CONFIG.API_URL}/super-admin/overview`, { noRedirect: true }).catch(() => null),
        authenticatedFetch(`${API_CONFIG.API_URL}/super-admin/teacher-accounts`, { noRedirect: true }).catch(() => null),
      ]);
      const [enrollData, regData] = await Promise.all([
        enrollRes.json().catch(() => ({})),
        regRes.json().catch(() => ({})),
      ]);

      if (enrollRes.ok || regRes.ok) {
        const rawEnrollments = enrollRes.ok && Array.isArray(enrollData.data) ? enrollData.data : [];
        const rawPendingStudents = regRes.ok && Array.isArray(regData.data) ? regData.data : [];

        const coveredStudentIds = new Set(
          rawEnrollments.map((e) => String(e.studentId?._id || e.studentId || '')).filter(Boolean)
        );

        const enrollmentItems = rawEnrollments.map((e) => ({
          ...e,
          kind: 'enrollment',
        }));

        const studentOnlyItems = rawPendingStudents
          .filter((s) => !coveredStudentIds.has(String(s._id)))
          .map((s) => ({
            _id: `reg-${s._id}`,
            kind: 'registration',
            studentDocId: s._id,
            studentId: s,
            courseId: s.subject ? { title: s.subject, grade: s.grade } : null,
            createdAt: s.registrationDate || s.createdAt,
            status: s.registrationStatus || 'Pending',
          }));

        setPendingEnrollments([...studentOnlyItems, ...enrollmentItems]);
        setPendingError('');

        // Populate All Users table from live backend records if available
        const [allRegJson, overviewJson, teachersJson] = await Promise.all([
          allRegRes && allRegRes.ok ? allRegRes.json().catch(() => ({})) : Promise.resolve({}),
          overviewRes && overviewRes.ok ? overviewRes.json().catch(() => ({})) : Promise.resolve({}),
          teachersRes && teachersRes.ok ? teachersRes.json().catch(() => ({})) : Promise.resolve({}),
        ]);
        const liveUsers = [];
        if (Array.isArray(overviewJson?.data?.admins)) {
          overviewJson.data.admins.forEach((a) => {
            liveUsers.push({
              id: `admin-${a._id}`,
              name: a.name || 'Admin',
              role: 'Admin',
              email: a.email || '—',
              status: a.status === 'inactive' ? 'Suspended' : 'Active',
            });
          });
        }
        if (Array.isArray(teachersJson?.data)) {
          teachersJson.data.forEach((t) => {
            liveUsers.push({
              id: `teacher-${t._id}`,
              name: t.name || 'Teacher',
              role: t.role === 'Teacher' ? 'Teacher' : 'Staff',
              email: t.email || '—',
              status: t.status === 'inactive' ? 'Suspended' : 'Active',
            });
          });
        }
        if (Array.isArray(allRegJson?.data)) {
          allRegJson.data.forEach((s) => {
            liveUsers.push({
              id: `student-${s._id}`,
              name: `${s.name || 'Student'} (${s.studentId || '—'})`,
              role: 'Student',
              studentMode: s.studentMode || 'online',
              email: s.email || s.mobile || s.whatsappNumber || '—',
              status:
                s.registrationStatus === 'Active'
                  ? 'Active'
                  : s.registrationStatus === 'Inactive'
                  ? 'Suspended'
                  : 'Pending',
            });
          });
        }
        if (liveUsers.length > 0) {
          setUsers(liveUsers);
        }
      } else if (enrollRes.status === 401 || regRes.status === 401) {
        setPendingError('Your admin session has expired. Please log out and log in again to load pending approvals.');
      } else if (enrollRes.status === 403 || regRes.status === 403) {
        setPendingError(enrollData.message || regData.message || 'This account is not allowed to view pending approvals.');
      } else {
        setPendingError(enrollData.message || regData.message || `Could not load pending approvals (HTTP ${enrollRes.status}).`);
      }
    } catch (error) {
      console.error('Error fetching pending enrollments:', error);
      setPendingError(error?.message === 'No authentication token'
        ? 'You are not logged in. Please log in again to load pending approvals.'
        : 'Connection error while loading pending approvals. Is the backend running?');
    } finally {
      setPendingLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingEnrollments();
    // Auto-refresh pending enrollments every 30 seconds
    const interval = setInterval(() => {
      if (!document.hidden) fetchPendingEnrollments();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const persist = (next) => {
    setUsers(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const filtered = users.filter((u) => {
    if (roleFilter !== 'All' && u.role !== roleFilter) return false;
    if (statusFilter !== 'All' && u.status !== statusFilter) return false;
    if (
      search.trim() &&
      !u.name.toLowerCase().includes(search.toLowerCase()) &&
      !u.email.toLowerCase().includes(search.toLowerCase()) &&
      !u.role.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const allPageSelected =
    paginated.length > 0 && paginated.every((u) => selectedIds.includes(u.id));

  const toggleSelectAll = () => {
    if (allPageSelected) {
      const pageIds = new Set(paginated.map((u) => u.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...paginated.map((u) => u.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleStatus = (id) => {
    persist(
      users.map((u) =>
        u.id === id
          ? { ...u, status: u.status === 'Active' ? 'Suspended' : 'Active' }
          : u
      )
    );
  };

  const handleBulk = (action) => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    if (action === 'Delete') {
      persist(users.filter((u) => !idSet.has(u.id)));
      setSelectedIds([]);
      return;
    }
    const nextStatus = action === 'Activate' ? 'Active' : 'Suspended';
    persist(users.map((u) => (idSet.has(u.id) ? { ...u, status: nextStatus } : u)));
    setSelectedIds([]);
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editUser) return;
    persist(users.map((u) => (u.id === editUser.id ? editUser : u)));
    setEditUser(null);
  };

  const handleApproveEnrollment = async (enrollmentId) => {
    const enrollment = pendingEnrollments.find(e => e._id === enrollmentId);
    if (enrollment) {
      setApproveModal({ ...enrollment, overrideStudentId: '', overridePassword: '' });
    }
  };

  const confirmApproveEnrollment = async () => {
    if (!approveModal) return;

    try {
      const { overrideStudentId, overridePassword } = approveModal;
      if (approveModal.kind === 'registration') {
        const res = await authenticatedFetch(
          `${API_CONFIG.API_URL}/super-admin/registrations/${approveModal.studentDocId}/approve`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              password: overridePassword?.trim() || undefined,
            }),
            noRedirect: true,
          }
        );
        const data = await res.json();
        if (res.ok && data.success) {
          setApproveModal(null);
          setCredentialsModal({
            studentId: data.data.studentId,
            password: data.data.password,
            studentName: data.data.studentName,
            courseName: approveModal.courseId?.title || approveModal.studentId?.grade || 'Student Portal Registration',
            loginUrl: data.data.loginUrl,
          });
          setNotice('Student registration approved successfully.');
          fetchPendingEnrollments();
          setTimeout(() => setNotice(''), 3000);
        } else {
          setNotice(data.message || 'Failed to approve student registration.');
        }
        return;
      }

      const res = await authenticatedFetch(
        `${API_CONFIG.API_URL}/super-admin/enrollments/${approveModal._id}/approve`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentId: overrideStudentId?.trim() || undefined,
            password: overridePassword?.trim() || undefined
          }),
          noRedirect: true,
        }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setApproveModal(null);
        setCredentialsModal(data.data.credentials);
        setNotice('Enrollment approved successfully.');
        fetchPendingEnrollments();
        setTimeout(() => setNotice(''), 3000);
      } else {
        setNotice(data.message || 'Failed to approve enrollment.');
      }
    } catch {
      setNotice('Connection error approving registration.');
    }
  };

  const handleRejectEnrollment = (enrollmentId) => {
    const enrollment = pendingEnrollments.find(e => e._id === enrollmentId);
    if (enrollment) {
      setRejectModal({ ...enrollment, reason: '' });
    }
  };

  const confirmRejectEnrollment = async () => {
    if (!rejectModal) return;

    try {
      const endpoint =
        rejectModal.kind === 'registration'
          ? `${API_CONFIG.API_URL}/super-admin/registrations/${rejectModal.studentDocId}/reject`
          : `${API_CONFIG.API_URL}/super-admin/enrollments/${rejectModal._id}/reject`;
      const res = await authenticatedFetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectModal.reason }),
        noRedirect: true,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRejectModal(null);
        setNotice('Registration rejected successfully.');
        fetchPendingEnrollments();
        setTimeout(() => setNotice(''), 3000);
      } else {
        setNotice(data.message || 'Failed to reject registration.');
      }
    } catch {
      setNotice('Connection error rejecting registration.');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setNotice('Copied to clipboard!');
    setTimeout(() => setNotice(''), 2000);
  };

  const copyAllCredentials = () => {
    if (!credentialsModal) return;
    const text = `Student ID: ${credentialsModal.studentId}\nPassword: ${credentialsModal.password}\nLogin URL: ${credentialsModal.loginUrl}`;
    copyToClipboard(text);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          User Management › All Users
        </h1>
        <p className="text-xs text-slate-500">
          View, filter, and manage all students, teachers, staff, and administrators
        </p>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-lg px-2.5 py-1.5 font-semibold focus:outline-none"
          >
            <option value="All">Role: All</option>
            <option value="Student">Student</option>
            <option value="Teacher">Teacher</option>
            <option value="Staff">Staff</option>
            <option value="Admin">Admin</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-lg px-2.5 py-1.5 font-semibold focus:outline-none"
          >
            <option value="All">Status: All</option>
            <option value="Active">Active</option>
            <option value="Suspended">Suspended</option>
            <option value="Pending">Pending</option>
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or email..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Notice Message */}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Pending Student Registrations & Course Enrollments Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-amber-50 border-b border-amber-200 p-3">
          <h2 className="text-sm font-bold text-amber-900 flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Pending Student Registrations &amp; Enrollments ({pendingLoading ? '…' : pendingEnrollments.length})
          </h2>
        </div>
        {pendingError && (
          <div className="px-4 py-3 bg-rose-50 border-b border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-3">
            <span>{pendingError}</span>
            <button type="button" onClick={fetchPendingEnrollments} className="px-2.5 py-1 border border-rose-200 rounded-md font-semibold bg-white">Retry</button>
          </div>
        )}
        {pendingLoading ? (
          <div className="p-8 text-center text-slate-400">
            <p className="text-sm">Loading pending student registrations…</p>
          </div>
        ) : pendingEnrollments.length === 0 ? (
          pendingError ? null : (
          <div className="p-8 text-center text-slate-400">
            <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No pending student registrations or course enrollments at this time.</p>
            <p className="text-xs mt-1">New student sign-ups and enrollment requests will appear here for approval.</p>
          </div>
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">Student</th>
                  <th className="p-3.5">Student ID</th>
                  <th className="p-3.5">Contact</th>
                  <th className="p-3.5">Course / Request</th>
                  <th className="p-3.5">Subject / Grade</th>
                  <th className="p-3.5">Registered On</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {pendingEnrollments.map((enrollment) => (
                  <tr key={enrollment._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-900">{enrollment.studentId?.name || 'Student'}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${
                          enrollment.studentId?.studentMode === 'physical'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-sky-50 text-sky-700 border border-sky-200'
                        }`}>
                          {enrollment.studentId?.studentMode === 'physical' ? 'Physical (No System Fees)' : 'Online'}
                        </span>
                      </div>
                      {enrollment.studentId?.school && (
                        <div className="text-[0.75rem] text-slate-500">{enrollment.studentId.school}</div>
                      )}
                      {enrollment.studentId?.studentMode === 'physical' && (
                        <div className="text-[0.6875rem] text-indigo-700 mt-0.5">
                          Financials NOT managed in system (paid offline)
                        </div>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span className="font-mono text-indigo-600 font-semibold text-xs">
                        {enrollment.studentId?.studentId || '—'}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="text-[0.75rem] text-slate-500">
                        <div>{enrollment.studentId?.mobile || enrollment.studentId?.whatsappNumber || '—'}</div>
                        <div>{enrollment.studentId?.email || '—'}</div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-900">
                        {enrollment.courseId?.title || 'Student Portal Registration'}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="text-[0.75rem] text-slate-500">
                        {enrollment.courseId?.subjectId?.name || enrollment.courseId?.grade || enrollment.studentId?.grade || '—'}
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-500">
                      {enrollment.createdAt ? new Date(enrollment.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold text-[0.6875rem] uppercase">
                        {enrollment.status || 'Pending'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleApproveEnrollment(enrollment._id)}
                          className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded"
                          title="Approve"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectEnrollment(enrollment._id)}
                          className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded"
                          title="Reject"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No users found matching current criteria.
                  </td>
                </tr>
              ) : paginated.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(u.id)}
                      onChange={() => toggleOne(u.id)}
                    />
                  </td>
                  <td className="p-3.5 font-bold text-slate-900">{u.name}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[0.75rem]">
                      {u.role}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-500">{u.email}</td>
                  <td className="p-3.5">
                    {u.status === 'Active' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.75rem]">
                        Active
                      </span>
                    ) : u.status === 'Suspended' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold text-[0.75rem]">
                        Suspended
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold text-[0.75rem]">
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setViewUser(u)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                        title="View"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditUser({ ...u })}
                        className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                        title="Edit"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(u.id)}
                        className={`p-1.5 rounded ${
                          u.status === 'Active'
                            ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                            : 'text-emerald-600 hover:bg-emerald-50'
                        }`}
                        title={u.status === 'Active' ? 'Suspend' : 'Activate'}
                      >
                        {u.status === 'Active' ? (
                          <Ban className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bulk Actions + Pagination Footer */}
        <div className="p-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500 font-semibold">
              Bulk ({selectedIds.length} selected):
            </span>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => handleBulk('Activate')}
              className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded font-semibold disabled:opacity-40"
            >
              Activate
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => handleBulk('Suspend')}
              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded font-semibold disabled:opacity-40"
            >
              Suspend
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => handleBulk('Delete')}
              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded font-semibold disabled:opacity-40"
            >
              Delete
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                className={`px-2.5 py-1 rounded font-semibold ${
                  n === safePage ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* View User Modal */}
      {viewUser && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-3 text-xs shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">User Details</h2>
              <button type="button" onClick={() => setViewUser(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div><strong>Name:</strong> {viewUser.name}</div>
            <div><strong>Role:</strong> {viewUser.role}</div>
            {viewUser.role === 'Student' && (
              <div>
                <strong>Study Mode:</strong>{' '}
                {viewUser.studentMode === 'physical'
                  ? 'Physical (Financials NOT managed in system)'
                  : 'Online'}
              </div>
            )}
            <div><strong>Email:</strong> {viewUser.email}</div>
            <div><strong>Status:</strong> {viewUser.status}</div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editUser && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Edit User</h2>
              <button type="button" onClick={() => setEditUser(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Name</label>
              <input
                type="text"
                required
                value={editUser.name}
                onChange={(e) => setEditUser((p) => ({ ...p, name: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={editUser.email}
                onChange={(e) => setEditUser((p) => ({ ...p, email: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={editUser.role}
                  onChange={(e) => setEditUser((p) => ({ ...p, role: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <option value="Student">Student</option>
                  <option value="Teacher">Teacher</option>
                  <option value="Staff">Staff</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={editUser.status}
                  onChange={(e) => setEditUser((p) => ({ ...p, status: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <option value="Active">Active</option>
                  <option value="Suspended">Suspended</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditUser(null)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Approve Enrollment Modal */}
      {approveModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Approve Enrollment
              </h2>
              <button type="button" onClick={() => setApproveModal(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 space-y-2">
              <div><strong>Student:</strong> {approveModal.studentId?.name}</div>
              <div><strong>Student ID:</strong> {approveModal.studentId?.studentId}</div>
              <div><strong>Contact:</strong> {approveModal.studentId?.mobile || approveModal.studentId?.whatsappNumber || approveModal.studentId?.email}</div>
              <div><strong>Request:</strong> {approveModal.courseId?.title || 'Student Portal Registration'}</div>
              <div><strong>Grade:</strong> {approveModal.courseId?.grade || approveModal.studentId?.grade || '—'}</div>
            </div>

            <div className="space-y-3">
              {approveModal.kind !== 'registration' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Student ID (leave blank to keep assigned ID)</label>
                  <input
                    type="text"
                    value={approveModal.overrideStudentId || ''}
                    onChange={(e) => setApproveModal({ ...approveModal, overrideStudentId: e.target.value })}
                    placeholder={approveModal.studentId?.studentId || 'Auto-generated'}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Temporary Password (leave blank to auto-generate)</label>
                <input
                  type="text"
                  value={approveModal.overridePassword || ''}
                  onChange={(e) => setApproveModal({ ...approveModal, overridePassword: e.target.value })}
                  placeholder="Auto-generated secure password"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                />
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-800">
              <p className="font-semibold text-[0.6875rem]">⚠️ Important:</p>
              <p className="text-[0.6875rem]">After approval, the credentials will be displayed. Copy them before closing this modal.</p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setApproveModal(null)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="button" onClick={confirmApproveEnrollment} className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold">Approve & Create Account</button>
            </div>
          </div>
        </div>
      )}

      {/* Credentials Display Modal */}
      {credentialsModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Key className="w-5 h-5 text-emerald-600" />
                Student Login Credentials
              </h2>
              <button type="button" onClick={() => setCredentialsModal(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[0.6875rem] text-slate-500 uppercase tracking-wider">Student ID</div>
                  <div className="font-mono font-bold text-emerald-700">{credentialsModal.studentId}</div>
                </div>
                <button type="button" onClick={() => copyToClipboard(credentialsModal.studentId)} className="p-2 bg-white border border-emerald-200 rounded hover:bg-emerald-100" title="Copy Student ID">
                  <Copy className="w-4 h-4 text-emerald-600" />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[0.6875rem] text-slate-500 uppercase tracking-wider">Temporary Password</div>
                  <div className="font-mono font-bold text-emerald-700">{credentialsModal.password}</div>
                </div>
                <button type="button" onClick={() => copyToClipboard(credentialsModal.password)} className="p-2 bg-white border border-emerald-200 rounded hover:bg-emerald-100" title="Copy Password">
                  <Copy className="w-4 h-4 text-emerald-600" />
                </button>
              </div>
              <div>
                <div className="text-[0.6875rem] text-slate-500 uppercase tracking-wider">Course</div>
                <div className="font-semibold text-slate-700">{credentialsModal.courseName}</div>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-800">
              <p className="font-semibold text-[0.6875rem]">⚠️ Warning:</p>
              <p className="text-[0.6875rem]">Copy these credentials now. The password will not be displayed again after closing this modal.</p>
            </div>

            <div className="flex gap-2 pt-2">
              <button type="button" onClick={copyAllCredentials} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold flex items-center justify-center gap-2">
                <Copy className="w-4 h-4" /> Copy All
              </button>
              <button type="button" onClick={() => setCredentialsModal(null)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Enrollment Modal */}
      {rejectModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-600" />
                Reject Enrollment
              </h2>
              <button type="button" onClick={() => setRejectModal(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 space-y-2">
              <div><strong>Student:</strong> {rejectModal.studentId?.name}</div>
              <div><strong>Student ID:</strong> {rejectModal.studentId?.studentId}</div>
              <div><strong>Request:</strong> {rejectModal.courseId?.title || 'Student Portal Registration'}</div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Rejection Reason (optional)</label>
              <textarea
                value={rejectModal.reason}
                onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
                placeholder="Provide a reason for rejection..."
                rows={3}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRejectModal(null)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="button" onClick={confirmRejectEnrollment} className="px-4 py-2 bg-rose-600 text-white rounded-lg font-semibold">Reject Enrollment</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

