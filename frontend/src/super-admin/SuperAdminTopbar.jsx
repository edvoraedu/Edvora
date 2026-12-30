import React from 'react';
import { Search, Bell, Menu, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LanguageToggle from '../components/LanguageToggle';
import { useLanguage } from '../context/LanguageContext';
import { reportStaffSignOut } from '../utils/staffSession';

export default function SuperAdminTopbar({ onToggleSidebar, breadcrumb }) {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <header className="h-16 bg-white/85 backdrop-blur-md border-b border-[#EDE5F5] flex items-center justify-between gap-3 px-4 sm:px-6 sticky top-0 z-20 shadow-xs">
      {/* Left: Collapse Button & Breadcrumbs */}
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-[#352052] hover:bg-[#F7F4FC] transition-colors"
          title="Toggle Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="text-xs text-[#475569] font-medium hidden sm:flex items-center gap-1.5">
          <span>{t('common.superAdmin', 'Super Admin')}</span>
          <span className="text-[#C4B5FD]">/</span>
          <span className="text-[#352052] font-semibold">{breadcrumb || 'Dashboard'}</span>
        </div>
      </div>

      {/* Center / Right: Search & Actions */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="relative hidden lg:block w-64 xl:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8B5CF6]" />
          <input
            type="text"
            placeholder={t('common.searchAdmin', 'Search anything across institute...')}
            className="w-full bg-[#F7F4FC] border border-[#EDE5F5] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#352052] placeholder:text-[#475569]/60 focus:outline-none focus:border-[#6D28D9] focus:ring-1 focus:ring-[#8B5CF6]"
          />
        </div>

        <LanguageToggle variant="light" />

        {/* Notifications */}
        <button
          onClick={() => navigate('/super-admin/communication/notifications')}
          className="relative p-2 rounded-lg text-[#352052] hover:bg-[#F7F4FC] transition-colors"
          title="Notifications"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#8B5CF6] rounded-full ring-2 ring-white"></span>
        </button>

        {/* User Profile */}
        <div className="flex items-center gap-2 pl-2 border-l border-[#EDE5F5]">
          <div className="w-8 h-8 rounded-full bg-[#EDE5F5] text-[#6D28D9] flex items-center justify-center font-bold text-xs">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden lg:block text-left">
            <div className="text-xs font-semibold text-[#352052] leading-tight">Admin Executive</div>
            <div className="text-[0.6875rem] text-[#475569]">Owner / Super Admin</div>
          </div>
          <button
            onClick={() => {
              reportStaffSignOut();
              localStorage.clear();
              navigate('/', { replace: true });
            }}
            className="text-xs text-rose-600 hover:underline ml-2 hidden sm:inline font-medium"
          >
            {t('common.logout', 'Logout')}
          </button>
        </div>
      </div>
    </header>
  );
}
