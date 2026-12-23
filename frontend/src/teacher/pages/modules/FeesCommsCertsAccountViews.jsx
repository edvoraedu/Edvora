import React, { useState, useEffect, useRef } from 'react';
import { Lock, Send, AlertTriangle, X, Eye, Search, Plus, Pencil, Trash2, Camera, User, CheckCircle2, GraduationCap, Globe, Landmark } from 'lucide-react';
import { TEACHER_STUDENTS } from '../../teacherData';
import noDataNotice from './noDataNotice';
import { staffApi } from '../../../utils/videoApi';
import API_CONFIG from '../../../config/api';
import SafeImage from '../../../components/SafeImage';
import BankAccountsForm from '../../../components/BankAccountsForm';

const TEACHER_GRADE_OPTIONS = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];

export function FeesView({ subtab }) {
  const [feeClassFilter, setFeeClassFilter] = useState('All Classes');
  const [historyStudent, setHistoryStudent] = useState(null);
  const [selectedFeeStudent, setSelectedFeeStudent] = useState(() => TEACHER_STUDENTS[0]);
  const [stuFeeClass, setStuFeeClass] = useState('All Classes');
  const [stuFeeQuery, setStuFeeQuery] = useState('');
  const [stuFeeOpen, setStuFeeOpen] = useState(false);
  const [stuFeeRecentIds, setStuFeeRecentIds] = useState(() => [TEACHER_STUDENTS[0]?.id].filter(Boolean));
  const [outClassFilter, setOutClassFilter] = useState('All Classes');
  const [outStatusFilter, setOutStatusFilter] = useState('Overdue');
  const [payHistStudent, setPayHistStudent] = useState('All Students');
  const [payHistClass, setPayHistClass] = useState('All Classes');
  const [payHistFrom, setPayHistFrom] = useState('');
  const [payHistTo, setPayHistTo] = useState('');
  const [receiptPreview, setReceiptPreview] = useState(null);

  const classOptions = ['All Classes', ...Array.from(new Set(TEACHER_STUDENTS.map((s) => s.className)))];

  if (subtab === 'student-status') {
    const lookupMatches = TEACHER_STUDENTS.filter((s) => {
      if (stuFeeClass !== 'All Classes' && s.className !== stuFeeClass) return false;
      const q = stuFeeQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.className || '').toLowerCase().includes(q)
      );
    }).slice(0, 15);

    const recentStudents = stuFeeRecentIds
      .map((id) => TEACHER_STUDENTS.find((s) => s.id === id))
      .filter(Boolean);

    const selectFeeStudent = (stu) => {
      setSelectedFeeStudent(stu);
      setStuFeeQuery('');
      setStuFeeOpen(false);
      setStuFeeRecentIds((prev) => [stu.id, ...prev.filter((id) => id !== stu.id)].slice(0, 4));
    };

    if (!selectedFeeStudent) return noDataNotice('No students yet. Payment status appears here once students are enrolled in your classes.');
    const perTerm = Math.round(selectedFeeStudent.totalFee / 3);
    const t1Paid = Math.min(perTerm, selectedFeeStudent.paidFee);
    const t2Paid = Math.min(perTerm, Math.max(0, selectedFeeStudent.paidFee - perTerm));
    const t3Amount = selectedFeeStudent.totalFee - perTerm * 2;
    const t3Paid = Math.max(0, selectedFeeStudent.paidFee - perTerm * 2);

    const installments = [
      { month: 'T1', amount: perTerm, paid: t1Paid, date: '10 Jan' },
      { month: 'T2', amount: perTerm, paid: t2Paid, date: t2Paid > 0 ? '05 Apr' : '—' },
      {
        month: 'T3',
        amount: t3Amount,
        paid: t3Paid,
        date: t3Paid > 0 ? selectedFeeStudent.lastPaidDate || '05 Nov' : '—',
      },
    ];

    return (
      <div className="space-y-4">
        {/* Smart Student Selector */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={stuFeeClass}
              onChange={(e) => {
                setStuFeeClass(e.target.value);
                setStuFeeOpen(true);
              }}
              aria-label="Filter by Class"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700"
            >
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>

            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={stuFeeQuery}
                onFocus={() => setStuFeeOpen(true)}
                onChange={(e) => {
                  setStuFeeQuery(e.target.value);
                  setStuFeeOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && lookupMatches.length > 0) {
                    e.preventDefault();
                    selectFeeStudent(lookupMatches[0]);
                  } else if (e.key === 'Escape') {
                    setStuFeeOpen(false);
                  }
                }}
                placeholder="Search student by ID, Name, or Phone (Press Enter)..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-8 py-2 text-xs text-slate-800 focus:outline-none focus:border-violet-500"
              />
              {stuFeeQuery && (
                <button
                  type="button"
                  onClick={() => setStuFeeQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {stuFeeOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-64 overflow-y-auto divide-y divide-slate-100">
                  {lookupMatches.length === 0 ? (
                    <div className="p-3 text-xs text-slate-400 text-center">No matching students found.</div>
                  ) : (
                    lookupMatches.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => selectFeeStudent(s)}
                        className={`w-full text-left px-3 py-2 text-xs hover:bg-violet-50 flex items-center justify-between gap-2 ${
                          selectedFeeStudent.id === s.id ? 'bg-violet-50/70' : ''
                        }`}
                      >
                        <div>
                          <span className="font-semibold text-slate-900">{s.name}</span>
                          <span className="text-slate-400 ml-1.5">· {s.phone}</span>
                        </div>
                        <span className="font-mono text-[0.75rem] font-semibold text-violet-700 shrink-0">
                          {s.id} · {s.className}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {recentStudents.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[0.75rem] pt-1 border-t border-slate-100">
              <span className="text-slate-400 font-semibold">Recent:</span>
              {recentStudents.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectFeeStudent(s)}
                  className={`px-2 py-0.5 rounded-full font-medium border transition-colors ${
                    selectedFeeStudent.id === s.id
                      ? 'bg-violet-50 border-violet-200 text-violet-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {s.name} ({s.id})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Student Payment Status Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Student Payment Status · {selectedFeeStudent.name}
            </h2>
            <span className="text-[0.75rem] font-mono font-semibold text-slate-500">
              {selectedFeeStudent.id} · {selectedFeeStudent.className}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Month</th>
                  <th className="p-3.5">Amount</th>
                  <th className="p-3.5">Paid</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {installments.map((inst) => {
                  const status =
                    inst.paid >= inst.amount ? 'Paid' : inst.paid > 0 ? 'Part' : 'Unpaid';
                  return (
                    <tr key={inst.month} className="hover:bg-slate-50/70">
                      <td className="p-3.5 font-semibold text-slate-900">{inst.month}</td>
                      <td className="p-3.5 text-slate-700">{inst.amount.toLocaleString()}</td>
                      <td className="p-3.5 font-semibold text-emerald-700">{inst.paid.toLocaleString()}</td>
                      <td className="p-3.5">
                        {status === 'Paid' && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.6875rem]">
                            Paid
                          </span>
                        )}
                        {status === 'Part' && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold text-[0.6875rem]">
                            Part
                          </span>
                        )}
                        {status === 'Unpaid' && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold text-[0.6875rem]">
                            Unpaid
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-slate-600">{inst.date}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-800 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Read-only — no editing or payment recording</span>
          </div>
        </div>
      </div>
    );
  }
  const classStudents =
    feeClassFilter === 'All Classes'
      ? TEACHER_STUDENTS
      : TEACHER_STUDENTS.filter((s) => s.className === feeClassFilter);

  if (subtab === 'outstanding') {
    const outRows = TEACHER_STUDENTS.filter((s) => {
      const due = s.totalFee - s.paidFee;
      if (due <= 0) return false;
      if (outClassFilter !== 'All Classes' && s.className !== outClassFilter) return false;
      if (outStatusFilter === 'Overdue' && s.overdueDays <= 0) return false;
      if (outStatusFilter === '7+ Days Overdue' && s.overdueDays < 7) return false;
      return true;
    });

    return (
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">Outstanding Fee List</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={outClassFilter}
              onChange={(e) => setOutClassFilter(e.target.value)}
              aria-label="Filter Outstanding by Class"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              {classOptions.map((c) => (
                <option key={c} value={c}>{c === 'All Classes' ? 'Class: All' : `Class: ${c}`}</option>
              ))}
            </select>
            <select
              value={outStatusFilter}
              onChange={(e) => setOutStatusFilter(e.target.value)}
              aria-label="Filter Outstanding by Status"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="Overdue">Status: Overdue</option>
              <option value="7+ Days Overdue">Status: 7+ Days Overdue</option>
              <option value="All Outstanding">Status: All Outstanding</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Class</th>
                <th className="p-3.5">Outstanding</th>
                <th className="p-3.5">Last payment</th>
                <th className="p-3.5">Days overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {outRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-5 text-center text-slate-400">
                    No outstanding fee records match your filters.
                  </td>
                </tr>
              ) : (
                outRows.map((s) => {
                  const due = s.totalFee - s.paidFee;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-900">{s.name}</div>
                        <div className="text-[0.75rem] font-mono text-slate-400">{s.id}</div>
                      </td>
                      <td className="p-3.5 text-slate-700">{s.className}</td>
                      <td className="p-3.5 font-bold text-rose-600">{due.toLocaleString()}</td>
                      <td className="p-3.5 text-slate-700">
                        {s.paidFee.toLocaleString()}
                        {s.lastPaidDate && (
                          <span className="text-[0.75rem] text-slate-400 ml-1.5">({s.lastPaidDate})</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[0.75rem] ${
                            s.overdueDays >= 10
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {s.overdueDays}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-800 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Read-only — no editing or payment recording</span>
        </div>
      </div>
    );
  }

  if (subtab === 'history') {
    const paymentRecords = [
      { id: 'ph1', date: '2026-11-06', student: 'Tharindu Bandara', studentId: 'S05', className: '09-C', amount: 12000, method: 'Bank Transfer', receipt: 'RCP-2026-1106', status: 'Paid' },
      { id: 'ph2', date: '2026-11-05', student: 'Nimal Perera', studentId: 'S01', className: '10-A', amount: 5000, method: 'Cash', receipt: 'RCP-2026-1105', status: 'Paid' },
      { id: 'ph3', date: '2026-11-02', student: 'Dilani Jayawardena', studentId: 'S04', className: '11-A', amount: 6000, method: 'Card', receipt: 'RCP-2026-1102', status: 'Paid' },
      { id: 'ph4', date: '2026-10-28', student: 'Kasun Fernando', studentId: 'S03', className: '10-B', amount: 5000, method: 'Cash', receipt: 'RCP-2026-1028', status: 'Partial' },
      { id: 'ph5', date: '2026-10-10', student: 'Kamala Silva', studentId: 'S02', className: '10-A', amount: 7500, method: 'Bank Transfer', receipt: 'RCP-2026-1010', status: 'Partial' },
    ];

    const studentFilterOptions = ['All Students', ...Array.from(new Set(paymentRecords.map((r) => r.student)))];
    const filteredPayments = paymentRecords.filter((r) => {
      if (payHistStudent !== 'All Students' && r.student !== payHistStudent) return false;
      if (payHistClass !== 'All Classes' && r.className !== payHistClass) return false;
      if (payHistFrom && r.date < payHistFrom) return false;
      if (payHistTo && r.date > payHistTo) return false;
      return true;
    });

    return (
      <div className="space-y-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Payment History</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={payHistStudent}
                onChange={(e) => setPayHistStudent(e.target.value)}
                aria-label="Filter Payment History by Student"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {studentFilterOptions.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>

              <select
                value={payHistClass}
                onChange={(e) => setPayHistClass(e.target.value)}
                aria-label="Filter Payment History by Class"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {classOptions.map((c) => (
                  <option key={c} value={c}>{c === 'All Classes' ? 'Class: All' : `Class: ${c}`}</option>
                ))}
              </select>

              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                <span className="text-[0.75rem] font-semibold text-slate-400">From</span>
                <input
                  type="date"
                  value={payHistFrom}
                  onChange={(e) => setPayHistFrom(e.target.value)}
                  aria-label="Date from"
                  className="bg-transparent text-xs text-slate-700 focus:outline-none"
                />
                <span className="text-[0.75rem] font-semibold text-slate-400">To</span>
                <input
                  type="date"
                  value={payHistTo}
                  onChange={(e) => setPayHistTo(e.target.value)}
                  aria-label="Date to"
                  className="bg-transparent text-xs text-slate-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Student</th>
                  <th className="p-3.5">Amount</th>
                  <th className="p-3.5">Method</th>
                  <th className="p-3.5">Receipt</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Options</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-5 text-center text-slate-400">
                      No payment records match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 font-semibold text-slate-900">{rec.date}</td>
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-900">{rec.student}</div>
                        <div className="text-[0.75rem] font-mono text-slate-400">
                          {rec.studentId} · {rec.className}
                        </div>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-800">Rs. {rec.amount.toLocaleString()}</td>
                      <td className="p-3.5 text-slate-600">{rec.method}</td>
                      <td className="p-3.5 font-mono text-[0.75rem] text-slate-600">{rec.receipt}</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold text-[0.6875rem] ${
                            rec.status === 'Paid'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {rec.status === 'Paid' ? 'Paid' : 'Partial'}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptPreview(rec)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 hover:bg-slate-100 rounded-lg text-[0.75rem] font-semibold text-slate-700"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-800 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Read-only — no editing or payment recording</span>
          </div>
        </div>

        {receiptPreview && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-sm p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h4 className="text-sm font-bold text-slate-900">Receipt · {receiptPreview.receipt}</h4>
                <button type="button" onClick={() => setReceiptPreview(null)} className="text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1.5 text-slate-700">
                <div>Student: <strong className="text-slate-900">{receiptPreview.student}</strong> ({receiptPreview.className})</div>
                <div>Date: <strong className="text-slate-900">{receiptPreview.date}</strong></div>
                <div>Amount: <strong className="text-emerald-700">Rs. {receiptPreview.amount.toLocaleString()}</strong></div>
                <div>Method: <strong className="text-slate-900">{receiptPreview.method}</strong></div>
                <div>Status: <strong className="text-slate-900">{receiptPreview.status}</strong></div>
              </div>
              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setReceiptPreview(null)} className="px-3.5 py-1.5 bg-slate-900 text-white rounded-lg font-semibold">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const totalFee = classStudents.reduce((a, b) => a + b.totalFee, 0);
  const totalPaid = classStudents.reduce((a, b) => a + b.paidFee, 0);
  const outstanding = totalFee - totalPaid;

  const rows =
    subtab === 'outstanding'
      ? classStudents.filter((s) => s.totalFee - s.paidFee > 0)
      : classStudents;

  const titleLabel =
    subtab === 'outstanding'
      ? 'Outstanding Fee List'
      : subtab === 'student-status'
        ? 'Student Payment Status'
        : subtab === 'history'
          ? 'Payment History'
          : 'Class Fee Status';

  return (
    <div className="space-y-4">
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">
            Class Fees › {titleLabel}
          </h2>
          <select
            value={feeClassFilter}
            onChange={(e) => setFeeClassFilter(e.target.value)}
            aria-label="Filter Fees by Class"
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            {classOptions.map((c) => (
              <option key={c} value={c}>{c === 'All Classes' ? 'Class: All' : `Class: ${c}`}</option>
            ))}
          </select>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
            <div className="text-slate-500 font-semibold">Total fee</div>
            <div className="text-lg font-black text-slate-900 mt-0.5">LKR {totalFee.toLocaleString()}</div>
          </div>
          <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100">
            <div className="text-slate-500 font-semibold">Collected</div>
            <div className="text-lg font-black text-emerald-600 mt-0.5">LKR {totalPaid.toLocaleString()}</div>
          </div>
          <div className="bg-rose-50/50 p-4 rounded-xl border border-rose-100">
            <div className="text-slate-500 font-semibold">Outstanding</div>
            <div className="text-lg font-black text-rose-600 mt-0.5">LKR {outstanding.toLocaleString()}</div>
          </div>
          <div className="bg-violet-50/50 p-4 rounded-xl border border-violet-200">
            <div className="text-slate-500 font-semibold">Paid students</div>
            <div className="text-lg font-black text-violet-700 mt-0.5">
              {classStudents.filter((s) => s.totalFee === s.paidFee).length} / {classStudents.length}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Total</th>
                <th className="p-3.5">Paid</th>
                <th className="p-3.5">Outstanding</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-5 text-center text-slate-400">
                    No student fee records found for this filter.
                  </td>
                </tr>
              ) : (
                rows.map((s) => {
                  const due = s.totalFee - s.paidFee;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-900">{s.name}</div>
                        <div className="text-[0.75rem] font-mono text-slate-400">
                          {s.id} · {s.className}
                        </div>
                      </td>
                      <td className="p-3.5 text-slate-700">{s.totalFee.toLocaleString()}</td>
                      <td className="p-3.5 font-semibold text-emerald-700">{s.paidFee.toLocaleString()}</td>
                      <td className={`p-3.5 font-semibold ${due > 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                        {due.toLocaleString()}
                      </td>
                      <td className="p-3.5">
                        {due === 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.6875rem]">
                            Paid
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold text-[0.6875rem]">
                            Part
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setHistoryStudent(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 hover:bg-slate-100 rounded-lg text-[0.75rem] font-semibold text-slate-700"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View history
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-800 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Read-only — no editing or payment recording</span>
        </div>
      </div>

      {historyStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h4 className="text-sm font-bold text-slate-900">
                Payment History · {historyStudent.name}
              </h4>
              <button
                type="button"
                onClick={() => setHistoryStudent(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-400">Total</div>
                <div className="font-bold text-slate-900">Rs. {historyStudent.totalFee.toLocaleString()}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-100">
                <div className="text-slate-400">Paid</div>
                <div className="font-bold text-emerald-700">Rs. {historyStudent.paidFee.toLocaleString()}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-100">
                <div className="text-slate-400">Balance</div>
                <div className="font-bold text-rose-600">
                  Rs. {(historyStudent.totalFee - historyStudent.paidFee).toLocaleString()}
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="font-semibold text-slate-800">Last Payment</span>
                <span className="text-slate-600">{historyStudent.lastPaidDate || '2026-11-05'}</span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="font-semibold text-slate-800">Class</span>
                <span className="text-slate-600">{historyStudent.className}</span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="font-semibold text-slate-800">Overdue Days</span>
                <span className={historyStudent.overdueDays > 0 ? 'font-bold text-rose-600' : 'text-emerald-700 font-semibold'}>
                  {historyStudent.overdueDays > 0 ? `${historyStudent.overdueDays} days` : 'None'}
                </span>
              </div>
            </div>
            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setHistoryStudent(null)}
                className="px-3.5 py-1.5 bg-slate-900 text-white rounded-lg font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CommsView({ subtab }) {
  const [reply, setReply] = useState('');
  const [messages, setMessages] = useState([
    { sender: 'Nimal', text: 'Sir, can you share the Geometry worksheet?' },
    { sender: 'You', text: 'Sure Nimal, I just uploaded it under Learning Content.' },
  ]);
  const [notice, setNotice] = useState('');
  const [announcements, setAnnouncements] = useState([
    {
      id: 'ann1',
      title: 'Extra Revision Class on Saturday',
      className: '10-A',
      published: '2h ago',
      status: 'Live',
      message: 'We will hold an extra Algebra revision session this Saturday from 08:30 AM to 10:30 AM.',
      notifyParents: true,
    },
    {
      id: 'ann2',
      title: 'Term Test Syllabus Reminder',
      className: '11-A',
      published: 'Yesterday',
      status: 'Live',
      message: 'Please review Chapters 1–5 for next week’s Term Test.',
      notifyParents: true,
    },
  ]);
  const [annModal, setAnnModal] = useState(null); // null | { mode: 'create'|'edit'|'view', item }
  const [msgFolder, setMsgFolder] = useState('Inbox');
  const [msgUnreadOnly, setMsgUnreadOnly] = useState(false);
  const [msgSearch, setMsgSearch] = useState('');
  const [conversations, setConversations] = useState([
    {
      id: 'c1',
      name: 'Nimal Perera',
      className: '10-A',
      time: '2m',
      unread: true,
      folder: 'Inbox',
      thread: [
        { sender: 'Nimal Perera', text: 'Sir, can you share the Geometry worksheet?' },
        { sender: 'You', text: 'Sure Nimal, I just uploaded it under Learning Content.' },
      ],
    },
    {
      id: 'c2',
      name: 'Kamala Silva',
      className: '10-A',
      time: '1h',
      unread: false,
      folder: 'Inbox',
      thread: [
        { sender: 'Kamala Silva', text: 'Thank you for checking my homework!' },
      ],
    },
    {
      id: 'c3',
      name: 'Kasun Fernando',
      className: '10-B',
      time: '3h',
      unread: true,
      folder: 'Inbox',
      thread: [
        { sender: 'Kasun Fernando', text: 'Sir, will there be a revision class tomorrow?' },
      ],
    },
  ]);
  const [activeConvId, setActiveConvId] = useState('c1');
  const [notifClass, setNotifClass] = useState('All my classes');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifInApp, setNotifInApp] = useState(true);
  const [notifSms, setNotifSms] = useState(false);

  if (subtab === 'messages' || subtab === 'forum') {
    const visibleConvs = conversations.filter((c) => {
      if (msgFolder !== 'All' && c.folder !== msgFolder) return false;
      if (msgUnreadOnly && !c.unread) return false;
      const q = msgSearch.trim().toLowerCase();
      if (!q) return true;
      const lastText = c.thread[c.thread.length - 1]?.text || '';
      return c.name.toLowerCase().includes(q) || lastText.toLowerCase().includes(q);
    });

    const activeConv =
      conversations.find((c) => c.id === activeConvId) || visibleConvs[0] || conversations[0];

    const send = () => {
      if (!reply.trim() || !activeConv) return;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? {
                ...c,
                time: 'Just now',
                unread: false,
                thread: [...c.thread, { sender: 'You', text: reply.trim() }],
              }
            : c
        )
      );
      setReply('');
    };

    return (
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <h2 className="text-sm font-bold text-slate-900 mr-1">
              {subtab === 'forum' ? 'Discussion Forum' : 'Student Messages'}
            </h2>
            <select
              value={msgFolder}
              onChange={(e) => setMsgFolder(e.target.value)}
              aria-label="Message Folder"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="Inbox">Inbox</option>
              <option value="All">All</option>
            </select>
            <label className="inline-flex items-center gap-1.5 text-slate-600 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={msgUnreadOnly}
                onChange={(e) => setMsgUnreadOnly(e.target.checked)}
                className="rounded border-slate-300 text-violet-700"
              />
              <span>Unread only</span>
            </label>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={msgSearch}
              onChange={(e) => setMsgSearch(e.target.value)}
              placeholder="Search..."
              className="bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-800 w-44 focus:outline-none focus:border-violet-500"
            />
            {msgSearch && (
              <button
                type="button"
                onClick={() => setMsgSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Conversation list */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2 text-xs">
            <div className="text-[0.75rem] font-bold text-slate-500 uppercase px-1">
              {subtab === 'forum' ? 'Threads' : 'Conversation list'}
            </div>
            {visibleConvs.length === 0 ? (
              <div className="p-3 text-slate-400 text-center">No conversations found.</div>
            ) : (
              visibleConvs.map((c) => {
                const lastText = c.thread[c.thread.length - 1]?.text || '';
                const isSelected = activeConv?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(c.id);
                      setConversations((prev) =>
                        prev.map((item) => (item.id === c.id ? { ...item, unread: false } : item))
                      );
                    }}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-violet-50 border-violet-200 text-violet-700'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold flex items-center gap-1.5">
                        {c.unread && <span className="w-2 h-2 rounded-full bg-violet-500" />}
                        {c.name}
                      </span>
                      <span className="text-[0.75rem] text-slate-400">{c.time}</span>
                    </div>
                    <div className="text-[0.75rem] text-slate-500 truncate mt-0.5">{lastText}</div>
                  </button>
                );
              })
            )}
          </div>

          {/* Chat */}
          <div className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between min-h-[17.5rem] text-xs">
            <div className="space-y-2.5 overflow-y-auto max-h-64 pr-1">
              <div className="text-[0.75rem] font-bold text-slate-400 uppercase border-b border-slate-100 pb-2">
                Chat · {activeConv?.name} ({activeConv?.className})
              </div>
              {activeConv?.thread.map((m, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-lg max-w-md ${
                    m.sender === 'You'
                      ? 'bg-violet-600 text-white ml-auto'
                      : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  <div className="text-[0.6875rem] opacity-75 font-semibold">{m.sender}</div>
                  <div>{m.text}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-4 pt-3 border-t border-slate-100">
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="Type a reply..."
                className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-violet-500"
              />
              <button
                type="button"
                onClick={send}
                className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'notifications') {
    const resetNotif = () => {
      setNotifClass('All my classes');
      setNotifTitle('');
      setNotifMessage('');
      setNotifInApp(true);
      setNotifSms(false);
      setNotice('');
    };

    const handleSendNotif = () => {
      if (!notifTitle.trim() || !notifMessage.trim()) {
        setNotice('Please enter both Title and Message.');
        return;
      }
      const channels = [notifInApp && 'In-app', notifSms && 'SMS'].filter(Boolean);
      if (channels.length === 0) {
        setNotice('Please select at least one channel (In-app or SMS).');
        return;
      }
      setNotice(
        `Notification "${notifTitle.trim()}" sent to ${notifClass} via ${channels.join(' & ')}!`
      );
      setNotifTitle('');
      setNotifMessage('');
    };

    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-2xl text-xs">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">Send Notifications</h2>
        </div>

        {notice && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg font-semibold flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="space-y-1">
          <label className="block font-semibold text-slate-600">Class</label>
          <select
            value={notifClass}
            onChange={(e) => setNotifClass(e.target.value)}
            aria-label="Select Class"
            className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 font-semibold text-slate-700"
          >
            <option value="All my classes">All my classes</option>
            <option value="10-A">10-A</option>
            <option value="10-B">10-B</option>
            <option value="11-A">11-A</option>
            <option value="09-C">09-C</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block font-semibold text-slate-600">Title</label>
            <input
              type="text"
              value={notifTitle}
              onChange={(e) => setNotifTitle(e.target.value)}
              placeholder="Notification Title"
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <label className="block font-semibold text-slate-600">Message</label>
            <input
              type="text"
              value={notifMessage}
              onChange={(e) => setNotifMessage(e.target.value)}
              placeholder="Enter notification message..."
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <span className="font-semibold text-slate-600">Channels:</span>
          <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={notifInApp}
              onChange={(e) => setNotifInApp(e.target.checked)}
              className="rounded border-slate-300 text-violet-700"
            />
            <span>In-app</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={notifSms}
              onChange={(e) => setNotifSms(e.target.checked)}
              className="rounded border-slate-300 text-violet-700"
            />
            <span>SMS</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={resetNotif}
            className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSendNotif}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold"
          >
            Send
          </button>
        </div>
      </div>
    );
  }

  if (subtab === 'announcements') {
    const openCreateModal = () =>
      setAnnModal({
        mode: 'create',
        item: {
          id: `ann-${Date.now()}`,
          title: '',
          className: '10-A',
          published: 'Just now',
          status: 'Live',
          message: '',
          notifyParents: true,
        },
      });

    const handleSaveAnnouncement = (e) => {
      e.preventDefault();
      if (!annModal?.item.title.trim() || !annModal?.item.message.trim()) return;
      if (annModal.mode === 'create') {
        setAnnouncements((prev) => [annModal.item, ...prev]);
        setNotice(
          `Announcement "${annModal.item.title}" published to ${annModal.item.className}${
            annModal.item.notifyParents ? ' (parents notified)' : ''
          }.`
        );
      } else if (annModal.mode === 'edit') {
        setAnnouncements((prev) =>
          prev.map((a) => (a.id === annModal.item.id ? annModal.item : a))
        );
        setNotice(`Updated announcement "${annModal.item.title}".`);
      }
      setAnnModal(null);
    };

    return (
      <div className="space-y-4">
        {notice && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs font-semibold flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Communication › Class Announcements</h2>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              New Announcement
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Title</th>
                  <th className="p-3.5">Class</th>
                  <th className="p-3.5">Published</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {announcements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-5 text-center text-slate-400">
                      No announcements published yet.
                    </td>
                  </tr>
                ) : (
                  announcements.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 font-semibold text-slate-900">{a.title}</td>
                      <td className="p-3.5 text-slate-700">{a.className}</td>
                      <td className="p-3.5 text-slate-500">{a.published}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.6875rem]">
                          {a.status}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAnnModal({ mode: 'view', item: a })}
                            title="View"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setAnnModal({ mode: 'edit', item: { ...a } })}
                            title="Edit"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-violet-100 text-violet-700"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAnnouncements((prev) => prev.filter((item) => item.id !== a.id));
                              setNotice(`Deleted "${a.title}".`);
                            }}
                            title="Delete"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {annModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            {annModal.mode === 'view' ? (
              <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h4 className="text-sm font-bold text-slate-900">{annModal.item.title}</h4>
                  <button type="button" onClick={() => setAnnModal(null)} className="text-slate-400 hover:text-slate-700">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-[0.75rem] text-slate-500">
                  Class: <strong className="text-slate-800">{annModal.item.className}</strong> · Published:{' '}
                  <strong className="text-slate-800">{annModal.item.published}</strong>
                </div>
                <p className="text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                  {annModal.item.message}
                </p>
                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setAnnModal(null)} className="px-3.5 py-1.5 bg-slate-900 text-white rounded-lg font-semibold">
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSaveAnnouncement}
                className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h4 className="text-sm font-bold text-slate-900">
                    {annModal.mode === 'create' ? 'Compose Announcement' : 'Edit Announcement'}
                  </h4>
                  <button type="button" onClick={() => setAnnModal(null)} className="text-slate-400 hover:text-slate-700">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={annModal.item.title}
                    onChange={(e) =>
                      setAnnModal((prev) => ({ ...prev, item: { ...prev.item, title: e.target.value } }))
                    }
                    placeholder="Title"
                    className="sm:col-span-2 border border-slate-200 rounded-lg px-3 py-2"
                  />
                  <select
                    value={annModal.item.className}
                    onChange={(e) =>
                      setAnnModal((prev) => ({ ...prev, item: { ...prev.item, className: e.target.value } }))
                    }
                    className="border border-slate-200 rounded-lg px-2.5 py-2 font-semibold"
                  >
                    <option value="All Classes">All Classes</option>
                    <option value="10-A">10-A</option>
                    <option value="10-B">10-B</option>
                    <option value="11-A">11-A</option>
                    <option value="09-C">09-C</option>
                  </select>
                </div>

                <textarea
                  rows={4}
                  required
                  value={annModal.item.message}
                  onChange={(e) =>
                    setAnnModal((prev) => ({ ...prev, item: { ...prev.item, message: e.target.value } }))
                  }
                  placeholder="Write announcement message..."
                  className="w-full border border-slate-200 rounded-lg p-3"
                />

                <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={annModal.item.notifyParents}
                    onChange={(e) =>
                      setAnnModal((prev) => ({
                        ...prev,
                        item: { ...prev.item, notifyParents: e.target.checked },
                      }))
                    }
                    className="rounded border-slate-300 text-violet-700"
                  />
                  <span>Notify parents</span>
                </label>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setAnnModal(null)}
                    className="px-3.5 py-1.5 border border-slate-200 rounded-lg font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold"
                  >
                    {annModal.mode === 'create' ? 'Publish' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    );
  }

  // Parents
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
          <tr><th className="p-3.5">Title / Contact</th><th className="p-3.5">Class / Student</th><th className="p-3.5">Updated</th><th className="p-3.5">Status</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <tr><td className="p-3.5 font-semibold">Extra Revision Class on Saturday</td><td className="p-3.5">10-A</td><td className="p-3.5">2h ago</td><td className="p-3.5 text-emerald-600 font-semibold">Live</td></tr>
          <tr><td className="p-3.5 font-semibold">Term Test Syllabus Reminder</td><td className="p-3.5">11-A</td><td className="p-3.5">Yesterday</td><td className="p-3.5 text-emerald-600 font-semibold">Live</td></tr>
        </tbody>
      </table>
    </div>
  );
}

export function CertsView({ subtab }) {
  const [notice, setNotice] = useState('');

  if (subtab === 'recommend') {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-xl text-xs">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Permission-gated: Recommendations are submitted for Super Admin approval.</span>
        </div>
        {notice && <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg">{notice}</div>}
        <div className="grid grid-cols-2 gap-3">
          <select className="border border-slate-200 rounded-lg px-2.5 py-2"><option>Nimal Perera</option><option>Dilani Jayawardena</option></select>
          <select className="border border-slate-200 rounded-lg px-2.5 py-2"><option>Merit Certificate</option><option>Top Scorer</option></select>
        </div>
        <textarea rows={3} placeholder="Reason for recommendation..." className="w-full border border-slate-200 rounded-lg p-3" />
        <button type="button" onClick={() => setNotice('Certificate recommendation sent to Admin!')} className="px-4 py-2 bg-violet-600 text-white rounded-lg font-semibold">
          Recommend
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
          <tr><th className="p-3.5">Student</th><th className="p-3.5">Achievement / Type</th><th className="p-3.5">Date</th><th className="p-3.5">Status</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <tr><td className="p-3.5 font-semibold">Nimal Perera</td><td className="p-3.5">Top Scorer (Maths 10-A)</td><td className="p-3.5">28 Nov</td><td className="p-3.5 text-emerald-600 font-semibold">Approved</td></tr>
          <tr><td className="p-3.5 font-semibold">Dilani Jayawardena</td><td className="p-3.5">Merit Certificate</td><td className="p-3.5">26 Nov</td><td className="p-3.5 text-amber-600 font-semibold">Pending</td></tr>
        </tbody>
      </table>
    </div>
  );
}

function ChangePasswordForm() {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (form.next.length < 6) return setMsg({ type: 'err', text: 'New password must be at least 6 characters.' });
    if (form.next !== form.confirm) return setMsg({ type: 'err', text: 'New password and confirm password do not match.' });
    setBusy(true);
    try {
      await staffApi('/admin/auth/change-password', { method: 'PUT', body: { currentPassword: form.current, newPassword: form.next } });
      setForm({ current: '', next: '', confirm: '' });
      setMsg({ type: 'ok', text: 'Password updated.' });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3 max-w-md text-xs">
      <h2 className="text-sm font-bold text-slate-900">Change Password</h2>
      {msg.text && (
        <div className={`p-2.5 rounded-lg border ${msg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>{msg.text}</div>
      )}
      <input type="password" autoComplete="current-password" value={form.current} onChange={set('current')} placeholder="Current password" className="w-full border border-slate-200 rounded-lg px-3 py-2" />
      <input type="password" autoComplete="new-password" value={form.next} onChange={set('next')} placeholder="New password" className="w-full border border-slate-200 rounded-lg px-3 py-2" />
      <input type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} placeholder="Confirm password" className="w-full border border-slate-200 rounded-lg px-3 py-2" />
      <button type="submit" disabled={busy || !form.current} className="px-4 py-2 bg-violet-600 text-white rounded-lg font-semibold disabled:opacity-50">{busy ? 'Saving...' : 'Update Password'}</button>
    </form>
  );
}

function TeacherProfileEditor() {
  const fileRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [subjectInput, setSubjectInput] = useState('');
  const [form, setForm] = useState({
    name: '',
    nameWeb: '',
    nameSinhala: '',
    email: '',
    phone: '',
    profileImage: '',
    subjectStream: '',
    subjects: [],
    grades: [],
    qualifications: '',
    bio: '',
    classDescription: '',
    facebookLink: '',
    youtubeLink: '',
    websiteLink: '',
    isPublicProfile: true,
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [profRes, subjRes] = await Promise.all([
          staffApi('/teacher/profile'),
          fetch(`${API_CONFIG.API_URL}/subjects`).then((r) => r.json()).catch(() => ({})),
        ]);
        if (!active) return;
        const t = profRes.data || {};
        setForm({
          name: t.name || '',
          nameWeb: t.nameWeb || '',
          nameSinhala: t.nameSinhala || '',
          email: t.email || '',
          phone: t.phone || '',
          profileImage: t.profileImage || '',
          subjectStream: t.subjectStream || '',
          subjects: Array.isArray(t.subjects) ? t.subjects : [],
          grades: Array.isArray(t.grades) ? t.grades : [],
          qualifications: t.qualifications || '',
          bio: t.bio || '',
          classDescription: t.classDescription || '',
          facebookLink: t.facebookLink || '',
          youtubeLink: t.youtubeLink || '',
          websiteLink: t.websiteLink || '',
          isPublicProfile: t.isPublicProfile !== false,
        });
        if (Array.isArray(subjRes?.data)) {
          const names = Array.from(new Set(subjRes.data.map((s) => s.name).filter(Boolean)));
          setAvailableSubjects(names);
        }
      } catch (err) {
        if (active) setMsg({ type: 'err', text: err.message || 'Failed to load profile.' });
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMsg({ type: '', text: '' });
    try {
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token') || '';
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch(`${API_CONFIG.API_URL}/teacher/profile/image`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Image upload failed');
      }
      const nextImg = data.data?.profileImage || '';
      setForm((f) => ({ ...f, profileImage: nextImg }));
      try {
        const stored = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...stored, profileImage: nextImg }));
      } catch {
        // ignore
      }
      setMsg({ type: 'ok', text: 'Profile picture uploaded successfully!' });
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'Failed to upload image.' });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const toggleGrade = (g) => {
    setForm((f) => ({
      ...f,
      grades: f.grades.includes(g) ? f.grades.filter((x) => x !== g) : [...f.grades, g],
    }));
  };

  const toggleSubject = (sub) => {
    setForm((f) => ({
      ...f,
      subjects: f.subjects.includes(sub) ? f.subjects.filter((x) => x !== sub) : [...f.subjects, sub],
    }));
  };

  const addCustomSubject = () => {
    const clean = subjectInput.trim();
    if (!clean) return;
    if (!form.subjects.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setForm((f) => ({ ...f, subjects: [...f.subjects, clean] }));
    }
    setSubjectInput('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await staffApi('/teacher/profile', {
        method: 'PUT',
        body: {
          name: form.name,
          nameWeb: form.nameWeb,
          nameSinhala: form.nameSinhala,
          phone: form.phone,
          subjectStream: form.subjectStream,
          subjects: form.subjects,
          grades: form.grades,
          qualifications: form.qualifications,
          bio: form.bio,
          classDescription: form.classDescription,
          facebookLink: form.facebookLink,
          youtubeLink: form.youtubeLink,
          websiteLink: form.websiteLink,
          isPublicProfile: form.isPublicProfile,
        },
      });
      try {
        const stored = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...stored, name: res.data?.name || form.name }));
      } catch {
        // ignore
      }
      setMsg({ type: 'ok', text: 'Profile saved! Your changes now appear on the public Teachers page.' });
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'Failed to save profile.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="bg-white p-6 rounded-xl border border-slate-200 text-xs text-slate-500">Loading profile...</div>;
  }


  return (
    <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6 max-w-3xl text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">My Public Teacher Profile</h2>
          <p className="text-slate-500 mt-0.5">
            Upload your photo, qualifications, subjects, grades and description to appear on the main website under Teachers.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={form.isPublicProfile}
            onChange={(e) => setForm((f) => ({ ...f, isPublicProfile: e.target.checked }))}
            className="rounded border-slate-300 text-violet-600"
          />
          <span>Show on Website</span>
        </label>
      </div>

      {msg.text && (
        <div className={`p-3 rounded-xl border flex items-center gap-2 font-semibold ${
          msg.type === 'ok'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
            : 'bg-rose-50 border-rose-200 text-rose-700'
        }`}>
          {msg.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Profile Photo Upload */}
      <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-slate-50 border border-slate-200">
        <div className="w-24 h-24 rounded-2xl overflow-hidden bg-violet-100 flex items-center justify-center shrink-0 ring-2 ring-white shadow-sm">
          <SafeImage
            src={form.profileImage}
            width={200}
            alt={form.name || 'Teacher'}
            className="w-full h-full object-cover"
            fallback={<User className="w-10 h-10 text-violet-500" />}
          />
        </div>
        <div className="space-y-2 text-center sm:text-left">
          <div className="font-bold text-slate-900 text-sm">Profile Picture</div>
          <p className="text-slate-500">JPG, PNG or WEBP (max 5 MB). Shown on the Teachers directory and your profile page.</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleUploadImage}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Camera className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : form.profileImage ? 'Change Photo' : 'Upload Photo'}
          </button>
        </div>
      </div>

      {/* Basic Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="block">
          <span className="block font-semibold text-slate-700 mb-1">Full Name *</span>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
            placeholder="e.g. Mr. Kamal Perera"
          />
        </label>
        <label className="block">
          <span className="block font-semibold text-slate-700 mb-1">Display Name (Website)</span>
          <input
            type="text"
            value={form.nameWeb}
            onChange={(e) => setForm((f) => ({ ...f, nameWeb: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
            placeholder="Optional display name"
          />
        </label>
        <label className="block">
          <span className="block font-semibold text-slate-700 mb-1">Email (Login)</span>
          <input
            type="email"
            value={form.email}
            disabled
            className="w-full border border-slate-200 bg-slate-50 text-slate-500 rounded-lg px-3 py-2"
          />
        </label>
        <label className="block">
          <span className="block font-semibold text-slate-700 mb-1">Phone Number</span>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
            placeholder="07X XXX XXXX"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-violet-600" /> Qualifications
          </span>
          <input
            type="text"
            value={form.qualifications}
            onChange={(e) => setForm((f) => ({ ...f, qualifications: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
            placeholder="e.g. B.Sc. (Hons) Mathematics, University of Colombo | PGDE"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="block font-semibold text-slate-700 mb-1">Subject Stream (Optional)</span>
          <input
            type="text"
            value={form.subjectStream}
            onChange={(e) => setForm((f) => ({ ...f, subjectStream: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
            placeholder="e.g. Mathematics, Science, Commerce, Languages, ICT"
          />
        </label>
      </div>

      {/* Grades */}
      <div className="space-y-2">
        <div className="font-semibold text-slate-700">Grades You Teach</div>
        <div className="flex flex-wrap gap-2">
          {TEACHER_GRADE_OPTIONS.map((g) => {
            const active = form.grades.includes(g);
            return (
              <button
                key={g}
                type="button"
                onClick={() => toggleGrade(g)}
                className={`px-3 py-1.5 rounded-lg border font-semibold transition ${
                  active
                    ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subjects */}
      <div className="space-y-2.5">
        <div className="font-semibold text-slate-700">Subjects You Teach</div>
        <div className="flex gap-2">
          <input
            type="text"
            value={subjectInput}
            onChange={(e) => setSubjectInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomSubject(); } }}
            className="flex-1 border border-slate-200 rounded-lg px-3 py-2"
            placeholder="Add a subject (e.g. Mathematics, Science, ICT) and press Add"
          />
          <button
            type="button"
            onClick={addCustomSubject}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        {availableSubjects.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {availableSubjects.map((sub) => {
              const active = form.subjects.includes(sub);
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => toggleSubject(sub)}
                  className={`px-2.5 py-1 rounded-full border font-medium transition ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        )}
        {form.subjects.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {form.subjects.map((sub) => (
              <span key={sub} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-700 font-semibold">
                {sub}
                <button type="button" onClick={() => toggleSubject(sub)} className="hover:text-rose-600">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Description / Bio */}
      <label className="block">
        <span className="block font-semibold text-slate-700 mb-1">Description / Bio</span>
        <textarea
          rows={4}
          value={form.bio}
          onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
          className="w-full border border-slate-200 rounded-lg p-3"
          placeholder="Write about your teaching experience, results, and class style..."
        />
      </label>

      {/* Social Links */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="font-semibold text-slate-700 flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-slate-500" /> Social Links (Optional)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="url"
            value={form.facebookLink}
            onChange={(e) => setForm((f) => ({ ...f, facebookLink: e.target.value }))}
            className="border border-slate-200 rounded-lg px-3 py-2"
            placeholder="Facebook URL"
          />
          <input
            type="url"
            value={form.youtubeLink}
            onChange={(e) => setForm((f) => ({ ...f, youtubeLink: e.target.value }))}
            className="border border-slate-200 rounded-lg px-3 py-2"
            placeholder="YouTube URL"
          />
          <input
            type="url"
            value={form.websiteLink}
            onChange={(e) => setForm((f) => ({ ...f, websiteLink: e.target.value }))}
            className="border border-slate-200 rounded-lg px-3 py-2"
            placeholder="Website URL"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2 border-t border-slate-100">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold disabled:opacity-50 shadow-sm"
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>
    </form>
  );
}

function MyBankAccounts() {
  const [saved, setSaved] = useState(false);
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-3xl">
      <div>
        <h2 className="text-sm font-bold text-slate-900">My Bank Accounts</h2>
        <p className="text-xs text-slate-500">Add as many accounts as you need. Your students see them under Payment Details, and anyone who picks your subject on the public registration form sees them too.</p>
      </div>
      <BankAccountsForm path="/teacher/bank-accounts" onChange={() => setSaved(false)} onSaved={() => setSaved(true)} />
      {saved && <p role="status" className="text-xs font-semibold text-emerald-700">Bank accounts saved.</p>}
    </div>
  );
}

const ACCOUNT_TABS = ['profile', 'bank', 'password'];

export function AccountView({ subtab }) {
  const [activeTab, setActiveTab] = useState(ACCOUNT_TABS.includes(subtab) ? subtab : 'profile');

  useEffect(() => {
    if (ACCOUNT_TABS.includes(subtab)) {
      setActiveTab(subtab);
    }
  }, [subtab]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
            activeTab === 'profile'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <User className="h-3.5 w-3.5" />
          <span>My Profile</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bank')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
            activeTab === 'bank'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Landmark className="h-3.5 w-3.5" />
          <span>Bank Accounts</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('password')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
            activeTab === 'password'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Lock className="h-3.5 w-3.5" />
          <span>Change Password</span>
        </button>
      </div>

      {activeTab === 'password' && <ChangePasswordForm />}
      {activeTab === 'bank' && <MyBankAccounts />}
      {activeTab === 'profile' && <TeacherProfileEditor />}
    </div>
  );
}
