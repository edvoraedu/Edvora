import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const LanguageContext = createContext(null);

const TRANSLATIONS = {
  // Public Navbar & Landing
  'nav.home': { en: 'Home', si: 'මුල් පිටුව' },
  'nav.courses': { en: 'Courses', si: 'පාඨමාලා' },
  'nav.teachers': { en: 'Teachers', si: 'ගුරුවරුන්' },
  'nav.howItWorks': { en: 'How It Works', si: 'ක්‍රියාකාරීත්වය' },
  'nav.myCourses': { en: 'My Courses', si: 'මගේ පාඨමාලා' },
  'nav.signIn': { en: 'Sign In', si: 'ඇතුල් වන්න' },
  'nav.signUp': { en: 'Sign Up', si: 'ලියාපදිංචි වන්න' },
  'nav.register': { en: 'Register', si: 'ලියාපදිංචි වන්න' },
  'footer.rights': { en: 'All rights reserved.', si: 'සියලු හිමිකම් ඇවිරිණි.' },

  // Hero & Landing
  'hero.badge': { en: 'Sri Lanka’s Premier Online Learning Platform', si: 'ශ්‍රී ලංකාවේ ප්‍රමුඛතම ඔන්ලයින් ඉගෙනුම් වේදිකාව' },
  'hero.title1': { en: 'Master Your Exams with', si: 'ඔබේ විභාග ජයගන්න' },
  'hero.title2': { en: 'Top Educators', si: 'ප්‍රවීණ ගුරුවරුන් සමඟ' },
  'hero.ctaStart': { en: 'Get Started Free', si: 'නොමිලේ අරඹන්න' },
  'hero.ctaTeachers': { en: 'Meet Our Teachers', si: 'ගුරුවරුන් බලන්න' },

  // Portals Common
  'common.logout': { en: 'Logout', si: 'ඉවත් වන්න' },
  'common.notifications': { en: 'Notifications', si: 'දැනුම්දීම්' },
  'common.menu': { en: 'Menu', si: 'මෙනුව' },
  'common.student': { en: 'Student', si: 'ශිෂ්‍ය' },
  'common.teacher': { en: 'Teacher', si: 'ගුරුවරයා' },
  'common.superAdmin': { en: 'Super Admin', si: 'සුපිරි පරිපාලක' },
  'common.studentPortal': { en: 'Student Portal', si: 'ශිෂ්‍ය ද්වාරය' },
  'common.teacherPortal': { en: 'Teacher Portal', si: 'ගුරු ද්වාරය' },
  'common.adminPortal': { en: 'Admin Portal', si: 'පරිපාලක ද්වාරය' },
  'common.searchCourses': { en: 'Search courses, materials...', si: 'පාඨමාලා, ද්‍රව්‍ය සොයන්න...' },
  'common.searchTeacher': { en: 'Search my classes, students...', si: 'පන්ති, ශිෂ්‍යයන් සොයන්න...' },
  'common.searchAdmin': { en: 'Search anything across institute...', si: 'ආයතනය තුළ සොයන්න...' },
  'common.assignedClassesOnly': { en: 'Assigned Classes Only', si: 'අදාළ පන්ති පමණි' },

  // Student Nav (by group.id & tab.id)
  'student.nav.dashboard': { en: 'Dashboard', si: 'මුල් පිටුව' },
  'student.nav.dashboard.overview': { en: 'Learning Overview', si: 'ඉගෙනුම් සාරාංශය' },
  'student.nav.courses': { en: 'Courses', si: 'පාඨමාලා' },
  'student.nav.courses.all': { en: 'All Subjects', si: 'සියලුම විෂයයන්' },
  'student.nav.learning': { en: 'My Learning', si: 'මගේ ඉගෙනුම' },
  'student.nav.learning.subjects': { en: 'My Subjects', si: 'මගේ විෂයයන්' },
  'student.nav.learning.classes': { en: 'My Classes', si: 'මගේ පන්ති' },
  'student.nav.learning.course-progress': { en: 'Course Progress', si: 'පාඨමාලා ප්‍රගතිය' },
  'student.nav.online': { en: 'Online Learning', si: 'ඔන්ලයින් ඉගෙනුම' },
  'student.nav.online.recorded': { en: 'Recorded Lessons', si: 'පාඩම් වීඩියෝ' },
  'student.nav.online.live': { en: 'Live Classes (Zoom)', si: 'සජීවී පන්ති (Zoom)' },
  'student.nav.materials': { en: 'Study Materials', si: 'අධ්‍යයන ද්‍රව්‍ය' },
  'student.nav.materials.all': { en: 'My Study Materials', si: 'මගේ අධ්‍යයන ද්‍රව්‍ය' },
  'student.nav.assignments': { en: 'Assignments', si: 'පැවරුම්' },
  'student.nav.assignments.pending': { en: 'Pending Assignments', si: 'ඉදිරිපත් කළ යුතු පැවරුම්' },
  'student.nav.assignments.submitted': { en: 'Submitted Assignments', si: 'ඉදිරිපත් කළ පැවරුම්' },
  'student.nav.assignments.history': { en: 'Submission History', si: 'ඉදිරිපත් කිරීම් ඉතිහාසය' },
  'student.nav.assignments.feedback': { en: 'Teacher Feedback', si: 'ගුරු ප්‍රතිචාර' },
  'student.nav.exams': { en: 'Exams', si: 'විභාග' },
  'student.nav.exams.upcoming': { en: 'Upcoming Exams', si: 'ඉදිරි විභාග' },
  'student.nav.exams.online': { en: 'Online Exams', si: 'ඔන්ලයින් විභාග' },
  'student.nav.exams.history': { en: 'Exam History', si: 'විභාග ඉතිහාසය' },
  'student.nav.attendance': { en: 'My Attendance', si: 'මගේ පැමිණීම' },
  'student.nav.attendance.overview': { en: 'Attendance Overview', si: 'පැමිණීම් සාරාංශය' },
  'student.nav.timetable': { en: 'My Timetable', si: 'මගේ කාලසටහන' },
  'student.nav.timetable.weekly': { en: 'Weekly Timetable', si: 'සතිපතා කාලසටහන' },
  'student.nav.timetable.upcoming': { en: 'Upcoming Classes', si: 'ඉදිරි පන්ති' },
  'student.nav.timetable.exams': { en: 'Exam Schedule', si: 'විභාග කාලසටහන' },
  'student.nav.payment-details': { en: 'Payment Details', si: 'ගෙවීම් විස්තර' },
  'student.nav.payments': { en: 'My Payments', si: 'මගේ ගෙවීම්' },
  'student.nav.payments.fees': { en: 'My Fee Details', si: 'මගේ ගාස්තු විස්තර' },
  'student.nav.payments.pay': { en: 'Upload Slip', si: 'රිසිට්පත උඩුගත කරන්න' },
  'student.nav.payments.history': { en: 'Payment History', si: 'ගෙවීම් ඉතිහාසය' },
  'student.nav.payments.receipts': { en: 'Receipts & Slips', si: 'රිසිට්පත් බාගන්න' },
  'student.nav.payments.outstanding': { en: 'Outstanding Fees', si: 'හිඟ ගාස්තු' },
  'student.nav.notifications': { en: 'Notifications', si: 'දැනුම්දීම්' },
  'student.nav.notifications.announcements': { en: 'Announcements', si: 'නිවේදන' },
  'student.nav.notifications.messages': { en: 'Teacher Messages', si: 'ගුරු පණිවිඩ' },
  'student.nav.account': { en: 'My Account', si: 'මගේ ගිණුම' },
  'student.nav.account.profile': { en: 'My Profile', si: 'මගේ පැතිකඩ' },

  // Teacher Nav (top-level groups)
  'teacher.nav.dashboard': { en: 'Dashboard', si: 'මුල් පිටුව' },
  'teacher.nav.workspace': { en: 'My Academic Workspace', si: 'මගේ අධ්‍යයන අංශය' },
  'teacher.nav.content': { en: 'Learning Content', si: 'ඉගෙනුම් අන්තර්ගතය' },
  'teacher.nav.timetable': { en: 'Timetable & Live', si: 'කාලසටහන සහ සජීවී පන්ති' },
  'teacher.nav.students': { en: 'Student Management', si: 'ශිෂ්‍ය කළමනාකරණය' },
  'teacher.nav.attendance': { en: 'Attendance', si: 'පැමිණීම' },
  'teacher.nav.assignments': { en: 'Assignments', si: 'පැවරුම්' },
  'teacher.nav.exams': { en: 'Examinations', si: 'විභාග' },
  'teacher.nav.performance': { en: 'Academic Performance', si: 'අධ්‍යයන ප්‍රගතිය' },
  'teacher.nav.fees': { en: 'Class Fee Info', si: 'පන්ති ගාස්තු විස්තර' },
  'teacher.nav.comms': { en: 'Communication', si: 'සන්නිවේදනය' },
  'teacher.nav.account': { en: 'My Account', si: 'මගේ ගිණුම' },

  // Super Admin Nav (top-level groups)
  'admin.nav.dashboard': { en: 'Dashboard', si: 'මුල් පිටුව' },
  'admin.nav.analytics': { en: 'Analytics', si: 'විශ්ලේෂණ' },
  'admin.nav.audit': { en: 'Audit Log', si: 'ක්‍රියාකාරකම් වාර්තාව' },
  'admin.nav.users': { en: 'User Management', si: 'පරිශීලක කළමනාකරණය' },
  'admin.nav.academic': { en: 'Academic Management', si: 'අධ්‍යයන කළමනාකරණය' },
  'admin.nav.finance': { en: 'Finance & Payments', si: 'මූල්‍ය සහ ගෙවීම්' },
  'admin.nav.operations': { en: 'Operations & Analytics', si: 'මෙහෙයුම් සහ විශ්ලේෂණ' },
  'admin.nav.communication': { en: 'Communication', si: 'සන්නිවේදනය' },
  'admin.nav.settings': { en: 'Settings & Security', si: 'සැකසුම් සහ ආරක්ෂාව' },
};

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem('edvoraLang');
      return saved === 'si' ? 'si' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('edvoraLang', lang);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = (next) => setLangState(next === 'si' ? 'si' : 'en');
  const toggleLang = () => setLangState((prev) => (prev === 'en' ? 'si' : 'en'));

  const value = useMemo(() => {
    const t = (key, fallback) => {
      const entry = TRANSLATIONS[key];
      if (!entry) return fallback ?? key;
      return entry[lang] || entry.en || fallback || key;
    };
    return { lang, setLang, toggleLang, t };
  }, [lang]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      setLang: () => {},
      toggleLang: () => {},
      t: (_k, fallback) => fallback || _k,
    };
  }
  return ctx;
}
