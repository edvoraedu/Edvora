import React, { useState, useEffect, useCallback } from 'react';
import { Search, Eye, Edit, MessageCircle, RefreshCw, X } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const formatWhatsAppUrl = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const intl = digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
};

export default function ParentManagementView() {
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [relFilter, setRelFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [viewRow, setViewRow] = useState(null);
  const [editRow, setEditRow] = useState(null);

  const fetchParentsFromStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/manage`, { noRedirect: true });
      const data = await res.json();
      if (res.ok && data.success) {
        const list = (data.data || [])
          .filter((s) => s.guardianName || s.guardianTelephone || s.guardianEmail)
          .map((s, idx) => ({
            id: s._id,
            parentId: `EDV-PAR-${String(idx + 1).padStart(3, '0')}`,
            name: s.guardianName || 'Guardian',
            relationship: s.guardianRelationship || 'Guardian',
            phone: s.guardianTelephone || '—',
            email: s.guardianEmail || '—',
            address: s.guardianAddress || s.address || '—',
            linkedStudent: `${s.name} (${s.studentId})`,
            studentStatus: s.registrationStatus || 'Active',
          }));
        setParents(list);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchParentsFromStudents();
  }, [fetchParentsFromStudents]);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editRow) return;
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/manage/${editRow.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guardianName: editRow.name,
          guardianContact: editRow.phone === '—' ? '' : editRow.phone,
        }),
        noRedirect: true,
      });
      if (res.ok) {
        setEditRow(null);
        fetchParentsFromStudents();
      }
    } catch {
      // ignore
    }
  };

  const filtered = parents.filter((p) => {
    if (relFilter !== 'All' && p.relationship.toLowerCase() !== relFilter.toLowerCase()) {
      return false;
    }
    if (
      search.trim() &&
      !p.name.toLowerCase().includes(search.toLowerCase()) &&
      !p.phone.toLowerCase().includes(search.toLowerCase()) &&
      !p.linkedStudent.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const total = parents.length;
  const activeCount = parents.filter((p) => p.studentStatus === 'Active').length;
  const withPhone = parents.filter((p) => p.phone && p.phone !== '—').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            User Management › Parent Management
          </h1>
          <p className="text-xs text-slate-500">
            Automatically linked from registered students&apos; guardian information.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchParentsFromStudents}
          className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 shadow-sm w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-slate-500 font-semibold">Total Guardians</div>
          <div className="text-xl font-black text-slate-900 mt-0.5">{total}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-slate-500 font-semibold">Active Linked</div>
          <div className="text-xl font-black text-emerald-600 mt-0.5">{activeCount}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-slate-500 font-semibold">With Phone No</div>
          <div className="text-xl font-black text-indigo-700 mt-0.5">{withPhone}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-slate-500 font-semibold">Linked Students</div>
          <div className="text-xl font-black text-slate-900 mt-0.5">{total}</div>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <select
          value={relFilter}
          onChange={(e) => setRelFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-lg px-2.5 py-1.5 font-semibold w-fit"
        >
          <option value="All">Relationship: All</option>
          <option value="Father">Father</option>
          <option value="Mother">Mother</option>
          <option value="Guardian">Guardian</option>
        </select>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guardian, phone, student..."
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
                <th className="p-3.5">Parent ID</th>
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Phone No</th>
                <th className="p-3.5">Relationship</th>
                <th className="p-3.5">Linked Student</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((p) => {
                const waUrl = formatWhatsAppUrl(p.phone);
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-indigo-700">{p.parentId}</td>
                    <td className="p-3.5 font-bold text-slate-900">{p.name}</td>
                    <td className="p-3.5 font-mono">{p.phone}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[0.75rem]">
                        {p.relationship}
                      </span>
                    </td>
                    <td className="p-3.5">{p.linkedStudent}</td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold text-[0.75rem] ${
                          p.studentStatus === 'Active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {p.studentStatus === 'Active' ? 'Active' : `${p.studentStatus}`}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded"
                            title={`WhatsApp ${p.phone}`}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setViewRow(p)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditRow({ ...p })}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                          title="Edit Guardian Contact"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No guardian records found. Guardians appear automatically when students register with guardian details.
                  </td>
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
              <button type="button" onClick={() => setViewRow(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div><strong>Parent ID:</strong> {viewRow.parentId}</div>
            <div><strong>Relationship:</strong> {viewRow.relationship}</div>
            <div><strong>Phone No:</strong> {viewRow.phone}</div>
            <div><strong>Email:</strong> {viewRow.email}</div>
            <div><strong>Address:</strong> {viewRow.address}</div>
            <div><strong>Linked Student:</strong> {viewRow.linkedStudent}</div>
          </div>
        </div>
      )}

      {/* Edit Guardian Contact Modal */}
      {editRow && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEdit} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">Edit Guardian Contact</h2>
              <button type="button" onClick={() => setEditRow(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Guardian Name</label>
              <input
                type="text"
                required
                value={editRow.name}
                onChange={(e) => setEditRow((p) => ({ ...p, name: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone No</label>
              <input
                type="text"
                value={editRow.phone}
                onChange={(e) => setEditRow((p) => ({ ...p, phone: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditRow(null)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
