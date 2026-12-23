import React from 'react';
import { X } from 'lucide-react';
import BankAccountsForm from '../../components/BankAccountsForm';

export default function TeacherBankAccountsModal({ teacher, onClose, onSaved }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-5 space-y-4 text-sm max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="font-bold text-slate-900">Bank accounts</h2>
            <p className="text-xs text-slate-500">{teacher.name}. Shown on the public registration form when a student picks this teacher&apos;s subject.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
        </div>
        <BankAccountsForm path={`/super-admin/teacher-accounts/${teacher.id}/bank-accounts`} allowPaste onSaved={onSaved} onCancel={onClose} />
      </div>
    </div>
  );
}
