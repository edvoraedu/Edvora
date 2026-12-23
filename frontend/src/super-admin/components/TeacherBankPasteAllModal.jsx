import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { staffApi } from '../../utils/videoApi';
import { looksLikeBankName, matchTeacher, parseTeacherBankText } from '../../utils/bankAccountText';

// Paste every teacher's bank accounts at once, check who each one belongs to, save.
export default function TeacherBankPasteAllModal({ onClose, onSaved }) {
  const [teachers, setTeachers] = useState(null);
  const [pasted, setPasted] = useState('');
  const [groups, setGroups] = useState(null); // null until the text is read
  const [unread, setUnread] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    staffApi('/super-admin/teacher-accounts')
      .then((res) => { if (active) setTeachers(res.data || []); })
      .catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, []);

  const savedCount = (id) => teachers.find((t) => t.id === id)?.bankAccountCount || 0;

  const read = () => {
    const found = parseTeacherBankText(pasted);
    if (!found.groups.length) return setError('No bank account was found in the pasted text.');
    setError('');
    setUnread(found.unread);
    setGroups(found.groups.map((g) => {
      const teacher = matchTeacher(g.heading, teachers);
      return {
        ...g,
        teacherId: teacher?.id || '',
        // Anything that needs a second look starts unticked
        include: Boolean(teacher) && !teacher.bankAccountCount && !g.accounts.some(looksLikeBankName),
        state: '',
      };
    }));
  };

  const patch = (index, changes) => setGroups((list) => list.map((g, i) => (i === index ? { ...g, ...changes } : g)));
  const rename = (index, at, accountName) => patch(index, {
    accounts: groups[index].accounts.map((a, i) => (i === at ? { ...a, accountName } : a)),
  });

  const chosen = (groups || []).filter((g) => g.include && g.state !== 'saved');
  const anySaved = (groups || []).some((g) => g.state === 'saved');
  const close = () => (anySaved ? onSaved() : onClose());

  const save = async (e) => {
    e.preventDefault();
    if (chosen.some((g) => !g.teacherId)) return setError('Choose the teacher for every ticked row.');
    const ids = groups.filter((g) => g.include).map((g) => g.teacherId);
    if (new Set(ids).size !== ids.length) return setError('The same teacher is chosen in two rows.');
    setError('');
    setSaving(true);
    let failed = 0;
    for (const [i, g] of groups.entries()) {
      if (!g.include || g.state === 'saved') continue;
      try {
        await staffApi(`/super-admin/teacher-accounts/${g.teacherId}/bank-accounts`, { method: 'PUT', body: { accounts: g.accounts } });
        patch(i, { state: 'saved' });
      } catch (err) {
        failed += 1;
        patch(i, { state: err.message });
      }
    }
    setSaving(false);
    if (failed) setError(`${failed} teacher(s) could not be saved. The reason is shown on the row.`);
  };

  const input = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <form onSubmit={save} className="bg-white rounded-2xl shadow-xl w-full max-w-3xl p-5 space-y-4 text-sm max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="font-bold text-slate-900">Paste all bank accounts</h2>
            <p className="text-xs text-slate-500">Saved accounts are shown on the public registration form when a student picks that teacher&apos;s subject.</p>
          </div>
          <button type="button" onClick={close} disabled={saving} aria-label="Close" className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
        </div>

        {!groups && (
          <label className="block">
            <span className="block text-[0.75rem] font-semibold text-slate-600 mb-1">Paste the whole list, with each teacher&apos;s name on the line above their accounts</span>
            <textarea rows={12} className={`${input} font-mono`} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder={'1. Teacher name\nAccount 1: Bank | Branch: ... | Name: ... | Acc No: ...'} />
          </label>
        )}

        {unread.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-lg p-3">
            {unread.length} line(s) had no account number and were left out:
            {unread.map((line, i) => <div key={i} className="font-mono break-words">{line}</div>)}
          </div>
        )}

        {groups?.map((g, i) => {
          const done = g.state === 'saved';
          const existing = savedCount(g.teacherId);
          return (
            <fieldset key={i} disabled={done || saving} className={`p-3.5 border rounded-xl space-y-2.5 ${done ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-900 flex-1 min-w-0">
                  <input type="checkbox" checked={g.include} onChange={(e) => patch(i, { include: e.target.checked })} />
                  <span className="break-words min-w-0">{g.heading || 'No name above these accounts'}</span>
                </label>
                {done ? <span className="text-xs font-semibold text-emerald-700">Saved</span> : (
                  <select aria-label={`Teacher for ${g.heading || `row ${i + 1}`}`} className={`${input} sm:!w-72`} value={g.teacherId} onChange={(e) => patch(i, { teacherId: e.target.value, state: '' })}>
                    <option value="">Choose teacher</option>
                    {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                )}
              </div>
              {g.accounts.map((a, at) => (
                <div key={at} className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs items-center border-t border-slate-200 pt-2">
                  <span>{a.bankName}{a.branchName && `, ${a.branchName}`}</span>
                  <input aria-label={`Account name ${at + 1} for ${g.heading}`} className={input} value={a.accountName} onChange={(e) => rename(i, at, e.target.value)} />
                  <span className="font-mono break-all">{a.accountNumber}</span>
                  {!done && looksLikeBankName(a) && <span className="sm:col-span-3 text-amber-700 font-semibold">The account name looks like a bank name. Correct it, then tick this row.</span>}
                </div>
              ))}
              {!done && existing > 0 && <p className="text-xs text-amber-700 font-semibold">This teacher already has {existing} saved account(s). Ticking this row replaces them.</p>}
              {g.state && !done && <p role="alert" className="text-xs text-rose-700 font-semibold">{g.state}</p>}
            </fieldset>
          );
        })}

        {error && <div role="alert" className="text-rose-700 text-xs font-semibold">{error}</div>}
        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          {groups && !anySaved && <button type="button" disabled={saving} onClick={() => { setGroups(null); setUnread([]); setError(''); }} className="px-4 py-2 border border-slate-200 rounded-lg text-xs">Back</button>}
          <button type="button" disabled={saving} onClick={close} className="px-4 py-2 border border-slate-200 rounded-lg text-xs">{anySaved ? 'Done' : 'Cancel'}</button>
          {!groups
            ? <button type="button" onClick={read} disabled={!teachers || !pasted.trim()} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold disabled:opacity-50">Check list</button>
            : <button type="submit" disabled={saving || !chosen.length} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold disabled:opacity-50">{saving ? 'Saving...' : `Save ${chosen.length} teacher(s)`}</button>}
        </div>
      </form>
    </div>
  );
}
