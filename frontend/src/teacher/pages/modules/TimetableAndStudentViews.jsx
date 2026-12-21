import React, { useState, useEffect, useCallback } from 'react';
import {
  Lock,
  Video,
  Search,
  Eye,
  X,
  User,
  Users,
  Calendar,
  CreditCard,
  Award,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  RefreshCw,
  MapPin,
  Clock,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { staffApi } from '../../../utils/videoApi';

const GRADE_OPTIONS = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];

function TeacherScheduledClassesView() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [mySubjects, setMySubjects] = useState([]);
  const [form, setForm] = useState({
    subjectName: '',
    grade: 'Grade 10',
    date: new Date().toISOString().slice(0, 10),
    startTime: '16:00',
    endTime: '18:00',
    classType: 'Physical',
    location: '',
    topic: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [clsRes, profRes] = await Promise.all([
        staffApi('/teacher/scheduled-classes').catch(() => ({ data: [] })),
        staffApi('/teacher/profile').catch(() => ({ data: null })),
      ]);
      setClasses(Array.isArray(clsRes?.data) ? clsRes.data : []);
      const subs = Array.isArray(profRes?.data?.subjects) ? profRes.data.subjects : [];
      setMySubjects(subs);
      if (subs.length > 0) {
        setForm((f) => (f.subjectName ? f : { ...f, subjectName: subs[0] }));
      }
      if (Array.isArray(profRes?.data?.grades) && profRes.data.grades.length > 0) {
        setForm((f) => ({ ...f, grade: profRes.data.grades[0] }));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (!form.subjectName.trim() || !form.date || !form.startTime) {
      setMsg({ type: 'err', text: 'Subject, date, and start time are required.' });
      return;
    }
    setSaving(true);
    try {
      await staffApi('/teacher/scheduled-classes', {
        method: 'POST',
        body: {
          subjectName: form.subjectName.trim(),
          grade: form.grade,
          date: form.date,
          startTime: form.startTime,
          endTime: form.endTime,
          classType: form.classType,
          location: form.location.trim(),
          topic: form.topic.trim(),
        },
      });
      setMsg({ type: 'ok', text: 'Class scheduled! Your students can now see it in their timetable & My Classes.' });
      setForm((f) => ({ ...f, topic: '', location: '' }));
      load();
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'Failed to schedule class.' });
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await staffApi(`/teacher/scheduled-classes/${id}`, { method: 'PUT', body: { status } });
      setClasses((prev) => prev.map((c) => (c._id === id ? { ...c, status } : c)));
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'Failed to update status.' });
    }
  };

  const removeClass = async (id) => {
    if (!window.confirm('Remove this scheduled class?')) return;
    try {
      await staffApi(`/teacher/scheduled-classes/${id}`, { method: 'DELETE' });
      setClasses((prev) => prev.filter((c) => c._id !== id));
      setMsg({ type: 'ok', text: 'Class removed.' });
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'Failed to remove class.' });
    }
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Schedule a Class &amp; My Timetable</h2>
          <p className="text-slate-500">Classes you schedule here appear automatically for students in your class.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/teacher/timetable/upcoming" className="px-3 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg font-semibold inline-flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5" /> Live Zoom Classes
          </Link>
          <button type="button" onClick={load} className="px-3 py-2 border border-slate-200 bg-white rounded-lg font-semibold inline-flex items-center gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {msg.text && (
        <div className={`p-3 rounded-xl border font-semibold flex items-center gap-2 ${
          msg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'
        }`}>
          {msg.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Schedule Form */}
      <form onSubmit={handleSchedule} className="bg-white p-5 rounded-xl border border-violet-200 shadow-sm space-y-4">
        <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-violet-600" /> Schedule New Class
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">Subject *</span>
            <input
              type="text"
              required
              list="teacher-my-subjects"
              value={form.subjectName}
              onChange={(e) => setForm((f) => ({ ...f, subjectName: e.target.value }))}
              placeholder="e.g. Mathematics"
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
            <datalist id="teacher-my-subjects">
              {mySubjects.map((s) => <option key={s} value={s} />)}
            </datalist>
          </label>
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">Grade *</span>
            <select
              value={form.grade}
              onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            >
              {GRADE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">Date *</span>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </label>
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">Mode</span>
            <select
              value={form.classType}
              onChange={(e) => setForm((f) => ({ ...f, classType: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            >
              <option value="Physical">Physical</option>
              <option value="Online">Online</option>
            </select>
          </label>
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">Start Time *</span>
            <input
              type="time"
              required
              value={form.startTime}
              onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </label>
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">End Time</span>
            <input
              type="time"
              value={form.endTime}
              onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </label>
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">{form.classType === 'Online' ? 'Platform / Note' : 'Room / Hall'}</span>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder={form.classType === 'Online' ? 'Use Live Zoom Classes for link' : 'e.g. Hall A / Room 5'}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </label>
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">Topic / Lesson</span>
            <input
              type="text"
              value={form.topic}
              onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
              placeholder="e.g. Quadratic Equations"
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Calendar className="w-3.5 h-3.5" /> {saving ? 'Scheduling...' : 'Schedule Class'}
          </button>
        </div>
      </form>

      {/* Scheduled Classes Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr>
              <th className="p-3.5">Date &amp; Time</th>
              <th className="p-3.5">Subject / Grade</th>
              <th className="p-3.5">Topic</th>
              <th className="p-3.5">Mode / Location</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-500">Loading classes...</td></tr>
            ) : classes.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-500">No classes scheduled yet. Use the form above to schedule your first class.</td></tr>
            ) : classes.map((c) => (
              <tr key={c._id} className="hover:bg-slate-50/70">
                <td className="p-3.5 whitespace-nowrap">
                  <div className="font-bold text-slate-900">{c.date}</div>
                  <div className="text-slate-500 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {c.startTime || c.time}{c.endTime ? ` – ${c.endTime}` : ''}
                  </div>
                </td>
                <td className="p-3.5">
                  <div className="font-semibold text-slate-900">{c.subjectName || c.subjectId?.name || 'Class'}</div>
                  <div className="text-violet-700 font-semibold">{c.grade || c.subjectId?.grade || '—'}</div>
                </td>
                <td className="p-3.5 text-slate-600">{c.topic || '—'}</td>
                <td className="p-3.5">
                  <span className={`inline-flex items-center gap-1 font-semibold ${c.classType === 'Online' ? 'text-blue-700' : 'text-emerald-700'}`}>
                    {c.classType === 'Online' ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                    {c.classType}
                  </span>
                  {c.location && <div className="text-slate-500">{c.location}</div>}
                </td>
                <td className="p-3.5">
                  <select
                    value={c.status || 'scheduled'}
                    onChange={(e) => updateStatus(c._id, e.target.value)}
                    className="border border-slate-200 rounded-lg px-2 py-1 font-semibold capitalize bg-white"
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => removeClass(c._id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalStudent && (() => {
        const stu = modalStudent;
        const totalFee = Number(stu.totalFee ?? 0);
        const paidFee = Number(stu.paidFee ?? 0);
        const balanceFee = Number(stu.balanceFee ?? 0);
        const isFeePaid = balanceFee <= 0;
        const initials = (stu.name || 'S')
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
          .toUpperCase();

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
            onClick={() => setModalStudent(null)}
          >
            <div
              className="bg-slate-50 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-white p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold text-base shrink-0">
                    {initials}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{stu.name}</h3>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[0.75rem] font-mono font-semibold">
                        {stu.id}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-violet-50 text-violet-700 text-[0.75rem] font-semibold">
                        {stu.className}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                          stu.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {stu.status}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                          stu.studentMode === 'physical'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-sky-50 text-sky-700 border border-sky-200'
                        }`}
                      >
                        {stu.studentMode === 'physical' ? 'Physical' : 'Online'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                      {stu.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {stu.phone}
                        </span>
                      )}
                      {stu.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {stu.email}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalStudent(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {/* Summary Strip */}
                <div className="bg-white rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                  <div className="p-3.5">
                    <div className="text-[0.75rem] font-semibold uppercase tracking-wide text-slate-400">Fee Balance</div>
                    {stu.studentMode === 'physical' ? (
                      <>
                        <div className="text-sm font-bold mt-1 text-indigo-700">Offline (Physical Student)</div>
                        <div className="text-[0.75rem] text-slate-500">Financials are NOT managed in this system</div>
                      </>
                    ) : (
                      <>
                        <div className={`text-lg font-bold mt-0.5 ${isFeePaid ? 'text-emerald-600' : 'text-rose-600'}`}>
                          Rs. {balanceFee.toLocaleString()}
                        </div>
                        <div className="text-[0.75rem] text-slate-500">
                          {isFeePaid ? 'Fully Paid' : `Overdue ${stu.overdueDays || 0} days`}
                        </div>
                      </>
                    )}
                  </div>
                  <div className="p-3.5">
                    <div className="text-[0.75rem] font-semibold uppercase tracking-wide text-slate-400">Grade / Class</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">{stu.grade || '—'}</div>
                    <div className="text-[0.75rem] text-slate-500">{stu.className || '—'}</div>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 border-b border-slate-100 pb-2">
                      <User className="w-4 h-4 text-violet-700" />
                      <span>Student &amp; Enrollment</span>
                    </div>
                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                      <div>
                        <div className="text-slate-400">Student ID</div>
                        <div className="font-semibold text-slate-900 font-mono">{stu.id}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Date of Birth</div>
                        <div className="font-semibold text-slate-900">{stu.dob || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Join Date</div>
                        <div className="font-semibold text-slate-900">{stu.joinDate || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Class / Grade</div>
                        <div className="font-semibold text-slate-900">
                          {stu.className}{stu.grade ? ` (${stu.grade})` : ''}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                        <CreditCard className="w-4 h-4 text-violet-700" />
                        <span>Payments &amp; Fees</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                          stu.studentMode === 'physical'
                            ? 'bg-indigo-50 text-indigo-700'
                            : isFeePaid ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {stu.studentMode === 'physical' ? 'Offline (Physical)' : isFeePaid ? 'Paid' : 'Pending'}
                      </span>
                    </div>
                    {stu.studentMode === 'physical' ? (
                      <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-900">
                        Physical student — admission and class fees are paid offline at the institute and are <strong>NOT</strong> managed in this system.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                        <div>
                          <div className="text-slate-400">Total Fee</div>
                          <div className="font-semibold text-slate-900">Rs. {totalFee.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-slate-400">Paid Amount</div>
                          <div className="font-semibold text-emerald-700">Rs. {paidFee.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-slate-400">Balance Due</div>
                          <div className={`font-bold ${isFeePaid ? 'text-slate-700' : 'text-rose-600'}`}>
                            Rs. {balanceFee.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Last Paid Date</div>
                          <div className="font-semibold text-slate-900">{stu.lastPaidDate || '—'}</div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 md:col-span-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 border-b border-slate-100 pb-2">
                      <Users className="w-4 h-4 text-violet-700" />
                      <span>Parent / Guardian Details</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-2.5 gap-x-4 text-xs">
                      <div>
                        <div className="text-slate-400">Guardian Name</div>
                        <div className="font-semibold text-slate-900">{stu.parentName || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Relationship</div>
                        <div className="font-semibold text-slate-900">{stu.relationship || stu.parentRelationship || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Contact Number</div>
                        <div className="font-semibold text-slate-900">{stu.parentPhone || stu.phone || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Preferred Contact</div>
                        <div className="font-semibold text-violet-700">{stu.preferredContact || '—'}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

const LIVE_SESSIONS_KEY = 'edvora_upcoming_live_sessions';

const loadLiveSessions = () => {
  try {
    const raw = localStorage.getItem(LIVE_SESSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
};

export function TimetableView({ subtab }) {
  const [zoomConnected, setZoomConnected] = useState(true);
  const [meetConnected, setMeetConnected] = useState(false);
  const [liveNotice, setLiveNotice] = useState('');
  const [liveError, setLiveError] = useState('');
  const [liveSessions, setLiveSessions] = useState(loadLiveSessions);

  const [liveForm, setLiveForm] = useState({
    classSubject: '10-B Maths',
    title: '',
    date: '2026-11-28',
    time: '10:00',
    zoomLink: '',
    meetingId: '',
    passcode: '',
    autoGenerate: false,
    notifyStudents: true,
  });

  const handleCreateLiveSession = (e) => {
    e.preventDefault();
    setLiveError('');
    setLiveNotice('');

    if (!liveForm.title.trim()) {
      setLiveError('Please enter a session title.');
      return;
    }

    let finalMeetingId = liveForm.meetingId.trim();
    let finalPasscode = liveForm.passcode.trim();
    let finalZoomLink = liveForm.zoomLink.trim();

    if (liveForm.autoGenerate) {
      if (!finalMeetingId) {
        finalMeetingId = `${Math.floor(100 + Math.random() * 900)} ${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(1000 + Math.random() * 9000)}`;
      }
      if (!finalPasscode) {
        finalPasscode = String(Math.floor(100000 + Math.random() * 900000));
      }
      if (!finalZoomLink) {
        finalZoomLink = `https://zoom.us/j/${finalMeetingId.replace(/\s+/g, '')}?pwd=${finalPasscode}`;
      }
    } else if (!finalZoomLink && !finalMeetingId) {
      setLiveError('Please enter a Zoom link or Meeting ID.');
      return;
    }

    const [classCode, ...subjParts] = liveForm.classSubject.split(' ');
    const newSession = {
      id: `live-${Date.now()}`,
      when: `${liveForm.date} ${liveForm.time}`,
      date: liveForm.date,
      time: liveForm.time,
      classCode: classCode || '10-B',
      subject: subjParts.join(' ') || 'Maths',
      title: liveForm.title.trim(),
      zoomLink: finalZoomLink,
      meetingId: finalMeetingId,
      passcode: finalPasscode,
    };

    const next = [newSession, ...liveSessions];
    setLiveSessions(next);
    try {
      localStorage.setItem(LIVE_SESSIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }

    setLiveNotice('Live session created and added to Upcoming Sessions!');
    setLiveForm((p) => ({ ...p, title: '', zoomLink: '', meetingId: '', passcode: '' }));
  };

  if (subtab === 'create-live') {
    return (
      <form onSubmit={handleCreateLiveSession} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Create Live Session</h2>
          <Link to="/teacher/timetable/upcoming" className="text-xs font-semibold text-violet-700 hover:underline">
            View Upcoming Lessons →
          </Link>
        </div>
        {liveNotice && <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs">{liveNotice}</div>}
        {liveError && <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">{liveError}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Class &amp; Subject</label>
            <select
              value={liveForm.classSubject}
              onChange={(e) => setLiveForm((p) => ({ ...p, classSubject: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            >
              <option>10-B Maths</option>
              <option>09-C Maths</option>
              <option>10-A Maths</option>
              <option>11-A Maths</option>
              <option>10-E Science</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Session Title *</label>
            <input
              type="text"
              value={liveForm.title}
              onChange={(e) => setLiveForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Algebra Revision Live"
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Date</label>
            <input
              type="date"
              value={liveForm.date}
              onChange={(e) => setLiveForm((p) => ({ ...p, date: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Time</label>
            <input
              type="time"
              value={liveForm.time}
              onChange={(e) => setLiveForm((p) => ({ ...p, time: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
        </div>

        {/* Zoom Link, Meeting ID & Passcode */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
          <div className="font-semibold text-slate-700">Zoom Meeting Details</div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Zoom Link</label>
            <input
              type="url"
              value={liveForm.zoomLink}
              onChange={(e) => setLiveForm((p) => ({ ...p, zoomLink: e.target.value }))}
              placeholder="https://zoom.us/j/..."
              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Meeting ID</label>
              <input
                type="text"
                value={liveForm.meetingId}
                onChange={(e) => setLiveForm((p) => ({ ...p, meetingId: e.target.value }))}
                placeholder="e.g. 842 1950 3214"
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Passcode</label>
              <input
                type="text"
                value={liveForm.passcode}
                onChange={(e) => setLiveForm((p) => ({ ...p, passcode: e.target.value }))}
                placeholder="e.g. edvora10"
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2 text-xs text-slate-700">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={liveForm.autoGenerate}
              onChange={(e) => setLiveForm((p) => ({ ...p, autoGenerate: e.target.checked }))}
            />
            Generate meeting link automatically if left blank
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={liveForm.notifyStudents}
              onChange={(e) => setLiveForm((p) => ({ ...p, notifyStudents: e.target.checked }))}
            />
            Send notification to students
          </label>
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold"
        >
          Create &amp; Notify
        </button>
      </form>
    );
  }

  if (subtab === 'connections') {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr>
              <th className="p-3.5">Provider</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="p-3.5 font-semibold">Zoom</td>
              <td className="p-3.5">{zoomConnected ? 'Connected' : 'Not linked'}</td>
              <td className="p-3.5 text-right">
                <button type="button" onClick={() => setZoomConnected(!zoomConnected)} className="px-3 py-1 border border-slate-200 rounded-md font-semibold">
                  {zoomConnected ? 'Disconnect' : 'Connect'}
                </button>
              </td>
            </tr>
            <tr>
              <td className="p-3.5 font-semibold">Google Meet</td>
              <td className="p-3.5">{meetConnected ? 'Connected' : 'Not linked'}</td>
              <td className="p-3.5 text-right">
                <button type="button" onClick={() => setMeetConnected(!meetConnected)} className="px-3 py-1 border border-slate-200 rounded-md font-semibold">
                  {meetConnected ? 'Disconnect' : 'Connect'}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  if (subtab === 'reminders') {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3 max-w-xl text-xs">
        <h2 className="text-sm font-bold text-slate-900">Class Reminders</h2>
        <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Remind me 15 min before each class</label>
        <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Notify students 30 min before</label>
        <div className="pt-2">
          <button type="button" onClick={() => setLiveNotice('Reminder preferences saved!')} className="px-4 py-2 bg-violet-600 text-white rounded-lg font-semibold">
            Save Preferences
          </button>
          {liveNotice && <span className="ml-3 text-emerald-600 font-semibold">{liveNotice}</span>}
        </div>
      </div>
    );
  }

  if (subtab === 'upcoming' || subtab === 'history') {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr>
              <th className="p-3.5">When</th>
              <th className="p-3.5">Class</th>
              <th className="p-3.5">Subject</th>
              <th className="p-3.5">Mode</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {liveSessions.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/70">
                <td className="p-3.5 font-semibold">{s.when}</td>
                <td className="p-3.5">
                  <div className="font-semibold text-slate-900">{s.classCode}</div>
                  <div className="text-[0.75rem] text-slate-500">{s.title}</div>
                </td>
                <td className="p-3.5">{s.subject}</td>
                <td className="p-3.5">
                  <div className="inline-flex items-center gap-1 text-violet-700 font-semibold">
                    <Video className="w-3.5 h-3.5" /> Zoom
                  </div>
                  {(s.meetingId || s.passcode) && (
                    <div className="text-[0.75rem] text-slate-500 mt-0.5">
                      {s.meetingId ? `ID: ${s.meetingId}` : ''}
                      {s.meetingId && s.passcode ? ' · ' : ''}
                      {s.passcode ? `Pass: ${s.passcode}` : ''}
                    </div>
                  )}
                </td>
                <td className="p-3.5 text-right">
                  {s.zoomLink ? (
                    <a
                      href={s.zoomLink}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded font-semibold inline-block"
                    >
                      Start Class
                    </a>
                  ) : (
                    <button type="button" className="px-2.5 py-1 bg-violet-600 text-white rounded font-semibold">
                      Start Class
                    </button>
                  )}
                </td>
              </tr>
            ))}
            <tr>
              <td className="p-3.5 font-semibold">Today 10:00</td>
              <td className="p-3.5">10-B</td>
              <td className="p-3.5">Maths</td>
              <td className="p-3.5"><span className="inline-flex items-center gap-1 text-violet-700 font-semibold"><Video className="w-3.5 h-3.5" /> Zoom</span></td>
              <td className="p-3.5 text-right"><button type="button" className="px-2.5 py-1 bg-violet-600 text-white rounded font-semibold">Start Class</button></td>
            </tr>
            <tr>
              <td className="p-3.5 font-semibold">Today 13:00</td>
              <td className="p-3.5">11-A</td>
              <td className="p-3.5">Maths</td>
              <td className="p-3.5">Physical · Room 5</td>
              <td className="p-3.5 text-right"><button type="button" className="px-2.5 py-1 border border-slate-200 rounded font-semibold">View Details</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  // Default: My Timetable (real class scheduler)
  return <TeacherScheduledClassesView />;
}

export function StudentsView({ subtab }) {
  const location = useLocation();
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(
    () => location.state?.student || null
  );
  const [classFilter, setClassFilter] = useState('All Classes');
  const [gradeFilter, setGradeFilter] = useState('All Grades');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [modeFilter, setModeFilter] = useState('All Modes');
  const [pendingEnrollments, setPendingEnrollments] = useState([]);
  const [enrollmentActionId, setEnrollmentActionId] = useState(null);
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupOpen, setLookupOpen] = useState(false);
  const [recentIds, setRecentIds] = useState([]);
  const [attendanceMonth, setAttendanceMonth] = useState('Nov 2026');
  const [parentSearch, setParentSearch] = useState('');
  const [parentClassFilter, setParentClassFilter] = useState('All Classes');
  const [parentRelFilter, setParentRelFilter] = useState('All Relationships');
  const [modalStudent, setModalStudent] = useState(null);

  useEffect(() => {
    let active = true;
    setLoadingStudents(true);
    staffApi('/teacher/students')
      .then((res) => {
        if (!active) return;
        const list = res.data || [];
        setStudents(list);
        setSelectedStudent((prev) => prev || list[0] || null);
        setRecentIds((prev) => (prev.length ? prev : list[0]?.id ? [list[0].id] : []));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingStudents(false);
      });
    staffApi('/teacher/enrollments/pending')
      .then((res) => {
        if (!active) return;
        setPendingEnrollments(res.data || []);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const handleTeacherApproveEnrollment = async (enrollmentId) => {
    setEnrollmentActionId(enrollmentId);
    try {
      await staffApi(`/teacher/enrollments/${enrollmentId}/approve`, { method: 'PUT' });
      setPendingEnrollments((prev) => prev.filter((e) => e._id !== enrollmentId));
      const refreshed = await staffApi('/teacher/students').catch(() => null);
      if (refreshed?.data) setStudents(refreshed.data);
    } catch (err) {
      console.error('Failed to approve enrollment:', err);
    } finally {
      setEnrollmentActionId(null);
    }
  };

  const handleTeacherRejectEnrollment = async (enrollmentId) => {
    setEnrollmentActionId(enrollmentId);
    try {
      await staffApi(`/teacher/enrollments/${enrollmentId}/reject`, {
        method: 'PUT',
        body: JSON.stringify({ reason: 'Not verified for physical class' })
      });
      setPendingEnrollments((prev) => prev.filter((e) => e._id !== enrollmentId));
    } catch (err) {
      console.error('Failed to reject enrollment:', err);
    } finally {
      setEnrollmentActionId(null);
    }
  };

  const classOptions = ['All Classes', ...Array.from(new Set(students.map((s) => s.className).filter(Boolean)))];

  const selectStudentProfile = (stu) => {
    setSelectedStudent(stu);
    setLookupQuery('');
    setLookupOpen(false);
    setRecentIds((prev) => [stu.id, ...prev.filter((id) => id !== stu.id)].slice(0, 4));
  };

  const lookupMatches = students.filter((s) => {
    if (classFilter !== 'All Classes' && s.className !== classFilter) return false;
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.id || '').toLowerCase().includes(q) ||
      (s.phone || '').toLowerCase().includes(q) ||
      (s.className || '').toLowerCase().includes(q)
    );
  }).slice(0, 15);

  const recentStudents = recentIds
    .map((id) => students.find((s) => s.id === id))
    .filter(Boolean);

  const renderStudentLookupBar = () => (
    <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[16.25rem]">
          <select
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value);
              setLookupOpen(true);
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
              value={lookupQuery}
              onFocus={() => setLookupOpen(true)}
              onChange={(e) => {
                setLookupQuery(e.target.value);
                setLookupOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && lookupMatches.length > 0) {
                  e.preventDefault();
                  selectStudentProfile(lookupMatches[0]);
                } else if (e.key === 'Escape') {
                  setLookupOpen(false);
                }
              }}
              placeholder="Search by Student ID, Name, or Phone (Press Enter)..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-8 py-2 text-xs text-slate-800 focus:outline-none focus:border-violet-500"
            />
            {lookupQuery && (
              <button
                type="button"
                onClick={() => setLookupQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {lookupOpen && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-64 overflow-y-auto divide-y divide-slate-100">
                {lookupMatches.length === 0 ? (
                  <div className="p-3 text-xs text-slate-400 text-center">No matching students found.</div>
                ) : (
                  lookupMatches.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectStudentProfile(s)}
                      className={`w-full text-left px-3 py-2 text-xs hover:bg-violet-50 flex items-center justify-between gap-2 ${
                        selectedStudent.id === s.id ? 'bg-violet-50/70' : ''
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
      </div>

      {recentStudents.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[0.75rem] pt-1 border-t border-slate-100">
          <span className="text-slate-400 font-semibold">Recent:</span>
          {recentStudents.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => selectStudentProfile(s)}
              className={`px-2 py-0.5 rounded-full font-medium border transition-colors ${
                selectedStudent.id === s.id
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
  );

  if (subtab === 'profiles') {
    if (!selectedStudent) {
      return (
        <div className="space-y-4">
          {renderStudentLookupBar()}
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
            <Users className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="font-bold text-slate-700 text-sm">No Student Selected</p>
            <p className="text-xs text-slate-400 mt-1">Select a student from the lookup bar above or enroll students to view their profile</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {renderStudentLookupBar()}

        {(() => {
          const totalFee = selectedStudent.totalFee || 0;
          const paidFee = selectedStudent.paidFee || 0;
          const balanceFee = Math.max(0, totalFee - paidFee);
          const isFeePaid = balanceFee === 0;
          const isLowAtt = (selectedStudent.attendance || 0) < 80;
          const recentMarks = selectedStudent.recentMarks || [];
          const recentAtt = selectedStudent.recentAttendance || [];

          return (
            <div className="space-y-4">
              {/* Header Banner + KPI Strip */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 flex flex-wrap items-start justify-between gap-4 border-b border-slate-100">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-violet-600 text-white flex items-center justify-center text-base font-bold shrink-0">
                      {selectedStudent.name
                        .split(' ')
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join('')}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{selectedStudent.name}</h3>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[0.75rem] font-semibold">
                          {selectedStudent.id}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 text-[0.75rem] font-semibold">
                          Class {selectedStudent.className}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                            selectedStudent.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {selectedStudent.status}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                            selectedStudent.studentMode === 'physical'
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-sky-50 text-sky-700 border border-sky-200'
                          }`}
                        >
                          {selectedStudent.studentMode === 'physical' ? 'Physical' : 'Online'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 mt-1.5 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {selectedStudent.phone}
                        </span>
                        {selectedStudent.email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            {selectedStudent.email}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <div className="text-slate-400">Joined Date</div>
                    <div className="font-semibold text-slate-800">{selectedStudent.joinDate || '—'}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-slate-50/50">
                  <div className="p-3.5">
                    <div className="text-[0.75rem] font-semibold uppercase tracking-wide text-slate-400">Fee Balance</div>
                    {selectedStudent.studentMode === 'physical' ? (
                      <>
                        <div className="text-sm font-bold mt-1 text-indigo-700">Offline (Physical Student)</div>
                        <div className="text-[0.75rem] text-slate-500">Financials are NOT managed in this system</div>
                      </>
                    ) : (
                      <>
                        <div className={`text-lg font-bold mt-0.5 ${isFeePaid ? 'text-emerald-600' : 'text-rose-600'}`}>
                          Rs. {balanceFee.toLocaleString()}
                        </div>
                        <div className="text-[0.75rem] text-slate-500">
                          {isFeePaid ? 'Fully Paid' : `Overdue ${selectedStudent.overdueDays} days`}
                        </div>
                      </>
                    )}
                  </div>
                  <div className="p-3.5">
                    <div className="text-[0.75rem] font-semibold uppercase tracking-wide text-slate-400">Grade / Class</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {selectedStudent.grade || '—'}
                    </div>
                    <div className="text-[0.75rem] text-slate-500">{selectedStudent.className || '—'}</div>
                  </div>
                </div>
              </div>

              {/* 2-Column Bento Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left Column: Personal & Enrollment + Parent Details */}
                <div className="space-y-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 border-b border-slate-100 pb-2">
                      <User className="w-4 h-4 text-violet-700" />
                      <span>Student &amp; Enrollment Details</span>
                    </div>
                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                      <div>
                        <div className="text-slate-400">Student ID</div>
                        <div className="font-semibold text-slate-900 font-mono">{selectedStudent.id}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Date of Birth</div>
                        <div className="font-semibold text-slate-900">{selectedStudent.dob || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Join Date</div>
                        <div className="font-semibold text-slate-900">{selectedStudent.joinDate || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Class / Grade</div>
                        <div className="font-semibold text-slate-900">
                          {selectedStudent.className}{selectedStudent.grade ? ` (${selectedStudent.grade})` : ''}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 border-b border-slate-100 pb-2">
                      <Users className="w-4 h-4 text-violet-700" />
                      <span>Parent / Guardian Details</span>
                    </div>
                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                      <div>
                        <div className="text-slate-400">Guardian Name</div>
                        <div className="font-semibold text-slate-900">{selectedStudent.parentName || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Relationship</div>
                        <div className="font-semibold text-slate-900">{selectedStudent.relationship || selectedStudent.parentRelationship || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Contact Number</div>
                        <div className="font-semibold text-slate-900">{selectedStudent.parentPhone || selectedStudent.phone || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Preferred Contact</div>
                        <div className="font-semibold text-violet-700">{selectedStudent.preferredContact || '—'}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Payments & Fees */}
                <div className="space-y-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                        <CreditCard className="w-4 h-4 text-violet-700" />
                        <span>Payments &amp; Fees</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                          isFeePaid ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {isFeePaid ? 'Paid' : `Overdue ${selectedStudent.overdueDays}d`}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                      <div>
                        <div className="text-slate-400">Total Fee</div>
                        <div className="font-semibold text-slate-900">Rs. {totalFee.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Paid Amount</div>
                        <div className="font-semibold text-emerald-700">Rs. {paidFee.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Balance Due</div>
                        <div className={`font-bold ${isFeePaid ? 'text-slate-700' : 'text-rose-600'}`}>
                          Rs. {balanceFee.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Last Paid Date</div>
                        <div className="font-semibold text-slate-900">{selectedStudent.lastPaidDate || '—'}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  if (subtab === 'attendance-history') {
    if (!selectedStudent) {
      return (
        <div className="space-y-4">
          {renderStudentLookupBar()}
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
            <Calendar className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="font-bold text-slate-700 text-sm">No Attendance History</p>
            <p className="text-xs text-slate-400 mt-1">Select a student from the lookup bar to view attendance records</p>
          </div>
        </div>
      );
    }

    const allRecords = selectedStudent.recentAttendance || [];
    const monthOptions = ['All Months', ...Array.from(new Set(allRecords.map((r) => r.month).filter(Boolean)))];
    const filteredRecords =
      attendanceMonth === 'All Months'
        ? allRecords
        : allRecords.filter((r) => r.month === attendanceMonth);
    const presentCount = filteredRecords.filter((r) => r.present).length;
    const absentCount = filteredRecords.length - presentCount;

    return (
      <div className="space-y-4">
        {renderStudentLookupBar()}

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-violet-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Student Attendance · {selectedStudent.name}
              </h3>
              <span className="text-[0.75rem] font-mono font-semibold text-slate-500">
                ({selectedStudent.id} · {selectedStudent.className})
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-semibold">Month:</span>
              <select
                value={attendanceMonth}
                onChange={(e) => setAttendanceMonth(e.target.value)}
                aria-label="Filter by Month"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {monthOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
              <tr>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Class</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-5 text-center text-slate-400">
                    No attendance records for {attendanceMonth}.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-semibold text-slate-900">{r.date}</td>
                    <td className="p-3.5 text-slate-600">{selectedStudent.className}</td>
                    <td className="p-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold ${
                          r.present
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            r.present ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        />
                        {r.present ? 'Present' : 'Absent'}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-500">{r.note || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <div>
              Overall: <strong className="text-slate-900">{selectedStudent.attendance}% attendance</strong> ·{' '}
              <span className="text-emerald-700 font-semibold">{presentCount} present</span>,{' '}
              <span className="text-rose-700 font-semibold">{absentCount} absent</span> of last{' '}
              <strong className="text-slate-900">{filteredRecords.length}</strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'parents') {
    const relationshipOptions = [
      'All Relationships',
      ...Array.from(new Set(students.map((s) => s.relationship || s.parentRelationship).filter(Boolean))),
    ];
    const filteredParents = students.filter((s) => {
      if (parentClassFilter !== 'All Classes' && s.className !== parentClassFilter) return false;
      const rel = s.relationship || s.parentRelationship;
      if (parentRelFilter !== 'All Relationships' && rel !== parentRelFilter) return false;
      const q = parentSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        (s.name || '').toLowerCase().includes(q) ||
        (s.id || '').toLowerCase().includes(q) ||
        (s.parentName || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-4">
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-800 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Authorized parent contacts only. Editing restricted — contact institute admin for updates.</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[16.25rem]">
            <select
              value={parentClassFilter}
              onChange={(e) => setParentClassFilter(e.target.value)}
              aria-label="Filter by Class"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700"
            >
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>

            <select
              value={parentRelFilter}
              onChange={(e) => setParentRelFilter(e.target.value)}
              aria-label="Filter by Relationship"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700"
            >
              {relationshipOptions.map((rel) => (
                <option key={rel} value={rel}>{rel}</option>
              ))}
            </select>

            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={parentSearch}
                onChange={(e) => setParentSearch(e.target.value)}
                placeholder="Search by Student, Guardian, or Phone..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-8 py-2 text-xs text-slate-800 focus:outline-none focus:border-violet-500"
              />
              {parentSearch && (
                <button
                  type="button"
                  onClick={() => setParentSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <span className="text-[0.75rem] font-semibold text-slate-500">
            Showing {filteredParents.length} of {students.length}
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Guardian Name</th>
                <th className="p-3.5">Relationship</th>
                <th className="p-3.5">Phone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredParents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-5 text-center text-slate-400">
                    No matching parent contacts found.
                  </td>
                </tr>
              ) : (
                filteredParents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-900">{s.name}</div>
                      <div className="text-[0.75rem] font-mono text-slate-400">
                        {s.id} · {s.className}
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-700">{s.parentName}</td>
                    <td className="p-3.5 text-slate-600">{s.relationship}</td>
                    <td className="p-3.5 text-slate-700 font-medium">{s.phone}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // My Students
  const gradeOptions = ['All Grades', ...Array.from(new Set(students.map((s) => s.grade).filter(Boolean)))];
  const filtered = students.filter((s) => {
    if (classFilter !== 'All Classes' && s.className !== classFilter) return false;
    if (gradeFilter !== 'All Grades' && s.grade !== gradeFilter) return false;
    if (statusFilter !== 'All Status' && s.status !== statusFilter) return false;
    if (modeFilter !== 'All Modes' && (s.studentMode || 'online') !== modeFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.className || '').toLowerCase().includes(q) ||
      (s.id || '').toLowerCase().includes(q) ||
      (s.grade || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-xs">
          <div className="text-slate-500">Total My Students</div>
          <div className="text-xl font-black text-slate-900">{loadingStudents ? '—' : students.length}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-xs">
          <div className="text-slate-500">Active</div>
          <div className="text-xl font-black text-emerald-600">
            {loadingStudents ? '—' : students.filter((s) => s.status === 'Active').length}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-xs">
          <div className="text-slate-500">Low Attendance</div>
          <div className="text-xl font-black text-rose-600">
            {loadingStudents ? '—' : students.filter((s) => typeof s.attendance === 'number' && s.attendance < 80).length}
          </div>
        </div>
      </div>
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[13.75rem] max-w-xs">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, ID, or class..." className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:border-violet-500" />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          aria-label="Filter by Class"
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
        >
          {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          aria-label="Filter by Grade"
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
        >
          {gradeOptions.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by Status"
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="All Status">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          aria-label="Filter by Study Mode"
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="All Modes">All Modes</option>
          <option value="online">Online</option>
          <option value="physical">Physical</option>
        </select>
        {(search || classFilter !== 'All Classes' || gradeFilter !== 'All Grades' || statusFilter !== 'All Status' || modeFilter !== 'All Modes') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setClassFilter('All Classes');
              setGradeFilter('All Grades');
              setStatusFilter('All Status');
              setModeFilter('All Modes');
            }}
            className="text-xs font-semibold text-violet-600 hover:underline px-2"
          >
            Reset
          </button>
        )}
      </div>
      {pendingEnrollments.length > 0 && (
        <div className="bg-white rounded-xl border border-amber-200 shadow-sm overflow-hidden">
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between">
            <div className="text-xs font-bold text-amber-900">
              Pending Course Access Requests ({pendingEnrollments.length}) — Verify Physical/Offline Enrollments
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingEnrollments.map((reqItem) => (
              <div key={reqItem._id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{reqItem.student.name}</span>
                    <span className="font-mono text-[0.75rem] text-slate-500">{reqItem.student.studentId}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${
                      reqItem.student.studentMode === 'physical'
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : 'bg-sky-50 text-sky-700 border border-sky-200'
                    }`}>
                      {reqItem.student.studentMode === 'physical' ? 'Physical (Offline Fees)' : 'Online'}
                    </span>
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    Course: <span className="font-semibold text-slate-700">{reqItem.course.title}</span>
                    {reqItem.student.phone ? ` · ${reqItem.student.phone}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={enrollmentActionId === reqItem._id}
                    onClick={() => handleTeacherApproveEnrollment(reqItem._id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
                  >
                    Approve Access
                  </button>
                  <button
                    type="button"
                    disabled={enrollmentActionId === reqItem._id}
                    onClick={() => handleTeacherRejectEnrollment(reqItem._id)}
                    className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr>
              <th className="p-3.5">Student</th>
              <th className="p-3.5">ID</th>
              <th className="p-3.5">Class</th>
              <th className="p-3.5">Mode</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="font-semibold text-slate-600">No students found</p>
                  <p className="text-xs text-slate-400">Students enrolled in your classes will appear here</p>
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="p-3.5 font-semibold text-slate-900">{s.name}</td>
                  <td className="p-3.5 text-slate-500">{s.id}</td>
                  <td className="p-3.5">{s.className}</td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${
                      s.studentMode === 'physical'
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : 'bg-sky-50 text-sky-700 border border-sky-200'
                    }`}>
                      {s.studentMode === 'physical' ? 'Physical (No System Fees)' : 'Online'}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${s.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {s.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setModalStudent(s)}
                      className="inline-flex items-center gap-1 text-violet-600 hover:underline font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalStudent && (() => {
        const stu = modalStudent;
        const totalFee = Number(stu.totalFee ?? 0);
        const paidFee = Number(stu.paidFee ?? 0);
        const balanceFee = Number(stu.balanceFee ?? 0);
        const isFeePaid = balanceFee <= 0;
        const initials = (stu.name || 'S')
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
          .toUpperCase();

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
            onClick={() => setModalStudent(null)}
          >
            <div
              className="bg-slate-50 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-white p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold text-base shrink-0">
                    {initials}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{stu.name}</h3>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[0.75rem] font-mono font-semibold">
                        {stu.id}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-violet-50 text-violet-700 text-[0.75rem] font-semibold">
                        {stu.className}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                          stu.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {stu.status}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                          stu.studentMode === 'physical'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-sky-50 text-sky-700 border border-sky-200'
                        }`}
                      >
                        {stu.studentMode === 'physical' ? 'Physical' : 'Online'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                      {stu.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {stu.phone}
                        </span>
                      )}
                      {stu.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {stu.email}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalStudent(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {/* Summary Strip */}
                <div className="bg-white rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                  <div className="p-3.5">
                    <div className="text-[0.75rem] font-semibold uppercase tracking-wide text-slate-400">Fee Balance</div>
                    {stu.studentMode === 'physical' ? (
                      <>
                        <div className="text-sm font-bold mt-1 text-indigo-700">Offline (Physical Student)</div>
                        <div className="text-[0.75rem] text-slate-500">Financials are NOT managed in this system</div>
                      </>
                    ) : (
                      <>
                        <div className={`text-lg font-bold mt-0.5 ${isFeePaid ? 'text-emerald-600' : 'text-rose-600'}`}>
                          Rs. {balanceFee.toLocaleString()}
                        </div>
                        <div className="text-[0.75rem] text-slate-500">
                          {isFeePaid ? 'Fully Paid' : `Overdue ${stu.overdueDays || 0} days`}
                        </div>
                      </>
                    )}
                  </div>
                  <div className="p-3.5">
                    <div className="text-[0.75rem] font-semibold uppercase tracking-wide text-slate-400">Grade / Class</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">{stu.grade || '—'}</div>
                    <div className="text-[0.75rem] text-slate-500">{stu.className || '—'}</div>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 border-b border-slate-100 pb-2">
                      <User className="w-4 h-4 text-violet-700" />
                      <span>Student &amp; Enrollment</span>
                    </div>
                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                      <div>
                        <div className="text-slate-400">Student ID</div>
                        <div className="font-semibold text-slate-900 font-mono">{stu.id}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Date of Birth</div>
                        <div className="font-semibold text-slate-900">{stu.dob || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Join Date</div>
                        <div className="font-semibold text-slate-900">{stu.joinDate || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Class / Grade</div>
                        <div className="font-semibold text-slate-900">
                          {stu.className}{stu.grade ? ` (${stu.grade})` : ''}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                        <CreditCard className="w-4 h-4 text-violet-700" />
                        <span>Payments &amp; Fees</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                          stu.studentMode === 'physical'
                            ? 'bg-indigo-50 text-indigo-700'
                            : isFeePaid ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {stu.studentMode === 'physical' ? 'Offline (Physical)' : isFeePaid ? 'Paid' : 'Pending'}
                      </span>
                    </div>
                    {stu.studentMode === 'physical' ? (
                      <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-900">
                        Physical student — admission and class fees are paid offline at the institute and are <strong>NOT</strong> managed in this system.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                        <div>
                          <div className="text-slate-400">Total Fee</div>
                          <div className="font-semibold text-slate-900">Rs. {totalFee.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-slate-400">Paid Amount</div>
                          <div className="font-semibold text-emerald-700">Rs. {paidFee.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-slate-400">Balance Due</div>
                          <div className={`font-bold ${isFeePaid ? 'text-slate-700' : 'text-rose-600'}`}>
                            Rs. {balanceFee.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Last Paid Date</div>
                          <div className="font-semibold text-slate-900">{stu.lastPaidDate || '—'}</div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 md:col-span-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 border-b border-slate-100 pb-2">
                      <Users className="w-4 h-4 text-violet-700" />
                      <span>Parent / Guardian Details</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-2.5 gap-x-4 text-xs">
                      <div>
                        <div className="text-slate-400">Guardian Name</div>
                        <div className="font-semibold text-slate-900">{stu.parentName || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Relationship</div>
                        <div className="font-semibold text-slate-900">{stu.relationship || stu.parentRelationship || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Contact Number</div>
                        <div className="font-semibold text-slate-900">{stu.parentPhone || stu.phone || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Preferred Contact</div>
                        <div className="font-semibold text-violet-700">{stu.preferredContact || '—'}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
