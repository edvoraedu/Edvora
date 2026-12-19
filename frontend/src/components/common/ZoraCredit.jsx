import React from 'react';

const ZORA_URL = 'https://solutions.zoragroup.lk/';

// Small Zora Solutions mark: a rounded square with a "Z" monogram
function ZoraMark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect width="24" height="24" rx="6" fill="currentColor" opacity="0.16" />
      <path d="M7 7.5h10L7 16.5h10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * "Engineered by Zora Solutions" credit.
 * variant:
 *   dark    - on dark footers (landing page)
 *   light   - on white footers
 *   sidebar - compact, for the dark portal sidebars
 */
export default function ZoraCredit({ variant = 'dark', showPhone = false, compact = false }) {
  if (variant === 'sidebar') {
    if (compact) {
      return (
        <a
          href={ZORA_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="Engineered by Zora Solutions"
          className="inline-flex text-[#C4B5FD]/80 hover:text-white transition-colors"
        >
          <ZoraMark className="w-5 h-5" />
        </a>
      );
    }
    return (
      <a
        href={ZORA_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="group inline-flex items-center gap-2 text-left no-underline"
      >
        <ZoraMark className="w-6 h-6 text-[#C4B5FD] group-hover:text-white transition-colors shrink-0" />
        <span className="leading-tight">
          <span className="block text-[9.5px] uppercase tracking-[0.14em] text-[#C4B5FD]/60">Engineered by</span>
          <span className="block text-[12px] font-semibold text-[#EDE5F5] group-hover:text-white transition-colors">
            Zora Solutions
          </span>
        </span>
      </a>
    );
  }

  const dark = variant === 'dark';
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
      <a
        href={ZORA_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`group inline-flex items-center gap-2 px-3 py-1.5 rounded-full border no-underline transition-colors ${
          dark
            ? 'border-white/15 bg-white/5 hover:bg-white/10 hover:border-white/25'
            : 'border-slate-200 bg-slate-50 hover:bg-violet-50 hover:border-violet-200'
        }`}
      >
        <ZoraMark className={`w-5 h-5 ${dark ? 'text-violet-300' : 'text-violet-600'}`} />
        <span className={`text-[12px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Engineered by</span>
        <span className={`text-[13px] font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}>Zora Solutions</span>
      </a>
      {showPhone && (
        <a
          href="tel:+94777321165"
          className={`text-[12px] font-medium ${dark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
        >
          +94 777 321 165
        </a>
      )}
    </span>
  );
}
