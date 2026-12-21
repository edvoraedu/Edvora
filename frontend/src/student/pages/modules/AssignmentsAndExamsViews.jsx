import React, { useState } from 'react';
import { Upload, Eye, CheckCircle2, FileText, X, Download, Calendar, MessageSquare, FileSpreadsheet } from 'lucide-react';
import { STUDENT_ASSIGNMENTS } from '../../studentData';

const SUBMITTED_ASSIGNMENTS = [
  {
    id: 'sub-1',
    title: 'HW-1',
    fullTitle: 'HW-1 · Algebra & Functions',
    subject: 'Maths',
    submittedDate: '24 Nov',
    submittedTime: '24 Nov 2026, 08:45 PM',
    status: 'Submitted',
    marks: '18/20',
    percentage: '90%',
    grade: 'A',
    rank: 'Rank 4 / 28',
    teacher: 'Mr. Perera',
    feedback: 'Good work! Watch your algebra steps in Question 3, but the overall method is correct.',
    file: 'HW1_Maths_Solution.pdf',
    fileSize: '1.8 MB',
  },
  {
    id: 'sub-2',
    title: 'HW-2',
    fullTitle: 'HW-2 · Essay on Climate Change',
    subject: 'English',
    submittedDate: '20 Nov',
    submittedTime: '20 Nov 2026, 04:15 PM',
    status: 'Submitted',
    marks: '19/20',
    percentage: '95%',
    grade: 'A+',
    rank: 'Rank 2 / 28',
    teacher: 'Mrs. Kumari',
    feedback: 'Excellent vocabulary, smooth paragraph transitions, and well-researched arguments.',
    file: 'English_HW2_Essay.pdf',
    fileSize: '1.2 MB',
  },
  {
    id: 'sub-3',
    title: 'Lab-1',
    fullTitle: 'Lab-1 · Chemical Reactions & Rates',
    subject: 'Science',
    submittedDate: '18 Nov',
    submittedTime: '18 Nov 2026, 06:30 PM',
    status: 'Submitted',
    marks: '16/20',
    percentage: '80%',
    grade: 'B+',
    rank: 'Rank 7 / 28',
    teacher: 'Ms. Silva',
    feedback: 'Clear observation tables and diagrams. Ensure the conclusion explains anomalous results.',
    file: 'Science_Lab1_Report.pdf',
    fileSize: '3.4 MB',
  },
];

const SUBMISSION_HISTORY = [
  {
    id: 'h-1',
    date: '24 Nov',
    rawDate: '2026-11-24',
    title: 'HW-1',
    fullTitle: 'HW-1 · Algebra & Functions',
    subject: 'Maths',
    marks: '18/20',
    hasFeedback: true,
    teacher: 'Mr. Perera',
    feedback: 'Good work! Watch your algebra steps in Question 3, but the method is correct.',
  },
  {
    id: 'h-2',
    date: '20 Nov',
    rawDate: '2026-11-20',
    title: 'HW-2',
    fullTitle: 'HW-2 · Essay on Climate Change',
    subject: 'English',
    marks: '19/20',
    hasFeedback: true,
    teacher: 'Mrs. Kumari',
    feedback: 'Excellent vocabulary, well structured arguments, and great conclusion.',
  },
  {
    id: 'h-3',
    date: '18 Nov',
    rawDate: '2026-11-18',
    title: 'Lab-1',
    fullTitle: 'Lab-1 · Chemical Reactions & Rates',
    subject: 'Science',
    marks: '16/20',
    hasFeedback: true,
    teacher: 'Ms. Silva',
    feedback: 'Accurate observation tables and clear graph curves.',
  },
  {
    id: 'h-4',
    date: '12 Nov',
    rawDate: '2026-11-12',
    title: 'Quiz-1',
    fullTitle: 'Quiz-1 · Binary & Logic Gates',
    subject: 'ICT',
    marks: '10/10',
    hasFeedback: false,
    teacher: 'Mr. Bandara',
    feedback: null,
  },
  {
    id: 'h-5',
    date: '05 Nov',
    rawDate: '2026-11-05',
    title: 'HW-P',
    fullTitle: 'HW-Practice · Mechanics & Forces',
    subject: 'Science',
    marks: '17/20',
    hasFeedback: true,
    teacher: 'Ms. Silva',
    feedback: 'Good problem solving approach. Neat free body diagrams.',
  },
];

const TEACHER_FEEDBACK_DATA = {
  'HW-1': {
    assignmentId: 'HW-1',
    assignmentTitle: 'HW-1 · Algebra & Functions',
    subject: 'Maths',
    teacher: 'Mr. Perera',
    date: '25 Nov',
    comment: 'Good work! Watch your algebra steps, but the method is correct',
    attachmentName: 'corrected.pdf',
    attachmentSize: '1.4 MB',
    marks: '18/20',
  },
  'HW-2': {
    assignmentId: 'HW-2',
    assignmentTitle: 'HW-2 · Essay on Climate Change',
    subject: 'English',
    teacher: 'Mrs. Kumari',
    date: '22 Nov',
    comment: 'Very persuasive writing and excellent syntax. Try to enrich conclusion references.',
    attachmentName: 'essay_review_notes.pdf',
    attachmentSize: '980 KB',
    marks: '19/20',
  },
  'Lab-1': {
    assignmentId: 'Lab-1',
    assignmentTitle: 'Lab-1 · Chemical Reactions & Rates',
    subject: 'Science',
    teacher: 'Ms. Silva',
    date: '19 Nov',
    comment: 'Accurate observation tables and clear graph curves. Calculate percentage errors next time.',
    attachmentName: 'lab_corrections.pdf',
    attachmentSize: '2.1 MB',
    marks: '16/20',
  },
};

export function StudentAssignmentsView({ subtab }) {
  const [submitModal, setSubmitModal] = useState(null);
  const [viewModal, setViewModal] = useState(null);
  const [historySubject, setHistorySubject] = useState('all');
  const [historyDateRange, setHistoryDateRange] = useState('all');
  const [historyFeedbackModal, setHistoryFeedbackModal] = useState(null);
  const [selectedFeedbackAssignment, setSelectedFeedbackAssignment] = useState('HW-1');
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyFile, setReplyFile] = useState(null);
  const [threadReplies, setThreadReplies] = useState([]);
  const [replySuccessMsg, setReplySuccessMsg] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  if (subtab === 'feedback') {
    const currentFeedback = TEACHER_FEEDBACK_DATA[selectedFeedbackAssignment] || TEACHER_FEEDBACK_DATA['HW-1'];

    return (
      <div className="space-y-4 max-w-3xl">
        {replySuccessMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between">
            <span>{replySuccessMsg}</span>
            <button type="button" onClick={() => setReplySuccessMsg('')} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Assignment selector tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {Object.keys(TEACHER_FEEDBACK_DATA).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedFeedbackAssignment(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedFeedbackAssignment === key
                  ? 'bg-violet-700 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {key}
            </button>
          ))}
        </div>

        {/* Outer Card: ┌─ Teacher Feedback · HW-1 ───┐ */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Teacher Feedback · {currentFeedback.assignmentId}
              </h2>
            </div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200/60">
              {currentFeedback.subject} · {currentFeedback.marks}
            </span>
          </div>

          <div className="p-5 space-y-4">
            {/* Inner Card matching wireframe */}
            <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-slate-900 text-xs">
                  <span>{currentFeedback.teacher}</span>
                  <span className="text-slate-400 font-normal">·</span>
                  <span className="text-slate-500 font-normal">{currentFeedback.date}</span>
                </div>
              </div>

              <div className="text-slate-800 text-xs leading-relaxed italic bg-white/70 p-3 rounded-lg border border-slate-200/50">
                &ldquo;{currentFeedback.comment}&rdquo;
              </div>

              <div className="flex items-center gap-2 text-xs pt-0.5">
                <span className="text-slate-600 font-medium">Attachments:</span>
                <button
                  type="button"
                  onClick={() => alert(`Downloading ${currentFeedback.attachmentName}...`)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                >
                  <span className="underline">{currentFeedback.attachmentName}</span>
                </button>
              </div>
            </div>

            {/* Conversation Thread (Student Replies) */}
            {threadReplies
              .filter((r) => r.assignmentId === currentFeedback.assignmentId)
              .map((reply) => (
                <div key={reply.id} className="p-4 bg-violet-50/50 rounded-xl border border-violet-100 space-y-2 ml-4">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-violet-900">
                      <span>You</span>
                      <span className="text-violet-400 font-normal">·</span>
                      <span className="text-violet-600 font-normal">{reply.date}</span>
                    </div>
                    <span className="text-[0.6875rem] text-violet-500 font-medium bg-violet-100 px-2 py-0.5 rounded-full">Sent</span>
                  </div>
                  <p className="text-slate-800 text-xs leading-relaxed">{reply.text}</p>
                  {reply.fileName && (
                    <div className="text-[0.75rem] text-violet-700 font-medium flex items-center gap-1">
                      <span>{reply.fileName}</span>
                    </div>
                  )}
                </div>
              ))}

            {/* Action Button matching wireframe: [Reply / Ask question] */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setReplyModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Reply / Ask question</span>
              </button>
            </div>
          </div>
        </div>

        {/* Reply / Ask Question Modal */}
        {replyModalOpen && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 text-xs shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-violet-100 text-violet-700">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Ask Question / Reply</h3>
                    <p className="text-[0.75rem] text-slate-500">To: {currentFeedback.teacher} · Regarding {currentFeedback.assignmentId}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs">Your Message / Question</label>
                  <textarea
                    rows={4}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Write your message or question about ${currentFeedback.assignmentId} to ${currentFeedback.teacher}...`}
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs">Attach Document / Work (Optional)</label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer font-medium">
                      <span>{replyFile ? replyFile.name : 'Choose file...'}</span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setReplyFile(e.target.files[0]);
                          }
                        }}
                      />
                    </label>
                    {replyFile && (
                      <button
                        type="button"
                        onClick={() => setReplyFile(null)}
                        className="text-rose-600 hover:text-rose-800 text-[0.75rem] font-semibold"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setReplyModalOpen(false);
                    setReplyText('');
                    setReplyFile(null);
                  }}
                  className="px-3.5 py-2 border border-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!replyText.trim()}
                  onClick={() => {
                    const newReply = {
                      id: `r-${Date.now()}`,
                      assignmentId: currentFeedback.assignmentId,
                      date: 'Just now',
                      text: replyText.trim(),
                      fileName: replyFile ? replyFile.name : null,
                    };
                    setThreadReplies((prev) => [...prev, newReply]);
                    setReplySuccessMsg(`Your reply has been sent to ${currentFeedback.teacher}!`);
                    setReplyModalOpen(false);
                    setReplyText('');
                    setReplyFile(null);
                  }}
                  className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-lg font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  Send Reply
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (subtab === 'submitted') {
    return (
      <div className="space-y-4">
        {/* Submitted Assignments Container matching wireframe */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">Submitted Assignments</h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">{SUBMITTED_ASSIGNMENTS.length} Total Submissions</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
                <tr>
                  <th className="px-4 py-3.5">Title</th>
                  <th className="px-4 py-3.5">Subject</th>
                  <th className="px-4 py-3.5">Submitted</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Marks</th>
                  <th className="px-4 py-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {SUBMITTED_ASSIGNMENTS.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {item.title}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[0.8125rem] font-medium bg-slate-100 text-slate-700">
                        {item.subject}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium">
                      {item.submittedDate}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.8125rem] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                        <span>{item.status}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-emerald-700">
                      {item.marks}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => setViewModal(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-600 hover:text-white transition-colors shadow-sm"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* View Modal */}
        {viewModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 text-xs shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-violet-100 text-violet-700">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{viewModal.fullTitle}</h3>
                    <p className="text-[0.75rem] text-slate-500">{viewModal.subject} · Submitted on {viewModal.submittedTime}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status and Score Bento */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[0.75rem] text-slate-500 font-medium">Status</div>
                  <div className="mt-1 flex items-center gap-1.5 font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{viewModal.status}</span>
                  </div>
                </div>
                <div className="p-3 bg-violet-50/70 rounded-xl border border-violet-100">
                  <div className="text-[0.75rem] text-violet-700 font-medium">Marks & Rank</div>
                  <div className="mt-1 font-bold text-violet-900 text-sm">
                    {viewModal.marks} <span className="text-xs font-normal text-violet-700">({viewModal.grade} · {viewModal.rank})</span>
                  </div>
                </div>
              </div>

              {/* Feedback */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="font-semibold text-slate-800 text-[0.8125rem] flex items-center justify-between">
                  <span>Teacher Feedback</span>
                  <span className="text-slate-500 font-normal">{viewModal.teacher}</span>
                </div>
                <p className="text-slate-700 italic text-xs leading-relaxed">
                  &ldquo;{viewModal.feedback}&rdquo;
                </p>
              </div>

              {/* Submitted File attachment */}
              <div className="p-3 rounded-xl border border-slate-200 flex items-center justify-between bg-slate-50/40">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-violet-600" />
                  <div>
                    <div className="font-semibold text-slate-800">{viewModal.file}</div>
                    <div className="text-[0.6875rem] text-slate-400">{viewModal.fileSize} · PDF document</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => alert(`Downloading ${viewModal.file}...`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[0.75rem] font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-lg border border-violet-200 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setViewModal(null)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 text-xs transition-colors"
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

  if (subtab === 'history') {
    const filteredHistory = SUBMISSION_HISTORY.filter((item) => {
      if (historySubject !== 'all' && item.subject !== historySubject) return false;
      if (historyDateRange === 'last7') {
        const diffDays = (new Date('2026-11-30') - new Date(item.rawDate)) / (1000 * 60 * 60 * 24);
        if (diffDays > 7) return false;
      } else if (historyDateRange === 'last30') {
        const diffDays = (new Date('2026-11-30') - new Date(item.rawDate)) / (1000 * 60 * 60 * 24);
        if (diffDays > 30) return false;
      }
      return true;
    });

    return (
      <div className="space-y-4">
        {/* Submission History Container matching wireframe */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header & Controls bar: [Subject ▾][Date range] */}
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">Submission History</h2>
            </div>

            {/* Filter controls: [Subject ▾][Date range] */}
            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Subject Dropdown */}
              <select
                value={historySubject}
                onChange={(e) => setHistorySubject(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-500/20 shadow-sm cursor-pointer"
              >
                <option value="all">Subject: All</option>
                <option value="Maths">Maths</option>
                <option value="English">English</option>
                <option value="Science">Science</option>
                <option value="ICT">ICT</option>
              </select>

              {/* Date Range Dropdown */}
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-sm">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={historyDateRange}
                  onChange={(e) => setHistoryDateRange(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="all">Date: All Time</option>
                  <option value="last7">Last 7 Days</option>
                  <option value="last30">Last 30 Days</option>
                  <option value="month">This Month (Nov)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Table matching wireframe: Date | Title | Subject | Marks | Feedback? */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
                <tr>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Title</th>
                  <th className="px-4 py-3.5">Subject</th>
                  <th className="px-4 py-3.5">Marks</th>
                  <th className="px-4 py-3.5 text-center">Feedback?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No submissions found matching selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 font-medium text-slate-600">
                        {item.date}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {item.title}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[0.8125rem] font-medium bg-slate-100 text-slate-700">
                          {item.subject}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-emerald-700">
                        {item.marks}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {item.hasFeedback ? (
                          <button
                            type="button"
                            onClick={() => setHistoryFeedbackModal(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.8125rem] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70 hover:bg-emerald-100 transition-colors shadow-sm"
                            title="Click to view teacher feedback"
                          >
                            <span>Yes</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[0.8125rem] font-medium text-slate-400 bg-slate-50 border border-slate-200/50">
                            — No
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Feedback Modal */}
        {historyFeedbackModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 text-xs shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Teacher Feedback</h3>
                    <p className="text-[0.75rem] text-slate-500">{historyFeedbackModal.fullTitle} · {historyFeedbackModal.subject} ({historyFeedbackModal.date})</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryFeedbackModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between font-semibold text-slate-800 text-xs">
                  <span>{historyFeedbackModal.teacher}</span>
                  <span className="text-emerald-700 font-bold">Marks: {historyFeedbackModal.marks}</span>
                </div>
                <p className="text-slate-700 italic leading-relaxed text-xs">
                  &ldquo;{historyFeedbackModal.feedback}&rdquo;
                </p>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setHistoryFeedbackModal(null)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 text-xs transition-colors"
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

  // Pending Assignments + Submit Assignment Modal
  return (
    <div className="space-y-4">
      {feedbackMsg && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-semibold">{feedbackMsg}</div>}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr><th className="p-3.5">Title</th><th className="p-3.5">Subject</th><th className="p-3.5">Due</th><th className="p-3.5">Status</th><th className="p-3.5 text-right">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {STUDENT_ASSIGNMENTS.map((a) => (
              <tr key={a.id}>
                <td className="p-3.5 font-semibold text-slate-900">{a.title}</td>
                <td className="p-3.5">{a.subject}</td>
                <td className="p-3.5">{a.due} {a.urgency === 'red' ? '' : a.urgency === 'yellow' ? '' : ''}</td>
                <td className="p-3.5">{a.status}</td>
                <td className="p-3.5 text-right">
                  <button type="button" onClick={() => setSubmitModal(a)} className="px-3 py-1 bg-violet-600 text-white rounded font-semibold">
                    {a.status === 'Draft saved' ? 'Continue' : 'Submit now'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {submitModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs shadow-xl">
            <h3 className="text-sm font-bold text-slate-900">Submit Assignment · {submitModal.title}</h3>
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center text-slate-500">
              <Upload className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
              Drag &amp; drop your file here, or browse
            </div>
            <textarea rows={2} placeholder="Comments for your teacher..." className="w-full border border-slate-200 rounded-lg p-2.5" />
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              I confirm this is my own work
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSubmitModal(null)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button
                type="button"
                disabled={!confirmed}
                onClick={() => {
                  setFeedbackMsg(`Submitted ${submitModal.title} successfully!`);
                  setSubmitModal(null);
                  setConfirmed(false);
                }}
                className="px-4 py-2 bg-violet-600 disabled:opacity-50 text-white rounded-lg font-semibold"
              >
                Submit Assignment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const UPCOMING_EXAMS_DATA = [
  {
    id: 'ue-1',
    exam: 'Term',
    subject: 'Maths',
    date: '30 Nov',
    time: '9:00',
    duration: '2h',
    mode: 'Phys',
    status: 'Upcoming',
    statusEmoji: '',
  },
  {
    id: 'ue-2',
    exam: 'Test',
    subject: 'Science',
    date: '02 Dec',
    time: '9:00',
    duration: '2h',
    mode: 'Phys',
    status: 'Upcoming',
    statusEmoji: '',
  },
  {
    id: 'ue-3',
    exam: 'Quiz',
    subject: 'English',
    date: '05 Dec',
    time: '10:30',
    duration: '1h',
    mode: 'Online',
    status: 'Upcoming',
    statusEmoji: '',
  },
  {
    id: 'ue-4',
    exam: 'Final',
    subject: 'ICT',
    date: '08 Dec',
    time: '13:00',
    duration: '2h',
    mode: 'Phys',
    status: 'Upcoming',
    statusEmoji: '',
  },
];

const ONLINE_EXAMS_DATA = [
  {
    id: 'oe-1',
    exam: 'Quiz',
    examTitle: 'Quiz Q4 · Algebra & Functions',
    subject: 'Maths',
    window: 'Now–14:00',
    duration: '30m',
    status: 'Live',
    statusEmoji: '',
    actionType: 'start',
    actionLabel: 'Start Exam',
    instructions: [
      'Duration: 30 minutes',
      'Questions: 10 Multiple Choice Questions (MCQ)',
      'Total Marks: 50',
      'One attempt only; timer will not pause upon page refresh',
    ],
  },
  {
    id: 'oe-2',
    exam: 'Quiz',
    examTitle: 'Quiz Q2 · Computer Architecture',
    subject: 'ICT',
    window: 'Tomorrow',
    duration: '20m',
    status: 'Soon',
    statusEmoji: '',
    actionType: 'instructions',
    actionLabel: 'Instructions',
    instructions: [
      'Opens tomorrow at 08:00 AM and closes at 08:00 PM',
      'Duration: 20 minutes',
      'Questions: 15 Multiple Choice Questions (MCQ)',
      'Total Marks: 30',
      'Ensure a stable internet connection before starting',
    ],
  },
  {
    id: 'oe-3',
    exam: 'Quiz',
    examTitle: 'Mid-term Quiz · Electricity & Magnetism',
    subject: 'Science',
    window: '04 Dec',
    duration: '45m',
    status: 'Soon',
    statusEmoji: '',
    actionType: 'instructions',
    actionLabel: 'Instructions',
    instructions: [
      'Opens 04 Dec at 10:00 AM',
      'Duration: 45 minutes',
      'Questions: 25 Multiple Choice & Short Answer Questions',
      'Total Marks: 50',
    ],
  },
];

const EXAM_HISTORY_DATA = [
  {
    id: 'eh-1',
    exam: 'Quiz2',
    fullExam: 'Quiz 2 · Differential Calculus',
    subject: 'Maths',
    date: '27 Nov',
    rawDate: '2026-11-27',
    marks: '78/100',
    percentage: 78,
    grade: 'B',
    result: 'Pass',
    resultEmoji: '',
  },
  {
    id: 'eh-2',
    exam: 'Quiz1',
    fullExam: 'Quiz 1 · Periodic Table & Bonding',
    subject: 'Science',
    date: '20 Nov',
    rawDate: '2026-11-20',
    marks: '45/100',
    percentage: 45,
    grade: 'F',
    result: 'Fail',
    resultEmoji: '',
  },
  {
    id: 'eh-3',
    exam: 'Term1',
    fullExam: 'First Term Examination',
    subject: 'English',
    date: '15 Nov',
    rawDate: '2026-11-15',
    marks: '85/100',
    percentage: 85,
    grade: 'A',
    result: 'Pass',
    resultEmoji: '',
  },
  {
    id: 'eh-4',
    exam: 'Quiz1',
    fullExam: 'Quiz 1 · Python Basics',
    subject: 'ICT',
    date: '10 Nov',
    rawDate: '2026-11-10',
    marks: '92/100',
    percentage: 92,
    grade: 'A+',
    result: 'Pass',
    resultEmoji: '',
  },
  {
    id: 'eh-5',
    exam: 'Monthly',
    fullExam: 'Monthly Progress Test',
    subject: 'Maths',
    date: '02 Nov',
    rawDate: '2026-11-02',
    marks: '64/100',
    percentage: 64,
    grade: 'C',
    result: 'Pass',
    resultEmoji: '',
  },
];

export function StudentExamsView({ subtab }) {
  const [takingExam, setTakingExam] = useState(false);
  const [instructionModal, setInstructionModal] = useState(null);
  const [examHistorySubject, setExamHistorySubject] = useState('all');
  const [examHistoryDateRange, setExamHistoryDateRange] = useState('all');
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submittedMsg, setSubmittedMsg] = useState('');

  if (takingExam) {
    const questions = [
      'Solve for x: 2x + 6 = 14',
      'What is the sum of angles in a triangle?',
      'Simplify: 3(a + 2b)',
    ];
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-5 max-w-2xl text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <span className="font-bold text-sm text-slate-900">Exam · Maths Quiz Q4</span>
          <span className="px-2.5 py-1 bg-rose-50 text-rose-700 font-bold rounded-full">09:45 remaining</span>
        </div>
        <div className="space-y-3">
          <div className="font-semibold text-slate-800">Q{qIndex + 1} of {questions.length}: {questions[qIndex]}</div>
          <div className="space-y-2">
            {['A', 'B', 'C', 'D'].map((opt) => (
              <label key={opt} className="flex items-center gap-2 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                <input type="radio" name={`q-${qIndex}`} checked={answers[qIndex] === opt} onChange={() => setAnswers((p) => ({ ...p, [qIndex]: opt }))} />
                <span>Option {opt}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between pt-2">
          <div className="flex gap-2">
            <button type="button" disabled={qIndex === 0} onClick={() => setQIndex((i) => i - 1)} className="px-3 py-1.5 border border-slate-200 rounded-lg font-semibold disabled:opacity-40">◀ Previous</button>
            <button type="button" disabled={qIndex === questions.length - 1} onClick={() => setQIndex((i) => i + 1)} className="px-3 py-1.5 border border-slate-200 rounded-lg font-semibold disabled:opacity-40">Next ▶</button>
          </div>
          <button
            type="button"
            onClick={() => {
              setTakingExam(false);
              setSubmittedMsg('Exam submitted successfully! Your responses have been recorded.');
            }}
            className="px-4 py-2 bg-violet-600 text-white rounded-lg font-semibold"
          >
            Submit Exam
          </button>
        </div>
      </div>
    );
  }

  if (subtab === 'instructions') {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 max-w-xl text-xs">
        <h2 className="text-sm font-bold text-slate-900">Exam Instructions · Term Test</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
          <li>Duration: 2 hours</li>
          <li>Total marks: 100</li>
          <li>No external materials allowed</li>
          <li>Auto-submit at time end</li>
        </ul>
        <button type="button" onClick={() => setTakingExam(true)} className="px-4 py-2 bg-violet-600 text-white rounded-lg font-semibold">Proceed to Exam</button>
      </div>
    );
  }

  if (subtab === 'history') {
    const filteredExamHistory = EXAM_HISTORY_DATA.filter((item) => {
      if (examHistorySubject !== 'all' && item.subject !== examHistorySubject) return false;
      if (examHistoryDateRange === 'last7') {
        const diffDays = (new Date('2026-11-30') - new Date(item.rawDate)) / (1000 * 60 * 60 * 24);
        if (diffDays > 7) return false;
      } else if (examHistoryDateRange === 'last30') {
        const diffDays = (new Date('2026-11-30') - new Date(item.rawDate)) / (1000 * 60 * 60 * 24);
        if (diffDays > 30) return false;
      }
      return true;
    });

    return (
      <div className="space-y-4">
        {/* Outer Card matching wireframe: ┌─ Examination History ───────────────┐ */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header & Controls bar: [Subject ▾][Date range ▾] */}
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Examination History
              </h2>
            </div>

            {/* Filter controls matching wireframe: [Subject ▾][Date range ▾] */}
            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Subject Dropdown */}
              <select
                value={examHistorySubject}
                onChange={(e) => setExamHistorySubject(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-500/20 shadow-sm cursor-pointer"
              >
                <option value="all">Subject: All</option>
                <option value="Maths">Maths</option>
                <option value="Science">Science</option>
                <option value="English">English</option>
                <option value="ICT">ICT</option>
              </select>

              {/* Date Range Dropdown */}
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-sm">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={examHistoryDateRange}
                  onChange={(e) => setExamHistoryDateRange(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="all">Date range: All Time</option>
                  <option value="last7">Last 7 Days</option>
                  <option value="last30">Last 30 Days</option>
                  <option value="month">This Month (Nov)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Table matching wireframe: Exam | Subject | Date | Marks | Grade | Result */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
                <tr>
                  <th className="px-4 py-3.5">Exam</th>
                  <th className="px-4 py-3.5">Subject</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Marks</th>
                  <th className="px-4 py-3.5">Grade</th>
                  <th className="px-4 py-3.5 text-center">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredExamHistory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No examination history found matching selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredExamHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {item.exam}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[0.8125rem] font-medium bg-slate-100 text-slate-700">
                          {item.subject}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800">
                        {item.date}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {item.marks}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-800">
                        {item.grade}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.8125rem] font-semibold ${
                          item.result === 'Pass'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          <span>{item.resultEmoji}</span>
                          <span>{item.result}</span>
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (subtab === 'online' || subtab === 'quizzes') {
    return (
      <div className="space-y-4">
        {submittedMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between">
            <span>{submittedMsg}</span>
            <button type="button" onClick={() => setSubmittedMsg('')} className="text-emerald-600 hover:text-emerald-900 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Outer Card matching wireframe: ┌─ Online Examinations ───────────────┐ */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Online Examinations
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              {ONLINE_EXAMS_DATA.length} Available
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
                <tr>
                  <th className="px-4 py-3.5">Exam</th>
                  <th className="px-4 py-3.5">Subject</th>
                  <th className="px-4 py-3.5">Window</th>
                  <th className="px-4 py-3.5">Duration</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {ONLINE_EXAMS_DATA.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {item.exam}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[0.8125rem] font-medium bg-slate-100 text-slate-700">
                        {item.subject}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">
                      {item.window}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium">
                      {item.duration}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.8125rem] font-semibold ${
                        item.status === 'Live'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        <span>{item.statusEmoji}</span>
                        <span>{item.status}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {item.actionType === 'start' ? (
                        <button
                          type="button"
                          onClick={() => setTakingExam(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white shadow-sm transition-colors cursor-pointer"
                        >
                          <span>Start Exam</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setInstructionModal(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                        >
                          <span>Instructions</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Instructions Modal */}
        {instructionModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 text-xs shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-violet-100 text-violet-700">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{instructionModal.examTitle}</h3>
                    <p className="text-[0.75rem] text-slate-500">{instructionModal.subject} · Duration: {instructionModal.duration}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInstructionModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="font-semibold text-slate-800 text-xs">Examination Instructions:</div>
                <ul className="space-y-2 text-slate-600 pl-1">
                  {instructionModal.instructions.map((inst, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-violet-600 font-bold">•</span>
                      <span>{inst}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setInstructionModal(null)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 text-xs cursor-pointer"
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

  // Upcoming Exams matching wireframe:
  // ┌─ Examinations › Upcoming Exams ───────────────────────────────────┐
  // │ Exam │ Subject │ Date │ Time │ Duration │ Mode │ Status            │
  // │ Term │ Maths   │ 30 Nov│ 9:00│ 2h       │ Phys │ Upcoming       │
  // │ Test │ Science │ 02 Dec│ 9:00│ 2h       │ Phys │ Upcoming       │
  return (
    <div className="space-y-4">
      {submittedMsg && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-semibold">{submittedMsg}</div>}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header matching wireframe */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Examinations › Upcoming Exams
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {UPCOMING_EXAMS_DATA.length} Exams Scheduled
          </span>
        </div>

        {/* Table matching wireframe */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider text-[0.75rem]">
              <tr>
                <th className="px-4 py-3.5">Exam</th>
                <th className="px-4 py-3.5">Subject</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Time</th>
                <th className="px-4 py-3.5">Duration</th>
                <th className="px-4 py-3.5">Mode</th>
                <th className="px-4 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {UPCOMING_EXAMS_DATA.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-3.5 font-bold text-slate-900">
                    {item.exam}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[0.8125rem] font-medium bg-slate-100 text-slate-700">
                      {item.subject}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-800">
                    {item.date}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 font-medium">
                    {item.time}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {item.duration}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[0.75rem] font-semibold ${
                      item.mode === 'Online'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}>
                      {item.mode}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.8125rem] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      <span>{item.statusEmoji}</span>
                      <span>{item.status}</span>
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
