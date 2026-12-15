import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import TeacherSidebar from './TeacherSidebar';
import TeacherTopbar from './TeacherTopbar';
import { TEACHER_NAV } from './navConfig';
import { TeacherProvider } from '../context/TeacherContext';
import '../styles/edvoraTheme.css';
import { usePageMeta } from '../utils/seo';

export default function TeacherLayout() {
  usePageMeta({ title: 'Teacher Portal', noindex: true });
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Auth check: redirect to admin login if no admin token
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const userStr = localStorage.getItem('user');
    if (!token || !userStr) {
      navigate('/admin/login', { replace: true });
    }
  }, [navigate]);

  let currentTitle = 'Dashboard';
  for (const group of TEACHER_NAV) {
    const found = group.tabs.find((t) => location.pathname === t.path);
    if (found) {
      currentTitle = found.title === group.title ? group.title : `${group.title} / ${found.title}`;
      break;
    }
  }

  return (
    <TeacherProvider>
      <div className="edvora-portal-theme min-h-screen bg-[#F7F4FC] flex font-sans antialiased text-[#475569]">
        <TeacherSidebar collapsed={collapsed} />
        <div
          className={`flex-1 flex flex-col transition-all duration-200 min-h-screen ${
            collapsed ? 'pl-20' : 'pl-[260px]'
          }`}
        >
          <TeacherTopbar
            onToggleSidebar={() => setCollapsed(!collapsed)}
            breadcrumb={currentTitle}
          />
          <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </TeacherProvider>
  );
}
