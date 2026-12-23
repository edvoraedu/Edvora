import React, { useEffect, useState } from 'react';
import { Landmark } from 'lucide-react';
import API_CONFIG from '../../config/api';

// Bank accounts of the teachers of the subjects and classes picked on the registration form.
// Shows nothing when none of those teachers has an account saved.
export default function SubjectBankAccounts({ grade, stream, subjects, classIds }) {
  const [state, setState] = useState({ query: '', data: [], failed: false });
  const [attempt, setAttempt] = useState(0);

  const query = subjects.length
    ? new URLSearchParams([['grade', grade], ['stream', stream], ...subjects.map((s) => ['subject', s]), ...classIds.map((id) => ['class', id])]).toString()
    : '';

  useEffect(() => {
    if (!query) return undefined;
    const controller = new AbortController();
    fetch(`${API_CONFIG.API_URL}/public/registration-bank-accounts?${query}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.message);
        setState({ query, data: json.data, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ query, data: [], failed: true });
      });
    return () => controller.abort();
  }, [query, attempt]);

  // An answer for an earlier choice is never shown against the current one
  if (!query || state.query !== query) return null;
  if (state.failed) {
    return (
      <p className="edu-preview-empty">
        Bank details could not be loaded.{' '}
        <button type="button" className="edu-switch-link" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
      </p>
    );
  }
  if (!state.data.length) return null;

  return (
    <div className="edu-grade-preview" aria-live="polite">
      <h5 className="edu-preview-title">
        <Landmark size={15} className="edu-input-icon" />
        <span>Bank details for your class fees</span>
      </h5>
      {state.data.map((t) => (
        <div key={`${t.teacher}-${t.subjects.join()}`} className="edu-bank-teacher">
          <div className="edu-bank-heading">{t.subjects.join(', ')}: {t.teacher}</div>
          <div className="edu-bank-list">
            {t.accounts.map((a) => (
              <dl key={`${a.bankName}-${a.accountNumber}`} className="edu-bank-card">
                <div><dt>Bank</dt><dd>{a.bankName}</dd></div>
                {a.branchName && <div><dt>Branch</dt><dd>{a.branchName}</dd></div>}
                <div><dt>Account name</dt><dd>{a.accountName}</dd></div>
                <div><dt>Account number</dt><dd className="edu-bank-number">{a.accountNumber}</dd></div>
              </dl>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
