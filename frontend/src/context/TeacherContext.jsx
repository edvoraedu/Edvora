import React, { createContext, useContext, useReducer, useEffect } from 'react';
import API_CONFIG from '../config/api';

const TeacherContext = createContext();

const getCachedJson = (key, defaultValue) => {
  try {
    const s = localStorage.getItem(key);
    return s ? JSON.parse(s) : defaultValue;
  } catch {
    return defaultValue;
  }
};

const getInitialTeacherUser = () => {
  try {
    const s = localStorage.getItem('user');
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
};

const initialState = {
  teacherUser: getInitialTeacherUser(),
  courses: [],
  lessons: [],
  assignments: [],
  quizzes: [],
  students: [],
  classes: [],
  subjects: [],
  materials: [],
  notifications: [],
  todayClasses: [],
  recentActivities: [],
  stats: {
    totalStudents: 0,
    totalCourses: 0,
    pendingSubmissions: 0,
    averageProgress: 0,
  },
};

function teacherReducer(state, action) {
  switch (action.type) {
    case 'SET_TEACHER_USER':
      return { ...state, teacherUser: action.payload };

    case 'UPDATE_TEACHER_USER':
      return { ...state, teacherUser: { ...state.teacherUser, ...action.payload } };

    case 'SET_COURSES':
      return { ...state, courses: action.payload };

    case 'ADD_COURSE':
      return { ...state, courses: [action.payload, ...state.courses] };

    case 'UPDATE_COURSE':
      return {
        ...state,
        courses: state.courses.map(c =>
          c._id === action.payload._id ? action.payload : c
        )
      };

    case 'DELETE_COURSE':
      return {
        ...state,
        courses: state.courses.filter(c => c._id !== action.payload)
      };

    case 'SET_LESSONS':
      return { ...state, lessons: action.payload };

    case 'SET_ASSIGNMENTS':
      return { ...state, assignments: action.payload };

    case 'SET_QUIZZES':
      return { ...state, quizzes: action.payload };

    case 'SET_STUDENTS':
      return { ...state, students: action.payload };

    case 'SET_CLASSES':
      return { ...state, classes: action.payload };

    case 'SET_SUBJECTS':
      return { ...state, subjects: action.payload };

    case 'SET_MATERIALS':
      return { ...state, materials: action.payload };

    case 'SET_NOTIFICATIONS':
      return { ...state, notifications: action.payload };

    case 'SET_TODAY_CLASSES':
      return { ...state, todayClasses: action.payload };

    case 'SET_RECENT_ACTIVITIES':
      return { ...state, recentActivities: action.payload };

    case 'SET_STATS':
      return { ...state, stats: action.payload };

    default:
      return state;
  }
}

export function TeacherProvider({ children }) {
  const [state, dispatch] = useReducer(teacherReducer, initialState);

  const token = localStorage.getItem('adminToken');

  // Fetch teacher data when token is available
  useEffect(() => {
    if (!token) return;

    const fetchTeacherData = async () => {
      try {
        // Fetch teacher profile (teachers are employees/admin users)
        const profileRes = await fetch(`${API_CONFIG.API_URL}/admin/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()).catch(() => null);

        if (profileRes?.success && profileRes.data) {
          dispatch({ type: 'SET_TEACHER_USER', payload: profileRes.data });
        }

        // Fetch teacher courses
        const coursesRes = await fetch(`${API_CONFIG.API_URL}/teacher/courses`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()).catch(() => null);

        if (coursesRes?.success && Array.isArray(coursesRes.data)) {
          dispatch({ type: 'SET_COURSES', payload: coursesRes.data });
        }

        // Fetch teacher assignments
        const assignmentsRes = await fetch(`${API_CONFIG.API_URL}/teacher/assignments`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()).catch(() => null);

        if (assignmentsRes?.success && Array.isArray(assignmentsRes.data)) {
          dispatch({ type: 'SET_ASSIGNMENTS', payload: assignmentsRes.data });
        }

        // Fetch teacher quizzes
        const quizzesRes = await fetch(`${API_CONFIG.API_URL}/teacher/quizzes`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()).catch(() => null);

        if (quizzesRes?.success && Array.isArray(quizzesRes.data)) {
          dispatch({ type: 'SET_QUIZZES', payload: quizzesRes.data });
        }

        // Fetch students
        const studentsRes = await fetch(`${API_CONFIG.API_URL}/teacher/students`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()).catch(() => null);

        if (studentsRes?.success && Array.isArray(studentsRes.data)) {
          dispatch({ type: 'SET_STUDENTS', payload: studentsRes.data });
        }

        // Fetch classes
        const classesRes = await fetch(`${API_CONFIG.API_URL}/classes`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()).catch(() => null);

        if (classesRes?.success && Array.isArray(classesRes.data)) {
          dispatch({ type: 'SET_CLASSES', payload: classesRes.data });
        }

        // Fetch subjects
        const subjectsRes = await fetch(`${API_CONFIG.API_URL}/subjects`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()).catch(() => null);

        if (subjectsRes?.success && Array.isArray(subjectsRes.data)) {
          dispatch({ type: 'SET_SUBJECTS', payload: subjectsRes.data });
        }

        // Calculate stats
        const totalStudents = state.students.length;
        const totalCourses = state.courses.length;
        const pendingSubmissions = state.assignments.filter(a => a.status === 'published').length; // Use assignments as proxy
        const averageProgress = state.courses.length > 0
          ? Math.round(state.courses.reduce((sum, c) => sum + (c.progress || 0), 0) / state.courses.length)
          : 0;

        dispatch({
          type: 'SET_STATS',
          payload: { totalStudents, totalCourses, pendingSubmissions, averageProgress }
        });

      } catch (error) {
        console.error('Failed to fetch teacher data:', error);
      }
    };

    fetchTeacherData();
  }, [token]);

  // Course Management Functions
  const createCourse = async (courseData) => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/teacher/courses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(courseData)
      });

      const data = await response.json();

      if (data.success) {
        dispatch({ type: 'ADD_COURSE', payload: data.data });
        return { success: true, data: data.data };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const updateCourse = async (courseId, courseData) => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/teacher/courses/${courseId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(courseData)
      });

      const data = await response.json();

      if (data.success) {
        dispatch({ type: 'UPDATE_COURSE', payload: data.data });
        return { success: true, data: data.data };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const deleteCourse = async (courseId) => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/teacher/courses/${courseId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        dispatch({ type: 'DELETE_COURSE', payload: courseId });
        return { success: true };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  return (
    <TeacherContext.Provider value={{ state, dispatch, createCourse, updateCourse, deleteCourse }}>
      {children}
    </TeacherContext.Provider>
  );
}

export function useTeacherContext() {
  const context = useContext(TeacherContext);
  if (!context) {
    throw new Error('useTeacherContext must be used within a TeacherProvider');
  }
  return context;
}
