import React from 'react';
import { Search, Bell, Menu, User, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LanguageToggle from '../components/LanguageToggle';
import { useLanguage } from '../context/LanguageContext';
import { reportStaffSignOut } from '../utils/staffSession';

export default function TeacherTopbar({ onToggleSidebar, breadcrumb }) {
  const navigate = useNavigate();
  const { t } = useLanguage();

  let teacherName = 'Mr. Perera';
  try {
    const stored = localStorage.getItem('user');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed?.name) teacherName = parsed.name;
    }
  } catch {
    // ignore parse errors
  }

  return (
    <header className="h-16 bg-white/85 backdrop-blur-md border-b border-[#EDE5F5] flex items-center justify-between gap-3 px-4 sm:px-6 sticky top-0 z-20 shadow-xs">
      {/* Left: Collapse Button & Breadcrumbs */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-[#352052] hover:bg-[#F7F4FC] transition-colors"
          title="Toggle Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="text-xs text-slate-500 font-medium hidden sm:flex items-center gap-1.5">
          <span>{t('common.teacher', 'Teacher')}</span>
          <span className="text-slate-300">/</span>
          <span className="text-[#352052] font-semibold">{breadcrumb || 'Dashboard / My Overview'}</span>
        </div>
      </div>

      {/* Right: Search & Actions */}
      <div className="flex items-center gap-3">
        <span className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EDE5F5] text-[#6D28D9] text-[0.75rem] font-semibold border border-[#DDD6FE]">
          <Shield className="w-3 h-3" /> {t('common.assignedClassesOnly', 'Assigned Classes Only')}
        </span>

        {/* Search */}
        <div className="relative hidden lg:block w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={t('common.searchTeacher', 'Search my classes, students...')}
            className="w-full bg-[#F7F4FC] border border-[#EDE5F5] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#352052] placeholder:text-slate-400 focus:outline-none focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6]"
          />
        </div>

        <LanguageToggle variant="light" />

        {/* Notifications */}
        <button
          type="button"
          onClick={() => navigate('/teacher/comms/notifications')}
          className="relative p-2 rounded-lg text-[#352052] hover:bg-[#F7F4FC] transition-colors"
          title="Notifications (5)"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute -top-0.5 -right-0.5 min-w-[1.125rem] h-[1.125rem] px-1 bg-[#6D28D9] text-white text-[0.6875rem] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
            5
          </span>
        </button>

        {/* User Profile */}
        <div className="flex items-center gap-2 pl-2 border-l border-[#EDE5F5]">
          <button
            type="button"
            onClick={() => navigate('/teacher/account/profile')}
            className="flex items-center gap-2 hover:bg-[#F7F4FC] rounded-lg p-1 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-[#EDE5F5] text-[#6D28D9] flex items-center justify-center font-bold text-xs">
              <User className="w-4 h-4" />
            </div>
            <div className="hidden lg:block text-left">
              <div className="text-xs font-semibold text-slate-800 leading-tight">{teacherName}</div>
              <div className="text-[0.6875rem] text-slate-400">Assigned Teacher</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => {
              reportStaffSignOut();
              localStorage.clear();
              navigate('/', { replace: true });
            }}
            className="text-xs text-red-600 hover:underline ml-2 hidden sm:inline"
          >
            {t('common.logout', 'Logout')}
          </button>
        </div>
      </div>
    </header>
  );
}
