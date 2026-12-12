import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, NavLink, useNavigate } from 'react-router-dom';
import { Home, BookOpen, FileText, CreditCard } from 'lucide-react';
import StudentSidebar from './StudentSidebar';
import StudentTopbar from './StudentTopbar';
import { STUDENT_NAV } from './navConfig';
import '../styles/edvoraTheme.css';
import { usePageMeta } from '../utils/seo';

export default function StudentLayout() {
  usePageMeta({ title: 'Student Portal', noindex: true });
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Auth check: redirect to student login if not authenticated
  useEffect(() => {
    const token = localStorage.getItem('studentToken');
    const userStr = localStorage.getItem('studentUser');
    if (!token || !userStr) {
      navigate('/student/login', { replace: true });
    }
  }, [navigate]);

  let currentTitle = 'මුල් පිටුව / ඉගෙනුම් සාරාංශය';
  for (const group of STUDENT_NAV) {
    const found = group.tabs.find((t) => location.pathname === t.path);
    if (found) {
      currentTitle = `${group.title} / ${found.title}`;
      break;
    }
  }

  return (
    <div lang="si" className="edvora-portal-theme min-h-screen bg-[#F7F4FC] flex font-sans antialiased text-[#475569] pb-16 md:pb-0">
      <StudentSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div
        className={`flex-1 flex flex-col transition-all duration-200 min-h-screen ${
          collapsed ? 'md:pl-[76px]' : 'md:pl-[260px]'
        }`}
      >
        <StudentTopbar
          onToggleSidebar={() => setCollapsed(!collapsed)}
          onOpenMobile={() => setMobileOpen(true)}
          breadcrumb={currentTitle}
        />
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Nav: Home · Learning · Assignments · Fees */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#EDE5F5] flex items-center justify-around py-2 z-30 md:hidden">
        {[
          { to: '/student/dashboard/overview', label: 'Home', icon: Home },
          { to: '/student/learning/courses', label: 'Learning', icon: BookOpen },
          { to: '/student/assignments/pending', label: 'Assignments', icon: FileText },
          { to: '/student/payments/fees', label: 'Fees', icon: CreditCard },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 text-[11px] font-semibold ${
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
