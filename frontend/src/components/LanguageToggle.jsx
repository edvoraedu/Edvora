import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageToggle({ variant = 'light', className = '' }) {
  const { lang, setLang } = useLanguage();
  const isDark = variant === 'dark';

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center rounded-xl p-0.5 text-[11px] font-bold border transition-colors ${
        isDark
          ? 'bg-white/10 border-white/20 text-white backdrop-blur'
          : 'bg-[#F7F4FC] border-[#DDD6FE] text-[#352052]'
      } ${className}`}
    >
      <Globe className={`w-3.5 h-3.5 mx-1.5 shrink-0 ${isDark ? 'text-purple-200' : 'text-[#6D28D9]'}`} />
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
          lang === 'en'
            ? isDark
              ? 'bg-white text-[#241044] shadow-xs'
              : 'bg-[#6D28D9] text-white shadow-xs'
            : isDark
              ? 'text-slate-200 hover:text-white'
              : 'text-slate-600 hover:text-[#352052]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('si')}
        className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
          lang === 'si'
            ? isDark
              ? 'bg-white text-[#241044] shadow-xs'
              : 'bg-[#6D28D9] text-white shadow-xs'
            : isDark
              ? 'text-slate-200 hover:text-white'
              : 'text-slate-600 hover:text-[#352052]'
        }`}
      >
        සිං
      </button>
    </div>
  );
}
