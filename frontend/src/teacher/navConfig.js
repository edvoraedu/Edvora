import {
  LayoutDashboard,
  BookOpen,
  Users,
  MessageSquare,
  UserCircle,
} from 'lucide-react';

export const TEACHER_NAV = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    icon: LayoutDashboard,
    basePath: '/teacher/dashboard',
    tabs: [
      { id: 'overview', title: 'Dashboard', path: '/teacher/dashboard/overview' },
    ],
  },
  {
    id: 'content',
    title: 'My Classes',
    icon: BookOpen,
    basePath: '/teacher/content',
    tabs: [
      { id: 'course-content', title: 'My Classes', path: '/teacher/content/course-content' },
    ],
  },
  {
    id: 'students',
    title: 'Students & Fees',
    icon: Users,
    basePath: '/teacher/students',
    tabs: [
      { id: 'my-students', title: 'Students & Fees', path: '/teacher/students/my-students' },
    ],
  },
  {
    id: 'comms',
    title: 'Messages & Notices',
    icon: MessageSquare,
    basePath: '/teacher/comms',
    tabs: [
      { id: 'announcements', title: 'Messages & Notices', path: '/teacher/comms/announcements' },
    ],
  },
  {
    id: 'account',
    title: 'My Account',
    icon: UserCircle,
    basePath: '/teacher/account',
    tabs: [
      { id: 'profile', title: 'My Account', path: '/teacher/account/profile' },
    ],
  },
];
