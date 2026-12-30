import {
  LayoutDashboard,
  GraduationCap,
  Users,
  DollarSign,
  MessageSquare,
  BarChart3,
  LineChart,
  ScrollText,
  Settings,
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
    id: 'analytics',
    title: 'Analytics',
    icon: LineChart,
    basePath: '/super-admin/analytics',
    tabs: [
      { id: 'analytics', title: 'Analytics', path: '/super-admin/analytics' }
    ]
  },
  {
    id: 'users',
    title: 'Students',
    icon: Users,
    basePath: '/super-admin/users/students',
    tabs: [
      { id: 'students', title: 'Students', path: '/super-admin/users/students' }
    ]
  },
  {
    id: 'academic',
    title: 'Teachers & Academics',
    icon: GraduationCap,
    basePath: '/super-admin/users/teachers',
    tabs: [
      { id: 'teachers', title: 'Teachers & Academics', path: '/super-admin/users/teachers' }
    ]
  },
  {
    id: 'finance',
    title: 'Finance & Payments',
    icon: DollarSign,
    basePath: '/super-admin/finance',
    tabs: [
      { id: 'dashboard', title: 'Finance & Payments', path: '/super-admin/finance/dashboard' }
    ]
  },
  {
    id: 'communication',
    title: 'Communication',
    icon: MessageSquare,
    basePath: '/super-admin/communication',
    tabs: [
      { id: 'announcements', title: 'Communication', path: '/super-admin/communication/announcements' }
    ]
  },
  {
    id: 'reports',
    title: 'Video Monitoring',
    icon: BarChart3,
    basePath: '/super-admin/reports',
    tabs: [
      { id: 'videos', title: 'Video Monitoring', path: '/super-admin/reports/videos' }
    ]
  },
  {
    id: 'audit',
    title: 'Audit Log',
    icon: ScrollText,
    basePath: '/super-admin/audit',
    tabs: [
      { id: 'audit', title: 'Audit Log', path: '/super-admin/audit' }
    ]
  },
  {
    id: 'settings',
    title: 'Settings & Security',
    icon: Settings,
    basePath: '/super-admin/settings',
    tabs: [
      { id: 'general', title: 'Settings & Security', path: '/super-admin/settings/general' }
    ]
  }
];
