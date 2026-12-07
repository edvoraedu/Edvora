import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API_CONFIG from '../../config/api';
import {
  GraduationCap,
  PlayCircle,
  BookOpen,
  ClipboardCheck,
  TrendingUp,
  Mail,
  ArrowLeft,
  UserPlus,
  User,
  IdCard,
  AlertCircle,
  CheckCircle2,
  Phone,
  Calendar,
  Users,
  MessageCircle,
  School,
  Layers,
  BookMarked,
  Globe,
  Shield,
  MapPin,
  Building2,
  Map as MapIcon,
  Check,
  Sparkles,
} from 'lucide-react';
import './StudentAuthPage.css';
import edvoraLogo from '../../images/logo.jpg';

const GRADE_OPTIONS = [
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'Grade 13',
];

const STREAM_OPTIONS = [
  'Science',
  'Mathematics',
  'Commerce',
  'Arts',
  'Technology',
  'Common / O/L',
  'Other',
];

const MEDIUM_OPTIONS = ['Sinhala', 'English', 'Tamil'];

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

const DISTRICT_OPTIONS = [
  'Ampara',
  'Anuradhapura',
  'Badulla',
  'Batticaloa',
  'Colombo',
  'Galle',
  'Gampaha',
  'Hambantota',
  'Jaffna',
  'Kalutara',
  'Kandy',
  'Kegalle',
  'Kilinochchi',
  'Kurunegala',
  'Mannar',
  'Matale',
  'Matara',
  'Moneragala',
  'Mullaitivu',
  'Nuwara Eliya',
  'Polonnaruwa',
  'Puttalam',
  'Ratnapura',
  'Trincomalee',
  'Vavuniya',
];

export default function StudentRegisterPage() {
  const navigate = useNavigate();

  const [signUpData, setSignUpData] = useState({
    firstName: '',
    lastName: '',
    contactNumber: '',
    email: '',
    birthday: '',
    gender: '',
    nic: '',
    whatsappNumber: '',
    school: '',
    grade: '',
    stream: '',
    medium: '',
    guardianName: '',
    guardianContact: '',
    address: '',
    city: '',
    district: '',
    selectedTeachers: [],
    selectedSubjects: [],
    selectedClasses: [],
  });
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [availableClasses, setAvailableClasses] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [signUpErrors, setSignUpErrors] = useState({});
  const [isSignUpSubmitting, setIsSignUpSubmitting] = useState(false);
  const [isSignUpSuccess, setIsSignUpSuccess] = useState(false);
  const [signUpFeedback, setSignUpFeedback] = useState('');
  const [linkedStudent, setLinkedStudent] = useState(null);
  const [registeredSuccessData, setRegisteredSuccessData] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  const firstNameRef = useRef(null);
  const lastNameRef = useRef(null);
  const emailRef = useRef(null);
  const birthdayRef = useRef(null);
  const nicRef = useRef(null);
  const whatsappRef = useRef(null);
  const schoolRef = useRef(null);
  const gradeRef = useRef(null);
  const streamRef = useRef(null);
  const mediumRef = useRef(null);
  const guardianNameRef = useRef(null);
  const guardianContactRef = useRef(null);
  const addressRef = useRef(null);
  const cityRef = useRef(null);
  const districtRef = useRef(null);

  useEffect(() => {
    let active = true;
    const fetchCatalog = async () => {
      setLoadingCatalog(true);
      try {
        const [subjRes, classRes] = await Promise.all([
          fetch(`${API_CONFIG.API_URL}/subjects`),
          fetch(`${API_CONFIG.API_URL}/classes`),
        ]);
        const [subjJson, classJson] = await Promise.all([
          subjRes.json().catch(() => ({})),
          classRes.json().catch(() => ({})),
        ]);
        if (!active) return;
        if (subjRes.ok && Array.isArray(subjJson.data)) {
          setAvailableSubjects(subjJson.data);
        }
        if (classRes.ok && Array.isArray(classJson.data)) {
          setAvailableClasses(classJson.data);
        }
      } catch {
        // Non-blocking: registration still works even if preview catalog fails to load
      } finally {
        if (active) setLoadingCatalog(false);
      }
    };
    fetchCatalog();
    return () => {
      active = false;
    };
  }, []);

  const normalizeGrade = (val) =>
    String(val || '')
      .trim()
      .toLowerCase()
      .replace(/^grade\s+/i, '');

  const { gradeTeachers, gradeClassOptions } = useMemo(() => {
    const targetGrade = normalizeGrade(signUpData.grade);
    if (!targetGrade) return { gradeTeachers: [], gradeClassOptions: [] };

    const matchingSubjects = availableSubjects.filter(
      (s) => s.status !== 'inactive' && normalizeGrade(s.grade) === targetGrade
    );
    const matchingClasses = availableClasses.filter(
      (c) => c.status !== 'cancelled' && normalizeGrade(c.grade) === targetGrade
    );

    const teacherMap = new Map();
    const addTeacher = (teacherObj, subjectName) => {
      if (!teacherObj || !teacherObj._id) return;
      const id = String(teacherObj._id);
      if (!teacherMap.has(id)) {
        teacherMap.set(id, {
          id,
          name: teacherObj.name || 'Teacher',
          subjects: new Set(),
        });
      }
      if (subjectName) teacherMap.get(id).subjects.add(subjectName);
    };

    matchingSubjects.forEach((s) => addTeacher(s.conductedBy, s.name));
    matchingClasses.forEach((c) => addTeacher(c.teacherId, c.subjectId?.name));

    const teachers = Array.from(teacherMap.values()).map((t) => ({
      id: t.id,
      name: t.name,
      subjectsLabel: Array.from(t.subjects).join(', ') || 'Subject Teacher',
    }));

    const options = [];
    const seenSubjectIds = new Set();

    matchingClasses.forEach((c) => {
      const subjId = c.subjectId?._id ? String(c.subjectId._id) : '';
      if (subjId) seenSubjectIds.add(subjId);
      options.push({
        key: `class-${c._id}`,
        classId: String(c._id),
        subjectId: subjId,
        subjectName: c.subjectId?.name || 'Class',
        teacherId: c.teacherId?._id ? String(c.teacherId._id) : '',
        teacherName: c.teacherId?.name || 'Teacher',
        meta: [c.classType || 'Physical', c.time || c.startTime, c.date]
          .filter(Boolean)
          .join(' • '),
      });
    });

    matchingSubjects.forEach((s) => {
      const subjId = String(s._id);
      if (seenSubjectIds.has(subjId)) return;
      const fee = s.monthlyFee || s.price || 0;
      options.push({
        key: `subj-${subjId}`,
        classId: '',
        subjectId: subjId,
        subjectName: s.name,
        teacherId: s.conductedBy?._id ? String(s.conductedBy._id) : '',
        teacherName: s.conductedBy?.name || 'Teacher',
        meta: fee > 0 ? `LKR ${fee.toLocaleString()}/mo` : 'Subject Enrollment',
      });
    });

    return { gradeTeachers: teachers, gradeClassOptions: options };
  }, [signUpData.grade, availableSubjects, availableClasses]);

  const toggleTeacherSelection = (teacherId) => {
    setSignUpData((prev) => {
      const exists = prev.selectedTeachers.includes(teacherId);
      const selectedTeachers = exists
        ? prev.selectedTeachers.filter((id) => id !== teacherId)
        : [...prev.selectedTeachers, teacherId];
      return { ...prev, selectedTeachers };
    });
  };

  const toggleClassOptionSelection = (opt) => {
    setSignUpData((prev) => {
      const isSelected = opt.classId
        ? prev.selectedClasses.includes(opt.classId)
        : prev.selectedSubjects.includes(opt.subjectId);

      const selectedClasses = opt.classId
        ? isSelected
          ? prev.selectedClasses.filter((id) => id !== opt.classId)
          : [...prev.selectedClasses, opt.classId]
        : prev.selectedClasses;

      const selectedSubjects = opt.subjectId
        ? isSelected
          ? prev.selectedSubjects.filter((id) => id !== opt.subjectId)
          : Array.from(new Set([...prev.selectedSubjects, opt.subjectId]))
        : prev.selectedSubjects;

      return { ...prev, selectedClasses, selectedSubjects };
    });
  };

  const handleSignUpChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSignUpData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'grade'
        ? { selectedTeachers: [], selectedSubjects: [], selectedClasses: [] }
        : {}),
    }));
    if (signUpErrors[name] || signUpErrors.form) {
      setSignUpErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        delete next.form;
        return next;
      });
    }
  };

  const validateSignUp = () => {
    const errors = {};

    // Personal Information
    if (!signUpData.firstName.trim()) errors.firstName = 'First name is required.';
    if (!signUpData.lastName.trim()) errors.lastName = 'Last name is required.';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (signUpData.email.trim() && !emailRegex.test(signUpData.email.trim())) {
      errors.email = 'Enter a valid email address, like name@example.com.';
    }

    if (!signUpData.birthday) {
      errors.birthday = 'Date of birthday is required.';
    }
    if (!signUpData.nic.trim()) {
      errors.nic = 'NIC is required.';
    }
    if (!signUpData.whatsappNumber.trim()) {
      errors.whatsappNumber = 'WhatsApp Number is required.';
    }

    // School Information
    if (!signUpData.school.trim()) {
      errors.school = 'School is required.';
    }
    if (!signUpData.grade) {
      errors.grade = 'Grade is required.';
    }
    if (!signUpData.stream) {
      errors.stream = 'Stream is required.';
    }
    if (!signUpData.medium) {
      errors.medium = 'Medium is required.';
    }

    // Guardian Information
    if (!signUpData.guardianName.trim()) {
      errors.guardianName = 'Guardian Name is required.';
    }
    if (!signUpData.guardianContact.trim()) {
      errors.guardianContact = 'Guardians Contact is required.';
    }

    // Delivery Details
    if (!signUpData.address.trim()) {
      errors.address = 'Address is required.';
    }
    if (!signUpData.city.trim()) {
      errors.city = 'City is required.';
    }
    if (!signUpData.district) {
      errors.district = 'District is required.';
    }

    setSignUpErrors(errors);

    const focusOrder = [
      ['firstName', firstNameRef],
      ['lastName', lastNameRef],
      ['email', emailRef],
      ['birthday', birthdayRef],
      ['nic', nicRef],
      ['whatsappNumber', whatsappRef],
      ['school', schoolRef],
      ['grade', gradeRef],
      ['stream', streamRef],
      ['medium', mediumRef],
      ['guardianName', guardianNameRef],
      ['guardianContact', guardianContactRef],
      ['address', addressRef],
      ['city', cityRef],
      ['district', districtRef],
    ];

    for (const [key, ref] of focusOrder) {
      if (errors[key] && ref.current) {
        ref.current.focus();
        break;
      }
    }

    return Object.keys(errors).length === 0;
  };

  const handleSignUpSubmit = async (e) => {
    e.preventDefault();
    if (!validateSignUp()) return;

    setIsSignUpSubmitting(true);
    setSignUpErrors({});

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/students/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: signUpData.firstName.trim(),
          lastName: signUpData.lastName.trim(),
          contactNumber: signUpData.contactNumber.trim(),
          email: signUpData.email.trim(),
          birthday: signUpData.birthday,
          gender: signUpData.gender,
          nic: signUpData.nic.trim(),
          whatsappNumber: signUpData.whatsappNumber.trim(),
          school: signUpData.school.trim(),
          grade: signUpData.grade,
          stream: signUpData.stream,
          medium: signUpData.medium,
          guardianName: signUpData.guardianName.trim(),
          guardianContact: signUpData.guardianContact.trim(),
          address: signUpData.address.trim(),
          city: signUpData.city.trim(),
          district: signUpData.district,
          selectedTeachers: signUpData.selectedTeachers,
          selectedSubjects: signUpData.selectedSubjects,
          selectedClasses: signUpData.selectedClasses,
        }),
      });

      const resData = await response.json();

      if (response.ok && resData.success && resData.data) {
        const student = resData.data;
        const user = {
          _id: student._id,
          name: student.name,
          email: student.email,
          studentId: student.studentId,
          profileImage: student.profileImage || '',
          role: 'student',
          subjects: student.subjects || [],
          totalPrice: student.totalPrice || 0,
        };

        localStorage.setItem('studentToken', resData.token || '');
        localStorage.setItem('studentUser', JSON.stringify(user));
        setLinkedStudent(user);
        setSignUpFeedback(resData.message || 'Account created successfully.');
        setIsSignUpSuccess(true);
        setRegisteredSuccessData({
          studentId: student.studentId || 'EDV-STU-00001',
          name: student.name,
          mobile: student.mobile || signUpData.contactNumber,
          grade: student.grade || signUpData.grade
        });
      } else {
        setSignUpErrors({
          form: resData.message || 'Registration failed. Please verify your details.',
        });
      }
    } catch {
      setSignUpErrors({
        form: 'Connection error. Please check if the LMS backend server is running.',
      });
    } finally {
      setIsSignUpSubmitting(false);
    }
  };

  const features = [
    { icon: PlayCircle, label: 'Live Classes' },
    { icon: BookOpen, label: 'Online Courses' },
    { icon: ClipboardCheck, label: 'Assignments & Quizzes' },
    { icon: TrendingUp, label: 'Track Your Progress' },
  ];

  return (
    <div className="edu-auth-page">
      <div className="edu-auth-bg-glow edu-glow-1" />
      <div className="edu-auth-bg-glow edu-glow-2" />
      <div className="edu-auth-dots" aria-hidden="true" />
      <svg
        className="edu-auth-bottom-wave"
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,120 C320,190 620,40 960,115 C1180,165 1330,130 1440,85 L1440,200 L0,200 Z"
          fill="url(#eduWaveGrad)"
          opacity="0.7"
        />
        <path
          d="M0,150 C380,85 720,195 1120,125 C1280,95 1380,115 1440,135 L1440,200 L0,200 Z"
          fill="url(#eduWaveGrad2)"
          opacity="0.85"
        />
        <defs>
          <linearGradient id="eduWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6D28D9" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
          <linearGradient id="eduWaveGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4C1D95" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
      </svg>

      <div className="edu-auth-container edu-auth-container--register">
        <section className="edu-hero-section">
          <div className="edu-brand-header">
            <div className="edu-brand-icon-wrap overflow-hidden">
              <img src={edvoraLogo} alt="Edvora Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="edu-brand-title">EDVORA</h1>
              <p className="edu-brand-subtitle">Learning Beyond Limits</p>
            </div>
          </div>

          <div className="edu-hero-body">
            <div className="edu-hero-tagline">
              <span>Learn</span>
              <span className="edu-dot">•</span>
              <span>Practice</span>
              <span className="edu-dot">•</span>
              <span>Achieve</span>
            </div>

            <h2 className="edu-hero-heading">
              Create Your <br />
              Student <span>Account</span>
            </h2>

            <p className="edu-hero-desc">
              Register as an EDVORA student to access live classes, courses, exams, and track your
              academic progress.
            </p>

            <div className="edu-feature-grid">
              {features.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.label} className="edu-feature-card">
                    <div className="edu-feature-icon">
                      <Icon size={20} strokeWidth={2} />
                    </div>
                    <span className="edu-feature-label">{feat.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="edu-hero-footer">
            <p className="edu-script-quote">
              Dream Big...
              <br />
              <span>Learn Smart...</span>
            </p>
            <Link to="/" className="edu-admin-pill">
              <ArrowLeft size={15} />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </section>

        <section className="edu-card-section">
          <div className="edu-auth-card edu-auth-card--wide">
            <div className="edu-card-brand">
              <div className="edu-card-logo overflow-hidden">
                <img src={edvoraLogo} alt="Edvora Logo" className="w-full h-full object-cover" />
              </div>
              <h2 className="edu-card-brand-name">EDVORA</h2>
              <p className="edu-card-brand-tag">Student Registration</p>
            </div>

            {isSignUpSuccess ? (
              <div className="edu-success-box">
                <CheckCircle2 size={44} className="edu-success-icon" />
                <h3>Registration Complete!</h3>
                <p>{signUpFeedback}</p>
                {linkedStudent && (
                  <p className="edu-linked-id">Student ID: {linkedStudent.studentId || 'Assigned'}</p>
                )}
              </div>
            ) : (
              <form className="edu-form" onSubmit={handleSignUpSubmit} noValidate>
                <div className="edu-form-header">
                  <h3>Create Student Account</h3>
                  <p>Sign up is available for students only</p>
                </div>

                {signUpErrors.form && (
                  <div className="edu-alert-error">
                    <AlertCircle size={16} />
                    <span>{signUpErrors.form}</span>
                  </div>
                )}

                {/* Personal Information */}
                <div className="edu-form-section">
                  <h4 className="edu-section-title">Personal Information</h4>

                  <div className="edu-row-3">
                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>First name
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.firstName ? 'has-error' : ''}`}>
                        <User size={16} className="edu-input-icon" />
                        <input
                          ref={firstNameRef}
                          type="text"
                          name="firstName"
                          value={signUpData.firstName}
                          onChange={handleSignUpChange}
                          placeholder="First name"
                        />
                      </div>
                      {signUpErrors.firstName && (
                        <span className="edu-field-error">{signUpErrors.firstName}</span>
                      )}
                    </div>

                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>Last name
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.lastName ? 'has-error' : ''}`}>
                        <User size={16} className="edu-input-icon" />
                        <input
                          ref={lastNameRef}
                          type="text"
                          name="lastName"
                          value={signUpData.lastName}
                          onChange={handleSignUpChange}
                          placeholder="Last name"
                        />
                      </div>
                      {signUpErrors.lastName && (
                        <span className="edu-field-error">{signUpErrors.lastName}</span>
                      )}
                    </div>

                    <div className="edu-input-group">
                      <label className="edu-field-label">Contact number</label>
                      <div className="edu-input-wrap">
                        <Phone size={16} className="edu-input-icon" />
                        <input
                          type="tel"
                          name="contactNumber"
                          value={signUpData.contactNumber}
                          onChange={handleSignUpChange}
                          placeholder="Contact number"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="edu-row-2">
                    <div className="edu-input-group">
                      <label className="edu-field-label">Email address</label>
                      <div className={`edu-input-wrap ${signUpErrors.email ? 'has-error' : ''}`}>
                        <Mail size={16} className="edu-input-icon" />
                        <input
                          ref={emailRef}
                          type="email"
                          name="email"
                          value={signUpData.email}
                          onChange={handleSignUpChange}
                          placeholder="Email address"
                        />
                      </div>
                      {signUpErrors.email && (
                        <span className="edu-field-error">{signUpErrors.email}</span>
                      )}
                    </div>

                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>Date of birth
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.birthday ? 'has-error' : ''}`}>
                        <Calendar size={16} className="edu-input-icon" />
                        <input
                          ref={birthdayRef}
                          type="date"
                          name="birthday"
                          value={signUpData.birthday}
                          onChange={handleSignUpChange}
                          placeholder="mm/dd/yyyy"
                        />
                      </div>
                      {signUpErrors.birthday && (
                        <span className="edu-field-error">{signUpErrors.birthday}</span>
                      )}
                    </div>
                  </div>

                  <div className="edu-row-3">
                    <div className="edu-input-group">
                      <label className="edu-field-label">Gender</label>
                      <div className="edu-input-wrap">
                        <Users size={16} className="edu-input-icon" />
                        <select
                          name="gender"
                          value={signUpData.gender}
                          onChange={handleSignUpChange}
                        >
                          <option value="">Select Gender</option>
                          {GENDER_OPTIONS.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>NIC
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.nic ? 'has-error' : ''}`}>
                        <IdCard size={16} className="edu-input-icon" />
                        <input
                          ref={nicRef}
                          type="text"
                          name="nic"
                          value={signUpData.nic}
                          onChange={handleSignUpChange}
                          placeholder="NIC"
                        />
                      </div>
                      {signUpErrors.nic && (
                        <span className="edu-field-error">{signUpErrors.nic}</span>
                      )}
                    </div>

                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>WhatsApp Number
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.whatsappNumber ? 'has-error' : ''}`}>
                        <MessageCircle size={16} className="edu-input-icon" />
                        <input
                          ref={whatsappRef}
                          type="tel"
                          name="whatsappNumber"
                          value={signUpData.whatsappNumber}
                          onChange={handleSignUpChange}
                          placeholder="WhatsApp Number"
                        />
                      </div>
                      {signUpErrors.whatsappNumber && (
                        <span className="edu-field-error">{signUpErrors.whatsappNumber}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* School Information */}
                <div className="edu-form-section">
                  <h4 className="edu-section-title">School Information</h4>

                  <div className="edu-row-2">
                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>School
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.school ? 'has-error' : ''}`}>
                        <School size={16} className="edu-input-icon" />
                        <input
                          ref={schoolRef}
                          type="text"
                          name="school"
                          value={signUpData.school}
                          onChange={handleSignUpChange}
                          placeholder="School"
                        />
                      </div>
                      {signUpErrors.school && (
                        <span className="edu-field-error">{signUpErrors.school}</span>
                      )}
                    </div>

                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>Grade
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.grade ? 'has-error' : ''}`}>
                        <Layers size={16} className="edu-input-icon" />
                        <select
                          ref={gradeRef}
                          name="grade"
                          value={signUpData.grade}
                          onChange={handleSignUpChange}
                        >
                          <option value="">All Grades</option>
                          {GRADE_OPTIONS.map((grade) => (
                            <option key={grade} value={grade}>
                              {grade}
                            </option>
                          ))}
                        </select>
                      </div>
                      {signUpErrors.grade && (
                        <span className="edu-field-error">{signUpErrors.grade}</span>
                      )}
                    </div>
                  </div>

                  <div className="edu-row-2">
                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>Stream
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.stream ? 'has-error' : ''}`}>
                        <BookMarked size={16} className="edu-input-icon" />
                        <select
                          ref={streamRef}
                          name="stream"
                          value={signUpData.stream}
                          onChange={handleSignUpChange}
                        >
                          <option value="">All Streams</option>
                          {STREAM_OPTIONS.map((stream) => (
                            <option key={stream} value={stream}>
                              {stream}
                            </option>
                          ))}
                        </select>
                      </div>
                      {signUpErrors.stream && (
                        <span className="edu-field-error">{signUpErrors.stream}</span>
                      )}
                    </div>

                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>Medium
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.medium ? 'has-error' : ''}`}>
                        <Globe size={16} className="edu-input-icon" />
                        <select
                          ref={mediumRef}
                          name="medium"
                          value={signUpData.medium}
                          onChange={handleSignUpChange}
                        >
                          <option value="">Select Medium</option>
                          {MEDIUM_OPTIONS.map((medium) => (
                            <option key={medium} value={medium}>
                              {medium}
                            </option>
                          ))}
                        </select>
                      </div>
                      {signUpErrors.medium && (
                        <span className="edu-field-error">{signUpErrors.medium}</span>
                      )}
                    </div>
                  </div>

                  {signUpData.grade && (
                    <div className="edu-grade-preview">
                      <div className="edu-preview-header">
                        <h5 className="edu-preview-title">
                          <Sparkles size={15} className="edu-input-icon" />
                          <span>Teachers &amp; Classes for {signUpData.grade}</span>
                        </h5>
                        {(signUpData.selectedTeachers.length > 0 ||
                          signUpData.selectedSubjects.length > 0 ||
                          signUpData.selectedClasses.length > 0) && (
                          <span className="edu-preview-count">
                            {signUpData.selectedTeachers.length} Teachers •{' '}
                            {Math.max(
                              signUpData.selectedSubjects.length,
                              signUpData.selectedClasses.length
                            )}{' '}
                            Classes selected
                          </span>
                        )}
                      </div>

                      {loadingCatalog ? (
                        <p className="edu-preview-empty">Loading teachers and classes...</p>
                      ) : gradeTeachers.length === 0 && gradeClassOptions.length === 0 ? (
                        <p className="edu-preview-empty">
                          No teachers or classes scheduled for {signUpData.grade} yet. You can still
                          complete your registration.
                        </p>
                      ) : (
                        <>
                          {gradeTeachers.length > 0 && (
                            <div>
                              <span className="edu-preview-sublabel">
                                Choose Teachers (Multiple Choice)
                              </span>
                              <div className="edu-choice-grid">
                                {gradeTeachers.map((teacher) => {
                                  const selected = signUpData.selectedTeachers.includes(teacher.id);
                                  const initials = teacher.name
                                    .split(' ')
                                    .filter(Boolean)
                                    .slice(0, 2)
                                    .map((p) => p[0].toUpperCase())
                                    .join('');
                                  return (
                                    <button
                                      key={teacher.id}
                                      type="button"
                                      className={`edu-choice-card ${selected ? 'is-selected' : ''}`}
                                      onClick={() => toggleTeacherSelection(teacher.id)}
                                    >
                                      <span className="edu-choice-check">
                                        {selected && <Check size={12} strokeWidth={3} />}
                                      </span>
                                      <span className="edu-choice-avatar">{initials || 'T'}</span>
                                      <span className="edu-choice-info">
                                        <span className="edu-choice-name">{teacher.name}</span>
                                        <span className="edu-choice-meta">
                                          {teacher.subjectsLabel}
                                        </span>
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {gradeClassOptions.length > 0 && (
                            <div>
                              <span className="edu-preview-sublabel">
                                Choose Subjects &amp; Classes (Multiple Choice)
                              </span>
                              <div className="edu-choice-grid">
                                {gradeClassOptions.map((opt) => {
                                  const selected = opt.classId
                                    ? signUpData.selectedClasses.includes(opt.classId)
                                    : signUpData.selectedSubjects.includes(opt.subjectId);
                                  return (
                                    <button
                                      key={opt.key}
                                      type="button"
                                      className={`edu-choice-card ${selected ? 'is-selected' : ''}`}
                                      onClick={() => toggleClassOptionSelection(opt)}
                                    >
                                      <span className="edu-choice-check">
                                        {selected && <Check size={12} strokeWidth={3} />}
                                      </span>
                                      <span className="edu-choice-info">
                                        <span className="edu-choice-name">{opt.subjectName}</span>
                                        <span className="edu-choice-meta">
                                          {opt.teacherName}
                                          {opt.meta ? ` • ${opt.meta}` : ''}
                                        </span>
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Guardian Information */}
                <div className="edu-form-section">
                  <h4 className="edu-section-title">Guardian Information</h4>

                  <div className="edu-row-2">
                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>Guardian Name
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.guardianName ? 'has-error' : ''}`}>
                        <Shield size={16} className="edu-input-icon" />
                        <input
                          ref={guardianNameRef}
                          type="text"
                          name="guardianName"
                          value={signUpData.guardianName}
                          onChange={handleSignUpChange}
                          placeholder="Guardian Name"
                        />
                      </div>
                      {signUpErrors.guardianName && (
                        <span className="edu-field-error">{signUpErrors.guardianName}</span>
                      )}
                    </div>

                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>Guardians Contact
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.guardianContact ? 'has-error' : ''}`}>
                        <Phone size={16} className="edu-input-icon" />
                        <input
                          ref={guardianContactRef}
                          type="tel"
                          name="guardianContact"
                          value={signUpData.guardianContact}
                          onChange={handleSignUpChange}
                          placeholder="Guardians Contact"
                        />
                      </div>
                      {signUpErrors.guardianContact && (
                        <span className="edu-field-error">{signUpErrors.guardianContact}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Delivery Details */}
                <div className="edu-form-section">
                  <h4 className="edu-section-title">Delivery Details</h4>

                  <div className="edu-row-3">
                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>Address
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.address ? 'has-error' : ''}`}>
                        <MapPin size={16} className="edu-input-icon" />
                        <input
                          ref={addressRef}
                          type="text"
                          name="address"
                          value={signUpData.address}
                          onChange={handleSignUpChange}
                          placeholder="Address"
                        />
                      </div>
                      {signUpErrors.address && (
                        <span className="edu-field-error">{signUpErrors.address}</span>
                      )}
                    </div>

                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>City
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.city ? 'has-error' : ''}`}>
                        <Building2 size={16} className="edu-input-icon" />
                        <input
                          ref={cityRef}
                          type="text"
                          name="city"
                          value={signUpData.city}
                          onChange={handleSignUpChange}
                          placeholder="City"
                        />
                      </div>
                      {signUpErrors.city && (
                        <span className="edu-field-error">{signUpErrors.city}</span>
                      )}
                    </div>

                    <div className="edu-input-group">
                      <label className="edu-field-label">
                        <span className="edu-required-star">*</span>District
                      </label>
                      <div className={`edu-input-wrap ${signUpErrors.district ? 'has-error' : ''}`}>
                        <MapIcon size={16} className="edu-input-icon" />
                        <select
                          ref={districtRef}
                          name="district"
                          value={signUpData.district}
                          onChange={handleSignUpChange}
                        >
                          <option value="">Select District</option>
                          {DISTRICT_OPTIONS.map((district) => (
                            <option key={district} value={district}>
                              {district}
                            </option>
                          ))}
                        </select>
                      </div>
                      {signUpErrors.district && (
                        <span className="edu-field-error">{signUpErrors.district}</span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSignUpSubmitting}
                  className="edu-primary-btn"
                >
                  <UserPlus size={17} />
                  <span>{isSignUpSubmitting ? 'Creating Account...' : 'Create Student Account'}</span>
                </button>

                <p className="edu-switch-prompt">
                  Already registered?{' '}
                  <Link to="/" className="edu-switch-link">
                    Sign In →
                  </Link>
                </p>
              </form>
            )}
          </div>
        </section>
      </div>

      {/* Registration Success Celebration Modal */}
      {registeredSuccessData && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(5, 2, 16, 0.88)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1.25rem'
        }}>
          <div style={{
            background: 'linear-gradient(145deg, #180c35 0%, #0d061c 100%)',
            border: '1px solid rgba(168, 85, 247, 0.4)',
            borderRadius: '24px',
            padding: '2.5rem 2rem',
            width: '100%',
            maxWidth: '480px',
            textAlign: 'center',
            boxShadow: '0 25px 60px -15px rgba(124, 58, 237, 0.5)',
            color: '#ffffff',
            position: 'relative'
          }}>
            {/* Celebration Icon */}
            <div style={{
              width: '68px',
              height: '68px',
              margin: '0 auto 1.25rem',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(16, 185, 129, 0.4)'
            }}>
              <Check size={36} color="#ffffff" strokeWidth={3} />
            </div>

            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 0.35rem 0', color: '#ffffff' }}>
              ලියාපදිංචිය සාර්ථකයි!
            </h2>
            <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.88rem', color: '#cbd5e1' }}>
              Registration Successful • Welcome to EDVORA
            </p>

            {/* Student ID Card */}
            <div style={{
              background: 'rgba(76, 29, 149, 0.3)',
              border: '1px solid rgba(168, 85, 247, 0.4)',
              borderRadius: '16px',
              padding: '1.25rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{ fontSize: '0.78rem', color: '#c4b5fd', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
                Your Assigned Student ID (ශිෂ්ය අංකය)
              </div>
              <div style={{
                fontSize: '1.8rem',
                fontWeight: 900,
                color: '#ffffff',
                letterSpacing: '0.06em',
                fontFamily: 'monospace',
                marginBottom: '0.75rem'
              }}>
                {registeredSuccessData.studentId}
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(registeredSuccessData.studentId);
                  setCopiedId(true);
                  setTimeout(() => setCopiedId(false), 2500);
                }}
                style={{
                  padding: '0.45rem 1rem',
                  background: copiedId ? '#059669' : 'rgba(168, 85, 247, 0.25)',
                  border: '1px solid rgba(168, 85, 247, 0.4)',
                  borderRadius: '8px',
                  color: '#ffffff',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  transition: 'all 0.2s'
                }}
              >
                {copiedId ? 'Copied to Clipboard!' : 'Copy Student ID'}
              </button>
            </div>

            {/* Sinhala Notice Box */}
            <div style={{
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              borderRadius: '12px',
              padding: '1rem 1.15rem',
              marginBottom: '1.5rem',
              textAlign: 'left'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', color: '#fbbf24', fontWeight: 700, fontSize: '0.92rem' }}>
                <span>ඉක්මනින් අප ආයතනයෙන් ඔබව සම්බන්ධ කරගනී!</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#fef3c7', lineHeight: 1.5 }}>
                ඔබගේ ලියාපදිංචිය තහවුරු කර පන්ති සඳහා අනුමත කිරීමට අපගේ ආයතන කළමනාකාරිත්වය (Super Admin) විසින් ඔබගේ දුරකථන අංකය ({registeredSuccessData.mobile}) ඔස්සේ ඉක්මනින් ඔබව සම්බන්ධ කරගනු ඇත.
              </p>
            </div>

            {/* Status Pill */}
            <div style={{ marginBottom: '1.5rem' }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.85rem',
                borderRadius: '9999px',
                background: 'rgba(245, 158, 11, 0.2)',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                color: '#fbbf24',
                fontSize: '0.78rem',
                fontWeight: 700
              }}>
                Status: අනුමැතිය අපේක්ෂාවෙන් (Pending Approval)
              </span>
            </div>

            {/* Done Button */}
            <button
              type="button"
              onClick={() => {
                setRegisteredSuccessData(null);
                navigate('/');
              }}
              style={{
                width: '100%',
                padding: '0.85rem',
                background: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 800,
                fontSize: '0.94rem',
                cursor: 'pointer',
                boxShadow: '0 4px 18px rgba(124, 58, 237, 0.45)'
              }}
            >
              තහවුරු කළා / Got it →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
