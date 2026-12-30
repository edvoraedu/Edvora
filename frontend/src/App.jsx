import React, { Suspense, lazy, useEffect } from 'react';

// After a new deploy, an open tab may ask for an old chunk file that no longer
// exists. Reload the page once so the browser picks up the new build instead
// of showing a blank or stuck screen.
const lazyRetry = (factory) => lazy(() => factory()
  .then((mod) => {
    sessionStorage.removeItem('edvora-chunk-reload');
    return mod;
  })
  .catch((err) => {
    if (!sessionStorage.getItem('edvora-chunk-reload')) {
      sessionStorage.setItem('edvora-chunk-reload', '1');
      window.location.reload();
      return new Promise(() => {});
    }
    throw err;
  }));
import { BrowserRouter as Router, Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, search]);
  return null;
}

// Auth Pages
import LandingPage from './pages/client/LandingPage';
const StudentAuthPage = lazyRetry(() => import('./pages/client/StudentAuthPage'));
const StudentRegisterPage = lazyRetry(() => import('./pages/client/StudentRegisterPage'));
const LoginPage = lazyRetry(() => import('./pages/admin/LoginPage'));

// Super Admin Suite
const SuperAdminLayout = lazyRetry(() => import('./super-admin/SuperAdminLayout'));
const SuperAdminDashboardPage = lazyRetry(() => import('./super-admin/pages/SuperAdminDashboardPage'));
const SuperAdminModulePage = lazyRetry(() => import('./super-admin/pages/SuperAdminModulePage'));
const OperatorLayout = lazyRetry(() => import('./operator/OperatorLayout'));
const OperatorPortalPage = lazyRetry(() => import('./operator/OperatorPortalPage'));

// Teacher Suite
const TeacherLayout = lazyRetry(() => import('./teacher/TeacherLayout'));
const TeacherDashboardPage = lazyRetry(() => import('./teacher/pages/TeacherDashboardPage'));
const TeacherModulePage = lazyRetry(() => import('./teacher/pages/TeacherModulePage'));
import ProtectedRoute from './components/ProtectedRoute';

// Student Suite
const StudentLayout = lazyRetry(() => import('./student/StudentLayout'));
const StudentDashboardPage = lazyRetry(() => import('./student/pages/StudentDashboardPage'));
const StudentHomeView = lazyRetry(() => import('./student/pages/StudentHomeView'));
const TeachersDirectoryPage = lazyRetry(() => import('./pages/client/TeachersDirectoryPage'));
const TeacherProfilePage = lazyRetry(() => import('./pages/client/TeacherProfilePage'));
const VerifyStudentPage = lazyRetry(() => import('./pages/client/VerifyStudentPage'));

// Student dashboard: the overview is the Sinhala home on real data
function StudentDashboardRoute() {
  const { subtab } = useParams();
  return !subtab || subtab === 'overview' ? <StudentHomeView /> : <StudentDashboardPage />;
}
const StudentModulePage = lazyRetry(() => import('./student/pages/StudentModulePage'));
import StudentProtectedRoute from './components/StudentProtectedRoute';

import { NotificationProvider } from './context/NotificationContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { SettingsProvider } from './context/SettingsContext';

import './App.css';

// Shown while a portal's code is downloading (each portal loads on demand)
function PageLoader() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', border: '3px solid #E9E5F7', borderTopColor: '#6D28D9', animation: 'ev-page-spin .8s linear infinite' }} />
      <style>{'@keyframes ev-page-spin { to { transform: rotate(360deg); } }'}</style>
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Portal Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: '#f8fafc',
          padding: '24px',
          fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
          <div style={{
            maxWidth: '480px',
            width: '100%',
            background: '#ffffff',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
            border: '1px solid #e2e8f0',
            textAlign: 'center'
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#1e293b', marginBottom: '8px' }}>
              Something went wrong
            </h2>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '20px' }}>
              An unexpected error occurred.
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = '/';
              }}
              style={{
                padding: '10px 24px',
                background: '#4f46e5',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Back to Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const App = () => {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ThemeProvider>
        <SettingsProvider>
          <NotificationProvider>
            <Router>
              <ScrollToTop />
              <div className="app">
                <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* Public Landing Page */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/landing" element={<LandingPage />} />

                  {/* Public Student Auth */}
                  <Route path="/student/login" element={<StudentAuthPage initialMode="signin" />} />
                  <Route path="/student/register" element={<StudentRegisterPage />} />
                  <Route path="/teachers" element={<TeachersDirectoryPage />} />
                  <Route path="/teachers/:id" element={<TeacherProfilePage />} />
                  <Route path="/verify/:code" element={<VerifyStudentPage />} />
                  <Route path="/login" element={<Navigate to="/" replace />} />
                  <Route path="/register" element={<Navigate to="/student/register" replace />} />

                  {/* Admin Auth */}
                  <Route path="/admin/login" element={<LoginPage />} />
                  <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
                  <Route path="/admin/*" element={<Navigate to="/admin/login" replace />} />

                  {/* Super Admin Login (removed: super admins sign in at /admin/login) */}
                  <Route path="/super-admin/login" element={<Navigate to="/admin/login" replace />} />

                  {/* Site Operator Login & Portal */}
                  <Route path="/operator/login" element={<LoginPage />} />
                  <Route path="/operator" element={<OperatorLayout />}>
                    <Route index element={<Navigate to="/operator/dashboard/overview" replace />} />
                    <Route path="dashboard/overview" element={<OperatorPortalPage section="overview" />} />
                    <Route path="registrations" element={<OperatorPortalPage section="registrations" />} />
                    <Route path="enrollments" element={<OperatorPortalPage section="enrollments" />} />
                    <Route path="add-to-class" element={<OperatorPortalPage section="add-to-class" />} />
                    <Route path="slips" element={<OperatorPortalPage section="slips" />} />
                    <Route path="receipts" element={<OperatorPortalPage section="receipts" />} />
                  </Route>

                  {/* SUPER ADMIN PORTAL (Wireframe 0 to 17) */}
                  <Route path="/super-admin" element={<SuperAdminLayout />}>
                    <Route index element={<Navigate to="/super-admin/dashboard/overview" replace />} />

                    {/* 1. Dashboard */}
                    <Route path="dashboard" element={<Navigate to="/super-admin/dashboard/overview" replace />} />
                    <Route path="dashboard/:subtab" element={<SuperAdminDashboardPage />} />
                    <Route path="analytics" element={<SuperAdminModulePage moduleId="analytics" />} />
                    <Route path="audit" element={<SuperAdminModulePage moduleId="audit" />} />

                    {/* 2. Institute Overview */}
                    <Route path="institute" element={<Navigate to="/super-admin/institute/profile" replace />} />
                    <Route path="institute/:subtab" element={<SuperAdminModulePage moduleId="institute" />} />

                    {/* 3. Academic Management */}
                    <Route path="academic" element={<Navigate to="/super-admin/academic/grades" replace />} />
                    <Route path="academic/:subtab" element={<SuperAdminModulePage moduleId="academic" />} />

                    {/* 4. User Management */}
                    <Route path="users" element={<Navigate to="/super-admin/users/all" replace />} />
                    <Route path="users/:subtab" element={<SuperAdminModulePage moduleId="users" />} />

                    {/* 5. Course & Learning */}
                    <Route path="courses" element={<Navigate to="/super-admin/courses/all" replace />} />
                    <Route path="courses/:subtab" element={<SuperAdminModulePage moduleId="courses" />} />

                    {/* 6. Class & Batch */}
                    <Route path="classes" element={<Navigate to="/super-admin/classes/all" replace />} />
                    <Route path="classes/:subtab" element={<SuperAdminModulePage moduleId="classes" />} />

                    {/* 7. Admissions & Enrollment */}
                    <Route path="admissions" element={<Navigate to="/super-admin/admissions/registrations" replace />} />
                    <Route path="admissions/:subtab" element={<SuperAdminModulePage moduleId="admissions" />} />

                    {/* 8. Attendance Management */}
                    <Route path="attendance" element={<Navigate to="/super-admin/attendance/students" replace />} />
                    <Route path="attendance/:subtab" element={<SuperAdminModulePage moduleId="attendance" />} />

                    {/* 9. Examination & Results */}
                    <Route path="exams" element={<Navigate to="/super-admin/exams/dashboard" replace />} />
                    <Route path="exams/:subtab" element={<SuperAdminModulePage moduleId="exams" />} />

                    {/* 10. Finance & Payments */}
                    <Route path="finance" element={<Navigate to="/super-admin/finance/dashboard" replace />} />
                    <Route path="finance/:subtab" element={<SuperAdminModulePage moduleId="finance" />} />

                    {/* 11. Communication Center */}
                    <Route path="communication" element={<Navigate to="/super-admin/communication/announcements" replace />} />
                    <Route path="communication/:subtab" element={<SuperAdminModulePage moduleId="communication" />} />

                    {/* 12. Library Management */}
                    <Route path="library" element={<Navigate to="/super-admin/library/digital" replace />} />
                    <Route path="library/:subtab" element={<SuperAdminModulePage moduleId="library" />} />

                    {/* 13. Reports & Analytics */}
                    <Route path="reports" element={<Navigate to="/super-admin/reports/institute" replace />} />
                    <Route path="reports/:subtab" element={<SuperAdminModulePage moduleId="reports" />} />

                    {/* 14. Certificates & Achievements */}
                    <Route path="certificates" element={<Navigate to="/super-admin/certificates/templates" replace />} />
                    <Route path="certificates/:subtab" element={<SuperAdminModulePage moduleId="certificates" />} />

                    {/* 15. Website & Portal Management */}
                    <Route path="website" element={<Navigate to="/super-admin/website/settings" replace />} />
                    <Route path="website/:subtab" element={<SuperAdminModulePage moduleId="website" />} />

                    {/* 16. System Settings */}
                    <Route path="settings" element={<Navigate to="/super-admin/settings/general" replace />} />
                    <Route path="settings/:subtab" element={<SuperAdminModulePage moduleId="settings" />} />

                    {/* 17. Security & Audit */}
                    <Route path="security" element={<Navigate to="/super-admin/security/logs" replace />} />
                    <Route path="security/:subtab" element={<SuperAdminModulePage moduleId="security" />} />
                  </Route>

                  {/* 🔵 TEACHER PORTAL (Restricted Access) */}
                  <Route path="/teacher" element={<TeacherLayout />}>
                    <Route index element={<Navigate to="/teacher/dashboard/overview" replace />} />

                    <Route path="dashboard" element={<Navigate to="/teacher/dashboard/overview" replace />} />
                    <Route path="dashboard/:subtab" element={<TeacherDashboardPage />} />

                    <Route path="courses" element={<Navigate to="/teacher/dashboard/courses" replace />} />

                    <Route path="workspace" element={<Navigate to="/teacher/workspace/classes" replace />} />
                    <Route path="workspace/:subtab" element={<TeacherModulePage moduleId="workspace" />} />

                    <Route path="content" element={<Navigate to="/teacher/content/course-content" replace />} />
                    <Route path="content/:subtab" element={<TeacherModulePage moduleId="content" />} />

                    <Route path="timetable" element={<Navigate to="/teacher/timetable/my-timetable" replace />} />
                    <Route path="timetable/:subtab" element={<TeacherModulePage moduleId="timetable" />} />

                    <Route path="students" element={<Navigate to="/teacher/students/my-students" replace />} />
                    <Route path="students/:subtab" element={<TeacherModulePage moduleId="students" />} />

                    <Route path="attendance" element={<Navigate to="/teacher/attendance/mark" replace />} />
                    <Route path="attendance/:subtab" element={<TeacherModulePage moduleId="attendance" />} />

                    <Route path="assignments" element={<Navigate to="/teacher/assignments/create" replace />} />
                    <Route path="assignments/:subtab" element={<TeacherModulePage moduleId="assignments" />} />

                    <Route path="exams" element={<Navigate to="/teacher/exams/create" replace />} />
                    <Route path="exams/:subtab" element={<TeacherModulePage moduleId="exams" />} />

                    <Route path="performance" element={<Navigate to="/teacher/performance/class" replace />} />
                    <Route path="performance/:subtab" element={<TeacherModulePage moduleId="performance" />} />

                    <Route path="fees" element={<Navigate to="/teacher/fees/status" replace />} />
                    <Route path="fees/:subtab" element={<TeacherModulePage moduleId="fees" />} />

                    <Route path="comms" element={<Navigate to="/teacher/comms/announcements" replace />} />
                    <Route path="comms/:subtab" element={<TeacherModulePage moduleId="comms" />} />

                    <Route path="certs" element={<Navigate to="/teacher/certs/achievements" replace />} />
                    <Route path="certs/:subtab" element={<TeacherModulePage moduleId="certs" />} />

                    <Route path="account" element={<Navigate to="/teacher/account/profile" replace />} />
                    <Route path="account/:subtab" element={<TeacherModulePage moduleId="account" />} />
                  </Route>

                  {/* 🟢 STUDENT PORTAL (Learning Access) */}
                  <Route path="/student" element={<StudentLayout />}>
                    <Route index element={<Navigate to="/student/dashboard/overview" replace />} />

                    <Route path="dashboard" element={<Navigate to="/student/dashboard/overview" replace />} />
                    <Route path="dashboard/:subtab" element={<StudentDashboardRoute />} />

                    <Route path="courses" element={<Navigate to="/student/courses/all" replace />} />
                    <Route path="courses/:subtab" element={<StudentModulePage moduleId="courses" />} />

                    <Route path="learning" element={<Navigate to="/student/learning/subjects" replace />} />
                    <Route path="learning/:subtab" element={<StudentModulePage moduleId="learning" />} />

                    <Route path="online" element={<Navigate to="/student/online/recorded" replace />} />
                    <Route path="online/:subtab" element={<StudentModulePage moduleId="online" />} />

                    <Route path="materials" element={<Navigate to="/student/materials/all" replace />} />
                    <Route path="materials/:subtab" element={<StudentModulePage moduleId="materials" />} />

                    <Route path="assignments" element={<Navigate to="/student/assignments/pending" replace />} />
                    <Route path="assignments/:subtab" element={<StudentModulePage moduleId="assignments" />} />

                    <Route path="exams" element={<Navigate to="/student/exams/upcoming" replace />} />
                    <Route path="exams/:subtab" element={<StudentModulePage moduleId="exams" />} />

                    <Route path="results" element={<Navigate to="/student/results/exams" replace />} />
                    <Route path="results/:subtab" element={<StudentModulePage moduleId="results" />} />

                    <Route path="attendance" element={<Navigate to="/student/attendance/overview" replace />} />
                    <Route path="attendance/:subtab" element={<StudentModulePage moduleId="attendance" />} />

                    <Route path="timetable" element={<Navigate to="/student/timetable/weekly" replace />} />
                    <Route path="timetable/:subtab" element={<StudentModulePage moduleId="timetable" />} />

                    <Route path="payments" element={<Navigate to="/student/payments/fees" replace />} />
                    <Route path="payments/:subtab" element={<StudentModulePage moduleId="payments" />} />
                    <Route path="payment-details" element={<StudentModulePage moduleId="payment-details" />} />

                    <Route path="notifications" element={<Navigate to="/student/notifications/announcements" replace />} />
                    <Route path="notifications/:subtab" element={<StudentModulePage moduleId="notifications" />} />

                    <Route path="help" element={<Navigate to="/student/help/teachers" replace />} />
                    <Route path="help/:subtab" element={<StudentModulePage moduleId="help" />} />

                    <Route path="account" element={<Navigate to="/student/account/profile" replace />} />
                    <Route path="account/:subtab" element={<StudentModulePage moduleId="account" />} />
                  </Route>

                  {/* Fallback */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                </Suspense>
              </div>
            </Router>
          </NotificationProvider>
        </SettingsProvider>
      </ThemeProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
};

export default App;
