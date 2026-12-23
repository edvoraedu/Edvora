import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Landmark } from 'lucide-react';
import { studentApi } from '../../../utils/videoApi';
import { useLanguage } from '../../../context/LanguageContext';

function CopyButton({ value, label, doneLabel }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Copying is blocked in this browser; the number can still be selected by hand
    }
  };
  return (
    <button type="button" onClick={copy} className="shrink-0 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5">
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? doneLabel : label}
    </button>
  );
}

// Bank accounts of the student's own teachers, for paying class fees
export default function PaymentDetailsView() {
  const { lang } = useLanguage();
  const si = lang === 'si';
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    studentApi('/students/payments/bank-accounts')
      .then((res) => setData(res.data))
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const card = 'bg-white rounded-xl border border-slate-200 shadow-sm p-5';

  if (failed) {
    return (
      <div className={`${card} text-sm text-slate-600`}>
        {si ? 'බැංකු විස්තර ලබාගත නොහැකි විය.' : 'Bank details could not be loaded.'}{' '}
        <button type="button" onClick={load} className="font-semibold text-violet-700 hover:underline">{si ? 'නැවත උත්සාහ කරන්න' : 'Try again'}</button>
      </div>
    );
  }
  if (!data) return <p className="text-sm text-slate-500">{si ? 'පූරණය වෙමින්...' : 'Loading...'}</p>;
  if (data.payAtInstitute) {
    return <div className={`${card} text-sm text-slate-600`}>{si ? 'ඔබගේ පන්ති ගාස්තු ආයතනයේදී ගෙවන්න.' : 'Your class fees are paid at the institute.'}</div>;
  }

  return (
    <div className="space-y-4">
      {data.teachers.map((t, i) => (
        <section key={i} className={`${card} space-y-3`}>
          <div className="flex items-start gap-2.5">
            <Landmark className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 break-words">{t.teacher}</h2>
              <p className="text-xs text-slate-500">{t.subjects.join(', ')}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {t.accounts.map((a) => (
              <div key={`${a.bankName}-${a.accountNumber}`} className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <div className="text-xs font-semibold text-slate-700">{a.bankName}{a.branchName && `, ${a.branchName}`}</div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-base font-bold text-slate-900 break-all">{a.accountNumber}</span>
                  <CopyButton value={a.accountNumber} label={si ? 'පිටපත් කරන්න' : 'Copy'} doneLabel={si ? 'පිටපත් විය' : 'Copied'} />
                </div>
                <div className="text-xs text-slate-600">{si ? 'ගිණුමේ නම' : 'Account name'}: <span className="font-semibold text-slate-800">{a.accountName}</span></div>
              </div>
            ))}
          </div>
        </section>
      ))}

      {data.missing.length > 0 && (
        <div className={`${card} text-sm text-slate-600`}>
          {si ? 'තවම බැංකු විස්තර එක් කර නැත' : 'No bank details added yet for'}: {data.missing.join(', ')}
        </div>
      )}
      {!data.teachers.length && !data.missing.length && (
        <div className={`${card} text-sm text-slate-600`}>{si ? 'ඔබට තවම විෂයයන් නැත.' : 'You have no subjects yet.'}</div>
      )}

      {data.teachers.length > 0 && (
        <p className="text-xs text-slate-500">
          {si ? 'ගෙවූ පසු රිසිට්පත ' : 'After paying, upload your slip in '}
          <Link to="/student/payments/fees" className="font-semibold text-violet-700 hover:underline">{si ? 'මගේ ගෙවීම් තුළ උඩුගත කරන්න' : 'My Payments'}</Link>.
        </p>
      )}
    </div>
  );
}
