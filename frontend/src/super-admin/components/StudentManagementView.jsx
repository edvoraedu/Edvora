import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  MessageCircle,
  X,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const GRADE_OPTIONS = Array.from({ length: 13 }, (_, i) => `Grade ${i + 1}`);
const STREAM_OPTIONS = ['Biological Science', 'Physical Science', 'Science', 'Mathematics', 'Commerce', 'Arts', 'Technology', 'Common / O/L', 'Other'];
const MEDIUM_OPTIONS = ['Sinhala', 'English', 'Tamil'];
const GENDER_OPTIONS = ['Male', 'Female', 'Other'];
const DISTRICT_OPTIONS = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha',
  'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala',
  'Mannar', 'Matale', 'Matara', 'Moneragala', 'Mullaitivu', 'Nuwara Eliya',
  'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya',
];

const DEFAULT_SUBJECTS = ['Maths', 'Science', 'English', 'ICT', 'Sinhala', 'History', 'Commerce', 'Tamil Literature'];

const getInstituteSubjects = () => {
  try {
    const raw = localStorage.getItem('edvora_subjects');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((s) => s.name);
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_SUBJECTS;
};

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  contactNumber: '',
  whatsappNumber: '',
  email: '',
  birthday: '',
  gender: 'Male',
  school: '',
  grade: 'Grade 10',
  stream: 'Common / O/L',
  medium: 'Sinhala',
  guardianName: '',
  guardianContact: '',
  address: '',
  city: '',
  district: 'Colombo',
  selectedSubjects: [],
  password: '',
  registrationStatus: 'Active',
  paymentStatus: 'Pending',
  cardType: 'Full Card',
  concessionScope: 'all',
  concessionSubjects: [],
};

const formatWhatsAppUrl = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const intl = digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
};

export default function StudentManagementView() {
  const [students, setStudents] = useState([]);
  const [kpis, setKpis] = useState({ total: 0, active: 0, inactive: 0, pending: 0, newThisMonth: 0 });
  const [loading, setLoading] = useState(false);
  const [gradeFilter, setGradeFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [viewStudent, setViewStudent] = useState(null);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const instituteSubjects = getInstituteSubjects();

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/manage`, { noRedirect: true });
      const data = await res.json();
      if (res.ok && data.success) {
        setStudents(data.data || []);
        setKpis(data.kpis || { total: 0, active: 0, inactive: 0, newThisMonth: 0 });
      }
    } catch {
      // ignore if backend offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowPassword(false);
    setErrorMsg('');
    setFormOpen(true);
  };

  const openEdit = (s) => {
    setEditingId(s._id);
    const enrolledList =
      s.enrolledSubjects?.length > 0
        ? s.enrolledSubjects.map((x) => x.subjectName).filter(Boolean)
        : s.subject
        ? s.subject.split(',').map((x) => x.trim()).filter(Boolean)
        : [];
    setForm({
      firstName: s.firstName || s.name?.split(' ')[0] || '',
      lastName: s.lastName || s.name?.split(' ').slice(1).join(' ') || '',
      contactNumber: s.mobile || '',
      whatsappNumber: s.whatsappNumber || s.mobile || '',
      email: s.email || '',
      birthday: s.birthday ? String(s.birthday).slice(0, 10) : '',
      gender: s.gender || 'Other',
      school: s.school || '',
      grade: s.grade || 'Grade 10',
      stream: s.stream || '',
      medium: s.medium || 'Sinhala',
      guardianName: s.guardianName || '',
      guardianContact: s.guardianTelephone || '',
      address: s.address || '',
      city: s.city || '',
      district: s.district || '',
      selectedSubjects: enrolledList,
      password: '',
      registrationStatus: s.registrationStatus || 'Active',
      paymentStatus: s.paymentStatus || 'Pending',
      cardType: s.feeConcession?.cardType || s.cardType || 'Full Card',
      concessionScope: s.feeConcession?.scope || 'all',
      concessionSubjects: s.feeConcession?.subjects || [],
    });
    setShowPassword(false);
    setErrorMsg('');
    setFormOpen(true);
  };

  const toggleArrayItem = (field, value) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== value) : [...prev[field], value],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!editingId && !form.password.trim()) {
      setErrorMsg('Please set a login password for the student.');
      return;
    }

    const payload = {
      ...form,
      feeConcession: {
        cardType: form.cardType,
        scope: form.concessionScope,
        subjects: form.concessionScope === 'specific' ? form.concessionSubjects : [],
      },
    };

    try {
      const url = editingId
        ? `${API_CONFIG.API_URL}/students/manage/${editingId}`
        : `${API_CONFIG.API_URL}/students/manage`;
      const method = editingId ? 'PUT' : 'POST';
      const res = await authenticatedFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        noRedirect: true,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Failed to save student.');
        return;
      }
      setNotice(data.message || 'Saved successfully.');
      setFormOpen(false);
      fetchStudents();
    } catch {
      setErrorMsg('Network error while saving student.');
    }
  };

  const handleDelete = async (s) => {
    if (!window.confirm(`Delete student ${s.name} (${s.studentId})?`)) return;
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/manage/${s._id}`, {
        method: 'DELETE',
        noRedirect: true,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice(`Deleted ${s.studentId}.`);
        fetchStudents();
      }
    } catch {
      // ignore
    }
  };

  const filtered = students.filter((s) => {
    if (gradeFilter !== 'All' && s.grade !== gradeFilter) return false;
    if (
      search.trim() &&
      !(s.name || '').toLowerCase().includes(search.toLowerCase()) &&
      !(s.studentId || '').toLowerCase().includes(search.toLowerCase()) &&
      !(s.guardianName || '').toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            User Management › Student Management
          </h1>
          <p className="text-xs text-slate-500">
            Register students with login credentials, inspect full details, and manage Free / Half Card concessions.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm w-fit"
        >
          <Plus className="w-3.5 h-3.5" /> Add Student
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> {notice}</span>
          <button type="button" onClick={() => setNotice('')}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {kpis.pending > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs">
          <div className="font-semibold">
            {kpis.pending} new student registration{kpis.pending > 1 ? 's are' : ' is'} waiting for Super Admin approval.
          </div>
          <Link
            to="/super-admin/admissions/registrations"
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold w-fit shrink-0"
          >
            Review &amp; Approve ({kpis.pending}) →
          </Link>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">Total</div><div className="text-xl font-black text-slate-900 mt-0.5">{kpis.total}</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">Active</div><div className="text-xl font-black text-emerald-600 mt-0.5">{kpis.active}</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">Inactive</div><div className="text-xl font-black text-rose-600 mt-0.5">{kpis.inactive}</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">New This Month</div><div className="text-xl font-black text-indigo-700 mt-0.5">{kpis.newThisMonth}</div></div>
      </div>

      {/* Filter & Search */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-lg px-2.5 py-1.5 font-semibold w-fit"
        >
          <option value="All">Grade: All</option>
          {GRADE_OPTIONS.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name, guardian..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Student ID</th>
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Grade</th>
                <th className="p-3.5">Guardian</th>
                <th className="p-3.5">Fee / Card</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((s) => {
                const waUrl = formatWhatsAppUrl(s.whatsappNumber || s.mobile);
                const cardLabel = s.feeConcession?.cardType || s.cardType || 'Full Card';
                return (
                  <tr key={s._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-indigo-700">{s.studentId}</td>
                    <td className="p-3.5 font-bold text-slate-900">{s.name}</td>
                    <td className="p-3.5">{s.grade || '—'}</td>
                    <td className="p-3.5">{s.guardianName || '—'}</td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5">
                        <span>{s.paymentStatus === 'Paid' ? '' : ''}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${
                            cardLabel === 'Free Card'
                              ? 'bg-emerald-100 text-emerald-700'
                              : cardLabel === 'Half Card'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {cardLabel}
                        </span>
                      </div>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {waUrl ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded"
                            title={`WhatsApp ${s.whatsappNumber || s.mobile}`}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="p-1.5 text-slate-300" title="No WhatsApp number">
                            <MessageCircle className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setViewStudent(s)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                          title="View full registration details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                          title="Edit & Fee Concession"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    No students found. Click &ldquo;+ Add Student&rdquo; to register one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View All Details Modal */}
      {viewStudent && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{viewStudent.name}</h2>
                <span className="font-mono text-indigo-600 font-semibold">{viewStudent.studentId}</span>
              </div>
              <button type="button" onClick={() => setViewStudent(null)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="font-bold text-slate-500 uppercase text-[0.6875rem]">Personal &amp; Contact</div>
                <div><strong>First Name:</strong> {viewStudent.firstName || '—'}</div>
                <div><strong>Last Name:</strong> {viewStudent.lastName || '—'}</div>
                <div><strong>Birthday:</strong> {viewStudent.birthday ? String(viewStudent.birthday).slice(0, 10) : '—'}</div>
                <div><strong>Gender:</strong> {viewStudent.gender || '—'}</div>
                <div><strong>Contact:</strong> {viewStudent.mobile || '—'}</div>
                <div><strong>WhatsApp:</strong> {viewStudent.whatsappNumber || '—'}</div>
                <div><strong>Email:</strong> {viewStudent.email || '—'}</div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="font-bold text-slate-500 uppercase text-[0.6875rem]">Academic &amp; Address</div>
                <div><strong>School:</strong> {viewStudent.school || '—'}</div>
                <div><strong>Grade:</strong> {viewStudent.grade || '—'}</div>
                <div><strong>Stream:</strong> {viewStudent.stream || '—'}</div>
                <div><strong>Medium:</strong> {viewStudent.medium || '—'}</div>
                <div><strong>Address:</strong> {viewStudent.address || '—'}</div>
                <div><strong>City / District:</strong> {[viewStudent.city, viewStudent.district].filter(Boolean).join(', ') || '—'}</div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="font-bold text-slate-500 uppercase text-[0.6875rem]">Guardian</div>
                <div><strong>Guardian Name:</strong> {viewStudent.guardianName || '—'}</div>
                <div><strong>Guardian Contact:</strong> {viewStudent.guardianTelephone || '—'}</div>
              </div>

              <div className="p-3 bg-indigo-50/70 rounded-xl space-y-1">
                <div className="font-bold text-indigo-700 uppercase text-[0.6875rem]">Fee Card &amp; Subjects</div>
                <div><strong>Card Type:</strong> {viewStudent.feeConcession?.cardType || viewStudent.cardType || 'Full Card'}</div>
                <div>
                  <strong>Concession Scope:</strong>{' '}
                  {viewStudent.feeConcession?.scope === 'specific'
                    ? `Specific: ${(viewStudent.feeConcession?.subjects || []).join(', ') || 'None'}`
                    : 'Any subject in institute'}
                </div>
                <div><strong>Payment Status:</strong> {viewStudent.paymentStatus || 'Pending'}</div>
                <div><strong>Status:</strong> {viewStudent.registrationStatus || 'Active'}</div>
                <div><strong>Subjects:</strong> {viewStudent.subject || '—'}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Student Modal */}
      {formOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Student & Fee Card Concession' : 'Add New Student'}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
              </div>
            )}

            {/* Personal & Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">First Name *</label>
                <input type="text" required value={form.firstName} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Last Name</label>
                <input type="text" value={form.lastName} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Birthday *</label>
                <input type="date" required value={form.birthday} onChange={(e) => setForm((p) => ({ ...p, birthday: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Contact Number</label>
                <input type="text" value={form.contactNumber} onChange={(e) => setForm((p) => ({ ...p, contactNumber: e.target.value }))} placeholder="07X XXX XXXX" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">WhatsApp Number</label>
                <input type="text" value={form.whatsappNumber} onChange={(e) => setForm((p) => ({ ...p, whatsappNumber: e.target.value }))} placeholder="07X XXX XXXX" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                <select value={form.gender} onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                  {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">School</label>
                <input type="text" value={form.school} onChange={(e) => setForm((p) => ({ ...p, school: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {editingId ? 'New Password (optional)' : 'Login Password *'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required={!editingId}
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder={editingId ? 'Leave blank to keep current' : 'Student login password'}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 pr-8"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400">
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Academic */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Grade</label>
                <select value={form.grade} onChange={(e) => setForm((p) => ({ ...p, grade: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                  {GRADE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Stream</label>
                <select value={form.stream} onChange={(e) => setForm((p) => ({ ...p, stream: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                  {STREAM_OPTIONS.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Medium</label>
                <select value={form.medium} onChange={(e) => setForm((p) => ({ ...p, medium: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                  {MEDIUM_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>

            {/* Guardian & Address */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Guardian Name</label>
                <input type="text" value={form.guardianName} onChange={(e) => setForm((p) => ({ ...p, guardianName: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Guardian Contact</label>
                <input type="text" value={form.guardianContact} onChange={(e) => setForm((p) => ({ ...p, guardianContact: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">District</label>
                <select value={form.district} onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                  {DISTRICT_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input type="text" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">City</label>
                <input type="text" value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2" />
              </div>
            </div>

            {/* Enrolled Subjects */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Enrolled Subjects</label>
              <div className="flex flex-wrap gap-2">
                {instituteSubjects.map((sub) => (
                  <label key={sub} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.selectedSubjects.includes(sub)}
                      onChange={() => toggleArrayItem('selectedSubjects', sub)}
                    />
                    <span>{sub}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Fee Card / Free or Half Card Concession */}
            <div className="p-4 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-3">
              <div className="font-bold text-indigo-900">Fee Card &amp; Concession (Free / Half Card)</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Card Type</label>
                  <select
                    value={form.cardType}
                    onChange={(e) => setForm((p) => ({ ...p, cardType: e.target.value }))}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 font-semibold"
                  >
                    <option value="Full Card">Full Card (Standard)</option>
                    <option value="Half Card">Half Card (50% Free)</option>
                    <option value="Free Card">Free Card (100% Free)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Apply Card To</label>
                  <select
                    value={form.concessionScope}
                    onChange={(e) => setForm((p) => ({ ...p, concessionScope: e.target.value }))}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2"
                  >
                    <option value="all">Any subject in institute</option>
                    <option value="specific">Specific subject(s) only</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Status</label>
                  <select
                    value={form.registrationStatus}
                    onChange={(e) => setForm((p) => ({ ...p, registrationStatus: e.target.value }))}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>

              {form.concessionScope === 'specific' && form.cardType !== 'Full Card' && (
                <div>
                  <label className="block font-semibold text-indigo-800 mb-1">
                    Select specific subject(s) for {form.cardType}:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {instituteSubjects.map((sub) => (
                      <label key={sub} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-indigo-200 rounded-lg cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.concessionSubjects.includes(sub)}
                          onChange={() => toggleArrayItem('concessionSubjects', sub)}
                        />
                        <span>{sub}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold">
                {editingId ? 'Save Changes' : 'Create Student'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
