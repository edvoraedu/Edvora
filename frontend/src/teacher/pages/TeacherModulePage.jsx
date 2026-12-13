import React from 'react';
import { useParams } from 'react-router-dom';
import { TEACHER_NAV } from '../navConfig';
import { WorkspaceView, ContentView } from './modules/WorkspaceAndContentViews';
import { TeacherLessonVideosView, TeacherVideoMonitoringView } from './modules/TeacherVideoViews';
import { TimetableView, StudentsView } from './modules/TimetableAndStudentViews';
import TeacherLiveClassesView from './modules/TeacherLiveClassesView';
import TeacherMySubjectsView from './modules/TeacherMySubjectsView';
import TeacherLessonBuilderView from './modules/TeacherLessonBuilderView';
import { AttendanceView, AssignmentsView } from './modules/AttendanceAndAssignmentViews';
import { ExamsView, PerformanceView } from './modules/ExamsAndPerformanceViews';
import { FeesView, CommsView, CertsView, AccountView } from './modules/FeesCommsCertsAccountViews';

const VIEW_MAP = {
  workspace: WorkspaceView,
  content: ContentView,
  timetable: TimetableView,
  students: StudentsView,
  attendance: AttendanceView,
  assignments: AssignmentsView,
  exams: ExamsView,
  performance: PerformanceView,
  fees: FeesView,
  comms: CommsView,
  certs: CertsView,
  account: AccountView,
};

export default function TeacherModulePage({ moduleId }) {
  const { subtab } = useParams();
  const group = TEACHER_NAV.find((g) => g.id === moduleId);
  const activeSubtab = subtab || group?.tabs[0]?.id || '';
  const currentTab = group?.tabs.find((t) => t.id === activeSubtab) || group?.tabs[0];

  let ViewComponent = VIEW_MAP[moduleId];
  if (moduleId === 'content' && activeSubtab === 'videos') ViewComponent = TeacherLessonVideosView;
  if (moduleId === 'content' && activeSubtab === 'video-monitoring') ViewComponent = TeacherVideoMonitoringView;
  if (moduleId === 'timetable' && (activeSubtab === 'upcoming' || activeSubtab === 'create-live')) ViewComponent = TeacherLiveClassesView;
  if (moduleId === 'workspace' && activeSubtab === 'subjects') ViewComponent = TeacherMySubjectsView;
  if (moduleId === 'content' && activeSubtab === 'create-lesson') ViewComponent = TeacherLessonBuilderView;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          {group?.title} › {currentTab?.title || 'Overview'}
        </h1>
        <p className="text-xs text-slate-500">
          Restricted Teacher Portal — scoped to your assigned classes and students.
        </p>
      </div>

      {ViewComponent ? <ViewComponent subtab={activeSubtab} /> : null}
    </div>
  );
}
