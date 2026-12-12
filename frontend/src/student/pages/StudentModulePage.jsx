import React from 'react';
import { useParams } from 'react-router-dom';
import { STUDENT_NAV } from '../navConfig';
import { LearningView, OnlineView, MaterialsView } from './modules/LearningAndOnlineViews';
import { StudentAssignmentsView, StudentExamsView } from './modules/AssignmentsAndExamsViews';
import { StudentResultsView, StudentAttendanceView, StudentTimetableView } from './modules/ResultsAttendanceTimetableViews';
import {
  StudentPaymentsView,
  StudentNotificationsView,
  StudentHelpView,
  StudentAccountView,
} from './modules/PaymentsNotifHelpAccountViews';

const VIEW_MAP = {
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
  const group = STUDENT_NAV.find((g) => g.id === moduleId);
  const activeSubtab = subtab || group?.tabs[0]?.id || '';
  const currentTab = group?.tabs.find((t) => t.id === activeSubtab) || group?.tabs[0];

  const ViewComponent = VIEW_MAP[moduleId];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          {group?.title} › {currentTab?.title || 'සාරාංශය'}
        </h1>
        <p className="text-xs text-slate-500">
          ශිෂ්‍ය ඉගෙනුම් ද්වාරය: ඔබගේ පාඨමාලා, වීඩියෝ, සජීවී පන්ති සහ ගාස්තු.
        </p>
      </div>

      {ViewComponent ? <ViewComponent subtab={activeSubtab} /> : null}
    </div>
  );
}
