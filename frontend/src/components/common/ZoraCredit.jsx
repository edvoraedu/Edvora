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
        <ZoraMark className="w-7 h-7 text-[#DDD6FE] group-hover:text-white transition-colors shrink-0" />
        <span className="leading-tight">
          <span className="block text-[10px] uppercase tracking-[0.14em] text-[#DDD6FE]">Engineered by</span>
          <span className="block text-[13px] font-bold text-white group-hover:text-white transition-colors">
            Zora Solutions
          </span>
        </span>
      </a>
    );
  }

  const dark = variant === 'dark';
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
      <a
        href={ZORA_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`group inline-flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-full border no-underline shadow-sm transition-all hover:-translate-y-px ${
          dark
            ? 'border-violet-300/40 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-violet-900/40'
            : 'border-violet-200 bg-violet-50 hover:bg-violet-100'
        }`}
      >
        <span className={`w-7 h-7 rounded-full flex items-center justify-center ${dark ? 'bg-white text-violet-700' : 'bg-violet-600 text-white'}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4">
            <path d="M7 7.5h10L7 16.5h10" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className={`text-[13px] font-medium ${dark ? 'text-violet-100' : 'text-slate-600'}`}>Engineered by</span>
        <span className={`text-[14px] font-bold tracking-tight ${dark ? 'text-white' : 'text-violet-800'}`}>Zora Solutions</span>
      </a>
      {showPhone && (
        <a
          href="tel:+94777321165"
          className={`text-[13px] font-semibold ${dark ? 'text-slate-100 hover:text-white' : 'text-slate-700 hover:text-slate-900'}`}
        >
          +94 777 321 165
        </a>
      )}
    </span>
  );
}
