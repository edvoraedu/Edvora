import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, RotateCcw } from 'lucide-react';

const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve'];

const MODULES = [
  { id: 'institute', label: 'Institute & Academic' },
  { id: 'users', label: 'Users' },
  { id: 'courses', label: 'Courses & Learning Content' },
  { id: 'classes', label: 'Classes & Timetable' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'assignments', label: 'Assignments' },
  { id: 'exams', label: 'Exams & Results' },
  { id: 'finance', label: 'Finance & Fees' },
  { id: 'comms', label: 'Communication' },
  { id: 'certificates', label: 'Certificates' },
  { id: 'settings', label: 'System Settings & Security' },
];

const buildMatrix = (preset) =>
  Object.fromEntries(MODULES.map((m) => [m.id, { ...(preset[m.id] || {}) }]));

const DEFAULT_MATRICES = {
  'Super Admin': buildMatrix(
    Object.fromEntries(
      MODULES.map((m) => [
        m.id,
        { view: true, create: true, edit: true, delete: true, approve: true },
      ])
    )
  ),
  Teacher: buildMatrix({
    institute: { view: false, create: false, edit: false, delete: false, approve: false },
    users: { view: true, create: false, edit: false, delete: false, approve: false },
    courses: { view: true, create: true, edit: true, delete: true, approve: false },
    classes: { view: true, create: false, edit: false, delete: false, approve: false },
    attendance: { view: true, create: true, edit: true, delete: false, approve: false },
    assignments: { view: true, create: true, edit: true, delete: true, approve: true },
    exams: { view: true, create: true, edit: true, delete: true, approve: false },
    finance: { view: true, create: false, edit: false, delete: false, approve: false },
    comms: { view: true, create: true, edit: true, delete: true, approve: false },
    certificates: { view: true, create: true, edit: false, delete: false, approve: false },
    settings: { view: false, create: false, edit: false, delete: false, approve: false },
  }),
  Student: buildMatrix({
    institute: { view: false, create: false, edit: false, delete: false, approve: false },
    users: { view: false, create: false, edit: false, delete: false, approve: false },
    courses: { view: true, create: false, edit: false, delete: false, approve: false },
    classes: { view: true, create: false, edit: false, delete: false, approve: false },
    attendance: { view: true, create: false, edit: false, delete: false, approve: false },
    assignments: { view: true, create: true, edit: false, delete: false, approve: false },
    exams: { view: true, create: true, edit: false, delete: false, approve: false },
    finance: { view: true, create: true, edit: false, delete: false, approve: false },
    comms: { view: true, create: true, edit: false, delete: false, approve: false },
    certificates: { view: true, create: false, edit: false, delete: false, approve: false },
    settings: { view: false, create: false, edit: false, delete: false, approve: false },
  }),
};

const STORAGE_KEY = 'edvora_role_permissions_matrix';

export default function RolesPermissionsView() {
  const [selectedRole, setSelectedRole] = useState('Super Admin');
  const [matrices, setMatrices] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_MATRICES, ...JSON.parse(raw) } : DEFAULT_MATRICES;
    } catch {
      return DEFAULT_MATRICES;
    }
  });
  const [notice, setNotice] = useState('');

  const currentMatrix = matrices[selectedRole] || DEFAULT_MATRICES['Super Admin'];

  const toggleCell = (moduleId, action) => {
    setNotice('');
    setMatrices((prev) => ({
      ...prev,
      [selectedRole]: {
        ...prev[selectedRole],
        [moduleId]: {
          ...prev[selectedRole]?.[moduleId],
          [action]: !prev[selectedRole]?.[moduleId]?.[action],
        },
      },
    }));
  };

  const handleSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(matrices));
    } catch {
      // ignore
    }
    setNotice(`Permission matrix saved for ${selectedRole}.`);
  };

  const handleReset = () => {
    setMatrices((prev) => ({
      ...prev,
      [selectedRole]: DEFAULT_MATRICES[selectedRole],
    }));
    setNotice(`Reset ${selectedRole} permissions to defaults (click Save Matrix to persist).`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            User Management › Roles &amp; Permissions
          </h1>
          <p className="text-xs text-slate-500">
            Configure module-level permissions across Super Admin, Teacher, and Student portals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Save Matrix
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Role Selector */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-bold text-slate-700">Role:</span>
          <select
            value={selectedRole}
            onChange={(e) => {
              setSelectedRole(e.target.value);
              setNotice('');
            }}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
          >
            <option value="Super Admin">Super Admin</option>
            <option value="Teacher">Teacher</option>
            <option value="Student">Student</option>
          </select>
        </div>
        <div className="text-[0.75rem] text-slate-500">
          Viewing matrix for <strong className="text-indigo-700">{selectedRole}</strong>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Module</th>
                {ACTIONS.map((a) => (
                  <th key={a} className="p-3.5 text-center capitalize">{a}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {MODULES.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5 font-bold text-slate-900">{m.label}</td>
                  {ACTIONS.map((a) => (
                    <td key={a} className="p-3.5 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(currentMatrix[m.id]?.[a])}
                        onChange={() => toggleCell(m.id, a)}
                        className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
