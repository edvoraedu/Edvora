import React, { useState, useEffect } from 'react';
import ZoraCredit from '../components/common/ZoraCredit';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, BookOpenCheck, X } from 'lucide-react';
import { STUDENT_NAV } from './navConfig';
import edvoraLogo from '../images/logo.jpg';
import { useLanguage } from '../context/LanguageContext';

export default function StudentSidebar({ collapsed, mobileOpen, onCloseMobile }) {
  const { t } = useLanguage();
  const location = useLocation();
  const [openGroup, setOpenGroup] = useState(() => {
    const current = STUDENT_NAV.find((g) => location.pathname.startsWith(g.basePath));
    return current ? current.id : 'dashboard';
  });

  useEffect(() => {
    const current = STUDENT_NAV.find((g) => location.pathname.startsWith(g.basePath));
    if (current) setOpenGroup(current.id);
  }, [location.pathname]);

  const toggleGroup = (id) => {
    setOpenGroup((prev) => (prev === id ? null : id));
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-900/40 z-30 md:hidden"
        />
      )}
      <aside
        className={`fixed top-0 left-0 bottom-0 bg-[#241044] border-r border-[#352052] z-40 flex flex-col transition-all duration-200 shadow-xl ${
          collapsed ? 'md:w-[4.75rem]' : 'md:w-[16.25rem]'
        } w-[16.25rem] ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#352052] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={edvoraLogo}
              alt="Edvora Logo"
              className="w-9 h-9 rounded-xl object-cover ring-2 ring-[#6D28D9]/50 shadow-md shadow-[#6D28D9]/40 shrink-0"
            />
            {!collapsed && (
              <div className="min-w-0">
                <h1 className="font-extrabold text-[0.9375rem] text-white tracking-tight leading-none truncate">
                  EDVORA
                </h1>
                <span className="text-[0.6875rem] font-semibold text-[#C4B5FD] uppercase tracking-widest">
                  Student Portal
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-[#C4B5FD] hover:bg-[#352052] md:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav Menu */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1 text-sm font-medium">
          {STUDENT_NAV.map((group) => {
            const Icon = group.icon;
            const isGroupActive = location.pathname.startsWith(group.basePath);
            const isOpen = openGroup === group.id;

            if (group.tabs.length === 1) {
              return (
                <NavLink
                  key={group.id}
                  to={group.tabs[0].path}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-[#6D28D9] text-white font-semibold shadow-sm'
                        : 'text-[#EDE5F5]/85 hover:bg-[#352052] hover:text-white'
                    }`
                  }
                  title={collapsed ? group.title : undefined}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate text-[0.8125rem]">{t(`student.nav.${group.id}`, group.title)}</span>}
                </NavLink>
              );
            }

            return (
              <div key={group.id} className="select-none">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg transition-colors ${
                    isGroupActive
                      ? 'bg-[#352052] text-white font-semibold'
                      : 'text-[#EDE5F5]/85 hover:bg-[#352052] hover:text-white'
                  }`}
                  title={collapsed ? t(`student.nav.${group.id}`, group.title) : undefined}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isGroupActive ? 'text-[#C4B5FD]' : 'text-[#C4B5FD]/70'
                      }`}
                    />
                    {!collapsed && <span className="truncate text-[0.8125rem]">{t(`student.nav.${group.id}`, group.title)}</span>}
                  </div>
                  {!collapsed &&
                    (isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#C4B5FD]/70 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#C4B5FD]/70 shrink-0" />
                    ))}
                </button>

                {!collapsed && isOpen && (
                  <div className="mt-0.5 ml-3 pl-3 border-l border-[#352052] space-y-0.5 py-0.5">
                    {group.tabs.map((tab) => (
                      <NavLink
                        key={tab.id}
                        to={tab.path}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          `block px-2.5 py-1.5 rounded-md text-[0.7812rem] transition-colors ${
                            isActive
                              ? 'bg-[#6D28D9] text-white font-medium shadow-sm'
                              : 'text-[#EDE5F5]/75 hover:text-white hover:bg-[#352052]'
                          }`
                        }
                      >
                        {t(`student.nav.${group.id}.${tab.id}`, tab.title)}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-3 border-t border-[#352052] flex justify-center shrink-0">
          <ZoraCredit variant="sidebar" compact={collapsed} />
        </div>
      </aside>
    </>
  );
}
