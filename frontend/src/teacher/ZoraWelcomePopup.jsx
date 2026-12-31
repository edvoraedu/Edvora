import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Phone } from 'lucide-react';
import API_CONFIG from '../config/api';
import { resilientFetch } from '../utils/resilientFetch';
import './zoraWelcomePopup.css';

// Shown only to this teacher account (Rajitha Priyadarshana). Once it has been closed, by the
// button or by the timer, the server remembers it and it never shows again on any device.
const TEACHER_ID = '6b216c677474050c39d9bb5f';
const SHOW_SECONDS = 60;
const CLOSED_KEY = 'zoraPopupClosed';

const CODE_LINES = [
  { text: '<Edvora>', indent: 0 },
  { text: '<LiveClasses />', indent: 1 },
  { text: '<VideoLessons />', indent: 1 },
  { text: '<StudentPortal />', indent: 1 },
  { text: '<ClassPayments />', indent: 1 },
  { text: '</Edvora>', indent: 0 },
];

const isForThisUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')?.id === TEACHER_ID;
  } catch {
    return false;
  }
};

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('adminToken')}` });

const saveClosed = () => {
  localStorage.setItem(CLOSED_KEY, '1');
  fetch(`${API_CONFIG.API_URL}/admin/auth/zora-popup-closed`, {
    method: 'POST',
    keepalive: true,
    headers: authHeaders(),
  }).catch(() => {});
};

function PopupDialog({ onClose }) {
  const [secondsLeft, setSecondsLeft] = useState(SHOW_SECONDS);
  const dialogRef = useRef(null);

  useEffect(() => {
    const endsAt = Date.now() + SHOW_SECONDS * 1000;
    const timer = setInterval(() => {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      if (left <= 0) onClose();
      else setSecondsLeft(left);
    }, 250);
    return () => clearInterval(timer);
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const items = dialogRef.current.querySelectorAll('a[href], button');
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="zwp-backdrop">
      <div
        ref={dialogRef}
        className="zwp-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="zwp-title"
        aria-describedby="zwp-text"
        tabIndex={-1}
      >
        <div className="zwp-visual" aria-hidden="true">
          <div className="zwp-glow" />
          <div className="zwp-code">
            {CODE_LINES.map((line, index) => (
              <div key={line.text} className="zwp-line" style={{ paddingLeft: `${line.indent * 1.25}rem` }}>
                <span
                  className="zwp-typed"
                  style={{
                    '--chars': line.text.length,
                    animationDelay: `${0.6 + index * 0.45}s`,
                    animationTimingFunction: `steps(${line.text.length})`,
                  }}
                >
                  {line.text}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="zwp-body">
          <h2 id="zwp-title" className="zwp-title">This LMS was coded from scratch</h2>
          <div id="zwp-text" className="zwp-text">
            <p>
              Edvora is an original, custom-coded website. It was not made with WordPress or put
              together from ready-made plugins.
            </p>
            <p>If you would like a website like this of your own, call Zora Solutions.</p>
          </div>

          <a className="zwp-call" href="tel:+94777321165">
            <span className="zwp-call-icon"><Phone aria-hidden="true" /></span>
            <span>
              <span className="zwp-call-label">Call Zora Solutions</span>
              <span className="zwp-call-number">+94 77 732 1165</span>
            </span>
          </a>

          <div className="zwp-footer">
            <span className="zwp-count">Closes in {secondsLeft}s</span>
            <button type="button" className="zwp-cancel" onClick={onClose}>Cancel</button>
          </div>
        </div>

        <div className="zwp-progress" aria-hidden="true">
          <div style={{ animationDuration: `${SHOW_SECONDS}s` }} />
        </div>
      </div>
    </div>
  );
}

export default function ZoraWelcomePopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isForThisUser()) return undefined;
    let active = true;
    resilientFetch(`${API_CONFIG.API_URL}/admin/auth/me`, { headers: authHeaders() })
      .then((res) => res.json())
      .then((body) => {
        if (!active || body?.data?.admin?.zoraPopupClosed !== false) return;
        // Closed in this browser but the server did not get it: send it again
        if (localStorage.getItem(CLOSED_KEY)) saveClosed();
        else setOpen(true);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    saveClosed();
  }, []);

  return open ? <PopupDialog onClose={close} /> : null;
}
