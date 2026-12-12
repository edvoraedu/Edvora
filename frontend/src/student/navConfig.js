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
    title: 'මුල් පිටුව',
    icon: LayoutDashboard,
    basePath: '/student/dashboard',
    tabs: [
      { id: 'overview', title: 'ඉගෙනුම් සාරාංශය', path: '/student/dashboard/overview' },
    ],
  },
  {
    id: 'learning',
    title: 'මගේ ඉගෙනුම',
    icon: GraduationCap,
    basePath: '/student/learning',
    tabs: [
      { id: 'courses', title: 'මගේ පාඨමාලා', path: '/student/learning/courses' },
      { id: 'classes', title: 'මගේ පන්ති', path: '/student/learning/classes' },
      { id: 'subjects', title: 'මගේ විෂයයන්', path: '/student/learning/subjects' },
      { id: 'course-progress', title: 'පාඨමාලා ප්‍රගතිය', path: '/student/learning/course-progress' },
    ],
  },
  {
    id: 'online',
    title: 'ඔන්ලයින් ඉගෙනුම',
    icon: PlayCircle,
    basePath: '/student/online',
    tabs: [
      { id: 'recorded', title: 'පාඩම් වීඩියෝ', path: '/student/online/recorded' },
      { id: 'live', title: 'සජීවී පන්ති (Zoom)', path: '/student/online/live' },
    ],
  },
  {
    id: 'materials',
    title: 'අධ්‍යයන ද්‍රව්‍ය',
    icon: BookOpen,
    basePath: '/student/materials',
    tabs: [
      { id: 'all', title: 'මගේ අධ්‍යයන ද්‍රව්‍ය', path: '/student/materials/all' },
    ],
  },
  {
    id: 'assignments',
    title: 'පැවරුම්',
    icon: FileText,
    basePath: '/student/assignments',
    tabs: [
      { id: 'pending', title: 'ඉදිරිපත් කළ යුතු පැවරුම්', path: '/student/assignments/pending' },
      { id: 'submitted', title: 'ඉදිරිපත් කළ පැවරුම්', path: '/student/assignments/submitted' },
      { id: 'history', title: 'ඉදිරිපත් කිරීම් ඉතිහාසය', path: '/student/assignments/history' },
      { id: 'feedback', title: 'ගුරු ප්‍රතිචාර', path: '/student/assignments/feedback' },
    ],
  },
  {
    id: 'exams',
    title: 'විභාග',
    icon: FileSpreadsheet,
    basePath: '/student/exams',
    tabs: [
      { id: 'upcoming', title: 'ඉදිරි විභාග', path: '/student/exams/upcoming' },
      { id: 'online', title: 'ඔන්ලයින් විභාග', path: '/student/exams/online' },
      { id: 'history', title: 'විභාග ඉතිහාසය', path: '/student/exams/history' },
    ],
  },
  {
    id: 'attendance',
    title: 'මගේ පැමිණීම',
    icon: ClipboardCheck,
    basePath: '/student/attendance',
    tabs: [
      { id: 'overview', title: 'පැමිණීම් සාරාංශය', path: '/student/attendance/overview' },
    ],
  },
  {
    id: 'timetable',
    title: 'මගේ කාලසටහන',
    icon: Calendar,
    basePath: '/student/timetable',
    tabs: [
      { id: 'weekly', title: 'සතිපතා කාලසටහන', path: '/student/timetable/weekly' },
      { id: 'upcoming', title: 'ඉදිරි පන්ති', path: '/student/timetable/upcoming' },
      { id: 'exams', title: 'විභාග කාලසටහන', path: '/student/timetable/exams' },
    ],
  },
  {
    id: 'payments',
    title: 'ගාස්තු සහ ගෙවීම්',
    icon: CreditCard,
    basePath: '/student/payments',
    tabs: [
      { id: 'fees', title: 'මගේ ගාස්තු විස්තර', path: '/student/payments/fees' },
      { id: 'pay', title: 'ගෙවීමක් කරන්න', path: '/student/payments/pay' },
      { id: 'history', title: 'ගෙවීම් ඉතිහාසය', path: '/student/payments/history' },
      { id: 'receipts', title: 'රිසිට්පත් බාගන්න', path: '/student/payments/receipts' },
      { id: 'outstanding', title: 'හිඟ ගාස්තු', path: '/student/payments/outstanding' },
    ],
  },
  {
    id: 'notifications',
    title: 'දැනුම්දීම්',
    icon: Bell,
    basePath: '/student/notifications',
    tabs: [
      { id: 'announcements', title: 'නිවේදන', path: '/student/notifications/announcements' },
      { id: 'messages', title: 'ගුරු පණිවිඩ', path: '/student/notifications/messages' },
    ],
  },
  {
    id: 'account',
    title: 'මගේ ගිණුම',
    icon: UserCircle,
    basePath: '/student/account',
    tabs: [
      { id: 'profile', title: 'මගේ ගිණුම', path: '/student/account/profile' },
    ],
  },
];
