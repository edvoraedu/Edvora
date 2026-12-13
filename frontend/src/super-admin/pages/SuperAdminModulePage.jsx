import React from 'react';
import { useParams } from 'react-router-dom';
import { SUPER_ADMIN_NAV } from '../navConfig';
import { Search, Plus, Download, Edit, Trash2, Eye, Filter } from 'lucide-react';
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

export default function SuperAdminModulePage({ moduleId }) {
  const { subtab } = useParams();

  if (moduleId === 'admissions' && subtab === 'registrations') {
    return <RegisteredStudentsView />;
  }
  if (moduleId === 'admissions' && subtab === 'promo-codes') {
    return <PromoCodesView />;
  }
  if (moduleId === 'reports' && subtab === 'teacher-insights') {
    return <TeacherInsightsView />;
  }
  if (moduleId === 'reports' && subtab === 'video-unlocks') {
    return <VideoUnlockView />;
  }
  if (moduleId === 'institute' && (!subtab || subtab === 'profile')) {
    return <InstituteProfileView />;
  }
  if (moduleId === 'institute' && subtab === 'years') {
    return <AcademicYearsView />;
  }
  if (moduleId === 'academic' && (!subtab || subtab === 'grades')) {
    return <GradesAndLevelsView />;
  }
  if (moduleId === 'academic' && subtab === 'subjects') {
    return <SubjectsView />;
  }
  if (moduleId === 'users' && (!subtab || subtab === 'all')) {
    return <AllUsersView />;
  }
  if (moduleId === 'users' && subtab === 'students') {
    return <StudentManagementView />;
  }
  if (moduleId === 'users' && subtab === 'teachers') {
    return <TeacherAccountsView />;
  }

  if (moduleId === 'users' && (subtab === 'teachers' || subtab === 'staff')) {
    return <RoleDirectoryView key={subtab} roleType={subtab} />;
  }
  if (moduleId === 'users' && subtab === 'parents') {
    return <ParentManagementView />;
  }
  if (moduleId === 'users' && subtab === 'invitations') {
    return <UserInvitationsView />;
  }
  if (moduleId === 'users' && subtab === 'roles') {
    return <RolesPermissionsView />;
  }
  if (moduleId === 'classes' && (!subtab || subtab === 'all')) {
    return <AllClassesView />;
  }
  if (moduleId === 'classes' && subtab === 'teacher-alloc') {
    return <TeacherAllocationView />;
  }
  if (moduleId === 'classes' && subtab === 'timetable') {
    return <TimetableManagementView />;
  }
  if (moduleId === 'admissions' && (!subtab || subtab === 'applications')) {
    return <NewApplicationsView />;
  }
  if (moduleId === 'admissions' && subtab === 'registration') {
    return <StudentRegistrationView />;
  }
  if (moduleId === 'admissions' && subtab === 'enrollment') {
    return <EnrollmentManagementView />;
  }
  if (moduleId === 'admissions' && subtab === 'history') {
    return <EnrollmentHistoryView />;
  }
  if (moduleId === 'finance' && (!subtab || subtab === 'dashboard')) {
    return <FinanceDashboardView />;
  }
  if (moduleId === 'finance' && subtab === 'structures') {
    return <FeeStructuresView />;
  }
  if (moduleId === 'finance' && subtab === 'student-fees') {
    return <StudentFeeManagementView />;
  }
  if (moduleId === 'finance' && subtab === 'collection') {
    return <PaymentCollectionView />;
  }
  if (moduleId === 'finance' && subtab === 'outstanding') {
    return <OutstandingPaymentsView />;
  }
  if (moduleId === 'finance' && subtab === 'invoices') {
    return <InvoicesReceiptsView />;
  }
  if (moduleId === 'finance' && subtab === 'expenses') {
    return <ExpensesView />;
  }
  if (moduleId === 'finance' && subtab === 'income') {
    return <IncomeRevenueView />;
  }
  if (moduleId === 'finance' && subtab === 'reports') {
    return <FinancialReportsView />;
  }
  if (moduleId === 'communication' && (!subtab || subtab === 'announcements')) {
    return <AnnouncementsView />;
  }
  if (moduleId === 'communication' && subtab === 'notifications') {
    return <NotificationsView />;
  }
  if (moduleId === 'communication' && subtab === 'sms') {
    return <SmsManagementView />;
  }
  if (moduleId === 'reports' && (!subtab || subtab === 'students')) {
    return <StudentAnalyticsView />;
  }
  if (moduleId === 'reports' && subtab === 'videos') {
    return <VideoMonitoringView />;
  }
  if (moduleId === 'reports' && subtab === 'teachers') {
    return <TeacherAnalyticsView />;
  }
  if (moduleId === 'security' && (!subtab || subtab === 'logs')) {
    return <ActivityLogsView />;
  }
  if (moduleId === 'security' && subtab === 'failed') {
    return <FailedLoginAttemptsView />;
  }
  if (moduleId === 'settings' && (!subtab || subtab === 'general')) {
    return <GeneralSettingsView />;
  }
  if (moduleId === 'settings' && subtab === 'backup') {
    return <BackupRestoreView />;
  }

  const group = SUPER_ADMIN_NAV.find(g => g.id === moduleId);
  const currentTab = group?.tabs.find(t => t.id === subtab) || group?.tabs[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {group?.title} › {currentTab?.title || 'Management'}
          </h1>
          <p className="text-xs text-slate-500">
            Configure, manage and monitor institutional records for {currentTab?.title.toLowerCase()}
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
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[10px]">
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
