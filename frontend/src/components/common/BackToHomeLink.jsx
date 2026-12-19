import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

// Small "Back to Home" link shown at the top of every login and sign-up card
export default function BackToHomeLink({ variant = 'light' }) {
  const { lang } = useLanguage();
  const label = lang === 'si' ? 'මුල් පිටුවට' : 'Back to Home';
  const tone =
    variant === 'dark'
      ? 'text-violet-100 border-white/25 bg-white/10 hover:bg-white/20'
      : 'text-violet-700 border-violet-200 bg-white hover:bg-violet-50';

  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold no-underline transition-colors ${tone}`}
      aria-label={label}
    >
      <ArrowLeft size={14} />
      <span>{label}</span>
    </Link>
  );
}
