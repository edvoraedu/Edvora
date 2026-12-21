import React, { useState } from 'react';
import { Plus, Search, Eye, EyeOff, Edit, Trash2, MessageCircle, X, Wand2, Copy, Check } from 'lucide-react';
import API_CONFIG from '../../config/api';

const generateTeacherPassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$!';
  const all = upper + lower + digits + symbols;
  const pick = (str) => str[Math.floor(Math.random() * str.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  for (let i = 0; i < 6; i += 1) chars.push(pick(all));
  return chars.sort(() => Math.random() - 0.5).join('');
};

const ROLE_CONFIG = {
  teachers: {
    title: 'Teacher Management',
    subtitle: 'Manage assigned teachers, subjects, classes, and portal access',
    addLabel: 'Add Teacher',
    idPrefix: 'EDV-TCH-',
    filterLabel: 'Subject',
    filterOptions: ['All', 'Maths', 'Science', 'English', 'ICT', 'Sinhala', 'Tamil Literature'],
    storageKey: 'edvora_teachers_list',
    columns: [
      { key: 'code', label: 'Teacher ID' },
      { key: 'name', label: 'Name' },
      { key: 'primaryAttr', label: 'Subject(s)' },
      { key: 'secondaryAttr', label: 'Grades / Classes' },
      { key: 'status', label: 'Status' },
    ],
    initialRows: [
      { id: 't1', code: 'EDV-TCH-001', name: 'Mr. Perera', email: 'perera@edvora.lk', phone: '077 123 4567', primaryAttr: 'Maths', secondaryAttr: 'Grade 9–11 (10-A, 10-B, 11-A)', status: 'Active', extra: 'B.Sc. Mathematics' },
      { id: 't2', code: 'EDV-TCH-002', name: 'Ms. Silva', email: 'silva@edvora.lk', phone: '071 456 7890', primaryAttr: 'Science', secondaryAttr: 'Grade 10 (10-A, 10-E)', status: 'Active', extra: 'B.Sc. Biological Science' },
      { id: 't3', code: 'EDV-TCH-003', name: 'Mrs. Kumari', email: 'kumari@edvora.lk', phone: '076 987 6543', primaryAttr: 'English', secondaryAttr: 'Grade 6–11', status: 'Active', extra: 'B.A. English' },
    ],
  },
  staff: {
    title: 'Staff Management',
    subtitle: 'Manage administrative, finance, IT, and support staff members',
    addLabel: 'Add Staff',
    idPrefix: 'EDV-STF-',
    filterLabel: 'Department',
    filterOptions: ['All', 'Administration', 'Finance', 'IT Support', 'Front Desk'],
    storageKey: 'edvora_staff_list',
    columns: [
      { key: 'code', label: 'Staff ID' },
      { key: 'name', label: 'Name' },
      { key: 'primaryAttr', label: 'Department' },
      { key: 'secondaryAttr', label: 'Role / Shift' },
      { key: 'status', label: 'Status' },
    ],
    initialRows: [
      { id: 'st1', code: 'EDV-STF-001', name: 'Sunil Fernando', email: 'sunil@edvora.lk', phone: '077 333 2211', primaryAttr: 'Administration', secondaryAttr: 'Coordinator · Day', status: 'Active', extra: 'Main Office' },
      { id: 'st2', code: 'EDV-STF-002', name: 'Nadeesha Peris', email: 'nadeesha@edvora.lk', phone: '071 222 8899', primaryAttr: 'Finance', secondaryAttr: 'Accounts Officer', status: 'Active', extra: 'Fee Counter' },
      { id: 'st3', code: 'EDV-STF-003', name: 'Chamara Dias', email: 'chamara@edvora.lk', phone: '075 444 1100', primaryAttr: 'IT Support', secondaryAttr: 'Lab & LMS Tech', status: 'Inactive', extra: 'Server Room' },
    ],
  },
  parents: {
    title: 'Parent Management',
    subtitle: 'View and manage authorized parent/guardian contacts linked to students',
    addLabel: 'Add Parent',
    idPrefix: 'EDV-PAR-',
    filterLabel: 'Relationship',
    filterOptions: ['All', 'Father', 'Mother', 'Guardian'],
    storageKey: 'edvora_parents_list',
    columns: [
      { key: 'code', label: 'Parent ID' },
      { key: 'name', label: 'Name' },
      { key: 'primaryAttr', label: 'Relationship' },
      { key: 'secondaryAttr', label: 'Linked Student(s)' },
      { key: 'status', label: 'Status' },
    ],
    initialRows: [
      { id: 'p1', code: 'EDV-PAR-001', name: 'Sunil Perera', email: 'sunil.p@edvora.lk', phone: '077 234 5678', primaryAttr: 'Father', secondaryAttr: 'Nimal Perera (EDV-STU-00001)', status: 'Active', extra: 'Preferred: SMS' },
      { id: 'p2', code: 'EDV-PAR-002', name: 'Mala Silva', email: 'mala@edvora.lk', phone: '071 876 5432', primaryAttr: 'Mother', secondaryAttr: 'Kamala Silva (EDV-STU-00002)', status: 'Active', extra: 'Preferred: Email' },
      { id: 'p3', code: 'EDV-PAR-003', name: 'Rohan Fernando', email: 'rohan@edvora.lk', phone: '076 345 1122', primaryAttr: 'Father', secondaryAttr: 'Kasun Fernando (EDV-STU-00003)', status: 'Pending', extra: 'Preferred: SMS' },
    ],
  },
};

const formatWhatsAppUrl = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const intl = digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
};

export default function RoleDirectoryView({ roleType }) {
  const cfg = ROLE_CONFIG[roleType] || ROLE_CONFIG.teachers;

  const [rows, setRows] = useState(() => {
    try {
      const raw = localStorage.getItem(cfg.storageKey);
      return raw ? JSON.parse(raw) : cfg.initialRows;
    } catch {
      return cfg.initialRows;
    }
  });

  const [filterVal, setFilterVal] = useState('All');
  const [search, setSearch] = useState('');
  const [viewRow, setViewRow] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [copiedPw, setCopiedPw] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    primaryAttr: cfg.filterOptions[1] || '',
    secondaryAttr: '',
    status: 'Active',
    extra: '',
    password: '',
    confirmPassword: '',
  });

  const persist = (next) => {
    setRows(next);
    try {
      localStorage.setItem(cfg.storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setFormError('');
    setShowPassword(false);
    setCopiedPw(false);
    setForm({
      name: '',
      email: '',
      phone: '',
      primaryAttr: cfg.filterOptions[1] || '',
      secondaryAttr: '',
      status: 'Active',
      extra: '',
      password: '',
      confirmPassword: '',
    });
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row.id);
    setFormError('');
    setShowPassword(false);
    setCopiedPw(false);
    setForm({
      name: row.name,
      email: row.email,
      phone: row.phone,
      primaryAttr: row.primaryAttr,
      secondaryAttr: row.secondaryAttr,
      status: row.status,
      extra: row.extra || '',
      password: '',
      confirmPassword: '',
    });
    setFormOpen(true);
  };

  const handleAutoGeneratePassword = () => {
    const pw = generateTeacherPassword();
    setForm((p) => ({ ...p, password: pw, confirmPassword: pw }));
    setShowPassword(true);
    setFormError('');
  };

  const handleCopyPassword = async () => {
    if (!form.password) return;
    try {
      await navigator.clipboard.writeText(form.password);
      setCopiedPw(true);
      setTimeout(() => setCopiedPw(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) {
      setFormError('Name is required.');
      return;
    }

    const isTeacher = roleType === 'teachers';
    if (isTeacher) {
      if (!form.email.trim()) {
        setFormError('Email is required so the teacher can log in.');
        return;
      }
      if (!editingId && !form.password) {
        setFormError('Password is required to create teacher login.');
        return;
      }
      if (form.password || form.confirmPassword) {
        if (form.password.length < 6) {
          setFormError('Password must be at least 6 characters.');
          return;
        }
        if (form.password !== form.confirmPassword) {
          setFormError('Password and Confirm Password do not match.');
          return;
        }
      }
    }

    const { password, confirmPassword, ...rowData } = form;
    void confirmPassword;

    if (isTeacher && !editingId) {
      setSaving(true);
      try {
        const res = await fetch(`${API_CONFIG.API_URL}/admin/auth/register-teacher`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            password,
            phone: form.phone,
            status: form.status,
          }),
        });
        const data = await res.json();
        if (!res.ok && !data?.message?.toLowerCase().includes('already exists')) {
          setFormError(data.message || 'Failed to create teacher login.');
          setSaving(false);
          return;
        }
      } catch {
        // continue with local record if backend is offline
      } finally {
        setSaving(false);
      }
    }

    if (editingId) {
      persist(rows.map((r) => (r.id === editingId ? { ...r, ...rowData, name: form.name.trim() } : r)));
    } else {
      const nextCode = `${cfg.idPrefix}${String(rows.length + 1).padStart(3, '0')}`;
      persist([{ id: `${Date.now()}`, code: nextCode, ...rowData, name: form.name.trim() }, ...rows]);
    }
    setFormOpen(false);
  };

  const handleDelete = (id) => {
    persist(rows.filter((r) => r.id !== id));
  };

  const filtered = rows.filter((r) => {
    if (filterVal !== 'All' && !r.primaryAttr.toLowerCase().includes(filterVal.toLowerCase())) return false;
    if (
      search.trim() &&
      !r.name.toLowerCase().includes(search.toLowerCase()) &&
      !r.code.toLowerCase().includes(search.toLowerCase()) &&
      !r.secondaryAttr.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const totalCount = rows.length;
  const activeCount = rows.filter((r) => r.status === 'Active').length;
  const inactiveCount = rows.filter((r) => r.status !== 'Active').length;
  const uniquePrimary = new Set(rows.map((r) => r.primaryAttr)).size;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            User Management › {cfg.title}
          </h1>
          <p className="text-xs text-slate-500">{cfg.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm w-fit"
        >
          <Plus className="w-3.5 h-3.5" /> {cfg.addLabel}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">Total</div><div className="text-xl font-black text-slate-900 mt-0.5">{totalCount}</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">Active</div><div className="text-xl font-black text-emerald-600 mt-0.5">{activeCount}</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">Inactive / Pending</div><div className="text-xl font-black text-amber-600 mt-0.5">{inactiveCount}</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">{cfg.filterLabel}s</div><div className="text-xl font-black text-indigo-700 mt-0.5">{uniquePrimary}</div></div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <select
          value={filterVal}
          onChange={(e) => setFilterVal(e.target.value)}
          className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-lg px-2.5 py-1.5 font-semibold w-fit"
        >
          {cfg.filterOptions.map((opt) => (
            <option key={opt} value={opt}>{cfg.filterLabel}: {opt}</option>
          ))}
        </select>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name..."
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
                {cfg.columns.map((col) => (
                  <th key={col.key} className="p-3.5">{col.label}</th>
                ))}
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((r) => {
                const waUrl = formatWhatsAppUrl(r.phone);
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-indigo-700">{r.code}</td>
                    <td className="p-3.5 font-bold text-slate-900">{r.name}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[0.75rem]">
                        {r.primaryAttr}
                      </span>
                    </td>
                    <td className="p-3.5">{r.secondaryAttr}</td>
                    <td className="p-3.5">
                      {r.status === 'Active' ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.75rem]">Active</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold text-[0.75rem]">{r.status}</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {waUrl && (
                          <a href={waUrl} target="_blank" rel="noreferrer" className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded" title={`WhatsApp ${r.phone}`}>
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button type="button" onClick={() => setViewRow(r)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded" title="View">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => openEdit(r)} className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded" title="Edit">
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDelete(r.id)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded" title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">No records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Modal */}
      {viewRow && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-2.5 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">{viewRow.name}</h2>
              <button type="button" onClick={() => setViewRow(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div><strong>ID:</strong> {viewRow.code}</div>
            <div><strong>{cfg.columns[2].label}:</strong> {viewRow.primaryAttr}</div>
            <div><strong>{cfg.columns[3].label}:</strong> {viewRow.secondaryAttr}</div>
            <div><strong>Email:</strong> {viewRow.email || '—'}</div>
            <div><strong>Phone / WhatsApp:</strong> {viewRow.phone || '—'}</div>
            <div><strong>Status:</strong> {viewRow.status}</div>
            <div><strong>Notes:</strong> {viewRow.extra || '—'}</div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {formOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3 text-xs shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">{editingId ? `Edit ${cfg.title.replace(' Management', '')}` : cfg.addLabel}</h2>
              <button type="button" onClick={() => setFormOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            {formError && (
              <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[0.75rem] font-medium">
                {formError}
              </div>
            )}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Name *</label>
              <input type="text" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Email {roleType === 'teachers' ? '*' : ''}
                </label>
                <input
                  type="email"
                  required={roleType === 'teachers'}
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder={roleType === 'teachers' ? 'teacher@edvora.lk' : ''}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone / WhatsApp</label>
                <input type="text" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
            </div>
            {roleType === 'teachers' && (
              <div className="p-3 rounded-xl bg-[#F7F4FC] border border-[#EDE5F5] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#352052]">
                    Teacher Login Credentials {!editingId ? '*' : '(Optional)'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {form.password && (
                      <button
                        type="button"
                        onClick={handleCopyPassword}
                        className="px-2 py-1 rounded-md bg-white border border-[#EDE5F5] text-[0.75rem] font-semibold text-[#352052] hover:bg-[#EDE5F5]/60 inline-flex items-center gap-1"
                        title="Copy password"
                      >
                        {copiedPw ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        {copiedPw ? 'Copied' : 'Copy'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleAutoGeneratePassword}
                      className="px-2.5 py-1 rounded-md bg-[#8B5CF6] hover:bg-[#6D28D9] text-white text-[0.75rem] font-semibold inline-flex items-center gap-1 shadow-sm"
                    >
                      <Wand2 className="w-3 h-3" /> Auto Generate
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Password {!editingId ? '*' : ''}
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required={!editingId}
                        value={form.password}
                        onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                        placeholder="Min 6 chars"
                        className="w-full bg-white border border-slate-200 rounded-lg pl-3 pr-8 py-2"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Confirm Password {!editingId ? '*' : ''}
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required={!editingId}
                      value={form.confirmPassword}
                      onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      placeholder="Re-enter password"
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2"
                    />
                  </div>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">{cfg.columns[2].label}</label>
                <input type="text" value={form.primaryAttr} onChange={(e) => setForm((p) => ({ ...p, primaryAttr: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">{cfg.columns[3].label}</label>
                <input type="text" value={form.secondaryAttr} onChange={(e) => setForm((p) => ({ ...p, secondaryAttr: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <input type="text" value={form.extra} onChange={(e) => setForm((p) => ({ ...p, extra: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFormOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold disabled:opacity-60">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
