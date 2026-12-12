import {
  LayoutDashboard,
  Building2,
  GraduationCap,
  Users,
  BookOpen,
  Calendar,
  UserCheck,
  Clock,
  Award,
  DollarSign,
  MessageSquare,
  Library,
  BarChart3,
  FileCheck2,
  Globe,
  Settings,
  ShieldCheck
} from 'lucide-react';

export const SUPER_ADMIN_NAV = [
  {
    id: 'dashboard',
    title: 'Overview',
    icon: LayoutDashboard,
    basePath: '/super-admin/dashboard',
    tabs: [
      { id: 'overview', title: 'Overview', path: '/super-admin/dashboard/overview' }
    ]
  },
  {
    id: 'institute',
    title: 'Institute Overview',
    icon: Building2,
    basePath: '/super-admin/institute',
    tabs: [
      { id: 'profile', title: 'Institute Profile', path: '/super-admin/institute/profile' },
      { id: 'years', title: 'Academic Years', path: '/super-admin/institute/years' }
    ]
  },
  {
    id: 'academic',
    title: 'Academic Management',
    icon: GraduationCap,
    basePath: '/super-admin/academic',
    tabs: [
      { id: 'grades', title: 'Grades & Levels', path: '/super-admin/academic/grades' },
      { id: 'subjects', title: 'Subjects', path: '/super-admin/academic/subjects' }
    ]
  },
  {
    id: 'users',
    title: 'User Management',
    icon: Users,
    basePath: '/super-admin/users',
    tabs: [
      { id: 'all', title: 'All Users', path: '/super-admin/users/all' },
      { id: 'invitations', title: 'Student Approvals', path: '/super-admin/users/invitations' },
      { id: 'students', title: 'Student Management', path: '/super-admin/users/students' },
      { id: 'teachers', title: 'Teacher Management', path: '/super-admin/users/teachers' },
      { id: 'staff', title: 'Staff Management', path: '/super-admin/users/staff' },
      { id: 'parents', title: 'Parent Management', path: '/super-admin/users/parents' },
      { id: 'roles', title: 'Roles & Permissions', path: '/super-admin/users/roles' }
    ]
  },
  {
    id: 'classes',
    title: 'Class & Batch',
    icon: Calendar,
    basePath: '/super-admin/classes',
    tabs: [
      { id: 'all', title: 'All Classes', path: '/super-admin/classes/all' },
      { id: 'teacher-alloc', title: 'Teacher Allocation', path: '/super-admin/classes/teacher-alloc' },
      { id: 'timetable', title: 'Timetable Management', path: '/super-admin/classes/timetable' }
    ]
  },
  {
    id: 'admissions',
    title: 'Admissions & Enrollment',
    icon: UserCheck,
    basePath: '/super-admin/admissions',
    tabs: [
      { id: 'registrations', title: 'Registered Students', path: '/super-admin/admissions/registrations' },
      { id: 'promo-codes', title: 'Promo Codes', path: '/super-admin/admissions/promo-codes' },
      { id: 'applications', title: 'New Applications', path: '/super-admin/admissions/applications' },
      { id: 'registration', title: 'Student Registration', path: '/super-admin/admissions/registration' },
      { id: 'enrollment', title: 'Enrollment Management', path: '/super-admin/admissions/enrollment' },
      { id: 'history', title: 'Enrollment History', path: '/super-admin/admissions/history' }
    ]
  },
  {
    id: 'finance',
    title: 'Finance & Payments',
    icon: DollarSign,
    basePath: '/super-admin/finance',
    tabs: [
      { id: 'dashboard', title: 'Finance Dashboard', path: '/super-admin/finance/dashboard' },
      { id: 'structures', title: 'Fee Structures', path: '/super-admin/finance/structures' },
      { id: 'student-fees', title: 'Student Fee Management', path: '/super-admin/finance/student-fees' },
      { id: 'collection', title: 'Payment Collection', path: '/super-admin/finance/collection' },
      { id: 'outstanding', title: 'Outstanding Payments', path: '/super-admin/finance/outstanding' },
      { id: 'invoices', title: 'Invoices & Receipts', path: '/super-admin/finance/invoices' },
      { id: 'expenses', title: 'Expenses', path: '/super-admin/finance/expenses' },
      { id: 'income', title: 'Income & Revenue', path: '/super-admin/finance/income' },
      { id: 'reports', title: 'Financial Reports', path: '/super-admin/finance/reports' }
    ]
  },
  {
    id: 'communication',
    title: 'Communication Center',
    icon: MessageSquare,
    basePath: '/super-admin/communication',
    tabs: [
      { id: 'announcements', title: 'Announcements', path: '/super-admin/communication/announcements' },
      { id: 'notifications', title: 'Notifications', path: '/super-admin/communication/notifications' },
      { id: 'sms', title: 'SMS Management', path: '/super-admin/communication/sms' }
    ]
  },

  {
    id: 'reports',
    title: 'Reports & Analytics',
    icon: BarChart3,
    basePath: '/super-admin/reports',
    tabs: [
      { id: 'students', title: 'Student Analytics', path: '/super-admin/reports/students' },
      { id: 'teachers', title: 'Teacher Analytics', path: '/super-admin/reports/teachers' },
      { id: 'videos', title: 'Video Monitoring', path: '/super-admin/reports/videos' },
      { id: 'teacher-insights', title: 'All Teachers (Full View)', path: '/super-admin/reports/teacher-insights' },
      { id: 'video-unlocks', title: 'Special Video Access', path: '/super-admin/reports/video-unlocks' }
    ]
  },
  {
    id: 'settings',
    title: 'System Settings',
    icon: Settings,
    basePath: '/super-admin/settings',
    tabs: [
      { id: 'general', title: 'General Settings', path: '/super-admin/settings/general' },
      { id: 'backup', title: 'Backup & Restore', path: '/super-admin/settings/backup' }
    ]
  },
  {
    id: 'security',
    title: 'Security & Audit',
    icon: ShieldCheck,
    basePath: '/super-admin/security',
    tabs: [
      { id: 'logs', title: 'Activity Logs', path: '/super-admin/security/logs' },
      { id: 'failed', title: 'Failed Login Attempts', path: '/super-admin/security/failed' }
    ]
  }
];
