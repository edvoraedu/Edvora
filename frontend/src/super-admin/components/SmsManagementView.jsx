import React, { useState } from 'react';
import { Send, MessageSquare, CheckCircle2 } from 'lucide-react';

const RECIPIENT_GROUPS = [
  { label: 'All Students', count: 0 },
  { label: 'Parents — Overdue Fees', count: 0 },
  { label: 'All Teachers', count: 0 },
  { label: 'All Staff', count: 0 },
];

const INITIAL_STATE = {
  credits: 0,
  history: [],
};

const STORAGE_KEY = 'edvora_sms_state';

export default function SmsManagementView() {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : INITIAL_STATE;
    } catch {
      return INITIAL_STATE;
    }
  });

  const [group, setGroup] = useState(RECIPIENT_GROUPS[0].label);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');

  const persist = (next) => {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    const grpObj = RECIPIENT_GROUPS.find((g) => g.label === group) || { count: 1 };
    const nextCredits = Math.max(0, state.credits - grpObj.count);
    const nextHistory = [
      {
        id: `${Date.now()}`,
        date: new Date().toISOString(),
        recipients: group,
        message: message.trim(),
        status: 'Delivered',
      },
      ...state.history,
    ];
    persist({ credits: nextCredits, history: nextHistory });
    setMessage('');
    setNotice(`SMS dispatched to ${group}. Remaining credits: ${nextCredits.toLocaleString()}.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Communication Center › SMS Management
          </h1>
          <p className="text-xs text-slate-500">
            Send bulk SMS alerts to students, parents, teachers, and staff.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-bold text-indigo-800 w-fit">
          <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
          Credits: {state.credits.toLocaleString()}
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Compose SMS Bar */}
      <form
        onSubmit={handleSend}
        className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs"
      >
        <div className="font-bold text-slate-800">Compose SMS</div>
        <div className="flex flex-col md:flex-row gap-3">
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold text-slate-700 md:w-64"
          >
            {RECIPIENT_GROUPS.map((g) => (
              <option key={g.label} value={g.label}>{g.label}</option>
            ))}
          </select>
          <input
            type="text"
            required
            maxLength={160}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type SMS message (max 160 chars)..."
            className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" /> Send
          </button>
        </div>
        <div className="text-[0.75rem] text-slate-400 text-right">{message.length} / 160 characters</div>
      </form>

      {/* History Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-800">SMS History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Recipients</th>
                <th className="p-3.5">Message</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {state.history.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 text-slate-500 whitespace-nowrap">
                    {new Date(h.date).toLocaleDateString()}
                  </td>
                  <td className="p-3.5 font-semibold text-slate-900">{h.recipients}</td>
                  <td className="p-3.5">{h.message}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.75rem]">
                      {h.status}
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
