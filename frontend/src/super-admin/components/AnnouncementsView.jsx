import React, { useState } from 'react';
import { Plus, Eye, Edit, Trash2, X, Megaphone } from 'lucide-react';

const INITIAL_ANNOUNCEMENTS = [];

const STORAGE_KEY = 'edvora_announcements';

export default function AnnouncementsView() {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [viewItem, setViewItem] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    audience: 'All',
    message: '',
    by: 'Super Admin',
  });

  const persist = (next) => {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ title: '', audience: 'All', message: '', by: 'Super Admin' });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      audience: item.audience,
      message: item.message,
      by: item.by,
    });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingId) {
      persist(items.map((x) => (x.id === editingId ? { ...x, ...form, title: form.title.trim() } : x)));
    } else {
      persist([
        {
          id: `${Date.now()}`,
          ...form,
          title: form.title.trim(),
          publishedAt: new Date().toISOString(),
        },
        ...items,
      ]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id) => {
    persist(items.filter((x) => x.id !== id));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Communication Center › Announcements
          </h1>
          <p className="text-xs text-slate-500">
            Publish institute-wide announcements to students, teachers, parents, or staff.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm w-fit"
        >
          <Plus className="w-3.5 h-3.5" /> New Announcement
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Title</th>
                <th className="p-3.5">Audience</th>
                <th className="p-3.5">Published</th>
                <th className="p-3.5">By</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    No announcements published yet. Click &quot;New Announcement&quot; to broadcast updates.
                  </td>
                </tr>
              ) : items.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5 font-bold text-slate-900">
                    <span className="inline-flex items-center gap-2">
                      <Megaphone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      {a.title}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold text-[0.75rem]">
                      {a.audience}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-500">
                    {a.publishedAt ? new Date(a.publishedAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="p-3.5">{a.by}</td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button type="button" onClick={() => setViewItem(a)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded" title="View">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => openEdit(a)} className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded" title="Edit">
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleDelete(a.id)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Modal */}
      {viewItem && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">{viewItem.title}</h2>
              <button type="button" onClick={() => setViewItem(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div className="text-slate-500">Audience: <strong>{viewItem.audience}</strong> · By: <strong>{viewItem.by}</strong></div>
            <p className="text-slate-700 whitespace-pre-line">{viewItem.message}</p>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">{editingId ? 'Edit Announcement' : 'New Announcement'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Title</label>
              <input type="text" required value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="Announcement title" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Audience</label>
              <select value={form.audience} onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <option value="All">All</option>
                <option value="Students">Students</option>
                <option value="Teachers">Teachers</option>
                <option value="Parents">Parents</option>
                <option value="Staff">Staff</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Message</label>
              <textarea rows={4} required value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))} placeholder="Write announcement details..." className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">Publish</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
