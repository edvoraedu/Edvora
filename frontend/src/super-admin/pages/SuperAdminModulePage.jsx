import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { SUPER_ADMIN_NAV } from '../navConfig';
import { useLanguage } from '../../context/LanguageContext';
import {
  Download,
  Plus,
  Users,
  UserCheck,
  Tag,
  GraduationCap,
  BookOpen,
  Calendar,
  DollarSign,
  CreditCard,
  AlertCircle,
  FileText,
  Megaphone,
  Bell,
  MessageSquare,
  Video,
  Unlock,
  BarChart3,
  Building2,
  Settings,
  ShieldCheck,
  Database,
  Activity,
} from 'lucide-react';
import InstituteProfileView from '../components/InstituteProfileView';
import AcademicYearsView from '../components/AcademicYearsView';
import GradesAndLevelsView from '../components/GradeSubjectsView';
import SubjectsView from '../components/GradeSubjectsView';
import AllUsersView from '../components/AllUsersView';
import StudentManagementView from '../components/StudentManagementView';
import RoleDirectoryView from '../components/RoleDirectoryView';
import TeacherAccountsView from '../components/TeacherAccountsView';
import UserInvitationsView from '../components/UserInvitationsView';
import ParentManagementView from '../components/ParentManagementView';
import RolesPermissionsView from '../components/RolesPermissionsView';
import AllClassesView from '../components/AllClassesView';
import TeacherAllocationView from '../components/TeacherAllocationView';
import TimetableManagementView from '../components/TimetableManagementView';
import NewApplicationsView from '../components/NewApplicationsView';
import StudentRegistrationView from '../components/StudentRegistrationView';
import EnrollmentManagementView from '../components/EnrollmentManagementView';
import EnrollmentHistoryView from '../components/EnrollmentHistoryView';
import FinanceDashboardView from '../components/FinanceDashboardView';
import FeeStructuresView from '../components/FeeStructuresView';
import StudentFeeManagementView from '../components/StudentFeeManagementView';
import PaymentCollectionView from '../components/PaymentCollectionView';
import OutstandingPaymentsView from '../components/OutstandingPaymentsView';
import InvoicesReceiptsView from '../components/InvoicesReceiptsView';
import ExpensesView from '../components/ExpensesView';
import IncomeRevenueView from '../components/IncomeRevenueView';
import FinancialReportsView from '../components/FinancialReportsView';
import AnnouncementsView from '../components/AnnouncementsView';
import NotificationsView from '../components/NotificationsView';
import SmsManagementView from '../components/SmsManagementView';
import StudentAnalyticsView from '../components/StudentAnalyticsView';
import TeacherAnalyticsView from '../components/TeacherAnalyticsView';
import ActivityLogsView from '../components/ActivityLogsView';
import FailedLoginAttemptsView from '../components/FailedLoginAttemptsView';
import GeneralSettingsView from '../components/GeneralSettingsView';
import BackupRestoreView from '../components/BackupRestoreView';
import VideoMonitoringView from '../components/VideoMonitoringView';
import RegisteredStudentsView from '../components/RegisteredStudentsView';
import PromoCodesView from '../components/PromoCodesView';
import TeacherInsightsView from '../components/TeacherInsightsView';
import VideoUnlockView from '../components/VideoUnlockView';
import SiteOperatorsView from '../components/SiteOperatorsView';

function HubShell({ title, subtitle, tabs, activeId, onChange, children }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-sm">
        {tabs.map((item) => {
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
      {children}
    </div>
  );
}

const STUDENTS_TABS = [
  { id: 'students', label: 'Registered Students', icon: Users },
  { id: 'invitations', label: 'Student Approvals', icon: UserCheck },
  { id: 'promo-codes', label: 'Promo Codes', icon: Tag },
];

function StudentsHub({ initialTab }) {
  const valid = STUDENTS_TABS.map((t) => t.id);
  const [active, setActive] = useState(valid.includes(initialTab) ? initialTab : 'students');
  useEffect(() => {
    if (valid.includes(initialTab)) setActive(initialTab);
  }, [initialTab]);

  return (
    <HubShell
      title="Students & Admissions"
      subtitle="Manage registered students, approvals, payment status, and promo codes in one place."
      tabs={STUDENTS_TABS}
      activeId={active}
      onChange={setActive}
    >
      {active === 'students' && <RegisteredStudentsView />}
      {active === 'invitations' && <UserInvitationsView />}
      {active === 'promo-codes' && <PromoCodesView />}
    </HubShell>
  );
}

const TEACHERS_TABS = [
  { id: 'teachers', label: 'Teachers', icon: GraduationCap },
  { id: 'teacher-insights', label: 'Teacher Insights', icon: BarChart3 },
  { id: 'grades', label: 'Grades & Subjects', icon: BookOpen },
  { id: 'allocation', label: 'Assign Teachers', icon: UserCheck },
  { id: 'classes', label: 'All Classes', icon: Calendar },
  { id: 'staff', label: 'Staff', icon: Users },
  { id: 'operators', label: 'Site Operators', icon: ShieldCheck },
];

function TeachersAcademicsHub({ initialTab }) {
  const valid = TEACHERS_TABS.map((t) => t.id);
  const [active, setActive] = useState(valid.includes(initialTab) ? initialTab : 'teachers');
  useEffect(() => {
    if (valid.includes(initialTab)) setActive(initialTab);
  }, [initialTab]);

  return (
    <HubShell
      title="Teachers & Academics"
      subtitle="Manage teacher accounts, insights, grades, subjects, and classes."
      tabs={TEACHERS_TABS}
      activeId={active}
      onChange={setActive}
    >
      {active === 'teachers' && <TeacherAccountsView />}
      {active === 'teacher-insights' && <TeacherInsightsView />}
      {active === 'grades' && <GradesAndLevelsView />}
      {active === 'allocation' && <TeacherAllocationView />}
      {active === 'classes' && <AllClassesView />}
      {active === 'staff' && <RoleDirectoryView roleType="staff" />}
      {active === 'operators' && <SiteOperatorsView />}
    </HubShell>
  );
}

const FINANCE_TABS = [
  { id: 'dashboard', label: 'Overview & Slips', icon: DollarSign },
  { id: 'student-fees', label: 'Student Fees', icon: CreditCard },
  { id: 'outstanding', label: 'Outstanding & Invoices', icon: AlertCircle },
  { id: 'reports', label: 'Income, Expenses & Reports', icon: FileText },
];

function FinanceHub({ initialTab }) {
  const mapTab = (t) => {
    if (t === 'student-fees') return 'student-fees';
    if (t === 'outstanding' || t === 'invoices') return 'outstanding';
    if (t === 'income' || t === 'expenses' || t === 'reports') return 'reports';
    return 'dashboard';
  };
  const [active, setActive] = useState(() => mapTab(initialTab));
  const [reportSub, setReportSub] = useState(() =>
    ['income', 'expenses', 'reports'].includes(initialTab) ? initialTab : 'income'
  );
  const [outSub, setOutSub] = useState(() => (initialTab === 'invoices' ? 'invoices' : 'outstanding'));
  const [dashSub, setDashSub] = useState(() => (initialTab === 'collection' ? 'collection' : 'dashboard'));

  useEffect(() => {
    setActive(mapTab(initialTab));
    if (initialTab === 'collection' || initialTab === 'dashboard') setDashSub(initialTab);
    if (initialTab === 'invoices' || initialTab === 'outstanding') setOutSub(initialTab);
    if (['income', 'expenses', 'reports'].includes(initialTab)) setReportSub(initialTab);
  }, [initialTab]);

  const subPill = (curr, setFn, items) => (
    <div className="flex flex-wrap gap-1.5">
      {items.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => setFn(id)}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            curr === id
              ? 'bg-violet-100 text-violet-700 font-semibold'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <HubShell
      title="Finance & Payments"
      subtitle="Fee approvals, student fee tracking, invoices, and financial reports."
      tabs={FINANCE_TABS}
      activeId={active}
      onChange={setActive}
    >
      {active === 'dashboard' && (
        <div className="space-y-4">
          {subPill(dashSub, setDashSub, [['dashboard', 'Finance Dashboard'], ['collection', 'Payment Collection']])}
          {dashSub === 'collection' ? <PaymentCollectionView /> : <FinanceDashboardView />}
        </div>
      )}
      {active === 'student-fees' && <StudentFeeManagementView />}
      {active === 'outstanding' && (
        <div className="space-y-4">
          {subPill(outSub, setOutSub, [['outstanding', 'Outstanding Payments'], ['invoices', 'Invoices & Receipts']])}
          {outSub === 'invoices' ? <InvoicesReceiptsView /> : <OutstandingPaymentsView />}
        </div>
      )}
      {active === 'reports' && (
        <div className="space-y-4">
          {subPill(reportSub, setReportSub, [
            ['income', 'Income & Revenue'],
            ['expenses', 'Expenses'],
            ['reports', 'Financial Reports'],
          ])}
          {reportSub === 'income' && <IncomeRevenueView />}
          {reportSub === 'expenses' && <ExpensesView />}
          {reportSub === 'reports' && <FinancialReportsView />}
        </div>
      )}
    </HubShell>
  );
}

const COMMS_TABS = [
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'sms', label: 'SMS Management', icon: MessageSquare },
];

function CommunicationHub({ initialTab }) {
  const valid = COMMS_TABS.map((t) => t.id);
  const [active, setActive] = useState(valid.includes(initialTab) ? initialTab : 'announcements');
  useEffect(() => {
    if (valid.includes(initialTab)) setActive(initialTab);
  }, [initialTab]);

  return (
    <HubShell
      title="Communication Center"
      subtitle="Send institute announcements, notifications, and SMS updates."
      tabs={COMMS_TABS}
      activeId={active}
      onChange={setActive}
    >
      {active === 'announcements' && <AnnouncementsView />}
      {active === 'notifications' && <NotificationsView />}
      {active === 'sms' && <SmsManagementView />}
    </HubShell>
  );
}

const MONITORING_TABS = [
  { id: 'videos', label: 'Video Monitoring', icon: Video },
  { id: 'video-unlocks', label: 'Special Video Access', icon: Unlock },
  { id: 'students', label: 'Student Analytics', icon: Users },
  { id: 'teachers', label: 'Teacher Analytics', icon: BarChart3 },
];

function MonitoringHub({ initialTab }) {
  const valid = MONITORING_TABS.map((t) => t.id);
  const [active, setActive] = useState(valid.includes(initialTab) ? initialTab : 'videos');
  useEffect(() => {
    if (valid.includes(initialTab)) setActive(initialTab);
  }, [initialTab]);

  return (
    <HubShell
      title="Video Monitoring & Analytics"
      subtitle="Track lesson playback, manage special student video access, and review analytics."
      tabs={MONITORING_TABS}
      activeId={active}
      onChange={setActive}
    >
      {active === 'videos' && <VideoMonitoringView />}
      {active === 'video-unlocks' && <VideoUnlockView />}
      {active === 'students' && <StudentAnalyticsView />}
      {active === 'teachers' && <TeacherAnalyticsView />}
    </HubShell>
  );
}

const SETTINGS_TABS = [
  { id: 'general', label: 'General Settings', icon: Settings },
  { id: 'profile', label: 'Institute Profile', icon: Building2 },
  { id: 'years', label: 'Academic Years', icon: Calendar },
  { id: 'backup', label: 'Backup & Restore', icon: Database },
  { id: 'logs', label: 'Activity Logs', icon: Activity },
  { id: 'failed', label: 'Failed Logins', icon: ShieldCheck },
];

function SettingsSecurityHub({ initialTab }) {
  const valid = SETTINGS_TABS.map((t) => t.id);
  const [active, setActive] = useState(valid.includes(initialTab) ? initialTab : 'general');
  useEffect(() => {
    if (valid.includes(initialTab)) setActive(initialTab);
  }, [initialTab]);

  return (
    <HubShell
      title="Settings & Security"
      subtitle="Configure institute profile, academic years, backups, and security audit logs."
      tabs={SETTINGS_TABS}
      activeId={active}
      onChange={setActive}
    >
      {active === 'general' && <GeneralSettingsView />}
      {active === 'profile' && <InstituteProfileView />}
      {active === 'years' && <AcademicYearsView />}
      {active === 'backup' && <BackupRestoreView />}
      {active === 'logs' && <ActivityLogsView />}
      {active === 'failed' && <FailedLoginAttemptsView />}
    </HubShell>
  );
}

export default function SuperAdminModulePage({ moduleId }) {
  const { subtab } = useParams();

  if (moduleId === 'admissions') {
    const mapped =
      subtab === 'registrations' || subtab === 'applications' || subtab === 'registration'
        ? 'students'
        : subtab === 'history'
          ? 'enrollment'
          : subtab || 'students';
    return <StudentsHub initialTab={mapped} />;
  }
  if (moduleId === 'users') {
    if (subtab === 'teachers' || subtab === 'staff' || subtab === 'operators') {
      return <TeachersAcademicsHub initialTab={subtab} />;
    }
    const mapped = subtab === 'invitations' ? 'invitations' : 'students';
    return <StudentsHub initialTab={mapped} />;
  }
  if (moduleId === 'academic' || moduleId === 'classes') {
    const academicTab = moduleId === 'classes'
      ? 'classes'
      : (['allocation', 'teacher-allocation'].includes(subtab) ? 'allocation' : 'grades');
    return <TeachersAcademicsHub initialTab={academicTab} />;
  }
  if (moduleId === 'finance') {
    return <FinanceHub initialTab={subtab || 'dashboard'} />;
  }
  if (moduleId === 'communication') {
    return <CommunicationHub initialTab={subtab || 'announcements'} />;
  }
  if (moduleId === 'reports') {
    return <MonitoringHub initialTab={subtab || 'videos'} />;
  }
  if (moduleId === 'settings' || moduleId === 'institute' || moduleId === 'security') {
    const mapped =
      moduleId === 'institute'
        ? subtab || 'profile'
        : moduleId === 'security'
          ? subtab || 'logs'
          : subtab || 'general';
    return <SettingsSecurityHub initialTab={mapped} />;
  }

  const { lang, t } = useLanguage();
  const si = lang === 'si';
  const group = SUPER_ADMIN_NAV.find(g => g.id === moduleId);
  const currentTab = group?.tabs.find(tab => tab.id === subtab) || group?.tabs[0];
  const groupTitle = group ? t(`admin.nav.${group.id}`, group.title) : '';
  const tabTitle = currentTab ? t(`admin.nav.${currentTab.id}`, currentTab.title) : (si ? 'කළමනාකරණය' : 'Management');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {groupTitle} › {tabTitle}
          </h1>
          <p className="text-xs text-slate-500">
            {si
              ? `${tabTitle} සඳහා ආයතනික දත්ත සැකසීම, කළමනාකරණය සහ නිරීක්ෂණය.`
              : `Configure, manage and monitor institutional records for ${(currentTab?.title || 'management').toLowerCase()}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="px-3.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm">
            <Download className="w-3.5 h-3.5" /> Export
          </button>
          <button className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm">
            <Plus className="w-3.5 h-3.5" /> Add New
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={`Search in ${currentTab?.title || 'records'}...`}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" /> Filters
          </button>
          <select className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-none">
            <option>All Branches</option>
            <option>Colombo Main</option>
            <option>Kandy City</option>
          </select>
        </div>
      </div>

      {/* Main Content Card / Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Record / Entity</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Owner / Handler</th>
                <th className="p-3.5">Updated</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {[1, 2, 3, 4, 5].map((idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5 font-semibold text-slate-900">
                    {currentTab?.title} Item #{1000 + idx}
                  </td>
                  <td className="p-3.5 text-slate-500">Standard Category</td>
                  <td className="p-3.5">Admin Executive</td>
                  <td className="p-3.5 text-slate-400">Today, 09:30 AM</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[0.6875rem]">
                      Active / Verified
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5 text-slate-400">
                      <button className="p-1 hover:text-indigo-600 hover:bg-indigo-50 rounded">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button className="p-1 hover:text-amber-600 hover:bg-amber-50 rounded">
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button className="p-1 hover:text-red-600 hover:bg-red-50 rounded">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing 1 to 5 of 48 records</span>
          <div className="flex items-center gap-1">
            <button className="px-2.5 py-1 border border-slate-200 rounded text-slate-400 hover:text-slate-600 disabled:opacity-50" disabled>
              Prev
            </button>
            <span className="px-2 py-1 font-semibold text-indigo-600">1</span>
            <button className="px-2 py-1 hover:text-slate-900">2</button>
            <button className="px-2 py-1 hover:text-slate-900">3</button>
            <button className="px-2.5 py-1 border border-slate-200 rounded text-slate-700 hover:bg-slate-50">
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
