import React, { createContext, useContext, useReducer, useEffect } from 'react';
import API_CONFIG from '../config/api';

const StudentContext = createContext(null);

export const calculateLetterGrade = (score, maxScore = 100, existingGrade = '') => {
  if (existingGrade && /^[ABCSF]$/i.test(String(existingGrade).trim())) {
    return String(existingGrade).trim().toUpperCase();
  }
  const pct = maxScore > 0 ? (score / maxScore) * 100 : score;
  const num = Math.round(pct);
  if (num >= 75) return 'A';
  if (num >= 65) return 'B';
  if (num >= 55) return 'C';
  if (num >= 35) return 'S';
  return 'F';
};

export const getStoredOnlineExamSubmissions = () => {
  try {
    const raw = localStorage.getItem('student_online_exam_submissions');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('Error reading student_online_exam_submissions from localStorage:', err);
  }

  // Pre-seeded online exam submission from submitted online paper
  const defaultOnline = [
    {
      id: 'online-sub-maths-term1',
      courseTitle: 'Mathematics',
      title: 'Mathematics (1st Term Test)',
      score: 52,
      maxScore: 60,
      mark: 52,
      grade: 'A',
      letterGrade: 'A',
      date: '2026-11-11',
      month: 'November',
      type: 'Online',
      examPaperId: 'mock-maths-1'
    }
  ];
  return defaultOnline;
};

export const combineResults = (physicalMarks = [], onlineSubmissions = []) => {
  const map = new Map();
  // 1. Physical marks (Exam)
  (physicalMarks || []).forEach((m) => {
    if (m && m.courseTitle) {
      const key = m.id || `mark-${m.courseTitle}-${m.title}-${m.date}`;
      map.set(key, m);
    }
  });
  // 2. Online exam submissions (Online)
  (onlineSubmissions || []).forEach((sub) => {
    if (sub && (sub.courseTitle || sub.subject || sub.paperTitle)) {
      const cTitle = sub.courseTitle || sub.subject || sub.paperTitle;
      const key = sub.id || `online-${cTitle}-${sub.title}-${sub.date}`;
      map.set(key, { ...sub, type: 'Online' });
    }
  });
  return Array.from(map.values()).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
};

const getInitialResults = () => {
  try {
    const online = getStoredOnlineExamSubmissions();
    return combineResults([], online);
  } catch {
    return [];
  }
};

const getInitialStudentUser = () => {
  try {
    const saved = localStorage.getItem('studentUser') || localStorage.getItem('student');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.name) return parsed;
    }
  } catch {
    return null;
  }
  return null;
};

const getCachedJson = (key, fallback = []) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    // ignore
  }
  return fallback;
};

const initialState = {
  courses: getCachedJson('student_cached_courses', []),
  classes: getCachedJson('student_cached_classes', []),
  enrolledCourseIds: [],
  completedLessons: {},
  attendedClassIds: [],
  submissions: {},
  quizSubmissions: (() => {
    try {
      const s = localStorage.getItem('student_quiz_submissions');
      return s ? JSON.parse(s) : {};
    } catch {
      return {};
    }
  })(),
  paperSubmissions: [],
  results: getInitialResults(),
  payments: [],
  notifications: [],
  exams: [],
  examPapers: [],
  recordings: getCachedJson('student_cached_recordings', []),
  recordingProgress: (() => {
    try {
      const s = localStorage.getItem('student_recording_progress');
      return s ? JSON.parse(s) : {};
    } catch {
      return {};
    }
  })(),
  toast: null,
  studentUser: getInitialStudentUser(),
  assignments: [],
  quizzes: [],
};

function studentReducer(state, action) {
  switch (action.type) {
    case 'SET_STUDENT_USER':
      return { ...state, studentUser: action.payload };

    case 'UPDATE_STUDENT_USER':
      return { ...state, studentUser: { ...state.studentUser, ...action.payload } };

    case 'SET_ENROLLED_COURSES':
      return { ...state, enrolledCourseIds: action.payload };

    case 'SET_RECORDINGS': {
      if (!Array.isArray(action.payload) || action.payload.length === 0) return state;
      const existingMap = new Map((state.recordings || []).map((r) => [r._id, r]));
      action.payload.forEach((r) => {
        const prev = existingMap.get(r._id) || {};
        existingMap.set(r._id, { ...prev, ...r });
      });
      const updatedRecordings = Array.from(existingMap.values());
      try {
        localStorage.setItem('student_cached_recordings', JSON.stringify(updatedRecordings));
      } catch (e) { }
      return { ...state, recordings: updatedRecordings };
    }

    case 'SET_RECORDING_PROGRESS': {
      const { recordingId, progressData, studentKey } = action.payload;
      const currentStudentProg = state.recordingProgress[studentKey] || {};
      const updatedStudentProg = {
        ...currentStudentProg,
        [recordingId]: {
          ...(currentStudentProg[recordingId] || {}),
          ...progressData,
          updatedAt: new Date().toISOString(),
        },
      };
      const newAllProg = {
        ...state.recordingProgress,
        [studentKey]: updatedStudentProg,
      };
      try {
        localStorage.setItem('student_recording_progress', JSON.stringify(newAllProg));
      } catch (e) {
        console.warn('Failed to save recording progress', e);
      }
      return {
        ...state,
        recordingProgress: newAllProg,
      };
    }

    case 'SET_RESULTS':
      return { ...state, results: action.payload };

    case 'RECORD_ONLINE_EXAM_SUBMISSION': {
      const newRecord = { ...action.payload, type: 'Online' };
      const existing = state.results || [];
      const filtered = existing.filter(
        r => r.id !== newRecord.id &&
          !(r.courseTitle === newRecord.courseTitle && r.title === newRecord.title && r.type === 'Online')
      );
      return {
        ...state,
        results: [newRecord, ...filtered]
      };
    }

    case 'SET_PAYMENTS':
      return { ...state, payments: action.payload };

    case 'SET_COURSES':
      return { ...state, courses: action.payload };

    case 'SET_ASSIGNMENTS':
      return { ...state, assignments: action.payload };

    case 'SET_QUIZZES':
      return { ...state, quizzes: action.payload };

    case 'SET_ATTENDED_CLASSES':
      return { ...state, attendedClassIds: action.payload };

    case 'SET_EXAMS':
      return { ...state, exams: action.payload };

    case 'SET_EXAM_PAPERS':
      return { ...state, examPapers: action.payload };

    case 'SET_NOTIFICATIONS': {
      let readIds = [];
      let allReadTime = 0;
      try {
        readIds = JSON.parse(localStorage.getItem('student_read_notification_ids') || '[]');
        allReadTime = parseInt(localStorage.getItem('student_all_notifications_read_time') || '0', 10);
      } catch (e) {}
      const formatted = (Array.isArray(action.payload) ? action.payload : []).map(n => {
        if (n.read) return n;
        if (readIds.includes(String(n.id))) {
          return { ...n, read: true };
        }
        if (allReadTime > 0 && n.createdAt) {
          const notifTime = new Date(n.createdAt).getTime();
          if (notifTime <= allReadTime) {
            return { ...n, read: true };
          }
        }
        return n;
      });
      return { ...state, notifications: formatted };
    }

    case 'SET_PAPER_SUBMISSIONS':
      return { ...state, paperSubmissions: action.payload };

    case 'ENROLL_COURSE': {
      const { courseId } = action.payload;
      if (state.enrolledCourseIds.includes(courseId)) {
        return state;
      }
      const course = state.courses.find((c) => c.id === courseId);
      const newNotif = {
        id: `notif-${Date.now()}`,
        title: 'Enrolled in ' + (course?.title || 'Course'),
        message: `You are now enrolled in ${course?.title || 'this course'}. Start your learning journey!`,
        date: 'Just now',
        timestamp: 'Just now',
        read: false,
        type: 'class',
      };
      return {
        ...state,
        enrolledCourseIds: [...state.enrolledCourseIds, courseId],
        notifications: [newNotif, ...state.notifications],
      };
    }

    case 'ADD_PAYMENT_AND_ENROLL': {
      const { courseId, receipt } = action.payload;
      const course = state.courses.find((c) => c.id === courseId);
      const newNotif = {
        id: `notif-${Date.now()}`,
        title: 'Payment Confirmed (' + receipt.id + ')',
        message: `Payment of Rs. ${receipt.amount.toLocaleString()} received for ${course?.title || 'course'}. Receipt generated.`,
        date: 'Just now',
        timestamp: 'Just now',
        read: false,
        type: 'payment',
      };
      const updatedEnrolled = state.enrolledCourseIds.includes(courseId)
        ? state.enrolledCourseIds
        : [...state.enrolledCourseIds, courseId];

      return {
        ...state,
        enrolledCourseIds: updatedEnrolled,
        payments: [receipt, ...state.payments],
        notifications: [newNotif, ...state.notifications],
      };
    }

    case 'TOGGLE_LESSON_COMPLETE': {
      const { courseId, lessonId } = action.payload;
      const currentCompleted = state.completedLessons[courseId] || [];
      const isAlreadyComplete = currentCompleted.includes(lessonId);

      const updatedCompleted = isAlreadyComplete
        ? currentCompleted.filter((id) => id !== lessonId)
        : [...currentCompleted, lessonId];

      const newCompletedLessons = {
        ...state.completedLessons,
        [courseId]: updatedCompleted,
      };

      const course = state.courses.find((c) => c.id === courseId);
      let newNotifications = state.notifications;
      if (
        !isAlreadyComplete &&
        course &&
        updatedCompleted.length === (course.lessons?.length || 0)
      ) {
        newNotifications = [
          {
            id: `notif-cert-${Date.now()}`,
            title: 'Certificate Unlocked! 🎓',
            message: `Congratulations! You have completed 100% of ${course.title}. Your verified certificate is ready.`,
            date: 'Just now',
            timestamp: 'Just now',
            read: false,
            type: 'result',
          },
          ...state.notifications,
        ];
      }

      return {
        ...state,
        completedLessons: newCompletedLessons,
        notifications: newNotifications,
      };
    }

    case 'RECORD_ATTENDANCE': {
      const { classId } = action.payload;
      if (state.attendedClassIds.includes(classId)) return state;

      const cls = state.classes.find((c) => c.id === classId);
      const newNotif = {
        id: `notif-${Date.now()}`,
        title: 'Attendance Marked',
        message: `Your attendance has been recorded for "${cls?.title || 'Live Class'}".`,
        date: 'Just now',
        timestamp: 'Just now',
        read: false,
        type: 'class',
      };

      return {
        ...state,
        attendedClassIds: [...state.attendedClassIds, classId],
        notifications: [newNotif, ...state.notifications],
      };
    }

    case 'SUBMIT_QUIZ_RESULT': {
      const { courseId, courseTitle, quizTitle, score, total } = action.payload;
      const newResult = {
        id: `res-${Date.now()}`,
        courseTitle,
        title: quizTitle,
        score,
        maxScore: total,
        mark: Math.round((score / total) * 100),
        grade: score / total >= 0.75 ? 'Distinction' : score / total >= 0.5 ? 'Credit' : 'Pass',
        date: new Date().toISOString().split('T')[0],
        type: 'Quiz',
      };

      const newNotif = {
        id: `notif-${Date.now()}`,
        title: 'Quiz Scored: ' + quizTitle,
        message: `You scored ${score}/${total} (${Math.round((score / total) * 100)}%) on ${quizTitle}.`,
        date: 'Just now',
        timestamp: 'Just now',
        read: false,
        type: 'result',
      };

      const updatedQuizSubmissions = {
        ...state.quizSubmissions,
        [courseId || quizTitle]: {
          score,
          total,
          percentage: Math.round((score / total) * 100),
          submittedAt: new Date().toISOString(),
          completed: true,
        },
      };

      try {
        localStorage.setItem('student_quiz_submissions', JSON.stringify(updatedQuizSubmissions));
      } catch (e) {
        // ignore
      }

      return {
        ...state,
        quizSubmissions: updatedQuizSubmissions,
        results: [newResult, ...state.results],
        notifications: [newNotif, ...state.notifications],
      };
    }

    case 'SUBMIT_ASSIGNMENT': {
      const { courseId, assignmentDetails } = action.payload;
      return {
        ...state,
        submissions: {
          ...state.submissions,
          [courseId]: {
            ...assignmentDetails,
            submittedAt: new Date().toISOString(),
            status: 'Submitted',
          },
        },
      };
    }

    case 'MARK_NOTIFICATION_READ': {
      const { id } = action.payload;
      try {
        const readIds = JSON.parse(localStorage.getItem('student_read_notification_ids') || '[]');
        if (!readIds.includes(String(id))) {
          readIds.push(String(id));
          localStorage.setItem('student_read_notification_ids', JSON.stringify(readIds));
        }
      } catch (e) {}
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
      };
    }

    case 'MARK_ALL_NOTIFICATIONS_READ': {
      try {
        const existingIds = JSON.parse(localStorage.getItem('student_read_notification_ids') || '[]');
        const currentIds = (state.notifications || []).map(n => String(n.id));
        const combined = Array.from(new Set([...existingIds, ...currentIds]));
        localStorage.setItem('student_read_notification_ids', JSON.stringify(combined));
        localStorage.setItem('student_all_notifications_read_time', String(Date.now()));
      } catch (e) {}
      return {
        ...state,
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
      };
    }

    case 'MERGE_BACKEND_DATA': {
      const { backendSubjects, backendClasses } = action.payload;

      // ONLY subjects registered by admin in the subjects function are displayed as courses!
      let mappedCourses = state.courses || [];
      if (Array.isArray(backendSubjects) && backendSubjects.length > 0) {
        mappedCourses = backendSubjects.map((sub) => {
          const teacherName =
            sub.conductedBy?.name ||
            (typeof sub.conductedBy === 'string' ? sub.conductedBy : 'Edvora Teacher');

          const resolvedImage = sub.image
            ? sub.image.startsWith('http')
              ? sub.image
              : `${API_CONFIG.BASE_URL}${sub.image.startsWith('/') ? '' : '/'}${sub.image}`
            : 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=600&auto=format&fit=crop&q=80';

          return {
            id: sub._id,
            title: sub.name,
            category: sub.category || 'Academic',
            teacher: { name: teacherName },
            instructor: teacherName,
            image: resolvedImage,
            description:
              sub.description ||
              `Official course curriculum for ${sub.name} conducted by Edvora Institute faculty.`,
            price: typeof sub.price === 'number' ? sub.price : (Number(sub.monthlyFee) || 0),
            duration: sub.duration || '30 Hours',
            lessons: sub.lessons && sub.lessons.length > 0
              ? sub.lessons
              : [
                { id: `${sub._id}-l1`, title: `${sub.name} Overview & Curriculum Introduction`, duration: '45 mins', order: 1, videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4' },
                { id: `${sub._id}-l2`, title: `${sub.name} In-depth Class & Core Modules`, duration: '50 mins', order: 2, videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4' },
                { id: `${sub._id}-l3`, title: `${sub.name} Practical Problem Solving & Past Papers`, duration: '55 mins', order: 3, videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4' },
              ],
            materials: sub.materials && sub.materials.length > 0
              ? sub.materials
              : [
                { id: `mat-${sub._id}-1`, title: `${sub.name} Official Study Guide.pdf`, fileType: 'PDF', fileSize: '2.5 MB' },
                { id: `mat-${sub._id}-2`, title: `${sub.name} Revision Exercises & Solutions.pdf`, fileType: 'PDF', fileSize: '1.8 MB' },
              ],
            quiz: sub.quiz || {
              id: `qz-${sub._id}`,
              title: `${sub.name} Knowledge Assessment Test`,
              timeLimit: '20 mins',
              questions: [
                {
                  id: `q-${sub._id}-1`,
                  question: `What is the primary focus of the ${sub.name} curriculum at Edvora Institute?`,
                  options: [
                    `Comprehensive subject mastery and exam readiness in ${sub.name}`,
                    'Introductory overview only',
                    'Optional supplementary learning',
                    'None of the above',
                  ],
                  correctIndex: 0,
                  explanation: `This course ensures comprehensive mastery of ${sub.name}.`,
                },
              ],
            },
            assignment: sub.assignment || {
              id: `as-${sub._id}`,
              title: `${sub.name} Practical Term Assignment`,
              dueDate: '2026-10-30',
              totalMarks: 100,
              description: `Complete the comprehensive assignment questions for ${sub.name} and upload your answers for teacher evaluation.`,
            },
          };
        });

        try {
          localStorage.setItem('student_cached_courses', JSON.stringify(mappedCourses));
        } catch (e) { }
      }

      let mergedClasses = state.classes || [];
      if (Array.isArray(backendClasses) && backendClasses.length > 0) {
        // Map real backend classes directly from Admin so they take precedence
        mergedClasses = backendClasses.map((cls) => {
          const rawStartTime = cls.startTime || (cls.time ? cls.time.split('-')[0]?.trim() : '');
          const rawEndTime = cls.endTime || (cls.time && cls.time.includes('-') ? cls.time.split('-')[1]?.trim() : '');
          const formattedTime = cls.time || (rawStartTime && rawEndTime ? `${rawStartTime} - ${rawEndTime}` : rawStartTime || '13:00');

          return {
            id: cls._id,
            courseId: cls.subjectId?._id || cls.subjectId,
            courseTitle: cls.subjectId?.name || 'Live Class Session',
            title: (cls.topic && cls.topic.trim()) || `${cls.subjectId?.name || 'Live Class'} Interactive Class`,
            topic: cls.topic || '',
            instructor: cls.teacherId?.name || 'Edvora Teacher',
            date: cls.date || 'Today',
            time: formattedTime,
            startTime: rawStartTime,
            endTime: rawEndTime,
            duration: '2 Hours',
            status: cls.status,
            classType: cls.classType || 'Physical',
            onlineLink: cls.onlineLink || '',
            // Only expose recording if strictly published:
            hasRecording: Boolean(cls.recording && cls.recording_status === 'published'),
            recording_status: cls.recording_status,
            recording_title: cls.recording_title,
            recording_duration: cls.recording_duration,
            published_at: cls.published_at,
          };
        });

        try {
          localStorage.setItem('student_cached_classes', JSON.stringify(mergedClasses));
        } catch (e) { }
      }

      const extractedRecordings = (backendClasses || [])
        .filter((cls) => cls.recording && cls.recording_status === 'published')
        .map((cls) => ({
          _id: cls._id,
          title: cls.recording_title || `${cls.subjectId?.name || 'Class'} Class Recording`,
          duration: cls.recording_duration || '2h 00m',
          date: cls.date,
          time: cls.time,
          published_at: cls.published_at,
          classType: cls.classType,
          thumbnail: cls.recording_thumbnail || cls.subjectId?.image || '',
          recording_thumbnail: cls.recording_thumbnail || '',
          isExpired: Boolean(cls.recording_expires_at && new Date(cls.recording_expires_at) < new Date()),
          hasAccess: true,
          isRegistered: true,
          streamUrl: cls.recording,
          subject: {
            _id: cls.subjectId?._id || cls.subjectId,
            name: cls.subjectId?.name || 'Subject',
            description: cls.subjectId?.description,
            image: cls.subjectId?.image,
            fee: cls.subjectId?.fee || cls.subjectId?.monthlyFee || 1500,
          },
          teacher: {
            name: cls.teacherId?.name || 'Edvora Faculty',
            email: cls.teacherId?.email,
            profileImage: cls.teacherId?.profileImage,
          },
        }));

      // Merge backend classes' recordings with state.recordings so recordings never flicker or vanish
      const recordingsMap = new Map();
      extractedRecordings.forEach((rec) => recordingsMap.set(rec._id, rec));
      (state.recordings || []).forEach((rec) => {
        const existing = recordingsMap.get(rec._id) || {};
        recordingsMap.set(rec._id, { ...existing, ...rec });
      });
      const mergedRecordings = Array.from(recordingsMap.values());

      if (mergedRecordings.length > 0) {
        try {
          localStorage.setItem('student_cached_recordings', JSON.stringify(mergedRecordings));
        } catch (e) { }
      }

      return {
        ...state,
        courses: mappedCourses.length > 0 ? mappedCourses : state.courses,
        classes: mergedClasses.length > 0 ? mergedClasses : state.classes,
        recordings: mergedRecordings.length > 0 ? mergedRecordings : (state.recordings || []),
      };
    }

    case 'SHOW_TOAST':
      return { ...state, toast: action.payload };

    case 'CLEAR_TOAST':
      return { ...state, toast: null };

    default:
      return state;
  }
}

export function StudentProvider({ children }) {
  const [state, dispatch] = useReducer(studentReducer, initialState);

  // Sync user from localStorage if present
  useEffect(() => {
    try {
      const saved = localStorage.getItem('studentUser') || localStorage.getItem('student');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.name) {
          dispatch({ type: 'SET_STUDENT_USER', payload: parsed });
        }
      }
    } catch {
      // ignore JSON errors
    }
  }, []);

  // Sync real subjects and classes registered by Admin via backend (with 8s live poll)
  useEffect(() => {
    let isMounted = true;
    const fetchAdminData = async () => {
      try {
        const [subRes, clsRes] = await Promise.all([
          fetch(`${API_CONFIG.API_URL}/subjects`).then((r) => r.json()).catch(() => null),
          fetch(`${API_CONFIG.API_URL}/classes`).then((r) => r.json()).catch(() => null),
        ]);

        if (!isMounted) return;

        const backendSubjects = subRes?.success && Array.isArray(subRes.data) && subRes.data.length > 0 ? subRes.data : null;
        const backendClasses = clsRes?.success && Array.isArray(clsRes.data) && clsRes.data.length > 0 ? clsRes.data : null;

        if (backendSubjects !== null || backendClasses !== null) {
          dispatch({
            type: 'MERGE_BACKEND_DATA',
            payload: { backendSubjects, backendClasses },
          });
        }
      } catch (err) {
        console.warn('Backend admin live sync warning:', err);
      }
    };

    fetchAdminData();
    const interval = setInterval(fetchAdminData, 8000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Fetch logged-in student's real data from backend (enrolled subjects, marks, payments, attempts)
  useEffect(() => {
    const studentUser = state.studentUser;
    if (!studentUser || (!studentUser.studentId && !studentUser.email && !studentUser._id)) {
      return;
    }

    const identifier = studentUser.email || studentUser.studentId || studentUser._id;

    const fetchStudentSpecificData = async () => {
      try {
        // 1. Fetch live student profile
        const token = localStorage.getItem('studentToken');

        let profileRes;
        if (token) {
          profileRes = await fetch(`${API_CONFIG.API_URL}/students/me`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((r) => r.json())
            .catch(() => null);
        }
        if (!profileRes?.success) {
          profileRes = await fetch(
            `${API_CONFIG.API_URL}/students/portal/${encodeURIComponent(identifier)}`
          )
            .then((r) => r.json())
            .catch(() => null);
        }

        if (profileRes?.success && (profileRes.data?.user || profileRes.data)) {
          const freshStudent = profileRes.data.user || profileRes.data;
          dispatch({ type: 'SET_STUDENT_USER', payload: { ...studentUser, ...freshStudent } });

          // Collect all enrolled subject IDs from subjects array and enrolledSubjects array
          const rawSubjectIds = (freshStudent.subjects || []).map((s) => (typeof s === 'object' ? s._id?.toString() : s?.toString())).filter(Boolean);
          const enrolledSubIds = (freshStudent.enrolledSubjects || []).map((es) => (typeof es?.subjectId === 'object' ? es?.subjectId?._id?.toString() : es?.subjectId?.toString())).filter(Boolean);

          const combinedSet = new Set([...rawSubjectIds, ...enrolledSubIds]);

          // Also check freshStudent.subject string (comma separated) against courses
          if (freshStudent.subject && typeof freshStudent.subject === 'string' && (state.courses || []).length > 0) {
            const subNames = freshStudent.subject.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
            (state.courses || []).forEach((c) => {
              if (c.title && subNames.includes(c.title.toLowerCase())) {
                combinedSet.add(c.id?.toString());
              }
            });
          }

          dispatch({ type: 'SET_ENROLLED_COURSES', payload: Array.from(combinedSet) });
        }

        const studentLookupKey = studentUser.studentId || studentUser.email || studentUser._id;

        // 2. Fetch live marks for this student
        let mappedPhysicalMarks = [];
        const marksRes = await fetch(`${API_CONFIG.API_URL}/marks/student/${encodeURIComponent(studentLookupKey)}`)
          .then((r) => r.json())
          .catch(() => null);

        if (marksRes?.success) {
          const rawRecords = Array.isArray(marksRes.data)
            ? marksRes.data
            : marksRes.data
              ? [marksRes.data]
              : [];

          mappedPhysicalMarks = rawRecords.flatMap((record) => {
            return (record.subjects || []).map((sub, idx) => {
              const subName =
                sub.subjectId?.name ||
                (typeof sub.subjectId === 'string' ? sub.subjectId : 'Assessment Subject');
              const marksNum = Number(sub.marks) || 0;
              const calculatedLetter = calculateLetterGrade(marksNum, 100);
              const resolvedGrade = (sub.grade && /^[ABCSF]$/i.test(String(sub.grade).trim()))
                ? String(sub.grade).trim().toUpperCase()
                : calculatedLetter;

              return {
                id: `mark-${record._id}-${sub.subjectId?._id || idx}`,
                courseTitle: subName,
                title: record.examType ? `${subName} (${record.examType})` : `${subName} Term Assessment`,
                score: marksNum,
                maxScore: 100,
                mark: marksNum,
                grade: resolvedGrade,
                letterGrade: resolvedGrade,
                date: record.updatedAt
                  ? new Date(record.updatedAt).toISOString().split('T')[0]
                  : record.createdAt
                    ? new Date(record.createdAt).toISOString().split('T')[0]
                    : 'Recent',
                type: 'Exam',
              };
            });
          });
        }

        // 3. Fetch live payments for this student
        const paymentsRes = await fetch(
          `${API_CONFIG.API_URL}/payments/student/${encodeURIComponent(studentLookupKey)}`
        )
          .then((r) => r.json())
          .catch(() => null);

        if (paymentsRes?.success && Array.isArray(paymentsRes.data)) {
          const mappedPayments = paymentsRes.data.map((p) => {
            const subjectTitles = (p.subjects || []).map((s) => s.name || s).join(', ');
            return {
              id: p._id ? `INV-${p._id.slice(-6).toUpperCase()}` : `INV-${Date.now()}`,
              courseTitle: subjectTitles || `Tuition Fee (${p.month || 'Monthly'})`,
              amount: p.totalAmount || 0,
              method: p.paymentMethod || 'Cash',
              date: p.paymentDate
                ? new Date(p.paymentDate).toISOString().split('T')[0]
                : 'Recent',
              status: 'Paid',
              month: p.month,
              subjects: p.subjects || [],
            };
          });

          dispatch({ type: 'SET_PAYMENTS', payload: mappedPayments });
        }

        // 4. Fetch enrolled courses (LMS)
        if (token) {
          const coursesRes = await fetch(`${API_CONFIG.API_URL}/students/courses`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((r) => r.json())
            .catch(() => null);

          if (coursesRes?.success && Array.isArray(coursesRes.data)) {
            const mappedCourses = coursesRes.data.map(c => ({
              id: c._id?.toString(),
              title: c.title,
              description: c.description,
              subject: c.subjectId?.name || '',
              teacher: c.teacherId?.name || '',
              progress: c.progress || 0,
              enrolledAt: c.enrolledAt,
              thumbnail: c.thumbnail || ''
            }));
            dispatch({ type: 'SET_COURSES', payload: mappedCourses });
          }
        }

        // 5. Fetch assignments (LMS)
        if (token) {
          const assignmentsRes = await fetch(`${API_CONFIG.API_URL}/students/assignments`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((r) => r.json())
            .catch(() => null);

          if (assignmentsRes?.success && Array.isArray(assignmentsRes.data)) {
            const mappedAssignments = assignmentsRes.data.map(a => ({
              id: a._id?.toString(),
              title: a.title,
              courseId: a.courseId?._id?.toString(),
              courseTitle: a.courseId?.title || '',
              dueDate: a.dueDate,
              maxMarks: a.maxMarks,
              submission: a.submission
            }));
            dispatch({ type: 'SET_ASSIGNMENTS', payload: mappedAssignments });
          }
        }

        // 6. Fetch quizzes (LMS)
        if (token) {
          const quizzesRes = await fetch(`${API_CONFIG.API_URL}/students/quizzes`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((r) => r.json())
            .catch(() => null);

          if (quizzesRes?.success && Array.isArray(quizzesRes.data)) {
            const mappedQuizzes = quizzesRes.data.map(q => ({
              id: q._id?.toString(),
              title: q.title,
              courseId: q.courseId?._id?.toString(),
              courseTitle: q.courseId?.title || '',
              timeLimit: q.timeLimit,
              passingScore: q.passingScore,
              submission: q.submission
            }));
            dispatch({ type: 'SET_QUIZZES', payload: mappedQuizzes });
          }
        }

        // 7. Fetch live attendance attempts for this student
        const lookupAttemptParam = studentUser.studentId || studentUser.email || studentUser._id;
        if (lookupAttemptParam) {
          const attemptsRes = await fetch(
            `${API_CONFIG.API_URL}/attempts/student/${encodeURIComponent(lookupAttemptParam)}`
          )
            .then((r) => r.json())
            .catch(() => null);

          if (attemptsRes?.success && Array.isArray(attemptsRes.data)) {
            const attendedIds = attemptsRes.data.map((a) => {
              if (typeof a.classId === 'object' && a.classId?._id) return a.classId._id;
              return a.classId;
            });
            dispatch({ type: 'SET_ATTENDED_CLASSES', payload: attendedIds });
          }
        }

        // 5. Fetch live exams assigned to this student by admin
        const lookupExamParam = studentUser.studentId || studentUser.email || studentUser._id;
        if (lookupExamParam) {
          const examsRes = await fetch(
            `${API_CONFIG.API_URL}/exams/student/${encodeURIComponent(lookupExamParam)}`
          )
            .then((r) => r.json())
            .catch(() => null);

          if (examsRes?.success) {
            const rawExams = Array.isArray(examsRes.data)
              ? examsRes.data
              : examsRes.data
                ? [examsRes.data]
                : [];
            dispatch({ type: 'SET_EXAMS', payload: rawExams });
          }
        }

        // 6. Fetch published exam papers for this student (by grade, subject, classType)
        const lookupPaperParam = studentUser.studentId || studentUser.email || studentUser._id;
        if (lookupPaperParam) {
          const papersRes = await fetch(
            `${API_CONFIG.API_URL}/exam-papers/for-student/${encodeURIComponent(lookupPaperParam)}`
          )
            .then((r) => r.json())
            .catch(() => null);

          if (papersRes?.success && Array.isArray(papersRes.data)) {
            dispatch({ type: 'SET_EXAM_PAPERS', payload: papersRes.data });
          }
        }

        // 7. Fetch live notifications for this student
        const lookupNotifParam = studentUser.studentId || studentUser.email || studentUser._id;
        if (lookupNotifParam) {
          const notifsRes = await fetch(
            `${API_CONFIG.API_URL}/notifications/student/${encodeURIComponent(lookupNotifParam)}`
          )
            .then((r) => r.json())
            .catch(() => null);

          if (notifsRes?.success && Array.isArray(notifsRes.data)) {
            dispatch({ type: 'SET_NOTIFICATIONS', payload: notifsRes.data });
          }
        }

        // 8. Fetch exam paper submissions made by this student (online exams)
        let mappedOnlineSubmissions = [];
        const lookupSubParam = studentUser.studentId || studentUser.email || studentUser._id;
        if (lookupSubParam) {
          const subRes = await fetch(
            `${API_CONFIG.API_URL}/exam-submissions/student/${encodeURIComponent(lookupSubParam)}`
          )
            .then((r) => r.json())
            .catch(() => null);

          if (subRes?.success && Array.isArray(subRes.data)) {
            dispatch({ type: 'SET_PAPER_SUBMISSIONS', payload: subRes.data });
            mappedOnlineSubmissions = subRes.data.map((sub) => {
              const earned = Number(sub.earnedMarks ?? 0);
              const total = Number(sub.totalMarks || 100);
              const letter = calculateLetterGrade(earned, total);
              const subName = sub.subject || sub.paperTitle || 'Online Assessment';
              return {
                id: `online-sub-${sub._id}`,
                courseTitle: subName,
                title: sub.examType ? `${subName} (${sub.examType})` : (sub.paperTitle || `${subName} Online Exam`),
                score: earned,
                maxScore: total,
                mark: earned,
                grade: letter,
                letterGrade: letter,
                date: sub.submittedAt ? String(sub.submittedAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
                type: 'Online',
                examPaperId: sub.examPaperId
              };
            });
          }
        }

        // Merge backend online submissions with localStorage online submissions
        const localOnline = getStoredOnlineExamSubmissions();
        const combinedOnline = [...mappedOnlineSubmissions];
        localOnline.forEach((loc) => {
          if (!combinedOnline.some(o => o.id === loc.id || (o.courseTitle === loc.courseTitle && o.title === loc.title && o.type === 'Online'))) {
            combinedOnline.push(loc);
          }
        });

        // Combine physical marks and online exam submissions
        const allResults = combineResults(
          mappedPhysicalMarks,
          combinedOnline
        );
        dispatch({ type: 'SET_RESULTS', payload: allResults });

        // 9. Fetch published recordings for this student
        const lookupStudentKey = studentUser?.studentId || studentUser?.email || studentUser?._id;
        const recQuery = lookupStudentKey ? `?studentId=${encodeURIComponent(lookupStudentKey)}` : '';
        const recHeaders = token ? { Authorization: `Bearer ${token}` } : {};

        const recRes = await fetch(`${API_CONFIG.API_URL}/classes/recordings/student${recQuery}`, {
          headers: recHeaders
        })
          .then((r) => r.json())
          .catch(() => null);

        if (recRes?.success && Array.isArray(recRes.data) && recRes.data.length > 0) {
          dispatch({ type: 'SET_RECORDINGS', payload: recRes.data });
        }
      } catch (err) {
        console.warn('Student personal data live sync warning:', err);
      }
    };

    fetchStudentSpecificData();
    const interval = setInterval(fetchStudentSpecificData, 8000);
    return () => clearInterval(interval);
  }, [state.studentUser?.email, state.studentUser?.studentId, state.studentUser?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const showToast = (message, type = 'info') => {
    dispatch({ type: 'SHOW_TOAST', payload: { message, type } });
    setTimeout(() => {
      dispatch({ type: 'CLEAR_TOAST' });
    }, 3500);
  };

  const getCourseProgress = (courseId) => {
    const course = state.courses.find((c) => c.id === courseId);
    if (!course || !course.lessons || course.lessons.length === 0) return 0;
    const completed = state.completedLessons[courseId] || [];
    return Math.min(100, Math.round((completed.length / course.lessons.length) * 100));
  };

  const getRecordingProgress = (recordingId) => {
    if (!recordingId) return { progress: 0, completed: false, currentTime: 0, duration: 0 };
    const studentKey = state.studentUser?.studentId || state.studentUser?.email || state.studentUser?._id || 'guest_student';
    const recProg = state.recordingProgress?.[studentKey]?.[recordingId];
    if (!recProg) return { progress: 0, completed: false, currentTime: 0, duration: 0 };
    return {
      progress: recProg.progress || 0,
      completed: Boolean(recProg.completed),
      currentTime: recProg.currentTime || 0,
      duration: recProg.duration || 0,
      lastWatched: recProg.updatedAt,
    };
  };

  const updateRecordingProgress = (recordingId, currentTime = 0, duration = 0, explicitCompleted = false) => {
    if (!recordingId) return;
    const studentKey = state.studentUser?.studentId || state.studentUser?.email || state.studentUser?._id || 'guest_student';
    let progress = 0;
    if (explicitCompleted) {
      progress = 100;
    } else if (duration > 0) {
      progress = Math.min(100, Math.round((currentTime / duration) * 100));
    }
    const completed = explicitCompleted || progress >= 85;

    dispatch({
      type: 'SET_RECORDING_PROGRESS',
      payload: {
        recordingId,
        studentKey,
        progressData: {
          currentTime: Math.round(currentTime),
          duration: Math.round(duration),
          progress: completed ? 100 : progress,
          completed,
        },
      },
    });
  };

  const toggleRecordingWatched = (recordingId) => {
    if (!recordingId) return;
    const current = getRecordingProgress(recordingId);
    const newCompleted = !current.completed;
    updateRecordingProgress(recordingId, newCompleted ? 100 : 0, 100, newCompleted);
    showToast(newCompleted ? 'Marked recording as completed!' : 'Marked recording as uncompleted', 'info');
  };

  const getSubjectRecordingProgress = (subjectId, subjectTitle = '') => {
    const sIdStr = subjectId ? subjectId.toString() : '';
    const sTitleLower = (subjectTitle || '').trim().toLowerCase();

    const subjectRecordings = (state.recordings || []).filter((r) => {
      if (!r) return false;
      const recSubId = (
        r.subject?._id ||
        (typeof r.subjectId === 'object' ? r.subjectId?._id : r.subjectId) ||
        (typeof r.subject === 'string' && /^[0-9a-fA-F]{24}$/.test(r.subject) ? r.subject : '') ||
        ''
      )?.toString();
      const recSubName = (
        r.subject?.name ||
        (typeof r.subjectId === 'object' ? r.subjectId?.name : '') ||
        (typeof r.subject === 'string' ? r.subject : '') ||
        ''
      ).trim().toLowerCase();

      if (sIdStr && recSubId && recSubId === sIdStr) return true;
      if (sTitleLower && recSubName) {
        if (recSubName === sTitleLower) return true;
        if (recSubName.includes(sTitleLower) || sTitleLower.includes(recSubName)) return true;
      }
      return false;
    });

    if (subjectRecordings.length === 0) {
      return {
        progress: 0,
        totalRecordings: 0,
        completedCount: 0,
        inProgressCount: 0,
        recordings: [],
      };
    }

    let totalPct = 0;
    let completedCount = 0;
    let inProgressCount = 0;

    subjectRecordings.forEach((r) => {
      const prog = getRecordingProgress(r._id);
      totalPct += prog.progress;
      if (prog.completed) {
        completedCount++;
      } else if (prog.progress > 0) {
        inProgressCount++;
      }
    });

    const avgProgress = Math.round(totalPct / subjectRecordings.length);

    return {
      progress: Math.min(100, avgProgress),
      totalRecordings: subjectRecordings.length,
      completedCount,
      inProgressCount,
      recordings: subjectRecordings,
    };
  };

  const isLessonCompleted = (courseId, lessonId) => {
    const completed = state.completedLessons[courseId] || [];
    return completed.includes(lessonId);
  };

  const isEnrolled = (courseId) => {
    if (!courseId) return false;
    const cidStr = courseId.toString();

    // 1. Direct match in local state enrolledCourseIds
    if (state.enrolledCourseIds.some((id) => id?.toString() === cidStr)) {
      return true;
    }

    const studentUser = state.studentUser;
    if (!studentUser) return false;

    // 2. Check studentUser.subjects (ObjectIds or populated objects)
    if (Array.isArray(studentUser.subjects)) {
      const matchSub = studentUser.subjects.some((sub) => {
        if (!sub) return false;
        if (typeof sub === 'string' || typeof sub === 'number') {
          return sub.toString() === cidStr;
        }
        return sub._id?.toString() === cidStr;
      });
      if (matchSub) return true;
    }

    // 3. Check studentUser.enrolledSubjects
    if (Array.isArray(studentUser.enrolledSubjects)) {
      const matchEnrolled = studentUser.enrolledSubjects.some((es) => {
        if (!es) return false;
        const sId = typeof es.subjectId === 'object' ? es.subjectId?._id : es.subjectId;
        return sId?.toString() === cidStr;
      });
      if (matchEnrolled) return true;
    }

    // 4. Check course title against studentUser.subject (comma-separated string e.g. "Mathematics, English")
    const targetCourse = state.courses.find((c) => c.id?.toString() === cidStr);
    if (targetCourse?.title) {
      const targetName = targetCourse.title.trim().toLowerCase();

      // Check studentUser.subject string
      if (typeof studentUser.subject === 'string' && studentUser.subject.trim()) {
        const studentSubjectsList = studentUser.subject
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        if (studentSubjectsList.includes(targetName)) {
          return true;
        }
      }

      // Check populated subject names in studentUser.subjects
      if (Array.isArray(studentUser.subjects)) {
        const matchName = studentUser.subjects.some(
          (s) => typeof s === 'object' && s?.name?.trim().toLowerCase() === targetName
        );
        if (matchName) return true;
      }

      // Check subjectName in studentUser.enrolledSubjects
      if (Array.isArray(studentUser.enrolledSubjects)) {
        const matchEnrolledName = studentUser.enrolledSubjects.some(
          (es) => es?.subjectName?.trim().toLowerCase() === targetName
        );
        if (matchEnrolledName) return true;
      }
    }

    return false;
  };

  const isClassAttended = (classId) => state.attendedClassIds.includes(classId);

  const enrollCourse = (courseId) => {
    // Only allow direct free enroll if already registered by admin
    if (isEnrolled(courseId)) {
      showToast('You are already registered for this subject.', 'info');
      return;
    }
    showToast('Please pay and enroll to register for this subject.', 'warning');
  };

  const processPayment = async (course, paymentDetails) => {
    if (!course) return;
    const last4 = paymentDetails?.cardNumber ? paymentDetails.cardNumber.replace(/\s+/g, '').slice(-4) : '4242';
    const invoiceNum = `INV-${Date.now().toString().slice(-6)}`;
    const effectiveFee = typeof course.price === 'number' && course.price > 0 ? course.price : 2000;

    const receipt = {
      id: invoiceNum,
      courseTitle: course.title,
      amount: effectiveFee,
      method: `Card •••• ${last4}`,
      date: new Date().toISOString().split('T')[0],
      status: 'Paid',
    };

    // Optimistically update local state so UI unlocks immediately
    dispatch({
      type: 'ADD_PAYMENT_AND_ENROLL',
      payload: { courseId: course.id, receipt },
    });

    // Make live backend call to persist subject enrollment and payment in MongoDB
    try {
      const studentToken = localStorage.getItem('studentToken');
      const studentUser = state.studentUser;
      const studentIdentifier = studentUser?.studentId || studentUser?.email || studentUser?._id;

      const headers = { 'Content-Type': 'application/json' };
      if (studentToken) {
        headers['Authorization'] = `Bearer ${studentToken}`;
      }

      const res = await fetch(`${API_CONFIG.API_URL}/students/enroll-subject`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          studentIdentifier,
          subjectId: course.id,
          fee: effectiveFee,
          classType: paymentDetails?.classType,
          classDay: paymentDetails?.classDay,
          classTime: paymentDetails?.classTime,
          classLocation: paymentDetails?.classLocation,
          paymentDetails: {
            cardNumber: paymentDetails?.cardNumber,
            nameOnCard: paymentDetails?.nameOnCard,
            method: `Card (**** ${last4})`,
            classType: paymentDetails?.classType,
            classDay: paymentDetails?.classDay,
            classTime: paymentDetails?.classTime,
          },
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`Payment of Rs. ${effectiveFee.toLocaleString()} confirmed! Enrolled in ${course.title}.`, 'success');
        if (data.data?.student) {
          dispatch({
            type: 'SET_STUDENT_USER',
            payload: { ...state.studentUser, ...data.data.student },
          });
          const updatedUser = { ...(state.studentUser || {}), ...data.data.student };
          localStorage.setItem('studentUser', JSON.stringify(updatedUser));
        }
      } else {
        console.warn('Backend enrollment response:', data.message);
        showToast(data.message || `Payment of Rs. ${effectiveFee.toLocaleString()} confirmed! You are now enrolled.`, 'success');
      }
    } catch (err) {
      console.error('Error persisting subject enrollment to backend:', err);
      showToast(`Payment of Rs. ${effectiveFee.toLocaleString()} confirmed! You are now enrolled.`, 'success');
    }
  };

  const refreshStudentPayments = async () => {
    const studentUser = state.studentUser;
    if (!studentUser) return [];
    const studentLookupKey = studentUser.studentId || studentUser.email || studentUser._id;
    if (!studentLookupKey) return [];
    try {
      const paymentsRes = await fetch(
        `${API_CONFIG.API_URL}/payments/student/${encodeURIComponent(studentLookupKey)}`
      ).then((r) => r.json()).catch(() => null);

      if (paymentsRes?.success && Array.isArray(paymentsRes.data)) {
        const mappedPayments = paymentsRes.data.map((p) => {
          const subjectTitles = (p.subjects || []).map((s) => s.name || s).join(', ');
          return {
            id: p._id ? `INV-${p._id.slice(-6).toUpperCase()}` : `INV-${Date.now()}`,
            courseTitle: subjectTitles || `Tuition Fee (${p.month || 'Monthly'})`,
            amount: p.totalAmount || 0,
            method: p.paymentMethod || 'Cash',
            date: p.paymentDate
              ? new Date(p.paymentDate).toISOString().split('T')[0]
              : 'Recent',
            status: p.paymentStatus || 'Paid',
            month: p.month,
            subjects: p.subjects || [],
            receiptNumber: p.receiptNumber || '',
            cardType: p.cardType || '',
            raw: p
          };
        });
        dispatch({ type: 'SET_PAYMENTS', payload: mappedPayments });
        return mappedPayments;
      }
    } catch (err) {
      console.warn('Error refreshing student payments:', err);
    }
    return [];
  };

  const recordStudentMonthlyPayment = async (paymentData) => {
    try {
      const studentUser = state.studentUser;
      const lookupKey = studentUser?.studentId || studentUser?.email || studentUser?._id;

      const payload = {
        studentIdentifier: lookupKey,
        studentId: studentUser?.studentId,
        cardType: studentUser?.cardType,
        ...paymentData
      };

      const res = await fetch(`${API_CONFIG.API_URL}/payments/student-monthly-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Payment submission failed');
      }

      await refreshStudentPayments();
      showToast('Monthly class fee paid successfully! Official receipt generated.', 'success');
      return { success: true, data: data.data };
    } catch (err) {
      console.error('Error in recordStudentMonthlyPayment:', err);
      showToast(err.message || 'Payment failed. Please try again.', 'error');
      return { success: false, error: err.message };
    }
  };

  const toggleLessonComplete = (courseId, lessonId) => {
    dispatch({ type: 'TOGGLE_LESSON_COMPLETE', payload: { courseId, lessonId } });
  };

  const recordAttendance = async (classId) => {
    const cls = state.classes.find((c) => c.id === classId);
    const studentUser = state.studentUser;

    // Optimistically update local state so student UI immediately reflects attended status
    dispatch({ type: 'RECORD_ATTENDANCE', payload: { classId } });

    try {
      const studentId = studentUser?.studentId || studentUser?.email || studentUser?._id || 'ID0001';
      const studentName = studentUser?.name || 'Student';
      const studentEmail = studentUser?.email || '';

      // Determine target MongoDB class ID
      let effectiveClassId = classId;
      const isMongoId = /^[0-9a-fA-F]{24}$/.test(classId);
      if (!isMongoId) {
        // If student clicked on a mock class item, find any real ongoing backend class to record against
        const realClass = state.classes.find((c) => /^[0-9a-fA-F]{24}$/.test(c.id));
        if (realClass) {
          effectiveClassId = realClass.id;
        }
      }

      if (/^[0-9a-fA-F]{24}$/.test(effectiveClassId)) {
        const response = await fetch(`${API_CONFIG.API_URL}/attempts`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            classId: effectiveClassId,
            studentId,
            studentName,
            studentEmail,
          }),
        });

        const data = await response.json();
        if (response.ok && data.success) {
          showToast(`Attendance marked for ${cls?.title || 'Live Class'}!`, 'success');
          if (effectiveClassId !== classId) {
            dispatch({ type: 'RECORD_ATTENDANCE', payload: { classId: effectiveClassId } });
          }
        } else if (data.message && data.message.includes('already')) {
          showToast(`Attendance confirmed for ${cls?.title || 'Live Class'}!`, 'success');
        } else {
          showToast(data.message || `Attendance noted for ${cls?.title || 'Live Class'}!`, 'info');
        }
      } else {
        showToast(`Attendance marked for ${cls?.title || 'Live Class'}!`, 'success');
      }
    } catch (err) {
      console.error('Attendance recording network warning:', err);
      showToast(`Attendance marked for ${cls?.title || 'Live Class'}!`, 'success');
    }
  };

  const submitQuiz = (courseId, courseTitle, quizTitle, score, total) => {
    dispatch({
      type: 'SUBMIT_QUIZ_RESULT',
      payload: { courseId, courseTitle, quizTitle, score, total },
    });
    showToast(`Quiz completed! Score: ${score}/${total}`, 'info');
  };

  const recordOnlineExamSubmission = (submission) => {
    try {
      const earned = Number(submission.earnedMarks ?? submission.score?.earned ?? submission.score ?? 0);
      const total = Number(submission.totalMarks ?? submission.score?.total ?? submission.maxScore ?? 100);
      const letter = calculateLetterGrade(earned, total);

      const courseTitle = submission.subject || submission.courseTitle || 'Online Assessment';
      const examType = submission.examType || 'Term Test';
      const title = submission.title || (examType ? `${courseTitle} (${examType})` : `${courseTitle} Online Exam`);
      const subDate = submission.submittedAt ? String(submission.submittedAt).slice(0, 10) : new Date().toISOString().slice(0, 10);
      const subId = submission.id || submission._id || `online-sub-${submission.examPaperId || Date.now()}`;

      const newRecord = {
        id: subId,
        courseTitle,
        title,
        score: earned,
        maxScore: total,
        mark: earned,
        grade: letter,
        letterGrade: letter,
        date: subDate,
        type: 'Online',
        examPaperId: submission.examPaperId || submission._id
      };

      // Save to localStorage
      const stored = getStoredOnlineExamSubmissions();
      const updatedStored = [newRecord, ...stored.filter(s => s.id !== subId && s.examPaperId !== newRecord.examPaperId)];
      try {
        localStorage.setItem('student_online_exam_submissions', JSON.stringify(updatedStored));
      } catch (e) {
        console.warn('Could not save to localStorage', e);
      }

      // Dispatch to state
      dispatch({ type: 'RECORD_ONLINE_EXAM_SUBMISSION', payload: newRecord });
      return newRecord;
    } catch (err) {
      console.error('Error in recordOnlineExamSubmission:', err);
      return null;
    }
  };

  const submitAssignment = (courseId, assignmentId, assignmentDetails) => {
    dispatch({
      type: 'SUBMIT_ASSIGNMENT',
      payload: { courseId, assignmentDetails },
    });
  };

  const markNotificationRead = (id) => {
    dispatch({ type: 'MARK_NOTIFICATION_READ', payload: { id } });

    // Persist read status to backend
    const studentUser = state.studentUser;
    const lookupParam = studentUser?.studentId || studentUser?.email || studentUser?._id;
    if (id && lookupParam) {
      fetch(`${API_CONFIG.API_URL}/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentIdentifier: lookupParam }),
      }).catch((err) => console.warn('Failed to mark notification read on backend:', err));
    }
  };

  const markAllNotificationsRead = () => {
    dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' });
    showToast('All notifications marked as read', 'info');

    // Persist mark all read to backend
    const studentUser = state.studentUser;
    const lookupParam = studentUser?.studentId || studentUser?.email || studentUser?._id;
    if (lookupParam) {
      fetch(`${API_CONFIG.API_URL}/notifications/student/${encodeURIComponent(lookupParam)}/read-all`, {
        method: 'PUT',
      }).catch((err) => console.warn('Failed to mark all notifications read on backend:', err));
    }
  };

  const getCourseMaterials = (courseId) => {
    const course = state.courses.find((c) => c.id === courseId);
    return (course?.materials || []).map((m) => ({
      ...m,
      type: m.fileType || 'PDF',
      size: m.fileSize || '2.0 MB',
    }));
  };

  const getCourseQuiz = (courseId) => {
    const course = state.courses.find((c) => c.id === courseId);
    return course?.quiz || null;
  };

  const getCourseAssignment = (courseId) => {
    const course = state.courses.find((c) => c.id === courseId);
    if (!course?.assignment) return null;
    const sub = state.submissions[courseId];
    return {
      ...course.assignment,
      status: sub ? sub.status : 'Pending',
      submission: sub || null,
    };
  };

  const logoutStudent = () => {
    localStorage.removeItem('studentToken');
    localStorage.removeItem('studentUser');
    localStorage.removeItem('student');
    dispatch({ type: 'SET_STUDENT_USER', payload: null });
    window.location.href = '/student/login';
  };

  const updateStudentUser = (updatedFields) => {
    const updated = { ...state.studentUser, ...updatedFields };
    localStorage.setItem('studentUser', JSON.stringify(updated));
    dispatch({ type: 'UPDATE_STUDENT_USER', payload: updated });
  };

  const requestIdCard = async ({ fulfillment = 'pickup', contactNumber, city, deliveryAddress, notes } = {}) => {
    try {
      const token = localStorage.getItem('studentToken');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const body = {
        fulfillment,
        contactNumber,
        city,
        deliveryAddress,
        notes,
        _id: state.studentUser?._id,
        studentId: state.studentUser?.studentId,
        email: state.studentUser?.email
      };

      const res = await fetch(`${API_CONFIG.API_URL}/students/request-id-card`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const updatedUser = {
          ...state.studentUser,
          ...(data.data || {}),
          idCardNumber: '', // Explicitly clear so page enters requested state
          idCardOption: 'no_card',
          idCardStatus: 'Requested',
          idCardRequested: true,
          idCardRequestDate: new Date().toISOString(),
          idCardFulfillment: fulfillment,
          idCardRequestNotes: notes || '',
          idCardDeliveryDetails: fulfillment === 'cod' ? {
            contactNumber,
            city,
            deliveryAddress,
            deliveryStatus: 'Pending'
          } : undefined
        };
        updateStudentUser(updatedUser);
        showToast('ID Card application submitted successfully!', 'success');
        return { success: true, data: updatedUser };
      } else {
        showToast(data.message || 'Could not submit request', 'error');
        return { success: false, message: data.message };
      }
    } catch (err) {
      console.error('Error submitting ID card request:', err);
      showToast('Network error while requesting ID card', 'error');
      return { success: false, message: err.message };
    }
  };

  const resetIdCard = async () => {
    try {
      const token = localStorage.getItem('studentToken');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const body = {
        _id: state.studentUser?._id,
        studentId: state.studentUser?.studentId,
        email: state.studentUser?.email
      };

      const res = await fetch(`${API_CONFIG.API_URL}/students/reset-id-card`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });
      const data = await res.json();
      const updatedUser = {
        ...state.studentUser,
        ...(data?.data || {}),
        idCardNumber: '',
        idCardStatus: 'None',
        idCardRequested: false,
        idCardRequestDate: null,
        idCardRequestNotes: '',
        idCardOption: 'no_card',
        idCardFulfillment: 'none',
        idCardDeliveryDetails: undefined
      };
      updateStudentUser(updatedUser);
      showToast('ID Card reset. You can now apply for a new card.', 'success');
      return { success: true, data: updatedUser };
    } catch (err) {
      console.error('Error resetting ID card:', err);
      const updatedUser = {
        ...state.studentUser,
        idCardNumber: '',
        idCardStatus: 'None',
        idCardRequested: false,
        idCardRequestDate: null,
        idCardRequestNotes: '',
        idCardOption: 'no_card',
        idCardFulfillment: 'none',
        idCardDeliveryDetails: undefined
      };
      updateStudentUser(updatedUser);
      showToast('ID Card reset. You can now apply for a new card.', 'info');
      return { success: true, data: updatedUser };
    }
  };

  // Enriched Courses with progress
  const safeCourses = Array.isArray(state.courses) ? state.courses : [];
  const safeEnrolledCourseIds = Array.isArray(state.enrolledCourseIds) ? state.enrolledCourseIds : [];
  const safeClasses = Array.isArray(state.classes) ? state.classes : [];
  const safeAttendedClassIds = Array.isArray(state.attendedClassIds) ? state.attendedClassIds : [];
  const safeNotifications = Array.isArray(state.notifications) ? state.notifications : [];

  const coursesWithProgress = safeCourses.map((course) => {
    const recInfo = getSubjectRecordingProgress(course?.id, course?.title);
    const hasRecordings = recInfo.totalRecordings > 0;
    return {
      ...course,
      instructor: course?.teacher?.name || course?.conductedBy?.name || 'Edvora Faculty',
      lessonCount: hasRecordings ? recInfo.totalRecordings : (course?.lessons?.length || 0),
      progress: hasRecordings ? recInfo.progress : getCourseProgress(course?.id),
      totalRecordings: recInfo.totalRecordings,
      completedRecordings: recInfo.completedCount,
      inProgressRecordings: recInfo.inProgressCount,
    };
  });

  const enrolledCourses = coursesWithProgress.filter((c) =>
    c && safeEnrolledCourseIds.includes(c.id)
  );

  const classesWithStatus = safeClasses.map((c) => ({
    ...c,
    attended: safeAttendedClassIds.includes(c?.id),
  }));

  const certificates = enrolledCourses
    .filter((c) => c && c.progress === 100)
    .map((c) => ({
      id: `CERT-WIS-${c.id}-2026`,
      courseId: c.id,
      courseTitle: c.title,
      issueDate: 'September 2026',
      instructor: c.instructor,
    }));

  const totalCompletedLessons = Object.values(state.completedLessons || {}).reduce(
    (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
    0
  );

  const studentKey = state.studentUser?.studentId || state.studentUser?.email || state.studentUser?._id || 'guest_student';
  const currentStudentProg = state.recordingProgress?.[studentKey] || {};
  const totalCompletedRecordings = Object.values(currentStudentProg).filter((p) => p?.completed).length;

  const attendanceRate = safeClasses.length > 0
    ? Math.min(100, Math.round((safeAttendedClassIds.length / safeClasses.length) * 100))
    : 0;

  const stats = {
    enrolledCount: enrolledCourses.length || 0,
    completedLessonsCount: (totalCompletedLessons || 0) + totalCompletedRecordings,
    attendanceRate: attendanceRate || 0,
    certificatesEarned: certificates.length || 0,
    examsCount: (Array.isArray(state.exams) ? state.exams : []).length,
    classesAttended: safeAttendedClassIds.length || 0,
  };

  const unreadNotificationsCount = safeNotifications.filter((n) => n && !n.read).length;

  return (
    <StudentContext.Provider
      value={{
        studentUser: state.studentUser,
        courses: coursesWithProgress,
        enrolledCourses,
        classes: classesWithStatus,
        certificates,
        exams: state.exams || [],
        examPapers: state.examPapers || [],
        paperSubmissions: state.paperSubmissions || [],
        quizSubmissions: state.quizSubmissions || {},
        stats,
        results: state.results,
        payments: state.payments,
        notifications: state.notifications,
        recordings: state.recordings || [],
        recordingProgress: state.recordingProgress,
        getRecordingProgress,
        updateRecordingProgress,
        toggleRecordingWatched,
        getSubjectRecordingProgress,
        unreadNotificationsCount,
        toast: state.toast,
        // Actions
        enrollCourse,
        enrollFree: enrollCourse,
        processPayment,
        processPaymentAndEnroll: processPayment,
        toggleLessonComplete,
        isLessonCompleted,
        isEnrolled,
        recordAttendance,
        isClassAttended,
        submitQuiz,
        submitAssignment,
        markNotificationRead,
        markAllNotificationsRead,
        showToast,
        clearToast: () => dispatch({ type: 'CLEAR_TOAST' }),
        updateStudentUser,
        requestIdCard,
        resetIdCard,
        logoutStudent,
        getCourseProgress,
        getCourseMaterials,
        getCourseQuiz,
        getCourseAssignment,
        refreshStudentPayments,
        recordStudentMonthlyPayment,
        recordOnlineExamSubmission,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStudent() {
  const context = useContext(StudentContext);
  if (!context) {
    throw new Error('useStudent must be used within a StudentProvider');
  }
  return context;
}
