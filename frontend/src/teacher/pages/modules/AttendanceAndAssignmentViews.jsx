import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Search,
  QrCode,
  Bell,
  X,
  Eye,
  FileText,
  Download,
  BarChart3,
  Upload,
  Paperclip,
  Plus,
  Pencil,
  Trash2,
  CreditCard,
  AlertTriangle,
  DollarSign,
  Send,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import { TEACHER_STUDENTS } from '../../teacherData';

export function AttendanceView({ subtab }) {
  const [statuses, setStatuses] = useState(() =>
    Object.fromEntries(TEACHER_STUDENTS.map((s, i) => [s.id, i === 1 ? 'Absent' : 'Present']))
  );
  const [notes, setNotes] = useState({});
  const [selectedClass, setSelectedClass] = useState('All Classes');
  const [selectedDate, setSelectedDate] = useState('2026-11-28');
  const [selectedPeriod, setSelectedPeriod] = useState('P1');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [feeFilter, setFeeFilter] = useState('All');
  const [feeModalStudent, setFeeModalStudent] = useState(null);
  const [feeReminderStatus, setFeeReminderStatus] = useState({});
  const [quickId, setQuickId] = useState('');
  const [quickMsg, setQuickMsg] = useState('');
  const [notifyAbsentParents, setNotifyAbsentParents] = useState(true);
  const [saved, setSaved] = useState('');
  const [dailyDate, setDailyDate] = useState('2026-11-28');
  const [dailyClassFilter, setDailyClassFilter] = useState('All Classes');
  const [historyClass, setHistoryClass] = useState('All Classes');
  const [historyMonth, setHistoryMonth] = useState('Nov 2026');
  const [historyStatus, setHistoryStatus] = useState('All');
  const [viewingSession, setViewingSession] = useState(null);
  const [reportClass, setReportClass] = useState('All Classes');
  const [reportPeriod, setReportPeriod] = useState('This Month');

  if (subtab === 'mark') {
    const classOptions = ['All Classes', ...Array.from(new Set(TEACHER_STUDENTS.map((s) => s.className)))];
    const classStudents =
      selectedClass === 'All Classes'
        ? TEACHER_STUDENTS
        : TEACHER_STUDENTS.filter((s) => s.className === selectedClass);

    const presentCount = classStudents.filter((s) => statuses[s.id] === 'Present').length;
    const absentCount = classStudents.filter((s) => statuses[s.id] === 'Absent').length;
    const totalCount = classStudents.length;
    const presentPct = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

    const paidCount = classStudents.filter((s) => (s.paidFee || 0) >= (s.totalFee || 0)).length;
    const overdueCount = classStudents.filter((s) => (s.overdueDays || 0) > 0 || (s.paidFee || 0) < (s.totalFee || 0)).length;

    const visibleStudents = classStudents.filter((s) => {
      if (statusFilter !== 'All' && statuses[s.id] !== statusFilter) return false;
      if (feeFilter === 'Paid' && (s.paidFee || 0) < (s.totalFee || 0)) return false;
      if (feeFilter === 'Overdue' && (s.paidFee || 0) >= (s.totalFee || 0)) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    });

    const setAll = (val) => {
      setStatuses((prev) => {
        const next = { ...prev };
        classStudents.forEach((s) => {
          next[s.id] = val;
        });
        return next;
      });
    };

    const handleQuickCheckIn = (e) => {
      e.preventDefault();
      const code = quickId.trim().toLowerCase();
      if (!code) return;
      const match = TEACHER_STUDENTS.find(
        (s) => s.id.toLowerCase() === code || s.name.toLowerCase() === code
      );
      if (!match) {
        setQuickMsg(`No student found for "${quickId.trim()}".`);
        return;
      }
      setStatuses((prev) => ({ ...prev, [match.id]: 'Present' }));
      const isFeePaid = (match.paidFee || 0) >= (match.totalFee || 0);
      setQuickMsg(
        `Marked ${match.name} (${match.id}) as Present. Fee Status: ${isFeePaid ? 'Cleared' : `Overdue LKR ${(match.totalFee - match.paidFee).toLocaleString()}`}`
      );
      setQuickId('');
    };

    const statusOptions = [
      {
        value: 'Present',
        icon: CheckCircle2,
        activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
        idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700',
      },
      {
        value: 'Absent',
        icon: XCircle,
        activeClass: 'bg-rose-600 text-white border-rose-600 shadow-sm',
        idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-rose-300 hover:text-rose-700',
      },
    ];

    return (
      <div className="space-y-4">
        {saved && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 shadow-sm">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {saved}
            </span>
            <button type="button" onClick={() => setSaved('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Session Bar + Quick Check-in */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                aria-label="Select Class"
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold text-slate-700"
              >
                {classOptions.map((c) => (
                  <option key={c} value={c}>{c === 'All Classes' ? 'All Classes' : `Class: ${c}`}</option>
                ))}
              </select>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700 font-medium"
              />
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                aria-label="Select Period"
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold text-slate-700"
              >
                <option value="P1">Period: P1 (Morning)</option>
                <option value="P2">Period: P2 (Midday)</option>
                <option value="P3">Period: P3 (Evening)</option>
              </select>
            </div>

            <form onSubmit={handleQuickCheckIn} className="flex items-center gap-2">
              <div className="relative">
                <QrCode className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={quickId}
                  onChange={(e) => setQuickId(e.target.value)}
                  placeholder="Quick Check-in (ID e.g. S02)..."
                  className="bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-2 text-xs text-slate-800 w-56 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold"
              >
                Check In
              </button>
            </form>
          </div>

          {quickMsg && (
            <div className="text-[11px] font-semibold text-violet-900 bg-violet-50 border border-violet-200 rounded-lg px-3 py-1.5 flex items-center justify-between">
              <span>{quickMsg}</span>
              <button type="button" onClick={() => setQuickMsg('')} className="text-violet-600 hover:text-violet-900">
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Live Attendance & Super Admin Finance Summary Strip */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold">
                Total: {totalCount}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 font-semibold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Present: {presentCount}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 font-semibold inline-flex items-center gap-1">
                <XCircle className="w-3 h-3 text-rose-600" /> Absent: {absentCount}
              </span>
              <span className="w-px h-4 bg-slate-200 mx-1 hidden sm:inline-block" />
              <span className="px-2.5 py-1 rounded-md bg-violet-50 text-violet-700 font-semibold inline-flex items-center gap-1">
                <CreditCard className="w-3 h-3 text-violet-600" /> Fees Paid: {paidCount}/{totalCount}
              </span>
              {overdueCount > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-semibold inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-amber-600" /> Overdue Fees: {overdueCount}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-slate-800">{presentPct}% Present</span>
              <Link
                to="/teacher/fees/status"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-600 hover:text-violet-800 hover:underline"
              >
                <span>Finance Portal</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${presentPct}%` }}
            />
          </div>
        </div>

        {/* Search & Dual Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student by name, ID or class..."
              className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-7 py-2 text-xs text-slate-800 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Attendance Filter */}
            <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-lg">
              {['All', 'Present', 'Absent'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    statusFilter === f
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* Super Admin Finance Fee Filter */}
            <div className="flex flex-wrap gap-1 bg-violet-50/70 p-1 rounded-lg border border-violet-100">
              <span className="text-[10px] uppercase font-bold text-violet-700 px-1.5 py-1 self-center flex items-center gap-1">
                <DollarSign className="w-3 h-3 text-violet-600" /> Fee:
              </span>
              {[
                { label: 'All', val: 'All' },
                { label: 'Paid', val: 'Paid' },
                { label: `Overdue (${overdueCount})`, val: 'Overdue' },
              ].map((f) => (
                <button
                  key={f.val}
                  type="button"
                  onClick={() => setFeeFilter(f.val)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    feeFilter === f.val
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'text-violet-800 hover:bg-violet-100/60'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Attendance Table with Super Admin Finance Cross-Check */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
              <tr>
                <th className="p-3.5 w-10">#</th>
                <th className="p-3.5">Student Details</th>
                <th className="p-3.5">Fee Status (Finance Sync)</th>
                <th className="p-3.5">Attendance Status</th>
                <th className="p-3.5">Class Note</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    No students match the current filters.
                  </td>
                </tr>
              ) : (
                visibleStudents.map((s, idx) => {
                  const st = statuses[s.id];
                  const isPaid = (s.paidFee || 0) >= (s.totalFee || 0);
                  const overdueAmt = (s.totalFee || 0) - (s.paidFee || 0);
                  const isReminderSent = feeReminderStatus[s.id];
                  const rowTint =
                    st === 'Absent' ? 'bg-rose-50/40' : !isPaid ? 'bg-amber-50/20 hover:bg-amber-50/40' : 'hover:bg-slate-50/70';

                  return (
                    <tr key={s.id} className={rowTint}>
                      <td className="p-3.5 text-slate-400 font-semibold">{idx + 1}</td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                            {s.name
                              .split(' ')
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join('')}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">{s.name}</div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {s.id} · Class {s.className}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Super Admin Finance Cross-Check Column */}
                      <td className="p-3.5">
                        {isPaid ? (
                          <div className="inline-flex flex-col gap-0.5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Paid Full
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              LKR {s.paidFee?.toLocaleString()} · Cleared
                            </span>
                          </div>
                        ) : (
                          <div className="inline-flex flex-col gap-0.5">
                            <button
                              type="button"
                              onClick={() => setFeeModalStudent(s)}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors text-left"
                              title="Click to view full fee dossier"
                            >
                              <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                              <span>Overdue: LKR {overdueAmt.toLocaleString()}</span>
                            </button>
                            <span className="text-[10px] font-medium text-amber-700 flex items-center gap-1">
                              <span>{s.overdueDays}d overdue</span>
                              <span>•</span>
                              <span className="text-slate-400">Paid: LKR {s.paidFee?.toLocaleString()}</span>
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Attendance Pill Toggles */}
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {statusOptions.map((opt) => {
                            const Icon = opt.icon;
                            const isActive = st === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => setStatuses((prev) => ({ ...prev, [s.id]: opt.value }))}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                                  isActive ? opt.activeClass : opt.idleClass
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                {opt.value}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      {/* Note Input */}
                      <td className="p-3.5">
                        <input
                          type="text"
                          value={notes[s.id] || ''}
                          onChange={(e) => setNotes((prev) => ({ ...prev, [s.id]: e.target.value }))}
                          placeholder="Optional note..."
                          className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs w-full min-w-[150px] focus:outline-none focus:border-violet-600"
                        />
                      </td>

                      {/* Action Column */}
                      <td className="p-3.5 text-right">
                        {!isPaid ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setFeeReminderStatus((prev) => ({ ...prev, [s.id]: true }));
                                setSaved(
                                  `Fee reminder SMS dispatched to ${s.parentName} (${s.phone}) for ${s.name}. Super Admin Finance log updated.`
                                );
                              }}
                              disabled={isReminderSent}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                                isReminderSent
                                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300 shadow-sm'
                              }`}
                              title="Send reminder to student & guardian"
                            >
                              <Send className="w-3 h-3" />
                              {isReminderSent ? 'Sent' : 'Remind'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setFeeModalStudent(s)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 border border-transparent hover:border-slate-200"
                              title="Inspect Financial Breakdown"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-600 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Admitted
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Smart Action Bar */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAll('Present')}
              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold"
            >
              Mark All Present
            </button>
            <button
              type="button"
              onClick={() => setAll('Absent')}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold"
            >
              Mark All Absent
            </button>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 ml-2 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyAbsentParents}
                onChange={(e) => setNotifyAbsentParents(e.target.checked)}
                className="rounded border-slate-300 text-violet-600"
              />
              <Bell className="w-3.5 h-3.5 text-slate-400" />
              <span>Notify parents of Absent students</span>
            </label>
          </div>

          <button
            type="button"
            onClick={() => {
              const notifyText =
                notifyAbsentParents && absentCount > 0
                  ? ` Parent notifications queued for ${absentCount} absent student(s).`
                  : '';
              setSaved(
                `Attendance saved for ${selectedClass} (${selectedDate} · ${selectedPeriod}): ${presentCount} Present, ${absentCount} Absent · ${overdueCount} student(s) with pending fees flagged.${notifyText}`
              );
            }}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
          >
            Save Attendance ({presentCount} Present · {absentCount} Absent)
          </button>
        </div>

        {/* Super Admin Finance Cross-Check Modal */}
        {feeModalStudent && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-4 text-xs animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center font-bold text-sm">
                    <DollarSign className="w-5 h-5 text-violet-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Super Admin Fee Dossier
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Synchronized from Institute Financial Accounts
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFeeModalStudent(null)}
                  className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Student Bio Strip */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{feeModalStudent.name}</div>
                  <div className="text-slate-500 text-[11px]">
                    ID: {feeModalStudent.id} • Class {feeModalStudent.className} ({feeModalStudent.batch})
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold text-[11px]">
                  Grade {feeModalStudent.grade}
                </span>
              </div>

              {/* Fee Financial Metrics */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Total Course Fee</div>
                  <div className="text-base font-extrabold text-slate-900 mt-0.5">
                    LKR {feeModalStudent.totalFee?.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Monthly academic tariff
                  </div>
                </div>
                <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200">
                  <div className="text-[10px] uppercase font-bold text-emerald-700">Amount Collected</div>
                  <div className="text-base font-extrabold text-emerald-800 mt-0.5">
                    LKR {feeModalStudent.paidFee?.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-emerald-600 mt-1">
                    Last paid: {feeModalStudent.lastPaidDate || 'N/A'}
                  </div>
                </div>
              </div>

              {/* Outstanding Alert Box */}
              {feeModalStudent.paidFee < feeModalStudent.totalFee && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-bold text-rose-900 text-xs">
                      Outstanding Fee: LKR {(feeModalStudent.totalFee - feeModalStudent.paidFee).toLocaleString()}
                    </div>
                    <p className="text-[11px] text-rose-700 leading-relaxed">
                      Payment is overdue by <strong>{feeModalStudent.overdueDays} days</strong>. Institute policy allows temporary physical attendance if approved by subject teacher.
                    </p>
                  </div>
                </div>
              )}

              {/* Guardian Info */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                <div className="text-[10px] uppercase font-bold text-slate-500">Guardian Contact</div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {feeModalStudent.parentName} ({feeModalStudent.relationship})
                  </span>
                  <span className="font-mono text-slate-600">{feeModalStudent.phone}</span>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFeeModalStudent(null)}
                  className="px-3.5 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFeeReminderStatus((prev) => ({ ...prev, [feeModalStudent.id]: true }));
                    setSaved(
                      `Automated SMS Reminder dispatched to ${feeModalStudent.parentName} (${feeModalStudent.phone}) for pending fee of LKR ${(feeModalStudent.totalFee - feeModalStudent.paidFee).toLocaleString()}.`
                    );
                    setFeeModalStudent(null);
                  }}
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send Instant SMS Reminder
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatuses((prev) => ({ ...prev, [feeModalStudent.id]: 'Present' }));
                    setSaved(`Temporary entry pass granted for ${feeModalStudent.name} (ID: ${feeModalStudent.id}).`);
                    setFeeModalStudent(null);
                  }}
                  className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Admit &amp; Mark Present
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (subtab === 'absent') {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <button type="button" onClick={() => setSaved('Absentee notifications queued for guardians!')} className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold transition-colors">
            Notify guardians
          </button>
        </div>
        {saved && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs">{saved}</div>}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Class</th>
                <th className="p-3.5">Guardian</th>
                <th className="p-3.5">Notified?</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-3.5 font-semibold">Kamala Silva</td>
                <td className="p-3.5">10-A</td>
                <td className="p-3.5">Mala Silva (071 876 5432)</td>
                <td className="p-3.5">No</td>
                <td className="p-3.5 text-right"><button type="button" onClick={() => setSaved('Notification sent to Mala Silva.')} className="px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded text-[11px] font-semibold transition-colors">Notify</button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (subtab === 'history') {
    const historySessions = [
      { id: 'h1', date: '28 Nov 2026', day: '28', month: 'Nov 2026', className: '10-A', present: 26, absent: 2, status: 'Marked', absentNames: ['Kamala Silva', 'Kasun Fernando'] },
      { id: 'h2', date: '26 Nov 2026', day: '26', month: 'Nov 2026', className: '10-A', present: 27, absent: 1, status: 'Marked', absentNames: ['Kamala Silva'] },
      { id: 'h3', date: '26 Nov 2026', day: '26', month: 'Nov 2026', className: '10-B', present: 28, absent: 2, status: 'Marked', absentNames: ['Kasun Fernando', 'Tharindu Bandara'] },
      { id: 'h4', date: '24 Nov 2026', day: '24', month: 'Nov 2026', className: '11-A', present: 31, absent: 1, status: 'Marked', absentNames: ['Dilani Jayawardena'] },
      { id: 'h5', date: '29 Oct 2026', day: '29', month: 'Oct 2026', className: '10-A', present: 25, absent: 3, status: 'Marked', absentNames: ['Kamala Silva', 'Kasun Fernando', 'Nimal Perera'] },
    ];
    const hClassOptions = ['All Classes', ...Array.from(new Set(historySessions.map((r) => r.className)))];
    const hMonthOptions = ['All Months', ...Array.from(new Set(historySessions.map((r) => r.month)))];
    const hStatusOptions = ['All', 'Marked', 'High Absence'];

    const filteredHistory = historySessions.filter((r) => {
      if (historyClass !== 'All Classes' && r.className !== historyClass) return false;
      if (historyMonth !== 'All Months' && r.month !== historyMonth) return false;
      if (historyStatus === 'High Absence' && r.absent < 2) return false;
      return true;
    });

    return (
      <div className="space-y-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Attendance History</h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={historyClass}
                onChange={(e) => setHistoryClass(e.target.value)}
                aria-label="Filter History by Class"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {hClassOptions.map((c) => (
                  <option key={c} value={c}>{c === 'All Classes' ? 'Class: All' : `Class: ${c}`}</option>
                ))}
              </select>
              <select
                value={historyMonth}
                onChange={(e) => setHistoryMonth(e.target.value)}
                aria-label="Filter History by Month"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {hMonthOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <select
                value={historyStatus}
                onChange={(e) => setHistoryStatus(e.target.value)}
                aria-label="Filter History by Status"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {hStatusOptions.map((st) => (
                  <option key={st} value={st}>{st === 'All' ? 'Status: All' : st}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Class</th>
                  <th className="p-3.5">Present</th>
                  <th className="p-3.5">Absent</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-5 text-center text-slate-400">
                      No attendance history records match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 font-semibold text-slate-900">{row.date}</td>
                      <td className="p-3.5 text-slate-700">{row.className}</td>
                      <td className="p-3.5 font-semibold text-emerald-700">{row.present}</td>
                      <td className="p-3.5 font-semibold text-rose-600">{row.absent}</td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setViewingSession(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 hover:bg-slate-100 rounded-lg text-[11px] font-semibold text-slate-700"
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
        </div>

        {viewingSession && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h4 className="text-sm font-bold text-slate-900">
                  Attendance Details · {viewingSession.className} ({viewingSession.date})
                </h4>
                <button
                  type="button"
                  onClick={() => setViewingSession(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100">
                  <div className="text-slate-500">Present</div>
                  <div className="text-lg font-bold text-emerald-700">{viewingSession.present}</div>
                </div>
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-100">
                  <div className="text-slate-500">Absent</div>
                  <div className="text-lg font-bold text-rose-600">{viewingSession.absent}</div>
                </div>
              </div>
              <div>
                <div className="font-semibold text-slate-700 mb-1.5">Absent Students:</div>
                {viewingSession.absentNames.length === 0 ? (
                  <div className="text-slate-400">None</div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {viewingSession.absentNames.map((name) => (
                      <span
                        key={name}
                        className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-semibold"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setViewingSession(null)}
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

  if (subtab === 'reports') {
    const rClassOptions = ['All Classes', ...Array.from(new Set(TEACHER_STUDENTS.map((s) => s.className)))];
    const reportStudents =
      reportClass === 'All Classes'
        ? TEACHER_STUDENTS
        : TEACHER_STUDENTS.filter((s) => s.className === reportClass);

    const trendPoints =
      reportPeriod === 'This Term'
        ? [
            { label: 'Sep', pct: 88 },
            { label: 'Oct', pct: 90 },
            { label: 'Nov W1', pct: 91 },
            { label: 'Nov W2', pct: 89 },
            { label: 'Nov W3', pct: 93 },
            { label: 'Nov W4', pct: 92 },
          ]
        : [
            { label: 'Nov 05', pct: 89 },
            { label: 'Nov 10', pct: 91 },
            { label: 'Nov 15', pct: 87 },
            { label: 'Nov 20', pct: 94 },
            { label: 'Nov 24', pct: 92 },
            { label: 'Nov 28', pct: 93 },
          ];

    const studentReportRows = reportStudents.map((s) => {
      const totalSessions = reportPeriod === 'This Term' ? 40 : 16;
      const present = Math.round((s.attendance / 100) * totalSessions);
      const absent = Math.max(0, totalSessions - present);
      return {
        ...s,
        present,
        absent,
        pct: s.attendance,
      };
    });

    const handleExportExcel = () => {
      const header = ['Student ID', 'Student Name', 'Class', 'Present', 'Absent', 'Attendance %'];
      const rows = studentReportRows.map((r) => [
        r.id,
        r.name,
        r.className,
        r.present,
        r.absent,
        `${r.pct}%`,
      ]);
      const csvContent = [header, ...rows].map((row) => row.join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `attendance-report-${reportClass.replace(/\s+/g, '-').toLowerCase()}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      setSaved(`Exported Excel (CSV) report for ${reportClass} (${reportPeriod}).`);
    };

    const handleExportPdf = () => {
      setSaved(`Preparing PDF print view for ${reportClass} (${reportPeriod})...`);
      window.print();
    };

    return (
      <div className="space-y-4">
        {saved && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
            <span>{saved}</span>
            <button type="button" onClick={() => setSaved('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-5">
          {/* Header: Filters + Export Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <h3 className="text-sm font-bold text-slate-900 mr-2">Attendance Reports</h3>
              <select
                value={reportClass}
                onChange={(e) => setReportClass(e.target.value)}
                aria-label="Filter Report by Class"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {rClassOptions.map((c) => (
                  <option key={c} value={c}>{c === 'All Classes' ? 'Class: All' : `Class: ${c}`}</option>
                ))}
              </select>
              <select
                value={reportPeriod}
                onChange={(e) => setReportPeriod(e.target.value)}
                aria-label="Filter Report by Period"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="This Month">Period: This Month</option>
                <option value="Last 30 Days">Period: Last 30 Days</option>
                <option value="This Term">Period: This Term</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold"
              >
                <FileText className="w-3.5 h-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Excel
              </button>
            </div>
          </div>

          {/* Chart: Attendance Trend */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wide text-slate-500">
                <BarChart3 className="w-4 h-4 text-violet-600" />
                <span>Attendance Trend ({reportPeriod})</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                Avg:{' '}
                {Math.round(
                  trendPoints.reduce((acc, p) => acc + p.pct, 0) / trendPoints.length
                )}
                %
              </span>
            </div>
            <div className="grid grid-cols-6 gap-3 items-end h-36 pt-4">
              {trendPoints.map((pt) => (
                <div key={pt.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-700">{pt.pct}%</span>
                  <div className="w-full max-w-[40px] bg-violet-600 rounded-t-lg overflow-hidden flex items-end h-24">
                    <div
                      className="w-full bg-violet-600 rounded-t-lg transition-all duration-300"
                      style={{ height: `${pt.pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">{pt.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Student-wise table */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-50/70 px-4 py-2 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Student-wise Attendance
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Student</th>
                  <th className="p-3.5">Present</th>
                  <th className="p-3.5">Absent</th>
                  <th className="p-3.5">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentReportRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-900">{row.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {row.id} · {row.className}
                      </div>
                    </td>
                    <td className="p-3.5 font-semibold text-emerald-700">{row.present}</td>
                    <td className="p-3.5 font-semibold text-rose-600">{row.absent}</td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                          row.pct >= 85
                            ? 'bg-emerald-50 text-emerald-700'
                            : row.pct >= 75
                              ? 'bg-violet-600 text-violet-600'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {row.pct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Daily
  const dailyBreakdownAll = [
    { className: '10-A', present: 26, absent: 2, total: 28, pct: 92, marked: true },
    { className: '10-B', present: null, absent: null, total: 30, pct: null, marked: false },
  ];
  const dailyClassOptions = ['All Classes', ...dailyBreakdownAll.map((r) => r.className)];
  const visibleDailyRows =
    dailyClassFilter === 'All Classes'
      ? dailyBreakdownAll
      : dailyBreakdownAll.filter((r) => r.className === dailyClassFilter);
  const markedRows = visibleDailyRows.filter((r) => r.marked);
  const summaryPresent = markedRows.reduce((sum, r) => sum + (r.present || 0), 0);
  const summaryAbsent = markedRows.reduce((sum, r) => sum + (r.absent || 0), 0);
  const summaryTotal = markedRows.reduce((sum, r) => sum + (r.total || 0), 0);

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <h3 className="text-sm font-bold text-slate-900">Daily Attendance</h3>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5 text-slate-500 font-semibold">
            <span>Date</span>
            <input
              type="date"
              value={dailyDate}
              onChange={(e) => setDailyDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            />
          </label>
          <select
            value={dailyClassFilter}
            onChange={(e) => setDailyClassFilter(e.target.value)}
            aria-label="Filter Daily Attendance by Class"
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            {dailyClassOptions.map((c) => (
              <option key={c} value={c}>{c === 'All Classes' ? 'Class: All' : `Class: ${c}`}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center text-xs">
        <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-100">
          <div className="text-slate-500 font-semibold">Present</div>
          <div className="text-2xl font-black text-emerald-600 mt-0.5">{summaryPresent}</div>
        </div>
        <div className="bg-rose-50/60 p-4 rounded-xl border border-rose-100">
          <div className="text-slate-500 font-semibold">Absent</div>
          <div className="text-2xl font-black text-rose-600 mt-0.5">{summaryAbsent}</div>
        </div>
        <div className="bg-violet-600/60 p-4 rounded-xl border border-violet-600">
          <div className="text-slate-500 font-semibold">Total</div>
          <div className="text-2xl font-black text-violet-600 mt-0.5">{summaryTotal}</div>
        </div>
      </div>

      {/* Per-class breakdown */}
      <div className="rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-50/70 px-4 py-2 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-500">
          Per-class breakdown ({dailyDate})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr>
              <th className="p-3.5">Class</th>
              <th className="p-3.5">Present</th>
              <th className="p-3.5">Absent</th>
              <th className="p-3.5">%</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibleDailyRows.map((row) => (
              <tr key={row.className} className="hover:bg-slate-50/70">
                <td className="p-3.5 font-semibold text-slate-900">{row.className}</td>
                <td className="p-3.5">{row.marked ? row.present : '—'}</td>
                <td className="p-3.5">{row.marked ? row.absent : '—'}</td>
                <td className="p-3.5">{row.marked ? `${row.pct}%` : '—'}</td>
                <td className={`p-3.5 font-semibold ${row.marked ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {row.marked ? 'Marked' : 'Not marked'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AssignmentsView({ subtab }) {
  const [msg, setMsg] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [hwClassFilter, setHwClassFilter] = useState('All Classes');
  const [hwStatusFilter, setHwStatusFilter] = useState('All');
  const [homeworks, setHomeworks] = useState([
    { id: 'hw1', title: 'HW-1 · Algebra', className: '10-A', due: '25 Nov', submitted: '24/28', graded: 24, status: 'Open', maxMarks: 20 },
    { id: 'hw2', title: 'HW-2 · Trigonometry', className: '10-B', due: '27 Nov', submitted: '22/30', graded: 18, status: 'Open', maxMarks: 20 },
    { id: 'hw3', title: 'Assignment 3 · Geometry', className: '11-A', due: '29 Nov', submitted: '18/32', graded: 10, status: 'Grading', maxMarks: 25 },
  ]);
  const [viewingHw, setViewingHw] = useState(null);
  const [editingHw, setEditingHw] = useState(null);
  const [subStatusFilter, setSubStatusFilter] = useState('All');
  const [viewingSubmission, setViewingSubmission] = useState(null);
  const [reviewMarks, setReviewMarks] = useState('18');
  const [reviewMaxMarks, setReviewMaxMarks] = useState('20');
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [notifyFeedback, setNotifyFeedback] = useState(true);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackFile, setFeedbackFile] = useState(null);
  const [editingMarkId, setEditingMarkId] = useState(null);
  const [assignmentMarks, setAssignmentMarks] = useState([
    { id: 'm1', student: 'Nimal Perera', studentId: 'S01', mark: 18, grade: 'A', remarks: 'Well structured' },
    { id: 'm2', student: 'Kamala Silva', studentId: 'S02', mark: 14, grade: 'B', remarks: 'Good effort' },
    { id: 'm3', student: 'Kasun Fernando', studentId: 'S03', mark: 11, grade: 'C', remarks: 'Show working steps' },
    { id: 'm4', student: 'Dilani Jayawardena', studentId: 'S04', mark: 19, grade: 'A', remarks: 'Excellent work' },
    { id: 'm5', student: 'Tharindu Bandara', studentId: 'S05', mark: 16, grade: 'A', remarks: 'Neat presentation' },
  ]);
  const [subHistStudent, setSubHistStudent] = useState('All Students');
  const [subHistAssign, setSubHistAssign] = useState('All Assignments');
  const [subHistFrom, setSubHistFrom] = useState('');
  const [subHistTo, setSubHistTo] = useState('');

  const handleAttachFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setAttachments((prev) => [
      ...prev,
      ...files.map((file, idx) => ({
        id: `${Date.now()}-${idx}-${file.name}`,
        name: file.name,
        size:
          file.size >= 1024 * 1024
            ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.max(1, Math.round(file.size / 1024))} KB`,
      })),
    ]);
    e.target.value = '';
  };

  if (subtab === 'create') {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-2xl text-xs">
        <h2 className="text-sm font-bold text-slate-900">Create Assignment</h2>
        {msg && <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg">{msg}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" placeholder="Title" className="border border-slate-200 rounded-lg px-2.5 py-2" />
          <select className="border border-slate-200 rounded-lg px-2.5 py-2"><option>10-A</option><option>10-B</option><option>11-A</option></select>
          <select className="border border-slate-200 rounded-lg px-2.5 py-2"><option>Maths</option><option>Science</option></select>
          <input type="date" className="border border-slate-200 rounded-lg px-2.5 py-2" />
          <input type="time" className="border border-slate-200 rounded-lg px-2.5 py-2" />
          <input type="number" placeholder="Max marks (e.g. 20)" className="border border-slate-200 rounded-lg px-2.5 py-2" />
        </div>
        <textarea rows={3} placeholder="Instructions for students..." className="w-full border border-slate-200 rounded-lg p-3" />

        {/* Attach Documents (Any File Type) */}
        <div className="space-y-2">
          <label className="block font-semibold text-slate-700">
            Attach Documents (Any file type)
          </label>
          <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-200 hover:border-violet-600 bg-slate-50/70 hover:bg-violet-700/40 rounded-xl p-4 cursor-pointer transition-colors">
            <Upload className="w-5 h-5 text-violet-600" />
            <span className="font-semibold text-slate-700">
              Click to upload files (PDF, Word, Excel, Images, ZIP, etc.)
            </span>
            <span className="text-[11px] text-slate-400">Multiple files supported</span>
            <input
              type="file"
              multiple
              onChange={handleAttachFiles}
              className="hidden"
            />
          </label>

          {attachments.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {attachments.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Paperclip className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                    <span className="font-semibold text-slate-800 truncate">{file.name}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">({file.size})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((f) => f.id !== file.id))}
                    className="text-slate-400 hover:text-rose-600 shrink-0"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Allow late submission</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMsg(`Assignment saved as draft${attachments.length ? ` with ${attachments.length} file(s)` : ''}.`)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Save</button>
            <button type="button" onClick={() => setMsg(`Assignment published to class${attachments.length ? ` with ${attachments.length} file(s)` : ''}!`)} className="px-3.5 py-2 bg-violet-600 text-white rounded-lg font-semibold">Publish</button>
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'review') {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-2xl text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">Review Submission · Nimal · HW-1</h2>
          <span className="text-[11px] font-mono text-slate-500">S01 · 10-A</span>
        </div>

        {msg && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg font-semibold flex items-center justify-between gap-2">
            <span>{msg}</span>
            <button type="button" onClick={() => setMsg('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
          <div className="px-4 py-2 border-b border-slate-200 bg-slate-100/70 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Submission preview
          </div>
          <div className="p-8 text-center text-slate-500">
            [Inline PDF / Image / Text Submission Preview]
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="font-semibold text-slate-700">Marks:</label>
          <input
            type="number"
            min="0"
            value={reviewMarks}
            onChange={(e) => setReviewMarks(e.target.value)}
            aria-label="Marks"
            className="w-16 border border-slate-200 rounded-lg px-2.5 py-1.5 text-center font-semibold text-slate-900"
          />
          <span className="text-slate-400 font-bold">/</span>
          <input
            type="number"
            min="1"
            value={reviewMaxMarks}
            onChange={(e) => setReviewMaxMarks(e.target.value)}
            aria-label="Max Marks"
            className="w-16 border border-slate-200 rounded-lg px-2.5 py-1.5 text-center font-semibold text-slate-600 bg-slate-50"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block font-semibold text-slate-700">Feedback:</label>
          <textarea
            rows={3}
            value={reviewFeedback}
            onChange={(e) => setReviewFeedback(e.target.value)}
            placeholder="Enter feedback for student..."
            className="w-full border border-slate-200 rounded-lg p-3 focus:outline-none focus:border-violet-600"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={notifyFeedback}
              onChange={(e) => setNotifyFeedback(e.target.checked)}
              className="rounded border-slate-300 text-violet-600"
            />
            <span>Notify student of feedback</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMsg(`Draft saved (${reviewMarks}/${reviewMaxMarks}).`)}
              className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg font-semibold text-slate-700"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() =>
                setMsg(
                  `Feedback submitted (${reviewMarks}/${reviewMaxMarks})${
                    notifyFeedback ? ' & student notified!' : '!'
                  }`
                )
              }
              className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold"
            >
              Submit &amp; Notify
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'feedback') {
    const quickTemplates = [
      { label: 'Good work', text: 'Good work! Your steps are clear and accurate. Keep it up.' },
      { label: 'Needs improvement', text: 'Needs improvement. Please review the worked examples and show full steps.' },
      { label: 'Late', text: 'Submitted late. Kindly make sure future assignments are uploaded before the deadline.' },
    ];

    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-2xl text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">Give Feedback</h2>
          <span className="text-[11px] font-mono text-slate-500">Nimal Perera · HW-1</span>
        </div>

        {msg && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg font-semibold flex items-center justify-between gap-2">
            <span>{msg}</span>
            <button type="button" onClick={() => setMsg('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="text-slate-500 font-semibold">Quick templates:</div>
          <div className="flex flex-wrap gap-2">
            {quickTemplates.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => setFeedbackText(tpl.text)}
                className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-violet-700 border border-slate-200 hover:border-violet-600 text-slate-700 hover:text-violet-700 font-semibold transition-colors"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block font-semibold text-slate-700">Feedback text:</label>
          <textarea
            rows={4}
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Write your feedback or pick a quick template above..."
            className="w-full border border-slate-200 rounded-lg p-3 focus:outline-none focus:border-violet-600"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg font-semibold text-slate-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-violet-600" />
              <span>Attach file</span>
              <input
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setFeedbackFile(file.name);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
            {feedbackFile && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-600 border border-violet-600 text-violet-600 font-medium">
                <Paperclip className="w-3 h-3" />
                {feedbackFile}
                <button
                  type="button"
                  onClick={() => setFeedbackFile(null)}
                  className="text-violet-600 hover:text-rose-600"
                  aria-label="Remove attached file"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!feedbackText.trim()) {
                setMsg('Please enter feedback text or select a template.');
                return;
              }
              setMsg(
                `Feedback sent${feedbackFile ? ` with "${feedbackFile}"` : ''}!`
              );
              setFeedbackText('');
              setFeedbackFile(null);
            }}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold"
          >
            Send feedback
          </button>
        </div>
      </div>
    );
  }

  if (subtab === 'manage') {
    const hwClassOptions = ['All Classes', ...Array.from(new Set(homeworks.map((h) => h.className)))];
    const hwStatusOptions = ['All', 'Open', 'Grading', 'Closed'];
    const filteredHw = homeworks.filter((h) => {
      if (hwClassFilter !== 'All Classes' && h.className !== hwClassFilter) return false;
      if (hwStatusFilter !== 'All' && h.status !== hwStatusFilter) return false;
      return true;
    });

    return (
      <div className="space-y-4">
        {msg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
            <span>{msg}</span>
            <button type="button" onClick={() => setMsg('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Homework Management</h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                to="/teacher/assignments/create"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                Create
              </Link>
              <select
                value={hwClassFilter}
                onChange={(e) => setHwClassFilter(e.target.value)}
                aria-label="Filter Homework by Class"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {hwClassOptions.map((c) => (
                  <option key={c} value={c}>{c === 'All Classes' ? 'Class: All' : `Class: ${c}`}</option>
                ))}
              </select>
              <select
                value={hwStatusFilter}
                onChange={(e) => setHwStatusFilter(e.target.value)}
                aria-label="Filter Homework by Status"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {hwStatusOptions.map((st) => (
                  <option key={st} value={st}>{st === 'All' ? 'Status: All' : st}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Title</th>
                  <th className="p-3.5">Class</th>
                  <th className="p-3.5">Due</th>
                  <th className="p-3.5">Submitted</th>
                  <th className="p-3.5">Graded</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHw.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-5 text-center text-slate-400">
                      No homework items match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredHw.map((hw) => (
                    <tr key={hw.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 font-semibold text-slate-900">{hw.title}</td>
                      <td className="p-3.5 text-slate-700">{hw.className}</td>
                      <td className="p-3.5 text-slate-600">{hw.due}</td>
                      <td className="p-3.5 font-semibold text-slate-800">{hw.submitted}</td>
                      <td className="p-3.5 text-slate-700">{hw.graded}</td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold text-[11px] ${
                            hw.status === 'Open'
                              ? 'bg-emerald-50 text-emerald-700'
                              : hw.status === 'Grading'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              hw.status === 'Open'
                                ? 'bg-emerald-500'
                                : hw.status === 'Grading'
                                  ? 'bg-amber-500'
                                  : 'bg-slate-400'
                            }`}
                          />
                          {hw.status}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingHw(hw)}
                            title="View"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingHw({ ...hw })}
                            title="Edit"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-violet-700 text-violet-600"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setHomeworks((prev) => prev.filter((item) => item.id !== hw.id));
                              setMsg(`Deleted "${hw.title}".`);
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

        {viewingHw && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h4 className="text-sm font-bold text-slate-900">{viewingHw.title}</h4>
                <button type="button" onClick={() => setViewingHw(null)} className="text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-slate-700">
                <div>Class: <strong className="text-slate-900">{viewingHw.className}</strong></div>
                <div>Due: <strong className="text-slate-900">{viewingHw.due}</strong></div>
                <div>Submitted: <strong className="text-slate-900">{viewingHw.submitted}</strong></div>
                <div>Graded: <strong className="text-slate-900">{viewingHw.graded}</strong></div>
                <div>Status: <strong className="text-slate-900">{viewingHw.status}</strong></div>
                <div>Max Marks: <strong className="text-slate-900">{viewingHw.maxMarks}</strong></div>
              </div>
              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setViewingHw(null)} className="px-3.5 py-1.5 bg-slate-900 text-white rounded-lg font-semibold">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {editingHw && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setHomeworks((prev) => prev.map((item) => (item.id === editingHw.id ? editingHw : item)));
                setMsg(`Updated "${editingHw.title}".`);
                setEditingHw(null);
              }}
              className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h4 className="text-sm font-bold text-slate-900">Edit Homework</h4>
                <button type="button" onClick={() => setEditingHw(null)} className="text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={editingHw.title}
                  onChange={(e) => setEditingHw((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={editingHw.due}
                    onChange={(e) => setEditingHw((prev) => ({ ...prev, due: e.target.value }))}
                    className="border border-slate-200 rounded-lg px-3 py-2"
                  />
                  <select
                    value={editingHw.status}
                    onChange={(e) => setEditingHw((prev) => ({ ...prev, status: e.target.value }))}
                    className="border border-slate-200 rounded-lg px-3 py-2"
                  >
                    <option value="Open">Open</option>
                    <option value="Grading">Grading</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setEditingHw(null)} className="px-3.5 py-1.5 border border-slate-200 rounded-lg font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-3.5 py-1.5 bg-violet-600 text-white rounded-lg font-semibold">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (subtab === 'submissions') {
    const submissionsData = [
      { id: 'sub1', student: 'Nimal Perera', studentId: 'S01', submittedOn: '24 Nov 10:00', file: 'Nimal_HW1.pdf', status: 'Submitted', mark: '18/20' },
      { id: 'sub2', student: 'Kamala Silva', studentId: 'S02', submittedOn: '—', file: '', status: 'Late', mark: '—' },
      { id: 'sub3', student: 'Kasun Fernando', studentId: 'S03', submittedOn: '24 Nov 14:20', file: 'Kasun_Algebra.docx', status: 'Submitted', mark: '15/20' },
      { id: 'sub4', student: 'Dilani Jayawardena', studentId: 'S04', submittedOn: '—', file: '', status: 'Not submitted', mark: '—' },
      { id: 'sub5', student: 'Tharindu Bandara', studentId: 'S05', submittedOn: '25 Nov 09:05', file: 'Tharindu_HW1.png', status: 'Submitted', mark: '17/20' },
    ];
    const filteredSubs =
      subStatusFilter === 'All'
        ? submissionsData
        : submissionsData.filter((s) => s.status === subStatusFilter);

    return (
      <div className="space-y-4">
        {msg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
            <span>{msg}</span>
            <button type="button" onClick={() => setMsg('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Submissions · HW-1 · 10-A</h3>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-semibold">Status:</span>
              <select
                value={subStatusFilter}
                onChange={(e) => setSubStatusFilter(e.target.value)}
                aria-label="Filter Submissions by Status"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="All">All</option>
                <option value="Submitted">Submitted</option>
                <option value="Not submitted">Not submitted</option>
                <option value="Late">Late</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Student</th>
                  <th className="p-3.5">Submitted on</th>
                  <th className="p-3.5">File</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Mark</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-5 text-center text-slate-400">
                      No submissions match this status.
                    </td>
                  </tr>
                ) : (
                  filteredSubs.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-900">{sub.student}</div>
                        <div className="text-[11px] font-mono text-slate-400">{sub.studentId}</div>
                      </td>
                      <td className="p-3.5 text-slate-600">{sub.submittedOn}</td>
                      <td className="p-3.5">
                        {sub.file ? (
                          <button
                            type="button"
                            onClick={() => setViewingSubmission(sub)}
                            className="inline-flex items-center gap-1 text-violet-600 hover:underline font-medium"
                            title={sub.file}
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            <span>{sub.file}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        {sub.status === 'Submitted' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                            Submitted
                          </span>
                        )}
                        {sub.status === 'Late' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold text-[11px]">
                            Late
                          </span>
                        )}
                        {sub.status === 'Not submitted' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold text-[11px]">
                            Not submitted
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 font-semibold text-slate-800">{sub.mark}</td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {sub.file ? (
                            <>
                              <Link
                                to="/teacher/assignments/review"
                                className="px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-[11px] font-semibold"
                              >
                                Review
                              </Link>
                              <button
                                type="button"
                                onClick={() => setViewingSubmission(sub)}
                                className="px-2.5 py-1 border border-slate-200 hover:bg-slate-100 rounded-lg text-[11px] font-semibold text-slate-700"
                              >
                                View
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setMsg(`Reminder sent to ${sub.student} (${sub.studentId})!`)}
                              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[11px] font-semibold"
                            >
                              Remind
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {viewingSubmission && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h4 className="text-sm font-bold text-slate-900">
                  Submission · {viewingSubmission.student}
                </h4>
                <button
                  type="button"
                  onClick={() => setViewingSubmission(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                <div>File: <strong className="text-slate-900">{viewingSubmission.file}</strong></div>
                <div>Submitted on: <strong className="text-slate-900">{viewingSubmission.submittedOn}</strong></div>
                <div>Mark: <strong className="text-slate-900">{viewingSubmission.mark}</strong></div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Link
                  to="/teacher/assignments/review"
                  className="px-3.5 py-1.5 bg-violet-600 text-white rounded-lg font-semibold"
                >
                  Open in Review
                </Link>
                <button
                  type="button"
                  onClick={() => setViewingSubmission(null)}
                  className="px-3.5 py-1.5 border border-slate-200 rounded-lg font-semibold"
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

  if (subtab === 'marks') {
    const computeGrade = (markVal) => {
      const n = Number(markVal) || 0;
      if (n >= 16) return 'A';
      if (n >= 13) return 'B';
      if (n >= 10) return 'C';
      return 'S';
    };

    const updateMarkRow = (id, field, val) => {
      setAssignmentMarks((prev) =>
        prev.map((row) => {
          if (row.id !== id) return row;
          if (field === 'mark') {
            const clamped = Math.max(0, Math.min(20, Number(val) || 0));
            return { ...row, mark: clamped, grade: computeGrade(clamped) };
          }
          return { ...row, [field]: val };
        })
      );
    };

    return (
      <div className="space-y-4">
        {msg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
            <span>{msg}</span>
            <button type="button" onClick={() => setMsg('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Assignment Marks · HW-1</h3>
            <span className="text-[11px] font-semibold text-slate-500">Max Marks: 20 · Class 10-A</span>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Student</th>
                  <th className="p-3.5">Mark</th>
                  <th className="p-3.5">Grade</th>
                  <th className="p-3.5">Remarks</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignmentMarks.map((row) => {
                  const isEditing = editingMarkId === row.id;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-900">{row.student}</div>
                        <div className="text-[11px] font-mono text-slate-400">{row.studentId}</div>
                      </td>
                      <td className="p-3.5">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            max="20"
                            value={row.mark}
                            onChange={(e) => updateMarkRow(row.id, 'mark', e.target.value)}
                            className="w-16 border border-violet-600 rounded-lg px-2 py-1 text-xs font-semibold text-slate-900"
                          />
                        ) : (
                          <span className="font-semibold text-slate-900">{row.mark}</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                            row.grade === 'A'
                              ? 'bg-emerald-50 text-emerald-700'
                              : row.grade === 'B'
                                ? 'bg-violet-600 text-violet-600'
                                : row.grade === 'C'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {row.grade}
                        </span>
                      </td>
                      <td className="p-3.5">
                        {isEditing ? (
                          <input
                            type="text"
                            value={row.remarks}
                            onChange={(e) => updateMarkRow(row.id, 'remarks', e.target.value)}
                            className="w-full min-w-[160px] border border-violet-600 rounded-lg px-2.5 py-1 text-xs"
                          />
                        ) : (
                          <span className="text-slate-600">{row.remarks || '—'}</span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setEditingMarkId(isEditing ? null : row.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                            isEditing
                              ? 'bg-violet-600 text-white border-violet-600'
                              : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <Pencil className="w-3 h-3" />
                          {isEditing ? 'Done' : 'Edit'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setEditingMarkId(null);
                setMsg('Assignment marks saved as draft.');
              }}
              className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingMarkId(null);
                setMsg('Assignment marks published to students!');
              }}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold"
            >
              Publish marks
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Submission History
  const submissionHistoryRows = [
    { id: 'sh1', date: '2026-11-24', student: 'Nimal Perera', studentId: 'S01', assignment: 'HW-1 · Algebra', mark: '18/20', feedback: 'Good work! Clear steps.' },
    { id: 'sh2', date: '2026-11-24', student: 'Kasun Fernando', studentId: 'S03', assignment: 'HW-1 · Algebra', mark: '15/20', feedback: 'Show full working in Q3.' },
    { id: 'sh3', date: '2026-11-25', student: 'Tharindu Bandara', studentId: 'S05', assignment: 'HW-2 · Trigonometry', mark: '17/20', feedback: 'Neat presentation.' },
    { id: 'sh4', date: '2026-11-26', student: 'Dilani Jayawardena', studentId: 'S04', assignment: 'Assignment 3 · Geometry', mark: '23/25', feedback: 'Excellent diagrams.' },
    { id: 'sh5', date: '2026-11-20', student: 'Kamala Silva', studentId: 'S02', assignment: 'HW-1 · Algebra', mark: '14/20', feedback: 'Good effort, review formulas.' },
  ];

  const shStudentOptions = ['All Students', ...Array.from(new Set(submissionHistoryRows.map((r) => r.student)))];
  const shAssignOptions = ['All Assignments', ...Array.from(new Set(submissionHistoryRows.map((r) => r.assignment)))];

  const filteredSubHistory = submissionHistoryRows.filter((r) => {
    if (subHistStudent !== 'All Students' && r.student !== subHistStudent) return false;
    if (subHistAssign !== 'All Assignments' && r.assignment !== subHistAssign) return false;
    if (subHistFrom && r.date < subHistFrom) return false;
    if (subHistTo && r.date > subHistTo) return false;
    return true;
  });

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <h3 className="text-sm font-bold text-slate-900">Submission History</h3>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={subHistStudent}
            onChange={(e) => setSubHistStudent(e.target.value)}
            aria-label="Filter by Student"
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            {shStudentOptions.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          <select
            value={subHistAssign}
            onChange={(e) => setSubHistAssign(e.target.value)}
            aria-label="Filter by Assignment"
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            {shAssignOptions.map((asg) => (
              <option key={asg} value={asg}>{asg}</option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
            <span className="text-[11px] font-semibold text-slate-400">From</span>
            <input
              type="date"
              value={subHistFrom}
              onChange={(e) => setSubHistFrom(e.target.value)}
              aria-label="Date from"
              className="bg-transparent text-xs text-slate-700 focus:outline-none"
            />
            <span className="text-[11px] font-semibold text-slate-400">To</span>
            <input
              type="date"
              value={subHistTo}
              onChange={(e) => setSubHistTo(e.target.value)}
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
              <th className="p-3.5">Assignment</th>
              <th className="p-3.5">Mark</th>
              <th className="p-3.5">Feedback</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredSubHistory.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-5 text-center text-slate-400">
                  No submission history records match your filters.
                </td>
              </tr>
            ) : (
              filteredSubHistory.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-semibold text-slate-900">{row.date}</td>
                  <td className="p-3.5">
                    <div className="font-semibold text-slate-900">{row.student}</div>
                    <div className="text-[11px] font-mono text-slate-400">{row.studentId}</div>
                  </td>
                  <td className="p-3.5 text-slate-700">{row.assignment}</td>
                  <td className="p-3.5 font-bold text-violet-600">{row.mark}</td>
                  <td className="p-3.5 text-slate-600">{row.feedback}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
