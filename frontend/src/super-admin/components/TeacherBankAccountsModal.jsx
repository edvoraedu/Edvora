import React, { useEffect, useState } from 'react';
import { ClipboardPaste, Plus, Trash2, X } from 'lucide-react';
import { staffApi } from '../../utils/videoApi';
import { parseBankAccountText } from '../../utils/bankAccountText';

const BANKS = [
  'Bank of Ceylon', "People's Bank", 'National Savings Bank', 'Commercial Bank', 'Sampath Bank',
  'Hatton National Bank', 'Seylan Bank', 'Nations Trust Bank', 'DFCC Bank', 'NDB Bank',
  'Pan Asia Bank', 'Union Bank', 'Amana Bank', 'Cargills Bank', 'Regional Development Bank',
];

const EMPTY = { bankName: '', branchName: '', accountName: '', accountNumber: '' };
const isBlank = (a) => !Object.values(a).some((v) => v.trim());

export default function TeacherBankAccountsModal({ teacher, onClose, onSaved }) {
  const [accounts, setAccounts] = useState(null); // null until loaded
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    staffApi(`/super-admin/teacher-accounts/${teacher.id}/bank-accounts`)
      .then((res) => { if (active) setAccounts(res.data.length ? res.data : [{ ...EMPTY }]); })
      .catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [teacher.id]);

  const change = (index, key) => (e) => {
    const { value } = e.target;
    setAccounts((list) => list.map((a, i) => (i === index ? { ...a, [key]: value } : a)));
  };
  const remove = (index) => setAccounts((list) => list.filter((_, i) => i !== index));

  const addPasted = () => {
    const found = parseBankAccountText(pasted);
    if (!found.length) return setError('No bank account was found in the pasted text.');
    setAccounts((list) => [...list.filter((a) => !isBlank(a)), ...found]);
    setPasted('');
    setPasteOpen(false);
    setError('');
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await staffApi(`/super-admin/teacher-accounts/${teacher.id}/bank-accounts`, {
        method: 'PUT',
        body: { accounts: accounts.filter((a) => !isBlank(a)) },
      });
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const input = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500';
  const label = 'block text-[0.75rem] font-semibold text-slate-600 mb-1';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <form onSubmit={save} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-5 space-y-4 text-sm max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="font-bold text-slate-900">Bank accounts</h2>
            <p className="text-xs text-slate-500">{teacher.name}. Shown on the public registration form when a student picks this teacher's subject.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
        </div>

        {!accounts && !error && <p className="text-xs text-slate-400">Loading...</p>}

        {accounts?.map((a, i) => (
          <fieldset key={i} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Account {i + 1}</span>
              <button type="button" onClick={() => remove(i)} aria-label={`Remove account ${i + 1}`} title="Remove" className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label><span className={label}>Bank *</span><input list="edvora-banks" className={input} value={a.bankName} onChange={change(i, 'bankName')} /></label>
              <label><span className={label}>Branch</span><input className={input} value={a.branchName} onChange={change(i, 'branchName')} /></label>
              <label><span className={label}>Account name *</span><input className={input} value={a.accountName} onChange={change(i, 'accountName')} /></label>
              <label><span className={label}>Account number *</span><input inputMode="numeric" autoComplete="off" className={`${input} font-mono`} value={a.accountNumber} onChange={change(i, 'accountNumber')} /></label>
            </div>
          </fieldset>
        ))}
        <datalist id="edvora-banks">{BANKS.map((b) => <option key={b} value={b} />)}</datalist>

        {accounts && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setAccounts((list) => [...list, { ...EMPTY }])} className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Add account</button>
            <button type="button" onClick={() => setPasteOpen((v) => !v)} className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"><ClipboardPaste className="w-3.5 h-3.5" /> Paste details</button>
          </div>
        )}

        {pasteOpen && (
          <div className="space-y-2">
            <label>
              <span className={label}>Paste this teacher&apos;s account lines, then check the boxes above before saving</span>
              <textarea rows={4} className={`${input} font-mono`} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Account 1: Bank | Branch: ... | Name: ... | Acc No: ..." />
            </label>
            <button type="button" onClick={addPasted} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold">Fill in</button>
          </div>
        )}

        {error && <div role="alert" className="text-rose-700 text-xs font-semibold">{error}</div>}
        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-200 rounded-lg text-xs">Cancel</button>
          <button type="submit" disabled={!accounts || saving} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold disabled:opacity-50">{saving ? 'Saving...' : 'Save accounts'}</button>
        </div>
      </form>
    </div>
  );
}
