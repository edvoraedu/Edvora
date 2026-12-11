import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API_CONFIG from '../../config/api';
import {
  Search,
  Filter,
  GraduationCap,
  BookOpen,
  Users,
  ChevronRight,
  Star,
  Clock,
  User,
  MapPin,
  Award,
  ArrowRight,
  CheckCircle,
  Mail,
  Book,
  Trophy,
  Target,
} from 'lucide-react';
import edvoraLogo from '../../images/logo.jpg';

// Color palette
const colors = {
  primary: '#7c3aed', // Deep Violet
  secondary: '#2563eb', // Royal Blue
  accent: '#f97316', // Orange
  highlight: '#14b8a6', // Teal
  lightPurple: '#ede9fe',
  softBlue: '#dbeafe',
  paleOrange: '#ffedd5',
  white: '#ffffff',
};

// Subject stream colors
const streamColors = {
  Commerce: { bg: '#fff7ed', border: '#fdba74', accent: '#f97316' },
  Science: { bg: '#e0f2fe', border: '#7dd3fc', accent: '#0ea5e9' },
  Technology: { bg: '#f3e8ff', border: '#c4b5fd', accent: '#8b5cf6' },
  default: { bg: '#f8fafc', border: '#cbd5e1', accent: '#64748b' },
};

const getStreamColor = (stream) => {
  if (!stream) return streamColors.default;
  const key = Object.keys(streamColors).find(k => stream.toLowerCase().includes(k.toLowerCase()));
  return streamColors[key] || streamColors.default;
};

export default function LandingPage() {
  const navigate = useNavigate();
  const [teachers, setTeachers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [filters, setFilters] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [loading, setLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedTeacherForCourses, setSelectedTeacherForCourses] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [teachersRes, coursesRes, filtersRes] = await Promise.all([
        fetch(`${API_CONFIG.API_URL}/public/teachers`).then(r => r.json()),
        fetch(`${API_CONFIG.API_URL}/public/courses`).then(r => r.json()),
        fetch(`${API_CONFIG.API_URL}/public/filters`).then(r => r.json()),
      ]);

      if (teachersRes.success) setTeachers(teachersRes.data);
      if (coursesRes.success) setCourses(coursesRes.data);
      if (filtersRes.success) setFilters(filtersRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = (courseId) => {
    navigate(`/student/register?courseId=${courseId}`);
  };

  const handleViewTeacherCourses = (teacherId) => {
    setSelectedTeacher(teacherId);
    // Scroll to courses section
    document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' });
  };

  const applyFilters = async () => {
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (selectedGrade) params.append('grade', selectedGrade);
      if (selectedSubject) params.append('subject', selectedSubject);
      if (selectedTeacher) params.append('teacher', selectedTeacher);

      const response = await fetch(`${API_CONFIG.API_URL}/public/courses?${params}`);
      const data = await response.json();
      if (data.success) setCourses(data.data);
    } catch (error) {
      console.error('Error filtering courses:', error);
    }
  };

  useEffect(() => {
    applyFilters();
  }, [searchTerm, selectedGrade, selectedSubject, selectedTeacher]);

  // Duplicate teachers array for seamless marquee
  const teachersForMarquee = teachers.length > 0 ? [...teachers, ...teachers, ...teachers] : [];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ede9fe 0%, #dbeafe 50%, #f3e8ff 100%)' }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: colors.primary }}></div>
          <p className="mt-4" style={{ color: colors.primary }}>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <img src={edvoraLogo} alt="Edvora" className="h-10 w-10 rounded-lg" />
              <span className="text-xl font-bold" style={{ color: colors.primary }}>Edvora</span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/student/login" className="font-medium hover:opacity-80" style={{ color: colors.secondary }}>
                Sign In
              </Link>
              <Link to="/student/register" className="px-4 py-2 text-white rounded-lg font-medium hover:opacity-90" style={{ backgroundColor: colors.primary }}>
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section with Animated Background */}
      <section className="relative overflow-hidden py-20" style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 50%, #14b8a6 100%)' }}>
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-20 h-20 bg-white/10 rounded-full animate-pulse"></div>
          <div className="absolute top-40 right-20 w-32 h-32 bg-white/10 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
          <div className="absolute bottom-20 left-1/4 w-16 h-16 bg-white/10 rounded-full animate-pulse" style={{ animationDelay: '2s' }}></div>
          <div className="absolute top-1/3 right-1/3 w-24 h-24 bg-white/10 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
        </div>

        {/* Floating icons */}
        <div className="absolute top-10 right-10 opacity-20 animate-bounce">
          <Book className="w-16 h-16 text-white" />
        </div>
        <div className="absolute bottom-10 left-10 opacity-20 animate-bounce" style={{ animationDelay: '1s' }}>
          <GraduationCap className="w-16 h-16 text-white" />
        </div>
        <div className="absolute top-1/2 right-20 opacity-20 animate-bounce" style={{ animationDelay: '2s' }}>
          <Trophy className="w-16 h-16 text-white" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 text-white drop-shadow-lg">
            Unlock Your Potential with Edvora
          </h1>
          <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
            Learn from Sri Lanka's best teachers. Access quality education from anywhere.
          </p>

          {/* Live Stats */}
          <div className="flex flex-wrap justify-center gap-8 mb-10">
            <div className="text-center">
              <div className="text-3xl font-bold text-white">500+</div>
              <div className="text-white/80 text-sm">Students</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-white">50+</div>
              <div className="text-white/80 text-sm">Expert Teachers</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-white">1000+</div>
              <div className="text-white/80 text-sm">Lessons</div>
            </div>
          </div>

          <div className="flex justify-center gap-4 flex-wrap">
            <Link to="/student/register" className="px-6 py-3 bg-white text-violet-700 rounded-lg font-bold hover:bg-violet-50 inline-flex items-center gap-2 shadow-lg">
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="#courses" className="px-6 py-3 bg-white/20 text-white rounded-lg font-bold hover:bg-white/30 inline-flex items-center gap-2 backdrop-blur-sm">
              Browse Courses <BookOpen className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Teacher Showcase - Continuous Marquee */}
      <section className="py-16" style={{ backgroundColor: colors.lightPurple }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold mb-2" style={{ color: colors.primary }}>Meet Our Expert Teachers</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Learn from experienced educators dedicated to your success
            </p>
          </div>
        </div>

        {teachers.length === 0 ? (
          <div className="text-center py-12">
            <User className="w-16 h-16 mx-auto mb-4 text-slate-300" />
            <p className="font-semibold text-slate-600">No teachers available at the moment</p>
          </div>
        ) : (
          <div
            className="relative overflow-hidden py-8"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div
              className="flex gap-6"
              style={{
                animation: isPaused ? 'none' : 'marquee 60s linear infinite',
                width: 'max-content'
              }}
            >
              {teachersForMarquee.map((teacher, index) => (
                <div
                  key={`${teacher._id}-${index}`}
                  className="flex-shrink-0 w-80 bg-white rounded-2xl p-5 shadow-lg hover:shadow-xl transition-all duration-300 border-2"
                  style={{
                    borderColor: getStreamColor(teacher.subjectStream).border,
                    backgroundColor: getStreamColor(teacher.subjectStream).bg
                  }}
                >
                  <div className="flex items-start gap-4 mb-3">
                    <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 shadow-md">
                      {teacher.profileImage ? (
                        <img src={teacher.profileImage} alt={teacher.nameWeb || teacher.name} className="w-full h-full object-cover" />
                      ) : teacher.classLogo ? (
                        <img src={teacher.classLogo} alt="Class Logo" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: colors.lightPurple }}>
                          <User className="w-10 h-10" style={{ color: colors.primary }} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-slate-900 text-sm truncate">{teacher.nameWeb || teacher.name}</h3>
                      {teacher.nameSinhala && (
                        <p className="text-xs text-slate-600 truncate">{teacher.nameSinhala}</p>
                      )}
                      {teacher.subjectStream && (
                        <span
                          className="inline-block mt-1 px-2 py-0.5 text-xs rounded-full text-white"
                          style={{ backgroundColor: getStreamColor(teacher.subjectStream).accent }}
                        >
                          {teacher.subjectStream}
                        </span>
                      )}
                    </div>
                  </div>
                  {teacher.qualifications && (
                    <p className="text-xs text-slate-700 mb-2 font-medium line-clamp-2">{teacher.qualifications}</p>
                  )}
                  {teacher.subjects && teacher.subjects.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {teacher.subjects.slice(0, 2).map((subject) => (
                        <span key={subject._id} className="px-2 py-0.5 bg-white/70 rounded text-xs text-slate-600 border">
                          {subject.name}
                        </span>
                      ))}
                      {teacher.subjects.length > 2 && (
                        <span className="px-2 py-0.5 bg-white/70 rounded text-xs text-slate-600 border">
                          +{teacher.subjects.length - 2}
                        </span>
                      )}
                    </div>
                  )}
                  <button
                    onClick={() => handleViewTeacherCourses(teacher._id)}
                    className="w-full py-2 text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: colors.secondary }}
                  >
                    View Courses
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Course Discovery */}
      <section id="courses" className="py-16" style={{ backgroundColor: colors.softBlue }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-2" style={{ color: colors.secondary }}>Discover Courses</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Find the perfect course to advance your learning journey
            </p>
          </div>

          {/* Search and Filters */}
          <div className="bg-white rounded-2xl p-6 shadow-lg mb-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search courses..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="">All Grades</option>
                {filters?.grades?.map((grade) => (
                  <option key={grade} value={grade}>{grade}</option>
                ))}
              </select>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="">All Subjects</option>
                {filters?.subjects?.map((subject) => (
                  <option key={subject._id} value={subject._id}>{subject.name}</option>
                ))}
              </select>
              <select
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="">All Teachers</option>
                {filters?.teachers?.map((teacher) => (
                  <option key={teacher._id} value={teacher._id}>{teacher.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Course Cards */}
          {courses.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <p className="font-semibold text-slate-600">No courses available matching your criteria</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course) => {
                const streamColor = getStreamColor(course.subjectId?.name);
                return (
                  <div
                    key={course._id}
                    className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
                  >
                    {course.thumbnail ? (
                      <img src={course.thumbnail} alt={course.title} className="w-full h-48 object-cover" />
                    ) : (
                      <div className="w-full h-48 flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${streamColor.bg} 0%, ${streamColor.bg} 100%)` }}>
                        <BookOpen className="w-16 h-16" style={{ color: streamColor.accent }} />
                      </div>
                    )}
                    <div className="p-6">
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        {course.grade && (
                          <span
                            className="px-2 py-0.5 text-xs rounded-full text-white"
                            style={{ backgroundColor: streamColor.accent }}
                          >
                            {course.grade}
                          </span>
                        )}
                        {course.classType && (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded-full">
                            {course.classType}
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-slate-900 text-lg mb-2">{course.title}</h3>
                      <p className="text-sm text-slate-500 mb-4 line-clamp-2">{course.description}</p>
                      <div className="flex items-center gap-2 mb-4">
                        {course.teacherId?.profileImage ? (
                          <img src={course.teacherId.profileImage} alt={course.teacherId.name} className="w-8 h-8 rounded-full object-cover" />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                            <User className="w-4 h-4 text-slate-400" />
                          </div>
                        )}
                        <span className="text-sm text-slate-600">{course.teacherId?.name}</span>
                      </div>
                      {course.subjectId && (
                        <div className="flex items-center gap-2 mb-4 text-sm text-slate-500">
                          <BookOpen className="w-4 h-4" />
                          <span>{course.subjectId.name}</span>
                        </div>
                      )}
                      <button
                        onClick={() => handleEnroll(course._id)}
                        className="w-full py-2.5 text-white rounded-lg font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-md"
                        style={{ backgroundColor: colors.accent }}
                      >
                        Enroll Now <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <img src={edvoraLogo} alt="Edvora" className="h-10 w-10 rounded-lg" />
                <span className="text-xl font-bold">Edvora</span>
              </div>
              <p className="text-slate-400 text-sm">
                Empowering students with quality education through innovative learning solutions.
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li><Link to="/student/login" className="hover:text-white">Sign In</Link></li>
                <li><Link to="/student/register" className="hover:text-white">Sign Up</Link></li>
                <li><Link to="/admin/login" className="hover:text-white">Admin Portal</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">Contact</h4>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span>info@edvora.lk</span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  <span>Colombo, Sri Lanka</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-8 pt-8 text-center text-slate-400 text-sm">
            © 2026 Edvora. All rights reserved.
          </div>
        </div>
      </footer>

      {/* CSS Animation for Marquee */}
      <style jsx>{`
        @keyframes marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-33.33%);
          }
        }
      `}</style>
    </div>
  );
}
