import React, { useState, useEffect, useCallback } from 'react';
import { Eye, FileText, RefreshCw, X, Printer } from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

export default function InvoicesReceiptsView() {
  const [activeTab, setActiveTab] = useState('Receipts');
  const [receipts, setReceipts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [payRes, feeRes] = await Promise.all([
        authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/payments`, { noRedirect: true }),
        authenticatedFetch(`${API_CONFIG.API_URL}/students/finance/student-fees`, { noRedirect: true }),
      ]);
      const payData = await payRes.json();
      const feeData = await feeRes.json();

      if (payRes.ok && payData.success) {
        setReceipts(
          (payData.data || []).map((p, idx) => ({
            id: p._id,
            docNo: p.receiptNumber || `RCP-${String(idx + 1).padStart(4, '0')}`,
            student: `${p.studentId?.name || 'Student'} (${p.studentIdNumber})`,
            amount: Number(p.totalAmount) || 0,
            date: p.paymentDate || p.createdAt,
            status: p.paymentStatus || 'Paid',
            method: p.paymentMethod || 'Cash',
            purpose: p.purpose || p.paymentType || 'Tuition Fee',
            type: 'Receipt',
          }))
        );
      }

      if (feeRes.ok && feeData.success) {
        setInvoices(
          (feeData.data || []).map((f, idx) => ({
            id: f._id,
            docNo: `INV-${new Date().getFullYear()}-${String(idx + 1).padStart(4, '0')}`,
            student: `${f.name} (${f.studentId})`,
            amount: Number(f.totalFee) || 0,
            date: new Date().toISOString(),
            status: f.status,
            method: f.cardType || 'Full Card',
            purpose: `${f.grade} Fee Invoice`,
            type: 'Invoice',
          }))
        );
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const rows = activeTab === 'Receipts' ? receipts : invoices;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Finance &amp; Payments › Invoices &amp; Receipts
          </h1>
          <p className="text-xs text-slate-500">
            View and print official student invoices and payment receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchData}
          className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 shadow-sm w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {['Invoices', 'Receipts'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === tab
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab} ({tab === 'Receipts' ? receipts.length : invoices.length})
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">#</th>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5 font-mono font-bold text-indigo-700">{r.docNo}</td>
                  <td className="p-3.5 font-semibold text-slate-900">{r.student}</td>
                  <td className="p-3.5 font-bold">LKR {r.amount.toLocaleString()}</td>
                  <td className="p-3.5 text-slate-500">
                    {r.date ? new Date(r.date).toLocaleDateString() : '—'}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold text-[0.75rem] ${
                        r.status === 'Paid'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(r)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewDoc(r);
                          setTimeout(() => window.print(), 200);
                        }}
                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md font-semibold inline-flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3" /> PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No {activeTab.toLowerCase()} found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview / Print Modal */}
      {previewDoc && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  EDVORA LMS · Official {previewDoc.type}
                </h2>
                <span className="font-mono text-indigo-600 font-semibold">{previewDoc.docNo}</span>
              </div>
              <button type="button" onClick={() => setPreviewDoc(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex justify-between"><span className="text-slate-500">Student:</span><strong>{previewDoc.student}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Description:</span><strong>{previewDoc.purpose}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Date:</span><strong>{new Date(previewDoc.date).toLocaleDateString()}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Method / Card:</span><strong>{previewDoc.method}</strong></div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                <span className="font-bold">Total Amount:</span>
                <strong className="text-indigo-700">LKR {previewDoc.amount.toLocaleString()}</strong>
              </div>
              <div className="pt-2 border-t border-slate-200 text-center text-[0.75rem] text-slate-500">
                System by{' '}
                <a
                  href="https://solutions.zoragroup.lk/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 font-semibold hover:underline"
                >
                  https://solutions.zoragroup.lk/
                </a>
                {' · '}
                <span className="font-semibold text-slate-700">+94 777 321 165</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPreviewDoc(null)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Close</button>
              <button type="button" onClick={() => window.print()} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold inline-flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
