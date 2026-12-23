import {
  LayoutDashboard,
  GraduationCap,
  CreditCard,
  Landmark,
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
      { id: 'overview', title: 'Dashboard', path: '/student/dashboard/overview' },
    ],
  },
  {
    id: 'learning',
    title: 'My Subjects',
    icon: GraduationCap,
    basePath: '/student/learning',
    tabs: [
      { id: 'subjects', title: 'My Subjects', path: '/student/learning/subjects' },
    ],
  },
  {
    id: 'payments',
    title: 'My Payments',
    icon: CreditCard,
    basePath: '/student/payments',
    tabs: [
      { id: 'fees', title: 'My Payments', path: '/student/payments/fees' },
    ],
  },
  {
    id: 'payment-details',
    title: 'Payment Details',
    icon: Landmark,
    basePath: '/student/payment-details',
    tabs: [
      { id: 'payment-details', title: 'Payment Details', path: '/student/payment-details' },
    ],
  },
  {
    id: 'notifications',
    title: 'Notifications',
    icon: Bell,
    basePath: '/student/notifications',
    tabs: [
      { id: 'announcements', title: 'Notifications', path: '/student/notifications/announcements' },
    ],
  },
  {
    id: 'account',
    title: 'My Account',
    icon: UserCircle,
    basePath: '/student/account',
    tabs: [
      { id: 'profile', title: 'My Account', path: '/student/account/profile' },
    ],
  },
];
