import React, { createContext, useContext, useReducer, useEffect } from 'react';
import API_CONFIG from '../config/api';
import { resilientFetch } from '../utils/resilientFetch';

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

    const load = async (path) => {
      const res = await resilientFetch(`${API_CONFIG.API_URL}${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json()).catch(() => null);
      return res?.success ? res.data : null;
    };

    // All at once, each shown as soon as it arrives
    const fetchTeacherData = async () => {
      const loadList = async (path, type) => {
        const list = await load(path);
        if (!Array.isArray(list)) return [];
        dispatch({ type, payload: list });
        return list;
      };

      const [, courses, assignments, , students] = await Promise.all([
        load('/admin/auth/me').then((user) => {
          if (user) dispatch({ type: 'SET_TEACHER_USER', payload: user });
        }),
        loadList('/teacher/courses', 'SET_COURSES'),
        loadList('/teacher/assignments', 'SET_ASSIGNMENTS'),
        loadList('/teacher/quizzes', 'SET_QUIZZES'),
        loadList('/teacher/students', 'SET_STUDENTS'),
        loadList('/classes', 'SET_CLASSES'),
        loadList('/subjects', 'SET_SUBJECTS'),
      ]);

      dispatch({
        type: 'SET_STATS',
        payload: {
          totalStudents: students.length,
          totalCourses: courses.length,
          pendingSubmissions: assignments.filter((a) => a.status === 'published').length, // Use assignments as proxy
          averageProgress: courses.length > 0
            ? Math.round(courses.reduce((sum, c) => sum + (c.progress || 0), 0) / courses.length)
            : 0,
        },
      });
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
