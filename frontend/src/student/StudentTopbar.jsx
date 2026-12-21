import React from 'react';
import { Search, Bell, Menu, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { logoutStudentSession } from '../utils/studentSession';
import LanguageToggle from '../components/LanguageToggle';
import { useLanguage } from '../context/LanguageContext';

export default function StudentTopbar({ onToggleSidebar, onOpenMobile, breadcrumb }) {
  const navigate = useNavigate();
  const { t } = useLanguage();

  let studentName = 'Student';
  let studentCode = '';
  try {
    const stored = localStorage.getItem('studentUser') || localStorage.getItem('user');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed?.name) studentName = parsed.name;
      if (parsed?.studentId) studentCode = parsed.studentId;
    }
  } catch {
    // ignore parse errors
  }

  return (
    <header className="h-16 bg-white/85 backdrop-blur-md border-b border-[#EDE5F5] flex items-center justify-between px-4 sm:px-6 sticky top-0 z-20 shadow-xs">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="p-2 rounded-lg text-[#352052] hover:bg-[#F7F4FC] md:hidden"
          title="Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-[#352052] hover:bg-[#F7F4FC] hidden md:inline-flex"
          title="Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="text-xs text-slate-500 font-medium hidden sm:flex items-center gap-1.5">
          <span>{t('common.student', 'Student')}</span>
          <span className="text-slate-300">/</span>
          <span className="text-[#352052] font-semibold">{breadcrumb || t('student.nav.dashboard.overview', 'Dashboard / Overview')}</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:block w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={t('common.searchCourses', 'Search courses, materials...')}
            className="w-full bg-[#F7F4FC] border border-[#EDE5F5] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#352052] placeholder:text-slate-400 focus:outline-none focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6]"
          />
        </div>

        <LanguageToggle variant="light" />

        <button
          type="button"
          onClick={() => navigate('/student/notifications/announcements')}
          className="relative p-2 rounded-lg text-[#352052] hover:bg-[#F7F4FC] transition-colors"
          title={t('common.notifications', 'Notifications')}
        >
          <Bell className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 pl-2 border-l border-[#EDE5F5]">
          <button
            type="button"
            onClick={() => navigate('/student/account/profile')}
            className="flex items-center gap-2 hover:bg-[#F7F4FC] rounded-lg p-1 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-[#EDE5F5] text-[#6D28D9] flex items-center justify-center font-bold text-xs">
              <User className="w-4 h-4" />
            </div>
            <div className="hidden lg:block text-left">
              <div className="text-xs font-semibold text-slate-800 leading-tight">{studentName}</div>
              <div className="text-[0.6875rem] text-slate-400">{studentCode}</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => {
              logoutStudentSession();
              navigate('/', { replace: true });
            }}
            className="text-xs text-red-600 hover:underline ml-1 hidden sm:inline"
          >
            {t('common.logout', 'Logout')}
          </button>
        </div>
      </div>
    </header>
  );
}
