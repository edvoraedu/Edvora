import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Users,
  Wallet,
  Megaphone,
  MessageSquare,
} from 'lucide-react';
import { TEACHER_NAV } from '../navConfig';
import { useLanguage } from '../../context/LanguageContext';
import { ContentView } from './modules/WorkspaceAndContentViews';
import { StudentsView } from './modules/TimetableAndStudentViews';
import TeacherClassesHub from './modules/TeacherClassesHub';
import { AttendanceView } from './modules/AttendanceAndAssignmentViews';
import { ExamsView, PerformanceView } from './modules/ExamsAndPerformanceViews';
import { FeesView, CommsView, CertsView, AccountView } from './modules/FeesCommsCertsAccountViews';

const FALLBACK_GROUP_TITLES = {
  workspace: 'My Classes',
  content: 'My Classes',
  timetable: 'My Classes',
  assignments: 'My Classes',
  students: 'Students & Fees',
  fees: 'Students & Fees',
  comms: 'Messages & Notices',
  account: 'My Account',
  attendance: 'Attendance',
  exams: 'Exams',
  performance: 'Performance',
  certs: 'Certificates',
};

function PillBar({ items, activeId, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-sm">
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeId === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
              active
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const STUDENTS_FEES_TABS = [
  { id: 'my-students', label: 'My Students', icon: Users, group: 'students' },
  { id: 'profiles', label: 'Student Profiles', icon: Users, group: 'students' },
  { id: 'parents', label: 'Parent Details', icon: Users, group: 'students' },
  { id: 'fee-status', label: 'Class Fee Status', icon: Wallet, group: 'fees' },
  { id: 'pending', label: 'Outstanding Fees', icon: Wallet, group: 'fees' },
  { id: 'history', label: 'Payment History', icon: Wallet, group: 'fees' },
];

function resolveStudentsFeesTab(moduleId, subtab) {
  if (moduleId === 'fees') {
    if (subtab === 'pending' || subtab === 'history' || subtab === 'fee-status') return subtab;
    return 'fee-status';
  }
  const match = STUDENTS_FEES_TABS.find((t) => t.id === subtab);
  return match ? match.id : 'my-students';
}

function TeacherStudentsAndFeesHub({ moduleId, subtab }) {
  const [activeTab, setActiveTab] = useState(() => resolveStudentsFeesTab(moduleId, subtab));

  useEffect(() => {
    setActiveTab(resolveStudentsFeesTab(moduleId, subtab));
  }, [moduleId, subtab]);

  const current = STUDENTS_FEES_TABS.find((t) => t.id === activeTab) || STUDENTS_FEES_TABS[0];

  return (
    <div className="space-y-4">
      <PillBar items={STUDENTS_FEES_TABS} activeId={activeTab} onChange={setActiveTab} />
      {current.group === 'fees' ? (
        <FeesView subtab={activeTab} />
      ) : (
        <StudentsView subtab={activeTab} />
      )}
    </div>
  );
}

const COMMS_TABS = [
  { id: 'announcements', label: 'Class Announcements', icon: Megaphone },
  { id: 'messages', label: 'Student Messages', icon: MessageSquare },
];

function TeacherCommsHub({ subtab }) {
  const [activeTab, setActiveTab] = useState(subtab === 'messages' ? 'messages' : 'announcements');

  useEffect(() => {
    if (subtab === 'messages' || subtab === 'announcements') {
      setActiveTab(subtab);
    }
  }, [subtab]);

  return (
    <div className="space-y-4">
      <PillBar items={COMMS_TABS} activeId={activeTab} onChange={setActiveTab} />
      <CommsView subtab={activeTab} />
    </div>
  );
}

const VIEW_MAP = {
  workspace: TeacherClassesHub,
  content: TeacherClassesHub,
  timetable: TeacherClassesHub,
  assignments: TeacherClassesHub,
  students: TeacherStudentsAndFeesHub,
  fees: TeacherStudentsAndFeesHub,
  comms: TeacherCommsHub,
  account: AccountView,
  attendance: AttendanceView,
  exams: ExamsView,
  performance: PerformanceView,
  certs: CertsView,
};

export default function TeacherModulePage({ moduleId }) {
  const { subtab } = useParams();
  const { lang, t } = useLanguage();
  const si = lang === 'si';
  const group = TEACHER_NAV.find((g) => g.id === moduleId);
  const activeSubtab = subtab || group?.tabs[0]?.id || '';
  const currentTab = group?.tabs.find((tab) => tab.id === activeSubtab) || group?.tabs[0];

  const ViewComponent = VIEW_MAP[moduleId] || ContentView;
  const fallbackTitle = FALLBACK_GROUP_TITLES[moduleId] || 'Teacher Portal';
  const pageTitle = group ? t(`teacher.nav.${group.id}`, group.title) : fallbackTitle;
  const tabTitle = currentTab ? t(`teacher.nav.${currentTab.id}`, currentTab.title) : '';
  const showSubTitle = group && group.tabs.length > 1 && tabTitle && tabTitle !== pageTitle;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          {showSubTitle ? `${pageTitle} › ${tabTitle}` : pageTitle}
        </h1>
        <p className="text-xs text-slate-500">
          {si
            ? 'ගුරු පිවිසුම — ඔබට පවරා ඇති පන්ති සහ ශිෂ්‍යයින් සඳහා පමණි.'
            : 'Restricted Teacher Portal — scoped to your assigned classes and students.'}
        </p>
      </div>

      {ViewComponent ? <ViewComponent moduleId={moduleId} subtab={activeSubtab} /> : null}
    </div>
  );
}
