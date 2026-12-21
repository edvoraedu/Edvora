import React, { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation, NavLink, useNavigate } from 'react-router-dom';
import { Home, GraduationCap, CreditCard, Bell, UserCircle } from 'lucide-react';
import StudentSidebar from './StudentSidebar';
import StudentTopbar from './StudentTopbar';
import { STUDENT_NAV } from './navConfig';
import { useLanguage } from '../context/LanguageContext';
import '../styles/edvoraTheme.css';
import { usePageMeta } from '../utils/seo';
import usePortalScale from '../utils/usePortalScale';
import API_CONFIG from '../config/api';
import {
  SESSION_REVOKED_EVENT,
  handleStudentSessionRevoked,
  isSessionRevokedCode,
} from '../utils/studentSession';

export default function StudentLayout() {
  usePageMeta({ title: 'Student Portal', noindex: true });
  usePortalScale();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const lastCheckRef = useRef(0);

  // Auth & Single-Device Session Lock guard
  useEffect(() => {
    const token = localStorage.getItem('studentToken');
    const userStr = localStorage.getItem('studentUser');
    if (!token || !userStr) {
      navigate('/student/login', { replace: true });
      return undefined;
    }

    let cancelled = false;

    const verifySession = async (force = false) => {
      const currentToken = localStorage.getItem('studentToken');
      if (!currentToken) {
        if (!cancelled) navigate('/student/login', { replace: true });
        return;
      }
      const now = Date.now();
      if (!force && now - lastCheckRef.current < 3000) return;
      lastCheckRef.current = now;

      try {
        const res = await fetch(`${API_CONFIG.API_URL}/students/auth/session-check`, {
          headers: { Authorization: `Bearer ${currentToken}` },
        });
        if (cancelled) return;
        if (res.status === 401) {
          let data = {};
          try {
            data = await res.json();
          } catch {
            // ignore
          }
          if (isSessionRevokedCode(data.code)) {
            handleStudentSessionRevoked(data);
          }
        }
      } catch {
        // Ignore transient network hiccups; next heartbeat retries automatically
      }
    };

    const onRevoked = () => {
      if (!cancelled) navigate('/student/login', { replace: true });
    };

    const onVisibilityOrFocus = () => {
      if (!document.hidden) verifySession(false);
    };

    window.addEventListener(SESSION_REVOKED_EVENT, onRevoked);
    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);

    verifySession(true);
    const timer = setInterval(() => {
      if (!document.hidden) verifySession(false);
    }, 15000);

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener(SESSION_REVOKED_EVENT, onRevoked);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, [navigate]);

  let currentTitle = t('student.nav.dashboard', 'Dashboard');
  for (const group of STUDENT_NAV) {
    const found = group.tabs.find((tab) => location.pathname === tab.path);
    if (found) {
      const groupTitle = t(`student.nav.${group.id}`, group.title);
      const tabTitle = t(`student.nav.${found.id}`, found.title);
      currentTitle = found.title === group.title ? groupTitle : `${groupTitle} / ${tabTitle}`;
      break;
    }
  }

  return (
    <div lang={lang} className="edvora-portal-theme min-h-screen bg-[#F7F4FC] flex font-sans antialiased text-[#475569] pb-16 md:pb-0">
      <StudentSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div
        className={`flex-1 flex flex-col transition-all duration-200 min-h-screen ${
          collapsed ? 'md:pl-[4.75rem]' : 'md:pl-[16.25rem]'
        }`}
      >
        <StudentTopbar
          onToggleSidebar={() => setCollapsed(!collapsed)}
          onOpenMobile={() => setMobileOpen(true)}
          breadcrumb={currentTitle}
        />
        <main className="flex-1 min-w-0 p-4 sm:p-6 xl:p-8 max-w-[112rem] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Nav: Home · Subjects · Payments · Alerts · Account */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#EDE5F5] flex items-center justify-around py-2 z-30 md:hidden">
        {[
          { to: '/student/dashboard/overview', label: 'Home', icon: Home },
          { to: '/student/learning/subjects', label: 'Subjects', icon: GraduationCap },
          { to: '/student/payments/fees', label: 'Payments', icon: CreditCard },
          { to: '/student/notifications/announcements', label: 'Alerts', icon: Bell },
          { to: '/student/account/profile', label: 'Account', icon: UserCircle },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 text-[0.75rem] font-semibold ${
                  isActive ? 'text-[#6D28D9]' : 'text-slate-500'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
