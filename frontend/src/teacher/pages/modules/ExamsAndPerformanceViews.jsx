import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Upload, Paperclip, X, Eye, Search, ChevronRight, FileText, Download } from 'lucide-react';
import { TEACHER_STUDENTS } from '../../teacherData';
import noDataNotice from './noDataNotice';

const EXAM_MARKS_SYNC_KEY = 'edvora_exam_marks_sync';

const loadSyncedExamState = () => {
  try {
    const raw = localStorage.getItem(EXAM_MARKS_SYNC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore
  }
  return null;
};

export function ExamsView({ subtab }) {
  const initialSynced = loadSyncedExamState();
  const [examTitle, setExamTitle] = useState('');
  const [examClass, setExamClass] = useState('10-A');
  const [examSubject, setExamSubject] = useState('Maths');
  const [examDate, setExamDate] = useState('');
  const [examDuration, setExamDuration] = useState('');
  const [examTotalMarks, setExamTotalMarks] = useState('');
  const [examInstructions, setExamInstructions] = useState('');
  const [paperFile, setPaperFile] = useState(null);
  const [examSubStatus, setExamSubStatus] = useState('All');
  const [viewingExamSub, setViewingExamSub] = useState(null);
  const [markingStudent, setMarkingStudent] = useState(() => TEACHER_STUDENTS[0]);
  const [markingClassFilter, setMarkingClassFilter] = useState('All Classes');
  const [markingLookupQuery, setMarkingLookupQuery] = useState('');
  const [markingLookupOpen, setMarkingLookupOpen] = useState(false);
  const [markingRecentIds, setMarkingRecentIds] = useState(() => [TEACHER_STUDENTS[0]?.id].filter(Boolean));
  const [markingPage, setMarkingPage] = useState(1);
  const [markingRemarks, setMarkingRemarks] = useState(() => initialSynced?.remarks || {});
  const [syncedFromMarking, setSyncedFromMarking] = useState(
    () => initialSynced?.syncedFromMarking || { S01: true }
  );
  const [marks, setMarks] = useState(
    () =>
      initialSynced?.marks ||
      Object.fromEntries(TEACHER_STUDENTS.map((s) => [s.id, s.id === 'S01' ? s.avgMark : '']))
  );
  const [marksEntryClass, setMarksEntryClass] = useState('10-A');
  const [marksEntryFilter, setMarksEntryFilter] = useState('All');
  const [marksEntryQuery, setMarksEntryQuery] = useState('');
  const [notice, setNotice] = useState('');

  const persistExamMarks = (nextMarks, nextRemarks, nextSynced) => {
    try {
      localStorage.setItem(
        EXAM_MARKS_SYNC_KEY,
        JSON.stringify({
          marks: nextMarks,
          remarks: nextRemarks,
          syncedFromMarking: nextSynced,
        })
      );
    } catch {
      // ignore
    }
  };

  const getGrade = (m) => {
    const val = Number(m);
    if (Number.isNaN(val) || m === '') return '—';
    if (val >= 75) return 'A';
    if (val >= 65) return 'B';
    if (val >= 50) return 'C';
    if (val >= 35) return 'S';
    return 'W';
  };

  if (subtab === 'create') {
    const resetExamForm = () => {
      setExamTitle('');
      setExamClass('10-A');
      setExamSubject('Maths');
      setExamDate('');
      setExamDuration('');
      setExamTotalMarks('');
      setExamInstructions('');
      setPaperFile(null);
      setNotice('');
    };

    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-3xl text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">Create Examination</h2>
        </div>

        {notice && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg font-semibold flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block font-semibold text-slate-600">Title</label>
            <input
              type="text"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="Exam Title"
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-600">Class</label>
            <select
              value={examClass}
              onChange={(e) => setExamClass(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            >
              <option>10-A</option>
              <option>10-B</option>
              <option>11-A</option>
              <option>09-C</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-600">Subject</label>
            <select
              value={examSubject}
              onChange={(e) => setExamSubject(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            >
              <option>Maths</option>
              <option>Science</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block font-semibold text-slate-600">Date</label>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-600">Duration (min)</label>
            <input
              type="number"
              min="1"
              value={examDuration}
              onChange={(e) => setExamDuration(e.target.value)}
              placeholder="e.g. 90"
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-600">Total marks</label>
            <input
              type="number"
              min="1"
              value={examTotalMarks}
              onChange={(e) => setExamTotalMarks(e.target.value)}
              placeholder="e.g. 100"
              className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
          <div className="sm:col-span-2 space-y-1">
            <label className="block font-semibold text-slate-600">Instructions</label>
            <textarea
              rows={3}
              value={examInstructions}
              onChange={(e) => setExamInstructions(e.target.value)}
              placeholder="Exam instructions..."
              className="w-full border border-slate-200 rounded-lg p-2.5"
            />
          </div>

          <div className="space-y-1">
            <label className="block font-semibold text-slate-600">Upload Paper</label>
            <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-200 hover:border-violet-300 bg-slate-50/70 hover:bg-violet-50/40 rounded-lg p-3.5 cursor-pointer transition-colors text-center">
              <Upload className="w-4 h-4 text-violet-700" />
              <span className="font-semibold text-slate-700">Upload Paper</span>
              <span className="text-[0.75rem] text-slate-400">Any file type</span>
              <input
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setPaperFile(file.name);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
            {paperFile && (
              <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-violet-50 border border-violet-200 text-violet-700">
                <span className="inline-flex items-center gap-1 truncate font-medium">
                  <Paperclip className="w-3 h-3 shrink-0" />
                  <span className="truncate">{paperFile}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setPaperFile(null)}
                  className="text-violet-700 hover:text-rose-600 shrink-0"
                  aria-label="Remove uploaded paper"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={resetExamForm}
            className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              setNotice(
                `Exam "${examTitle || 'Untitled'}" saved as draft${
                  paperFile ? ` with paper "${paperFile}"` : ''
                }.`
              )
            }
            className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg font-semibold text-slate-700"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() =>
              setNotice(
                `Examination "${examTitle || 'Untitled'}" published to ${examClass}${
                  paperFile ? ` with paper "${paperFile}"` : ''
                }!`
              )
            }
            className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold"
          >
            Publish
          </button>
        </div>
      </div>
    );
  }

  if (subtab === 'question-bank' || subtab === 'mcq' || subtab === 'structured') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
          <div className="font-bold text-slate-800 mb-2">My Questions</div>
          <div className="p-3 rounded-lg bg-violet-50 border border-violet-200 font-semibold text-violet-700">Q1: MCQ · Maths · Easy</div>
          <div className="p-3 rounded-lg border border-slate-200">Q2: Structured · Maths · Medium</div>
          <div className="p-3 rounded-lg border border-slate-200">Q3: MCQ · Science · Medium</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
          <div className="font-bold text-slate-800">Preview / Edit</div>
          <p className="text-slate-700">Solve for x: 2x + 6 = 14</p>
          <div className="space-y-1 text-slate-600">
            <div>○ A) 2</div>
            <div className="font-semibold text-emerald-700">● B) 4 (Correct Answer)</div>
            <div>○ C) 6</div>
            <div>○ D) 8</div>
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'marking') {
    const classOptions = ['All Classes', ...Array.from(new Set(TEACHER_STUDENTS.map((s) => s.className)))];
    const classPool =
      markingClassFilter === 'All Classes'
        ? TEACHER_STUDENTS
        : TEACHER_STUDENTS.filter((s) => s.className === markingClassFilter);

    const lookupMatches = classPool
      .filter((s) => {
        const q = markingLookupQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          (s.phone || '').toLowerCase().includes(q) ||
          (s.className || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 15);

    const recentStudents = markingRecentIds
      .map((id) => TEACHER_STUDENTS.find((s) => s.id === id))
      .filter(Boolean);

    const selectMarkingStudent = (stu) => {
      setMarkingStudent(stu);
      setMarkingLookupQuery('');
      setMarkingLookupOpen(false);
      setMarkingPage(1);
      setMarkingRecentIds((prev) => [stu.id, ...prev.filter((id) => id !== stu.id)].slice(0, 4));
    };

    const saveCurrentMarking = () => {
      const nextSynced = { ...syncedFromMarking, [markingStudent.id]: true };
      setSyncedFromMarking(nextSynced);
      persistExamMarks(marks, markingRemarks, nextSynced);
    };

    const handleNextStudent = () => {
      saveCurrentMarking();
      const pool = classPool.length > 0 ? classPool : TEACHER_STUDENTS;
      const idx = pool.findIndex((s) => s.id === markingStudent.id);
      const nextStu = pool[(idx + 1) % pool.length];
      setNotice(
        `Saved marks (${marks[markingStudent.id] || 0}/100) for ${markingStudent.name} & synced to Marks Entry.`
      );
      selectMarkingStudent(nextStu);
    };

    return (
      <div className="space-y-4">
        {/* Smart Student Selector */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={markingClassFilter}
              onChange={(e) => {
                setMarkingClassFilter(e.target.value);
                setMarkingLookupOpen(true);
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
                value={markingLookupQuery}
                onFocus={() => setMarkingLookupOpen(true)}
                onChange={(e) => {
                  setMarkingLookupQuery(e.target.value);
                  setMarkingLookupOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && lookupMatches.length > 0) {
                    e.preventDefault();
                    selectMarkingStudent(lookupMatches[0]);
                  } else if (e.key === 'Escape') {
                    setMarkingLookupOpen(false);
                  }
                }}
                placeholder="Search student by ID, Name, or Phone (Press Enter)..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-8 py-2 text-xs text-slate-800 focus:outline-none focus:border-violet-500"
              />
              {markingLookupQuery && (
                <button
                  type="button"
                  onClick={() => setMarkingLookupQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {markingLookupOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-64 overflow-y-auto divide-y divide-slate-100">
                  {lookupMatches.length === 0 ? (
                    <div className="p-3 text-xs text-slate-400 text-center">No matching students found.</div>
                  ) : (
                    lookupMatches.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => selectMarkingStudent(s)}
                        className={`w-full text-left px-3 py-2 text-xs hover:bg-violet-50 flex items-center justify-between gap-2 ${
                          markingStudent?.id === s.id ? 'bg-violet-50' : ''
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
                  onClick={() => selectMarkingStudent(s)}
                  className={`px-2 py-0.5 rounded-full font-medium border transition-colors ${
                    markingStudent?.id === s.id
                      ? 'bg-violet-100 border-violet-300 text-violet-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {s.name} ({s.id})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Paper Marking Card */}
        {!markingStudent ? (
          <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-400">
            <FileText className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="font-bold text-slate-700 text-sm">No Student Selected for Marking</p>
            <p className="text-xs text-slate-400 mt-1">Select a student from the lookup bar to evaluate paper submissions</p>
          </div>
        ) : (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Paper Marking · {markingStudent.name}
              </h3>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[0.75rem] font-semibold">
                {markingStudent.id} · {markingStudent.className}
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-violet-100 text-violet-800 font-bold text-[0.75rem]">
              Grade: {getGrade(marks[markingStudent.id])}
            </span>
          </div>

          {notice && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg font-semibold flex items-center justify-between gap-2">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice('')} className="text-emerald-600 hover:text-emerald-900">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Answer Preview */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
            <div className="px-4 py-2 border-b border-slate-200 bg-slate-100/70 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.75rem] font-bold uppercase tracking-wide text-slate-500">
                Answer preview
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setMarkingPage(p)}
                    className={`px-2 py-0.5 rounded text-[0.75rem] font-semibold border ${
                      markingPage === p
                        ? 'bg-violet-600 text-white border-violet-200'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Page {p}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-8 text-center text-slate-500 space-y-1">
              <div className="font-semibold text-slate-700">
                {markingStudent.name}&apos;s Answer Sheet — Page {markingPage}
              </div>
              <div>[Page thumbnails / answer text preview]</div>
            </div>
          </div>

          {/* Total Marks + Remarks */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div className="flex items-center gap-2">
              <label className="font-semibold text-slate-700">Total:</label>
              <input
                type="number"
                min="0"
                max="100"
                value={marks[markingStudent.id] ?? ''}
                onChange={(e) =>
                  setMarks((prev) => ({ ...prev, [markingStudent.id]: e.target.value }))
                }
                aria-label="Total Marks"
                className="w-20 border border-slate-200 rounded-lg px-2.5 py-1.5 text-center font-bold text-slate-900"
              />
              <span className="text-slate-500 font-semibold">/ 100</span>
            </div>

            <div className="sm:col-span-2 flex items-center gap-2">
              <label className="font-semibold text-slate-700 shrink-0">Remarks:</label>
              <input
                type="text"
                value={markingRemarks[markingStudent.id] || ''}
                onChange={(e) =>
                  setMarkingRemarks((prev) => ({ ...prev, [markingStudent.id]: e.target.value }))
                }
                placeholder="Enter remarks for student..."
                className="w-full border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                saveCurrentMarking();
                setNotice(
                  `Saved marks (${marks[markingStudent.id] || 0}/100) for ${markingStudent.name} & synced to Marks Entry.`
                );
              }}
              className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg font-semibold text-slate-700"
            >
              Save
            </button>
            <button
              type="button"
              onClick={handleNextStudent}
              className="inline-flex items-center gap-1 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold"
            >
              <span>Next student</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        )}
      </div>
    );
  }

  if (subtab === 'marks-entry') {
    const entryClassOptions = ['All Classes', ...Array.from(new Set(TEACHER_STUDENTS.map((s) => s.className)))];
    const classStudents =
      marksEntryClass === 'All Classes'
        ? TEACHER_STUDENTS
        : TEACHER_STUDENTS.filter((s) => s.className === marksEntryClass);

    const enteredCount = classStudents.filter((s) => marks[s.id] !== '' && marks[s.id] !== undefined).length;
    const filteredEntryRows = classStudents.filter((s) => {
      const hasMark = marks[s.id] !== '' && marks[s.id] !== undefined;
      if (marksEntryFilter === 'Entered' && !hasMark) return false;
      if (marksEntryFilter === 'Pending' && hasMark) return false;
      const q = marksEntryQuery.trim().toLowerCase();
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
    });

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
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Marks Entry · Term Test · {marksEntryClass === 'All Classes' ? 'All Classes' : marksEntryClass}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 text-[0.75rem] font-semibold">
                Entered: {enteredCount} / {classStudents.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={marksEntryClass}
                onChange={(e) => setMarksEntryClass(e.target.value)}
                aria-label="Filter Marks Entry by Class"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {entryClassOptions.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>

              <select
                value={marksEntryFilter}
                onChange={(e) => setMarksEntryFilter(e.target.value)}
                aria-label="Filter Marks Entry by Status"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="All">All Students</option>
                <option value="Entered">Entered / Synced</option>
                <option value="Pending">Pending Marks</option>
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={marksEntryQuery}
                  onChange={(e) => setMarksEntryQuery(e.target.value)}
                  placeholder="Search ID or Name..."
                  className="bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-800 w-44 focus:outline-none focus:border-violet-500"
                />
                {marksEntryQuery && (
                  <button
                    type="button"
                    onClick={() => setMarksEntryQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Student</th>
                  <th className="p-3.5">Marks [/100]</th>
                  <th className="p-3.5">Grade (auto)</th>
                  <th className="p-3.5">Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEntryRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-5 text-center text-slate-400">
                      No students match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredEntryRows.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{s.name}</span>
                          <span className="text-[0.75rem] font-mono text-slate-400">
                            {s.id} · {s.className}
                          </span>
                          {syncedFromMarking[s.id] && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[0.6875rem] font-semibold">
                              From Paper Marking
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          placeholder="—"
                          value={marks[s.id] ?? ''}
                          onChange={(e) => {
                            const nextMarks = { ...marks, [s.id]: e.target.value };
                            setMarks(nextMarks);
                            persistExamMarks(nextMarks, markingRemarks, syncedFromMarking);
                          }}
                          className="w-20 border border-slate-200 rounded-lg px-2.5 py-1 text-center font-semibold text-slate-900"
                        />
                      </td>
                      <td className="p-3.5 font-bold text-violet-700">{getGrade(marks[s.id])}</td>
                      <td className="p-3.5">
                        <input
                          type="text"
                          value={markingRemarks[s.id] || ''}
                          onChange={(e) => {
                            const nextRemarks = { ...markingRemarks, [s.id]: e.target.value };
                            setMarkingRemarks(nextRemarks);
                            persistExamMarks(marks, nextRemarks, syncedFromMarking);
                          }}
                          placeholder="Optional remark"
                          className="border border-slate-200 rounded-lg px-2.5 py-1 w-full min-w-[10rem]"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2 text-xs pt-1">
            <button
              type="button"
              onClick={() => {
                persistExamMarks(marks, markingRemarks, syncedFromMarking);
                setNotice('Draft marks saved!');
              }}
              className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg font-semibold text-slate-700"
            >
              Save draft
            </button>
            <button
              type="button"
              onClick={() => {
                persistExamMarks(marks, markingRemarks, syncedFromMarking);
                setNotice('Results published!');
              }}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold"
            >
              Publish results
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'publish') {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-xl text-xs">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Permission-gated action: Verify marks carefully before publishing. This action cannot be undone.</span>
        </div>
        {notice && <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg">{notice}</div>}
        <div className="grid grid-cols-2 gap-3">
          <select className="border border-slate-200 rounded-lg px-2.5 py-2"><option>Term Test</option><option>Mid-Term</option></select>
          <select className="border border-slate-200 rounded-lg px-2.5 py-2"><option>10-A</option><option>10-B</option></select>
        </div>
        <div className="space-y-2">
          <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Students can view marks</label>
          <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Parents notified</label>
          <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Include grade &amp; remarks</label>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setNotice('Results published to 10-A students and parents!')} className="px-4 py-2 bg-violet-600 text-white rounded-lg font-semibold">Publish</button>
        </div>
      </div>
    );
  }

  // Exam Submissions
  const examSubmissions = [
    { id: 'es1', student: 'Nimal Perera', studentId: 'S01', className: '10-A', submitted: '29 Nov', file: 'Nimal_TermTest.pdf', status: 'Submitted' },
    { id: 'es2', student: 'Kamala Silva', studentId: 'S02', className: '10-A', submitted: '—', file: '', status: 'Late' },
    { id: 'es3', student: 'Kasun Fernando', studentId: 'S03', className: '10-B', submitted: '29 Nov', file: 'Kasun_Answers.pdf', status: 'Submitted' },
    { id: 'es4', student: 'Dilani Jayawardena', studentId: 'S04', className: '11-A', submitted: '—', file: '', status: 'Not submitted' },
    { id: 'es5', student: 'Tharindu Bandara', studentId: 'S05', className: '09-C', submitted: '29 Nov', file: 'Tharindu_Exam.jpg', status: 'Submitted' },
  ];

  const filteredExamSubs =
    examSubStatus === 'All'
      ? examSubmissions
      : examSubmissions.filter((s) => s.status === examSubStatus);

  return (
    <div className="space-y-4">
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900">Exam Submissions</h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 font-semibold">Status:</span>
            <select
              value={examSubStatus}
              onChange={(e) => setExamSubStatus(e.target.value)}
              aria-label="Filter Exam Submissions by Status"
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
                <th className="p-3.5">Submitted</th>
                <th className="p-3.5">Answer file</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExamSubs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-5 text-center text-slate-400">
                    No exam submissions match this status.
                  </td>
                </tr>
              ) : (
                filteredExamSubs.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-900">{sub.student}</div>
                      <div className="text-[0.75rem] font-mono text-slate-400">
                        {sub.studentId} · {sub.className}
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-600">{sub.submitted}</td>
                    <td className="p-3.5">
                      {sub.file ? (
                        <button
                          type="button"
                          onClick={() => setViewingExamSub(sub)}
                          className="inline-flex items-center gap-1 text-violet-700 hover:underline font-medium"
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
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[0.75rem]">
                          Submitted
                        </span>
                      )}
                      {sub.status === 'Late' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold text-[0.75rem]">
                          Late
                        </span>
                      )}
                      {sub.status === 'Not submitted' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold text-[0.75rem]">
                          Not submitted
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {sub.file && (
                          <button
                            type="button"
                            onClick={() => setViewingExamSub(sub)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 hover:bg-slate-100 rounded-lg text-[0.75rem] font-semibold text-slate-700"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                        )}
                        <Link
                          to="/teacher/exams/marking"
                          className="px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-[0.75rem] font-semibold"
                        >
                          Mark
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {viewingExamSub && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h4 className="text-sm font-bold text-slate-900">
                Answer Sheet · {viewingExamSub.student}
              </h4>
              <button
                type="button"
                onClick={() => setViewingExamSub(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <div>File: <strong className="text-slate-900">{viewingExamSub.file}</strong></div>
              <div>Submitted: <strong className="text-slate-900">{viewingExamSub.submitted}</strong></div>
              <div>Class: <strong className="text-slate-900">{viewingExamSub.className}</strong></div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Link
                to="/teacher/exams/marking"
                className="px-3.5 py-1.5 bg-violet-600 text-white rounded-lg font-semibold"
              >
                Go to Marking
              </Link>
              <button
                type="button"
                onClick={() => setViewingExamSub(null)}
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

export function PerformanceView({ subtab }) {
  const [progClass, setProgClass] = useState('All Classes');
  const [progStudentId, setProgStudentId] = useState(TEACHER_STUDENTS[0]?.id || 'S01');
  const [subjFilter, setSubjFilter] = useState('All Subjects');
  const [subjGrade, setSubjGrade] = useState('All Grades');
  const [subjPeriod, setSubjPeriod] = useState('This Term');
  const [repClass, setRepClass] = useState('All Classes');
  const [repPeriod, setRepPeriod] = useState('This Term');
  const [repType, setRepType] = useState('Class Summary');
  const [repNotice, setRepNotice] = useState('');

  if (subtab === 'student') {
    const classOptions = ['All Classes', ...Array.from(new Set(TEACHER_STUDENTS.map((s) => s.className)))];
    const filteredStudents =
      progClass === 'All Classes'
        ? TEACHER_STUDENTS
        : TEACHER_STUDENTS.filter((s) => s.className === progClass);
    const activeStudent =
      filteredStudents.find((s) => s.id === progStudentId) ||
      filteredStudents[0] ||
      TEACHER_STUDENTS[0];
    if (!activeStudent) return noDataNotice('No students yet. Student progress appears here once students are enrolled in your classes.');

    const ringItems = [
      { label: 'Lessons', pct: Math.min(100, Math.round(activeStudent.attendance * 0.95)), color: '#7c3aed' },
      { label: 'Assignments', pct: Math.min(100, Math.round(activeStudent.avgMark + 8)), color: '#059669' },
      { label: 'Attendance', pct: activeStudent.attendance, color: '#7c3aed' },
      { label: 'Avg Score', pct: activeStudent.avgMark, color: '#d97706' },
    ];

    const timelineMarks = activeStudent.recentMarks || [];

    return (
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900">Student Progress</h2>
            <span className="text-[0.75rem] font-mono font-semibold text-slate-500">
              {activeStudent.name} ({activeStudent.id} · {activeStudent.className})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={progClass}
              onChange={(e) => {
                const nextCls = e.target.value;
                setProgClass(nextCls);
                const nextList =
                  nextCls === 'All Classes'
                    ? TEACHER_STUDENTS
                    : TEACHER_STUDENTS.filter((s) => s.className === nextCls);
                if (nextList[0]) setProgStudentId(nextList[0].id);
              }}
              aria-label="Filter Progress by Class"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              {classOptions.map((c) => (
                <option key={c} value={c}>{c === 'All Classes' ? 'Class: All' : `Class: ${c}`}</option>
              ))}
            </select>

            <select
              value={activeStudent.id}
              onChange={(e) => setProgStudentId(e.target.value)}
              aria-label="Select Student"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              {filteredStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.id})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Course progress rings */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
            <div className="text-[0.75rem] font-bold uppercase tracking-wide text-slate-500">
              Course progress rings
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {ringItems.map((item) => {
                const r = 26;
                const c = 2 * Math.PI * r;
                const offset = c - (item.pct / 100) * c;
                return (
                  <div key={item.label} className="flex flex-col items-center gap-1.5 bg-white p-3 rounded-xl border border-slate-200">
                    <div className="relative w-16 h-16 flex items-center justify-center">
                      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                        <circle cx="32" cy="32" r={r} fill="none" stroke="#e2e8f0" strokeWidth="6" />
                        <circle
                          cx="32"
                          cy="32"
                          r={r}
                          fill="none"
                          stroke={item.color}
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={c}
                          strokeDashoffset={offset}
                        />
                      </svg>
                      <span className="absolute text-xs font-bold text-slate-900">{item.pct}%</span>
                    </div>
                    <span className="text-[0.75rem] font-semibold text-slate-600 text-center">{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Marks timeline */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
            <div className="text-[0.75rem] font-bold uppercase tracking-wide text-slate-500">
              Marks timeline
            </div>
            <div className="space-y-2.5">
              {timelineMarks.length === 0 ? (
                <div className="text-xs text-slate-400">No marks recorded yet.</div>
              ) : (
                timelineMarks.map((m, idx) => (
                  <div key={idx} className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-900">{m.title}</span>
                        <span className="text-[0.75rem] text-slate-400 ml-2">{m.date}</span>
                      </div>
                      <span className="font-bold text-violet-700">{m.score}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          m.score >= 75 ? 'bg-emerald-500' : m.score >= 60 ? 'bg-violet-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${m.score}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'subject') {
    const classPerfData = [
      { className: '10-A', subject: 'Maths', grade: 10, avg: subjPeriod === 'This Month' ? 75 : 72 },
      { className: '10-B', subject: 'Maths', grade: 10, avg: subjPeriod === 'This Month' ? 70 : 68 },
      { className: '11-A', subject: 'Maths', grade: 11, avg: subjPeriod === 'This Month' ? 78 : 75 },
      { className: '09-C', subject: 'Maths', grade: 9, avg: subjPeriod === 'This Month' ? 72 : 70 },
      { className: '10-E', subject: 'Science', grade: 10, avg: subjPeriod === 'This Month' ? 77 : 74 },
    ];

    const filteredClassPerf = classPerfData.filter((c) => {
      if (subjFilter !== 'All Subjects' && c.subject !== subjFilter) return false;
      if (subjGrade !== 'All Grades' && String(c.grade) !== subjGrade) return false;
      return true;
    });

    const difficultyData =
      subjFilter === 'Science'
        ? [
            { level: 'Easy', pct: 88, color: 'bg-emerald-500' },
            { level: 'Medium', pct: 74, color: 'bg-violet-500' },
            { level: 'Hard', pct: 58, color: 'bg-amber-500' },
          ]
        : [
            { level: 'Easy', pct: 85, color: 'bg-emerald-500' },
            { level: 'Medium', pct: 71, color: 'bg-violet-500' },
            { level: 'Hard', pct: 52, color: 'bg-amber-500' },
          ];

    return (
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">Subject Performance</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={subjFilter}
              onChange={(e) => setSubjFilter(e.target.value)}
              aria-label="Filter by Subject"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="All Subjects">Subject: All</option>
              <option value="Maths">Subject: Maths</option>
              <option value="Science">Subject: Science</option>
            </select>
            <select
              value={subjGrade}
              onChange={(e) => setSubjGrade(e.target.value)}
              aria-label="Filter by Grade"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="All Grades">Grade: All</option>
              <option value="9">Grade 9</option>
              <option value="10">Grade 10</option>
              <option value="11">Grade 11</option>
            </select>
            <select
              value={subjPeriod}
              onChange={(e) => setSubjPeriod(e.target.value)}
              aria-label="Filter by Period"
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="This Term">Period: This Term</option>
              <option value="This Month">Period: This Month</option>
              <option value="Last Term">Period: Last Term</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Avg per class (bar) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
            <div className="text-[0.75rem] font-bold uppercase tracking-wide text-slate-500">
              Avg per class (bar)
            </div>
            {filteredClassPerf.length === 0 ? (
              <div className="text-xs text-slate-400 py-8 text-center">No classes match your filters.</div>
            ) : (
              <div className="flex items-end justify-around gap-3 h-40 pt-4 bg-white rounded-xl border border-slate-200 px-4 pb-3">
                {filteredClassPerf.map((c) => (
                  <div key={c.className} className="flex flex-col items-center gap-1.5 h-full justify-end flex-1 max-w-[3.5rem]">
                    <span className="text-[0.75rem] font-bold text-slate-700">{c.avg}%</span>
                    <div className="w-full bg-violet-100 rounded-t-lg overflow-hidden flex items-end h-24">
                      <div
                        className="w-full bg-violet-500 rounded-t-lg transition-all duration-300"
                        style={{ height: `${c.avg}%` }}
                      />
                    </div>
                    <span className="text-[0.75rem] font-semibold text-slate-600">{c.className}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Difficulty breakdown */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
            <div className="text-[0.75rem] font-bold uppercase tracking-wide text-slate-500">
              Difficulty breakdown
            </div>
            <div className="space-y-3 bg-white rounded-xl border border-slate-200 p-4">
              {difficultyData.map((d) => (
                <div key={d.level} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{d.level} Questions</span>
                    <span className="font-bold text-slate-900">{d.pct}% accuracy</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${d.color}`} style={{ width: `${d.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'reports') {
    const repClassOptions = ['All Classes', ...Array.from(new Set(TEACHER_STUDENTS.map((s) => s.className)))];
    const baseStudents =
      repClass === 'All Classes'
        ? TEACHER_STUDENTS
        : TEACHER_STUDENTS.filter((s) => s.className === repClass);
    const previewStudents =
      repType === 'Top Performers'
        ? [...baseStudents].sort((a, b) => b.avgMark - a.avgMark)
        : baseStudents;

    const avgScore =
      previewStudents.length > 0
        ? Math.round(previewStudents.reduce((sum, s) => sum + s.avgMark, 0) / previewStudents.length)
        : 0;
    const passPct =
      previewStudents.length > 0
        ? Math.round((previewStudents.filter((s) => s.avgMark >= 50).length / previewStudents.length) * 100)
        : 0;

    const handleExcelExport = () => {
      const header = ['Student ID', 'Name', 'Class', 'Avg Mark %', 'Attendance %'];
      const rows = previewStudents.map((s) => [s.id, s.name, s.className, `${s.avgMark}%`, `${s.attendance}%`]);
      const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `performance-report-${repClass.replace(/\s+/g, '-').toLowerCase()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setRepNotice(`Exported Excel (CSV) for ${repClass} · ${repType} (${repPeriod}).`);
    };

    const handlePdfExport = () => {
      setRepNotice(`Preparing PDF print view for ${repClass} · ${repType} (${repPeriod})...`);
      window.print();
    };

    return (
      <div className="space-y-4">
        {repNotice && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs font-semibold flex items-center justify-between gap-2">
            <span>{repNotice}</span>
            <button type="button" onClick={() => setRepNotice('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <h2 className="text-sm font-bold text-slate-900 mr-2">Performance Reports</h2>
              <select
                value={repClass}
                onChange={(e) => setRepClass(e.target.value)}
                aria-label="Filter Report by Class"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                {repClassOptions.map((c) => (
                  <option key={c} value={c}>{c === 'All Classes' ? 'Class: All' : `Class: ${c}`}</option>
                ))}
              </select>
              <select
                value={repPeriod}
                onChange={(e) => setRepPeriod(e.target.value)}
                aria-label="Filter Report by Period"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="This Term">Period: This Term</option>
                <option value="This Month">Period: This Month</option>
                <option value="Last Term">Period: Last Term</option>
              </select>
              <select
                value={repType}
                onChange={(e) => setRepType(e.target.value)}
                aria-label="Select Report Type"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="Class Summary">Report type: Class Summary</option>
                <option value="Student Marks">Report type: Student Marks</option>
                <option value="Top Performers">Report type: Top Performers</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePdfExport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold"
              >
                <FileText className="w-3.5 h-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={handleExcelExport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Excel
              </button>
            </div>
          </div>

          {/* Report Preview */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.75rem] font-bold uppercase tracking-wide text-slate-500">
                Report preview · {repType} ({repClass} · {repPeriod})
              </span>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-md bg-violet-50 text-violet-700 font-semibold">
                  Avg Mark: {avgScore}%
                </span>
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 font-semibold">
                  Pass Rate: {passPct}%
                </span>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
                  <tr>
                    <th className="p-3.5">Student</th>
                    <th className="p-3.5">Class</th>
                    <th className="p-3.5">Avg Mark</th>
                    <th className="p-3.5">Attendance</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-900">{s.name}</div>
                        <div className="text-[0.75rem] font-mono text-slate-400">{s.id}</div>
                      </td>
                      <td className="p-3.5 text-slate-700">{s.className}</td>
                      <td className="p-3.5 font-bold text-violet-700">{s.avgMark}%</td>
                      <td className="p-3.5 text-slate-700">{s.attendance}%</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[0.75rem] font-semibold ${
                            s.avgMark >= 75
                              ? 'bg-emerald-50 text-emerald-700'
                              : s.avgMark >= 50
                                ? 'bg-violet-50 text-violet-700'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {s.avgMark >= 75 ? 'Distinction' : s.avgMark >= 50 ? 'Pass' : 'Needs Support'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-xs">
        <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-slate-500">Avg Mark</div><div className="text-xl font-black text-violet-700">72</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-slate-500">Pass %</div><div className="text-xl font-black text-emerald-600">88%</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-slate-500">Top Mark</div><div className="text-xl font-black text-slate-900">95</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-slate-500">Bottom Mark</div><div className="text-xl font-black text-rose-600">32</div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-slate-500">Attendance Avg</div><div className="text-xl font-black text-slate-900">92%</div></div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="text-sm font-bold text-slate-800 capitalize">{subtab.replace('-', ' ')} Breakdown</h2>
        {TEACHER_STUDENTS.map((s) => (
          <div key={s.id} className="flex items-center gap-3 text-xs">
            <span className="w-36 font-semibold text-slate-700 truncate">{s.name}</span>
            <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-violet-500 rounded-full" style={{ width: `${s.avgMark}%` }} />
            </div>
            <span className="w-10 text-right font-bold text-slate-800">{s.avgMark}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
