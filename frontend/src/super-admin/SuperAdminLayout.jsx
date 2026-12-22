import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import SuperAdminSidebar from './SuperAdminSidebar';
import SuperAdminTopbar from './SuperAdminTopbar';
import { SUPER_ADMIN_NAV } from './navConfig';
import { useLanguage } from '../context/LanguageContext';
import './superAdminTheme.css';
import { usePageMeta } from '../utils/seo';
import usePortalScale from '../utils/usePortalScale';

export default function SuperAdminLayout() {
  usePageMeta({ title: 'Admin Portal', noindex: true });
  usePortalScale();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Auth check: redirect to super-admin login if not authenticated, or operator portal for site_operator
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const userStr = localStorage.getItem('user');
    if (!token || !userStr) {
      navigate('/admin/login', { replace: true });
      return;
    }
    try {
      const parsed = JSON.parse(userStr);
      if (String(parsed?.role || '').toLowerCase() === 'site_operator') {
        navigate('/operator/dashboard/overview', { replace: true });
      }
    } catch {
      // Ignore malformed localStorage user
    }
  }, [navigate]);

  // Find active tab title for breadcrumbs
  let currentTitle = t('admin.nav.overview', 'Overview');
  for (const group of SUPER_ADMIN_NAV) {
    const found = group.tabs.find(tab => location.pathname === tab.path);
    if (found) {
      const groupTitle = t(`admin.nav.${group.id}`, group.title);
      const tabTitle = t(`admin.nav.${found.id}`, found.title);
      currentTitle = group.tabs.length === 1 ? groupTitle : `${groupTitle} / ${tabTitle}`;
      break;
    }
  }

  return (
    <div className="super-admin-theme min-h-screen bg-[#F7F4FC] flex font-sans antialiased text-[#475569]">
      <SuperAdminSidebar
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
      <div
        className={`flex-1 min-w-0 flex flex-col transition-all duration-200 min-h-screen ${
          collapsed ? 'md:pl-20' : 'md:pl-[16.25rem]'
        }`}
      >
        <SuperAdminTopbar
          onToggleSidebar={() =>
            window.innerWidth < 768 ? setMobileOpen(true) : setCollapsed(!collapsed)
          }
          breadcrumb={currentTitle}
        />
        <main className="flex-1 min-w-0 p-4 sm:p-6 xl:p-8 max-w-[112rem] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
