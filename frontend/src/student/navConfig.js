import {
  LayoutDashboard,
  GraduationCap,
  PlayCircle,
  BookOpen,
  FileText,
  FileSpreadsheet,
  Award,
  ClipboardCheck,
  Calendar,
  CreditCard,
  Bell,
  UserCircle,
} from 'lucide-react';

export const STUDENT_NAV = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    icon: LayoutDashboard,
    basePath: '/student/dashboard',
    tabs: [
      { id: 'overview', title: 'Learning Overview', path: '/student/dashboard/overview' },
    ],
  },
  {
    id: 'courses',
    title: 'Courses',
    icon: BookOpen,
    basePath: '/student/courses',
    tabs: [
      { id: 'all', title: 'All Subjects', path: '/student/courses/all' },
    ],
  },
  {
    id: 'learning',
    title: 'My Learning',
    icon: GraduationCap,
    basePath: '/student/learning',
    tabs: [
      { id: 'subjects', title: 'My Subjects', path: '/student/learning/subjects' },
      { id: 'classes', title: 'My Classes', path: '/student/learning/classes' },
      { id: 'course-progress', title: 'Course Progress', path: '/student/learning/course-progress' },
    ],
  },
  {
    id: 'online',
    title: 'Online Learning',
    icon: PlayCircle,
    basePath: '/student/online',
    tabs: [
      { id: 'recorded', title: 'Recorded Lessons', path: '/student/online/recorded' },
      { id: 'live', title: 'Live Classes (Zoom)', path: '/student/online/live' },
    ],
  },
  {
    id: 'materials',
    title: 'Study Materials',
    icon: BookOpen,
    basePath: '/student/materials',
    tabs: [
      { id: 'all', title: 'My Study Materials', path: '/student/materials/all' },
    ],
  },
  {
    id: 'assignments',
    title: 'Assignments',
    icon: FileText,
    basePath: '/student/assignments',
    tabs: [
      { id: 'pending', title: 'Pending Assignments', path: '/student/assignments/pending' },
      { id: 'submitted', title: 'Submitted Assignments', path: '/student/assignments/submitted' },
      { id: 'history', title: 'Submission History', path: '/student/assignments/history' },
      { id: 'feedback', title: 'Teacher Feedback', path: '/student/assignments/feedback' },
    ],
  },
  {
    id: 'exams',
    title: 'Exams',
    icon: FileSpreadsheet,
    basePath: '/student/exams',
    tabs: [
      { id: 'upcoming', title: 'Upcoming Exams', path: '/student/exams/upcoming' },
      { id: 'online', title: 'Online Exams', path: '/student/exams/online' },
      { id: 'history', title: 'Exam History', path: '/student/exams/history' },
    ],
  },
  {
    id: 'attendance',
    title: 'My Attendance',
    icon: ClipboardCheck,
    basePath: '/student/attendance',
    tabs: [
      { id: 'overview', title: 'Attendance Overview', path: '/student/attendance/overview' },
    ],
  },
  {
    id: 'timetable',
    title: 'My Timetable',
    icon: Calendar,
    basePath: '/student/timetable',
    tabs: [
      { id: 'weekly', title: 'Weekly Timetable', path: '/student/timetable/weekly' },
      { id: 'upcoming', title: 'Upcoming Classes', path: '/student/timetable/upcoming' },
      { id: 'exams', title: 'Exam Schedule', path: '/student/timetable/exams' },
    ],
  },
  {
    id: 'payments',
    title: 'My Payments',
    icon: CreditCard,
    basePath: '/student/payments',
    tabs: [
      { id: 'fees', title: 'My Fee Details', path: '/student/payments/fees' },
      { id: 'pay', title: 'Upload Slip', path: '/student/payments/pay' },
      { id: 'history', title: 'Payment History', path: '/student/payments/history' },
      { id: 'receipts', title: 'Receipts & Slips', path: '/student/payments/receipts' },
      { id: 'outstanding', title: 'Outstanding Fees', path: '/student/payments/outstanding' },
    ],
  },
  {
    id: 'notifications',
    title: 'Notifications',
    icon: Bell,
    basePath: '/student/notifications',
    tabs: [
      { id: 'announcements', title: 'Announcements', path: '/student/notifications/announcements' },
      { id: 'messages', title: 'Teacher Messages', path: '/student/notifications/messages' },
    ],
  },
  {
    id: 'account',
    title: 'My Account',
    icon: UserCircle,
    basePath: '/student/account',
    tabs: [
      { id: 'profile', title: 'My Profile', path: '/student/account/profile' },
    ],
  },
];
