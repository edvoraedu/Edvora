import React from 'react';
import { useParams } from 'react-router-dom';
import { STUDENT_NAV } from '../navConfig';
import { useLanguage } from '../../context/LanguageContext';
import { CoursesCatalogView, LearningView, OnlineView, MaterialsView } from './modules/LearningAndOnlineViews';
import { StudentAssignmentsView, StudentExamsView } from './modules/AssignmentsAndExamsViews';
import { StudentResultsView, StudentAttendanceView, StudentTimetableView } from './modules/ResultsAttendanceTimetableViews';
import {
  StudentPaymentsView,
  StudentNotificationsView,
  StudentHelpView,
  StudentAccountView,
} from './modules/PaymentsNotifHelpAccountViews';

const VIEW_MAP = {
  courses: CoursesCatalogView,
  learning: LearningView,
  online: OnlineView,
  materials: MaterialsView,
  assignments: StudentAssignmentsView,
  exams: StudentExamsView,
  results: StudentResultsView,
  attendance: StudentAttendanceView,
  timetable: StudentTimetableView,
  payments: StudentPaymentsView,
  notifications: StudentNotificationsView,
  help: StudentHelpView,
  account: StudentAccountView,
};

export default function StudentModulePage({ moduleId }) {
  const { subtab } = useParams();
  const { lang, t } = useLanguage();
  const si = lang === 'si';
  const group = STUDENT_NAV.find((g) => g.id === moduleId);
  const activeSubtab = subtab || group?.tabs[0]?.id || '';
  const currentTab = group?.tabs.find((tItem) => tItem.id === activeSubtab) || group?.tabs[0];

  const ViewComponent = VIEW_MAP[moduleId];
  const groupTitle = group ? t(`student.nav.${group.id}`, group.title) : '';
  const tabTitle = group && currentTab ? t(`student.nav.${group.id}.${currentTab.id}`, currentTab.title) : '';
  const heading =
    group && currentTab && currentTab.title !== group.title
      ? `${groupTitle} › ${tabTitle}`
      : groupTitle || tabTitle || (moduleId === 'courses' ? t('student.nav.learning.subjects', 'My Subjects') : t('common.studentPortal', 'Student Portal'));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          {heading}
        </h1>
        <p className="text-xs text-slate-500">
          {si
            ? 'ශිෂ්‍ය ඉගෙනුම් ද්වාරය: ඔබගේ විෂයයන්, වීඩියෝ, සජීවී පන්ති, ද්‍රව්‍ය සහ ගෙවීම්.'
            : 'Student Learning Portal: access your subjects, videos, live classes, materials, and payments.'}
        </p>
      </div>

      {ViewComponent ? <ViewComponent subtab={activeSubtab} /> : null}
    </div>
  );
}
