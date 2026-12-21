import React, { useState } from 'react';
import {
  UserPlus,
  RefreshCw,
  Copy,
  MessageCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';

const GRADE_OPTIONS = Array.from({ length: 13 }, (_, i) => `Grade ${i + 1}`);
const STREAM_OPTIONS = ['Science', 'Mathematics', 'Commerce', 'Arts', 'Technology', 'Common / O/L', 'Other'];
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
      if (Array.isArray(parsed) && parsed.length > 0) return parsed.map((s) => s.name);
    }
  } catch {
    // ignore
  }
  return DEFAULT_SUBJECTS;
};

const generateRandomPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const specials = '@#$!';
  let pwd = 'Edv';
  for (let i = 0; i < 5; i += 1) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  pwd += specials.charAt(Math.floor(Math.random() * specials.length));
  return pwd;
};

const formatWhatsAppUrl = (phone, message = '') => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const intl = digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
  const base = `https://wa.me/${intl}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
};

const createInitialForm = () => ({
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
  password: generateRandomPassword(),
  cardType: 'Full Card',
});

export default function StudentRegistrationView() {
  const instituteSubjects = getInstituteSubjects();
  const [form, setForm] = useState(createInitialForm);
  const [showPassword, setShowPassword] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [registeredResult, setRegisteredResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const toggleSubject = (sub) => {
    setForm((prev) => {
      const exists = prev.selectedSubjects.includes(sub);
      return {
        ...prev,
        selectedSubjects: exists
          ? prev.selectedSubjects.filter((x) => x !== sub)
          : [...prev.selectedSubjects, sub],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!form.firstName.trim() || !form.birthday || !form.password.trim()) {
      setErrorMsg('First name, birthday, and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/manage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          registrationStatus: 'Active',
        }),
        noRedirect: true,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Failed to register student.');
        return;
      }

      setRegisteredResult({
        student: data.data,
        password: form.password,
        whatsapp: form.whatsappNumber || form.contactNumber,
      });
      setCopied(false);
    } catch {
      setErrorMsg('Network error while registering student.');
    } finally {
      setSubmitting(false);
    }
  };

  const buildWhatsAppMessage = () => {
    if (!registeredResult) return '';
    const loginUrl = `${window.location.origin}/student/login`;
    return `Welcome to EDVORA LMS, ${registeredResult.student.name}!\nYour student account is ready.\n\nStudent ID: ${registeredResult.student.studentId}\nPassword: ${registeredResult.password}\nLogin here: ${loginUrl}`;
  };

  const handleCopy = async () => {
    if (!registeredResult) return;
    const text = `Student ID: ${registeredResult.student.studentId}\nPassword: ${registeredResult.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleReset = () => {
    setRegisteredResult(null);
    setForm(createInitialForm());
    setErrorMsg('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          Admissions &amp; Enrollment › Student Registration
        </h1>
        <p className="text-xs text-slate-500">
          Register a student directly using the official sign-up fields, generate login credentials, and send via WhatsApp.
        </p>
      </div>

      {/* Post-Registration Credentials Card */}
      {registeredResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 space-y-4 text-xs shadow-sm">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Student Registered Successfully!</span>
          </div>
          <div className="bg-white border border-emerald-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <div className="text-slate-500">Student Name</div>
              <div className="font-bold text-slate-900">{registeredResult.student.name}</div>
            </div>
            <div>
              <div className="text-slate-500">Student ID</div>
              <div className="font-mono font-bold text-indigo-700 text-sm">
                {registeredResult.student.studentId}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Password</div>
              <div className="font-mono font-bold text-slate-900 text-sm">
                {registeredResult.password}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg font-semibold inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5 text-indigo-600" />
              {copied ? 'Copied ID & Password!' : 'Copy ID & Password'}
            </button>

            {formatWhatsAppUrl(registeredResult.whatsapp, buildWhatsAppMessage()) && (
              <a
                href={formatWhatsAppUrl(registeredResult.whatsapp, buildWhatsAppMessage())}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Send via WhatsApp
              </a>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold ml-auto"
            >
              + Register Another Student
            </button>
          </div>
        </div>
      )}

      {/* Registration Form */}
      {!registeredResult && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5 text-xs"
        >
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
            </div>
          )}

          {/* 1. Personal & Contact */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              1. Personal &amp; Contact Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">First Name *</label>
                <input type="text" required value={form.firstName} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Last Name</label>
                <input type="text" value={form.lastName} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Birthday *</label>
                <input type="date" required value={form.birthday} onChange={(e) => setForm((p) => ({ ...p, birthday: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Contact Number</label>
                <input type="text" value={form.contactNumber} onChange={(e) => setForm((p) => ({ ...p, contactNumber: e.target.value }))} placeholder="07X XXX XXXX" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">WhatsApp Number *</label>
                <input type="text" required value={form.whatsappNumber} onChange={(e) => setForm((p) => ({ ...p, whatsappNumber: e.target.value }))} placeholder="07X XXX XXXX" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                <select value={form.gender} onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">School</label>
                <input type="text" value={form.school} onChange={(e) => setForm((p) => ({ ...p, school: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
            </div>
          </div>

          {/* 2. Academic & Subjects */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              2. Academic Details &amp; Subjects
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Grade</label>
                <select value={form.grade} onChange={(e) => setForm((p) => ({ ...p, grade: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {GRADE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Stream</label>
                <select value={form.stream} onChange={(e) => setForm((p) => ({ ...p, stream: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {STREAM_OPTIONS.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Medium</label>
                <select value={form.medium} onChange={(e) => setForm((p) => ({ ...p, medium: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {MEDIUM_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {instituteSubjects.map((sub) => (
                <label key={sub} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
                  <input type="checkbox" checked={form.selectedSubjects.includes(sub)} onChange={() => toggleSubject(sub)} />
                  <span>{sub}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 3. Guardian & Address */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              3. Guardian &amp; Address
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Guardian Name</label>
                <input type="text" value={form.guardianName} onChange={(e) => setForm((p) => ({ ...p, guardianName: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Guardian Contact</label>
                <input type="text" value={form.guardianContact} onChange={(e) => setForm((p) => ({ ...p, guardianContact: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">District</label>
                <select value={form.district} onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {DISTRICT_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input type="text" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">City</label>
                <input type="text" value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" />
              </div>
            </div>
          </div>

          {/* 4. Login Password Generator */}
          <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2">
            <div className="font-bold text-indigo-900">4. Student Portal Login Password (Auto-Generated)</div>
            <div className="flex flex-wrap items-center gap-2 max-w-md">
              <div className="relative flex-1">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  className="w-full bg-white border border-indigo-200 rounded-lg px-3 py-2 font-mono font-bold text-slate-900 pr-8"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, password: generateRandomPassword() }))}
                className="px-3 py-2 bg-white border border-indigo-200 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Regenerate
              </button>
            </div>
            <p className="text-[0.75rem] text-indigo-700">
              Student ID is auto-generated on submit, and you can copy or send credentials via WhatsApp immediately after registration.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={handleReset} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">
              Reset
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg font-semibold inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" /> {submitting ? 'Registering...' : 'Register Student'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
