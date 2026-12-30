import React, { useState, useEffect, useCallback } from 'react';
import ZoraCredit from '../components/common/ZoraCredit';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpenCheck,
  CreditCard,
  Receipt,
  LogOut,
  Menu,
  ShieldCheck,
  X,
  UserPlus,
} from 'lucide-react';
import { reportStaffSignOut } from '../utils/staffSession';
import BrandLogo from '../components/BrandLogo';
import { staffApi } from '../utils/videoApi';
import '../super-admin/superAdminTheme.css';
import { usePageMeta } from '../utils/seo';
import usePortalScale from '../utils/usePortalScale';

const OPERATOR_NAV = [
  { id: 'overview', label: 'Operator Dashboard', sub: 'Queue', path: '/operator/dashboard/overview', icon: LayoutDashboard },
  { id: 'registrations', label: 'Student Registrations', path: '/operator/registrations', icon: Users, countKey: 'pendingRegistrations' },
  { id: 'enrollments', label: 'Course Approvals', path: '/operator/enrollments', icon: BookOpenCheck, countKey: 'pendingEnrollments' },
  { id: 'add-to-class', label: 'Add Student to Class', path: '/operator/add-to-class', icon: UserPlus },
  { id: 'slips', label: 'Fee & Slip Approvals', path: '/operator/slips', icon: CreditCard, countKey: 'pendingSlips' },
  { id: 'receipts', label: 'Receipts', path: '/operator/receipts', icon: Receipt },
];

export default function OperatorLayout() {
  usePageMeta({ title: 'Site Operator Portal', noindex: true });
  usePortalScale();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [operatorUser, setOperatorUser] = useState(null);
  const [queueCounts, setQueueCounts] = useState({
    pendingRegistrations: 0,
    pendingEnrollments: 0,
    pendingSlips: 0,
  });
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const userStr = localStorage.getItem('user');
    if (!token || !userStr) {
      navigate('/operator/login', { replace: true });
      return;
    }
    try {
      const parsed = JSON.parse(userStr);
      const role = String(parsed?.role || '').toLowerCase();
      if (!['site_operator', 'super_admin', 'admin'].includes(role)) {
        navigate('/operator/login', { replace: true });
        return;
      }
      setOperatorUser(parsed);
    } catch {
      navigate('/operator/login', { replace: true });
    }
  }, [navigate]);

  const refreshCounts = useCallback(async () => {
    try {
      const [regRes, enrollRes, slipsRes] = await Promise.all([
        staffApi('/super-admin/registrations?status=Pending&limit=1').catch(() => null),
        staffApi('/super-admin/enrollments/pending').catch(() => null),
        staffApi('/students/finance/slips?status=Pending').catch(() => null),
      ]);
      setQueueCounts({
        pendingRegistrations: regRes?.pagination?.total ?? regRes?.statusCounts?.Pending ?? 0,
        pendingEnrollments: Array.isArray(enrollRes?.data) ? enrollRes.data.length : 0,
        pendingSlips: slipsRes?.counts?.Pending ?? (Array.isArray(slipsRes?.data) ? slipsRes.data.length : 0),
      });
    } catch {
      // Ignore transient count refresh errors
    }
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts, location.pathname]);

  const handleLogout = () => {
    reportStaffSignOut();
    localStorage.removeItem('adminToken');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userType');
    navigate('/', { replace: true });
  };

  const activeNav = OPERATOR_NAV.find((n) => location.pathname.startsWith(n.path)) || OPERATOR_NAV[0];

  const SidebarBody = ({ isMobile = false }) => (
    <>
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo alt="EDVORA" className="w-9 h-9 rounded-xl object-cover shrink-0 ring-1 ring-white/20" />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="font-extrabold text-sm tracking-tight text-white truncate">EDVORA</div>
              <div className="text-[0.6875rem] font-bold text-violet-300 uppercase tracking-wider">Site Operator</div>
            </div>
          )}
        </div>
        {isMobile && (
          <button type="button" onClick={() => setMobileOpen(false)} className="p-1.5 text-slate-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="px-3 pt-4 pb-1">
        {(!collapsed || isMobile) && (
          <div className="px-3 pb-2 text-[0.6875rem] font-bold uppercase tracking-wider text-slate-400">
            Operations Menu
          </div>
        )}
        <nav className="space-y-1">
          {OPERATOR_NAV.map((item) => {
            const Icon = item.icon;
            const badgeCount = item.countKey ? queueCounts[item.countKey] : 0;
            return (
              <NavLink
                key={item.id}
                to={item.path}
                onClick={() => isMobile && setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-950/40'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {(!collapsed || isMobile) && (
                    <span className="truncate">
                      {item.label}
                      {item.sub ? <span className="ml-1 text-[0.6875rem] opacity-75">({item.sub})</span> : null}
                    </span>
                  )}
                </span>
                {(!collapsed || isMobile) && badgeCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[0.6875rem] font-bold bg-amber-400 text-slate-900 shrink-0">
                    {badgeCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-3 border-t border-white/10 space-y-2">
        {(!collapsed || isMobile) && operatorUser && (
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-[0.75rem]">
            <div className="font-bold text-white truncate">{operatorUser.name}</div>
            <div className="text-slate-400 truncate">{operatorUser.email}</div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
        <div className="pt-2 border-t border-white/10 flex justify-center">
          <ZoraCredit variant="sidebar" compact={collapsed && !isMobile} />
        </div>
      </div>
    </>
  );

  return (
    <div className="super-admin-theme min-h-screen bg-[#F7F4FC] flex font-sans antialiased text-[#475569]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex fixed top-0 left-0 bottom-0 z-30 bg-[#1B0D35] text-white flex-col transition-all duration-200 border-r border-white/10 ${
          collapsed ? 'w-20' : 'w-[16.25rem]'
        }`}
      >
        <SidebarBody />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[85vw] bg-[#1B0D35] text-white flex flex-col z-50">
            <SidebarBody isMobile />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className={`flex-1 min-w-0 flex flex-col transition-all duration-200 min-h-screen ${collapsed ? 'md:pl-20' : 'md:pl-[16.25rem]'}`}>
        <header className="h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => (window.innerWidth < 768 ? setMobileOpen(true) : setCollapsed((c) => !c))}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Toggle sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs font-semibold text-slate-500">
              Site Operator <span className="mx-1 text-slate-300">/</span>{' '}
              <span className="text-slate-900 font-bold">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              {operatorUser?.name || 'Site Operator'}
            </span>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 xl:p-8 max-w-[112rem] w-full mx-auto">
          <Outlet context={{ queueCounts, refreshCounts }} />
        </main>
      </div>
    </div>
  );
}
