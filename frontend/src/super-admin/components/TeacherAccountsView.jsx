import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Edit, KeyRound, X, CheckCircle2, Copy, MessageSquare, Wand2, Power, BookOpen, Users, Landmark } from 'lucide-react';
import { staffApi } from '../../utils/videoApi';
import API_CONFIG from '../../config/api';
import TeacherBankAccountsModal from './TeacherBankAccountsModal';
import TeacherBankPasteAllModal from './TeacherBankPasteAllModal';

const GRADE_OPTIONS = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'O/L', 'A/L'];
const DEFAULT_AL_STREAMS = ['Physical Science', 'Biological Science', 'Commerce', 'Arts', 'Technology', 'Common'];

const canonicalStream = (s) => {
  const v = String(s || '').trim().toLowerCase();
  if (v === 'mathematics' || v === 'maths' || v === 'combined maths') return 'physical science';
  if (v === 'science' || v === 'bio' || v === 'biology') return 'biological science';
  return v;
};

const getSubjectStreams = (s) => {
  if (Array.isArray(s?.streams) && s.streams.length > 0) return s.streams.filter(Boolean);
  if (s?.stream) return String(s.stream).split(',').map((x) => x.trim()).filter(Boolean);
  return [];
};

const EMPTY_FORM = {
  name: '',
  nameSinhala: '',
  email: '',
  phone: '',
  teachingAssignments: [], // [{ grade, streams: [], subjects: [] }]
  qualifications: '',
  bio: '',
  password: '',
  status: 'active',
  isPublicProfile: true,
};

const randomPassword = () => `Edv${Math.floor(10000 + Math.random() * 90000)}`;

const formatDate = (d) => (d ? new Date(d).toLocaleString() : 'Never');

function CredentialsModal({ result, smsConfigured, onClose, onSent }) {
  const [step, setStep] = useState('show'); // show | confirm | sending | sent | error
  const [message, setMessage] = useState('');
  const { teacher, credentials, title } = result;

  const copy = () => {
    const text = `Edvora teacher login\nEmail: ${credentials.login}\nPassword: ${credentials.password}\n${credentials.loginUrl}`;
    navigator.clipboard?.writeText(text);
    setMessage('Copied');
    setTimeout(() => setMessage(''), 1500);
  };

  const send = async () => {
    setStep('sending');
    try {
      await staffApi(`/super-admin/teacher-accounts/${teacher.id}/send-credentials`, { method: 'POST', body: { password: credentials.password } });
      setStep('sent');
      onSent?.();
    } catch (e) {
      setMessage(e.message);
      setStep('error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4 text-sm">
        {step === 'show' && (
          <>
            <div className="flex items-center gap-2 text-emerald-700 font-bold"><CheckCircle2 className="w-5 h-5" /> {title}</div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1 font-mono text-xs">
              <div>Name: {teacher.name}</div>
              <div>Teacher ID: {teacher.teacherCode}</div>
              <div>Login email: {credentials.login}</div>
              <div>Password: <b>{credentials.password}</b></div>
              <div>Login page: {credentials.loginUrl}</div>
              <div>Phone: {teacher.phone || 'not given'}</div>
            </div>
            <p className="text-slate-500 text-xs">The teacher logs in on the staff login with this email and password, then can change the password under My Account.</p>
            <div className="flex flex-wrap gap-2 justify-end">
              <button type="button" onClick={copy} className="px-3 py-2 border border-slate-200 rounded-lg inline-flex items-center gap-1.5"><Copy className="w-4 h-4" /> {message || 'Copy'}</button>
              <button type="button" onClick={onClose} className="px-3 py-2 border border-slate-200 rounded-lg">Close</button>
              <button
                type="button"
                disabled={!teacher.phone || !smsConfigured || teacher.status !== 'active'}
                onClick={() => setStep('confirm')}
                className="px-3 py-2 bg-blue-600 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <MessageSquare className="w-4 h-4" /> Send SMS...
              </button>
            </div>
            {!smsConfigured && <p className="text-amber-700 text-xs">SMS gateway is not configured.</p>}
          </>
        )}

        {step === 'confirm' && (
          <>
            <div className="font-bold text-slate-900">SMS යැවීම තහවුරු කරන්න</div>
            <p className="text-slate-700 leading-relaxed">
              ගුරුවරයාගේ දුරකථන අංකයට (<b>{teacher.phone}</b>) Login විස්තර යවන්නද?
            </p>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setStep('show')} className="px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
              <button type="button" onClick={send} className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold">OK, යවන්න</button>
            </div>
          </>
        )}

        {step === 'sending' && <p className="text-slate-600">Sending SMS...</p>}
        {step === 'sent' && (
          <>
            <div className="flex items-center gap-2 text-emerald-700 font-bold"><CheckCircle2 className="w-5 h-5" /> SMS sent to {teacher.phone}</div>
            <div className="flex justify-end"><button type="button" onClick={onClose} className="px-4 py-2 bg-slate-900 text-white rounded-lg">Done</button></div>
          </>
        )}
        {step === 'error' && (
          <>
            <div className="text-rose-700 font-semibold">SMS could not be sent: {message}</div>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setStep('show')} className="px-3 py-2 border border-slate-200 rounded-lg">Back</button>
              <button type="button" onClick={send} className="px-3 py-2 bg-blue-600 text-white rounded-lg">Try again</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function TeacherForm({ initial, editing, subjectCatalog, streamOptions, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [customSubjectInputs, setCustomSubjectInputs] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const allStreams = useMemo(() => {
    const s = new Set(streamOptions?.length ? streamOptions : DEFAULT_AL_STREAMS);
    subjectCatalog.forEach((sub) => {
      if (sub.grade === 'A/L') getSubjectStreams(sub).forEach((st) => s.add(st));
    });
    (form.teachingAssignments || []).forEach((a) => {
      (a.streams || []).forEach((st) => s.add(st));
    });
    return Array.from(s);
  }, [subjectCatalog, streamOptions, form.teachingAssignments]);

  const toggleGrade = (grade) => {
    setForm((f) => {
      const exists = f.teachingAssignments.some((a) => a.grade === grade);
      if (exists) {
        return { ...f, teachingAssignments: f.teachingAssignments.filter((a) => a.grade !== grade) };
      }
      return {
        ...f,
        teachingAssignments: [
          ...f.teachingAssignments,
          { grade, streams: [], subjects: [] },
        ].sort((a, b) => GRADE_OPTIONS.indexOf(a.grade) - GRADE_OPTIONS.indexOf(b.grade)),
      };
    });
  };

  const toggleStreamForGrade = (grade, stream) => {
    setForm((f) => ({
      ...f,
      teachingAssignments: f.teachingAssignments.map((a) => {
        if (a.grade !== grade) return a;
        const has = (a.streams || []).includes(stream);
        return {
          ...a,
          streams: has ? a.streams.filter((x) => x !== stream) : [...(a.streams || []), stream],
        };
      }),
    }));
  };

  const toggleSubjectForGrade = (grade, subjectName) => {
    setForm((f) => ({
      ...f,
      teachingAssignments: f.teachingAssignments.map((a) => {
        if (a.grade !== grade) return a;
        const has = (a.subjects || []).includes(subjectName);
        return {
          ...a,
          subjects: has ? a.subjects.filter((x) => x !== subjectName) : [...(a.subjects || []), subjectName],
        };
      }),
    }));
  };

  const addCustomSubjectForGrade = (grade) => {
    const val = String(customSubjectInputs[grade] || '').trim();
    if (!val) return;
    setForm((f) => ({
      ...f,
      teachingAssignments: f.teachingAssignments.map((a) => {
        if (a.grade !== grade) return a;
        if ((a.subjects || []).includes(val)) return a;
        return { ...a, subjects: [...(a.subjects || []), val] };
      }),
    }));
    setCustomSubjectInputs((p) => ({ ...p, [grade]: '' }));
  };

  const getSuggestedSubjects = (assignment) => {
    const names = new Set();
    const selectedCanon = (assignment.streams || []).map(canonicalStream);
    subjectCatalog.forEach((sub) => {
      if (String(sub.grade || '').trim().toLowerCase() !== assignment.grade.trim().toLowerCase()) return;
      if (assignment.grade === 'A/L' && selectedCanon.length > 0) {
        const subStreams = getSubjectStreams(sub).map(canonicalStream);
        // Show subject if it has no stream set, belongs to Common, or matches ANY selected stream
        if (subStreams.length > 0 && !subStreams.includes('common')) {
          const matches = selectedCanon.some((st) => subStreams.includes(st));
          if (!matches) return;
        }
      }
      if (sub.name) names.add(sub.name.trim());
    });
    (assignment.subjects || []).forEach((s) => names.add(s));
    return Array.from(names);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Name is required.');
    if (!form.email.trim()) return setError('Email is required. It is the teacher login.');
    if (!editing && form.password && form.password.length < 6) return setError('Password must be at least 6 characters.');
    if (form.teachingAssignments.length === 0) {
      return setError('Please select at least one grade this teacher teaches.');
    }
    const alEntry = form.teachingAssignments.find((a) => a.grade === 'A/L');
    if (alEntry && (!alEntry.streams || alEntry.streams.length === 0)) {
      return setError('Please select at least one A/L stream.');
    }
    const missingSubjects = form.teachingAssignments.find((a) => !a.subjects || a.subjects.length === 0);
    if (missingSubjects) {
      return setError(`Please select at least one subject for ${missingSubjects.grade}.`);
    }

    setSaving(true);
    try {
      const flattenedGrades = form.teachingAssignments.map((a) => a.grade);
      const flattenedSubjects = [...new Set(form.teachingAssignments.flatMap((a) => a.subjects || []))];
      const flattenedStreams = [...new Set(form.teachingAssignments.flatMap((a) => a.streams || []))].join(', ');
      const body = {
        name: form.name,
        nameSinhala: form.nameSinhala,
        email: form.email,
        phone: form.phone,
        grades: flattenedGrades,
        subjects: flattenedSubjects,
        subjectStream: flattenedStreams,
        teachingAssignments: form.teachingAssignments,
        qualifications: form.qualifications,
        bio: form.bio,
        status: form.status,
        isPublicProfile: form.isPublicProfile,
      };
      if (editing) {
        const res = await staffApi(`/super-admin/teacher-accounts/${editing}`, { method: 'PUT', body });
        onSaved(res.data, null);
      } else {
        const res = await staffApi('/super-admin/teacher-accounts', { method: 'POST', body: { ...body, password: form.password } });
        onSaved(res.data, res.credentials);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500';
  const label = 'block text-[0.75rem] font-semibold text-slate-600 mb-1';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-5 space-y-4 text-sm max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <h2 className="font-bold text-slate-900">{editing ? 'Edit teacher' : 'Register new teacher'}</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label className={label}>Full name *</label><input className={input} value={form.name} onChange={set('name')} /></div>
          <div><label className={label}>Name in Sinhala</label><input className={input} value={form.nameSinhala} onChange={set('nameSinhala')} /></div>
          <div><label className={label}>Login email *</label><input type="email" className={input} value={form.email} onChange={set('email')} /></div>
          <div><label className={label}>Phone (for SMS)</label><input className={input} value={form.phone} onChange={set('phone')} placeholder="07XXXXXXXX" /></div>
        </div>

        {/* Step 1: Teaching Grades (Multi-select) */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-900 mb-0.5">
              1. Teaching Grade(s) *
            </label>
            <p className="text-[0.75rem] text-slate-500">Select one or more grades this teacher teaches.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {GRADE_OPTIONS.map((g) => {
              const selected = form.teachingAssignments.some((a) => a.grade === g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGrade(g)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                  }`}
                >
                  {selected ? '✓ ' : ''}{g}
                </button>
              );
            })}
          </div>

          {/* Step 2: Per-grade Streams (A/L) & Subjects */}
          {form.teachingAssignments.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="text-xs font-bold text-slate-900">
                2. Select Subjects for Each Grade *
              </div>
              {form.teachingAssignments.map((assignment) => {
                const isAL = assignment.grade === 'A/L';
                const suggested = getSuggestedSubjects(assignment);
                return (
                  <div
                    key={assignment.grade}
                    className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-bold text-xs">
                        {assignment.grade}
                      </span>
                      <span className="text-[0.75rem] text-slate-400">
                        {(assignment.subjects || []).length} subject{(assignment.subjects || []).length === 1 ? '' : 's'} selected
                      </span>
                    </div>

                    {isAL && (
                      <div className="space-y-1.5 p-2.5 bg-blue-50/70 border border-blue-200 rounded-lg">
                        <div className="text-[0.75rem] font-semibold text-blue-900">
                          A/L Stream(s) * <span className="font-normal text-blue-700">(select one or more)</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {allStreams.map((st) => {
                            const has = (assignment.streams || []).includes(st);
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => toggleStreamForGrade('A/L', st)}
                                className={`px-2.5 py-1 rounded-full text-[0.75rem] font-semibold border cursor-pointer ${
                                  has
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-white text-blue-900 border-blue-200 hover:bg-blue-100'
                                }`}
                              >
                                {has ? '✓ ' : ''}{st}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="text-[0.75rem] font-semibold text-slate-700">
                        Subjects taught in {assignment.grade}:
                      </div>
                      {suggested.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {suggested.map((subName) => {
                            const has = (assignment.subjects || []).includes(subName);
                            return (
                              <button
                                key={subName}
                                type="button"
                                onClick={() => toggleSubjectForGrade(assignment.grade, subName)}
                                className={`px-2.5 py-1 rounded-full text-[0.75rem] font-semibold border cursor-pointer ${
                                  has
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                                }`}
                              >
                                {has ? '✓ ' : ''}{subName}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[0.75rem] text-amber-700">
                          {isAL && !(assignment.streams || []).length
                            ? 'Select an A/L stream above to view matching subjects.'
                            : `No subjects configured for ${assignment.grade} yet. You can add one below.`}
                        </p>
                      )}
                      <div className="flex gap-1.5 pt-1">
                        <input
                          type="text"
                          value={customSubjectInputs[assignment.grade] || ''}
                          onChange={(e) => setCustomSubjectInputs((p) => ({ ...p, [assignment.grade]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addCustomSubjectForGrade(assignment.grade);
                            }
                          }}
                          placeholder={`Add custom subject for ${assignment.grade}...`}
                          className="flex-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => addCustomSubjectForGrade(assignment.grade)}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div><label className={label}>Qualifications</label><input className={input} value={form.qualifications} onChange={set('qualifications')} /></div>
        <div><label className={label}>Short bio (shown on the public profile)</label><textarea rows={2} className={input} value={form.bio} onChange={set('bio')} /></div>
        {!editing && (
          <div>
            <label className={label}>Password (leave empty to auto-generate)</label>
            <div className="flex gap-2">
              <input className={`${input} font-mono`} value={form.password} onChange={set('password')} placeholder="Auto" />
              <button type="button" onClick={() => setForm((f) => ({ ...f, password: randomPassword() }))} className="px-3 border border-slate-200 rounded-lg text-xs inline-flex items-center gap-1"><Wand2 className="w-3.5 h-3.5" /> Generate</button>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-2">
            Status
            <select className="border border-slate-200 rounded-lg px-2 py-1" value={form.status} onChange={set('status')}>
              <option value="active">Active (can log in)</option>
              <option value="inactive">Inactive (login blocked)</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={form.isPublicProfile} onChange={set('isPublicProfile')} /> Show on public teachers page
          </label>
        </div>
        {error && <div className="text-rose-700 text-xs font-semibold">{error}</div>}
        <div className="flex justify-end gap-2 pt-1 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-200 rounded-lg text-xs">Cancel</button>
          <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold disabled:opacity-50">
            {saving ? 'Saving...' : editing ? 'Save changes' : 'Create teacher login'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function TeacherAccountsView() {
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({ active: 0, inactive: 0 });
  const [smsConfigured, setSmsConfigured] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formState, setFormState] = useState(null); // { initial, editing }
  const [credentials, setCredentials] = useState(null);
  const [bankTeacher, setBankTeacher] = useState(null);
  const [bankPasteAll, setBankPasteAll] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [subjectCatalog, setSubjectCatalog] = useState([]);
  const [streamOptions, setStreamOptions] = useState(DEFAULT_AL_STREAMS);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${API_CONFIG.API_URL}/subjects`).then((r) => r.json()).catch(() => ({})),
      staffApi('/super-admin/academic/grades').catch(() => ({})),
      staffApi('/super-admin/academic/subjects').catch(() => ({})),
    ]).then(([pubRes, gradesRes, acSubRes]) => {
      if (!active) return;
      const gradeMap = new Map((gradesRes?.data || []).map((g) => [String(g._id), g.name]));
      if (Array.isArray(gradesRes?.streams) && gradesRes.streams.length) {
        setStreamOptions(gradesRes.streams);
      }
      const merged = new Map();
      const addItem = (item) => {
        const grade = String(item.grade || gradeMap.get(String(item.gradeId)) || '').trim();
        const name = String(item.name || '').trim();
        if (!name) return;
        const key = `${grade.toLowerCase()}__${name.toLowerCase()}`;
        const existing = merged.get(key);
        const streams = [...new Set([...(existing?.streams || []), ...getSubjectStreams(item)])];
        merged.set(key, {
          name,
          grade,
          streams,
          stream: streams.join(', '),
        });
      };
      (pubRes?.data || []).forEach(addItem);
      (acSubRes?.data || []).forEach(addItem);
      setSubjectCatalog(Array.from(merged.values()));
    });
    return () => { active = false; };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (status) qs.set('status', status);
      const res = await staffApi(`/super-admin/teacher-accounts?${qs.toString()}`);
      setRows(res.data || []);
      setCounts(res.statusCounts || { active: 0, inactive: 0 });
      setSmsConfigured(Boolean(res.smsConfigured));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const openAdd = () => setFormState({ initial: { ...EMPTY_FORM, teachingAssignments: [] }, editing: null });
  const openEdit = (t) => {
    let assignments = Array.isArray(t.teachingAssignments) && t.teachingAssignments.length > 0
      ? t.teachingAssignments.map((a) => ({
          grade: a.grade,
          streams: Array.isArray(a.streams) ? a.streams : [],
          subjects: Array.isArray(a.subjects) ? a.subjects : [],
        }))
      : [];
    // Backward compatibility: seed from legacy grades/subjects/subjectStream if teachingAssignments is empty
    if (assignments.length === 0 && Array.isArray(t.grades) && t.grades.length > 0) {
      const legacyStreams = String(t.subjectStream || '').split(',').map((x) => x.trim()).filter(Boolean);
      assignments = t.grades.map((g) => ({
        grade: g,
        streams: g === 'A/L' ? legacyStreams : [],
        subjects: Array.isArray(t.subjects) ? t.subjects : [],
      }));
    }
    setFormState({
      editing: t.id,
      initial: {
        ...EMPTY_FORM,
        name: t.name,
        nameSinhala: t.nameSinhala,
        email: t.email,
        phone: t.phone,
        teachingAssignments: assignments,
        qualifications: t.qualifications,
        bio: t.bio,
        status: t.status,
        isPublicProfile: t.isPublicProfile,
      },
    });
  };

  const onSaved = (teacher, creds) => {
    setFormState(null);
    if (creds) setCredentials({ teacher, credentials: creds, title: 'Teacher login created' });
    load();
  };

  const resetPassword = async (t) => {
    setBusyId(t.id);
    try {
      const res = await staffApi(`/super-admin/teacher-accounts/${t.id}/reset-password`, { method: 'POST', body: {} });
      setCredentials({ teacher: res.data, credentials: res.credentials, title: 'New password set' });
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId('');
    }
  };

  const toggleStatus = async (t) => {
    setBusyId(t.id);
    try {
      await staffApi(`/super-admin/teacher-accounts/${t.id}`, { method: 'PUT', body: { status: t.status === 'active' ? 'inactive' : 'active' } });
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">User Management › Teacher Management</h1>
          <p className="text-xs text-slate-500">Register teachers and create their logins. Each teacher gets the full teacher portal for their own courses, students, videos and live classes.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setBankPasteAll(true)} className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 w-fit">
            <Landmark className="w-3.5 h-3.5" /> Paste all bank accounts
          </button>
          <button type="button" onClick={openAdd} className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm w-fit">
            <Plus className="w-3.5 h-3.5" /> Register teacher
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">Total teachers</div><div className="text-xl font-black text-slate-900 mt-0.5">{counts.active + counts.inactive}</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">Active logins</div><div className="text-xl font-black text-emerald-600 mt-0.5">{counts.active}</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><div className="text-slate-500 font-semibold">Blocked</div><div className="text-xl font-black text-amber-600 mt-0.5">{counts.inactive}</div></div>
      </div>

      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1 text-xs">
          {[['', 'All'], ['active', 'Active'], ['inactive', 'Blocked']].map(([v, l]) => (
            <button key={l} type="button" onClick={() => setStatus(v)} className={`px-3 py-1.5 rounded-lg font-semibold ${status === v ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{l}</button>
          ))}
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, phone, Teacher ID, subject" className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500" />
        </div>
      </div>

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg p-3">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3">Teacher ID</th>
                <th className="p-3">Name</th>
                <th className="p-3">Login email</th>
                <th className="p-3">Grades &amp; Subjects</th>
                <th className="p-3">Courses / students</th>
                <th className="p-3">Last login</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {rows.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="p-3 font-mono font-bold text-indigo-700">{t.teacherCode || '-'}</td>
                  <td className="p-3">
                    <div className="font-bold text-slate-900">{t.name}</div>
                    {t.nameSinhala && <div className="text-slate-500">{t.nameSinhala}</div>}
                    {t.phone && <div className="text-slate-400">{t.phone}</div>}
                  </td>
                  <td className="p-3">{t.email}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1 mb-1">
                      {(t.grades || []).map((g) => (
                        <span key={g} className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold text-[0.75rem]">
                          {g}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(t.subjects || []).map((s) => <span key={s} className="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-[0.75rem]">{s}</span>)}
                      {!t.subjects?.length && <span className="text-slate-400">{t.subjectStream || '-'}</span>}
                    </div>
                  </td>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-1 mr-3"><BookOpen className="w-3.5 h-3.5 text-slate-400" />{t.courseCount}</span>
                    <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5 text-slate-400" />{t.studentCount}</span>
                  </td>
                  <td className="p-3 text-slate-500">{formatDate(t.lastLoginAt)}</td>
                  <td className="p-3">
                    {t.status === 'active'
                      ? <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.75rem]">Active</span>
                      : <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold text-[0.75rem]">Blocked</span>}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(t)} className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded" title="Edit"><Edit className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => setBankTeacher(t)} className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded inline-flex items-center gap-1" title="Bank accounts" aria-label={`Bank accounts (${t.bankAccountCount || 0})`}><Landmark className="w-3.5 h-3.5" />{t.bankAccountCount > 0 && <span className="text-[0.75rem] font-semibold">{t.bankAccountCount}</span>}</button>
                    <button type="button" disabled={busyId === t.id} onClick={() => resetPassword(t)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded disabled:opacity-40" title="New password"><KeyRound className="w-3.5 h-3.5" /></button>
                    <button type="button" disabled={busyId === t.id} onClick={() => toggleStatus(t)} className={`p-1.5 rounded disabled:opacity-40 ${t.status === 'active' ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50' : 'text-emerald-600 hover:bg-emerald-50'}`} title={t.status === 'active' ? 'Block login' : 'Activate login'}><Power className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={8} className="p-6 text-center text-slate-400">No teachers yet. Use Register teacher to add one.</td></tr>
              )}
              {loading && rows.length === 0 && (
                <tr><td colSpan={8} className="p-6 text-center text-slate-400">Loading...</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {formState && <TeacherForm initial={formState.initial} editing={formState.editing} subjectCatalog={subjectCatalog} streamOptions={streamOptions} onClose={() => setFormState(null)} onSaved={onSaved} />}
      {bankPasteAll && <TeacherBankPasteAllModal onClose={() => setBankPasteAll(false)} onSaved={() => { setBankPasteAll(false); load(); }} />}
      {bankTeacher && <TeacherBankAccountsModal teacher={bankTeacher} onClose={() => setBankTeacher(null)} onSaved={() => { setBankTeacher(null); load(); }} />}
      {credentials && <CredentialsModal result={credentials} smsConfigured={smsConfigured} onClose={() => setCredentials(null)} onSent={load} />}
    </div>
  );
}
