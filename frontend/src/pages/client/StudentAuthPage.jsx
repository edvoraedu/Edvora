import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API_CONFIG from '../../config/api';
import { consumeStudentSessionKickedNotice } from '../../utils/studentSession';
import {
  GraduationCap,
  PlayCircle,
  BookOpen,
  ClipboardCheck,
  TrendingUp,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  LogIn,
  IdCard,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  User,
} from 'lucide-react';
import './StudentAuthPage.css';
import edvoraLogo from '../../images/logo.jpg';
import { usePageMeta } from '../../utils/seo';
import { useLanguage } from '../../context/LanguageContext';
import LanguageToggle from '../../components/LanguageToggle';
import BackToHomeLink from '../../components/common/BackToHomeLink';

const loadExternalScript = (id, src) =>
  new Promise((resolve, reject) => {
    if (document.getElementById(id)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.id = id;
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });

export default function StudentAuthPage({ initialMode = 'signin' }) {
  usePageMeta({ title: 'Sign In', description: 'Sign in to Edvora with your Student ID or email to join live classes and watch your lessons.', path: '/student/login' });
  const [mode, setMode] = useState(initialMode); // 'signin' | 'signup' | 'admin'
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const si = lang === 'si';

  // Sync mode if route changes (e.g. / -> /admin/login)
  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // Show clear notice if student was automatically signed out due to Single-Device Session Lock
  useEffect(() => {
    const notice = consumeStudentSessionKickedNotice();
    if (!notice) return;
    if (notice.code === 'SESSION_REPLACED') {
      const dev = notice.deviceName ? ` (${notice.deviceName})` : '';
      setInfoNotice(
        `Signed out: Your account was logged in on another device${dev}. Only 1 device is allowed at a time. · ඔබගේ ගිණුම වෙනත් උපාංගයකින්${dev} login වූ නිසා මෙම උපාංගය logout කරන ලදී.`
      );
    } else {
      setInfoNotice(
        'Your session has ended. Please sign in again. · ඔබගේ පිවිසුම අවසන් වී ඇත. කරුණාකර නැවත පිවිසෙන්න.'
      );
    }
  }, []);

  // Student Sign In State
  const [signInData, setSignInData] = useState({
    identifier: '',
    password: '',
    rememberMe: false,
  });
  const [signInErrors, setSignInErrors] = useState({});
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [isSignInSubmitting, setIsSignInSubmitting] = useState(false);
  const [isSignInSuccess, setIsSignInSuccess] = useState(false);
  const [signedInUser, setSignedInUser] = useState(null);
  const [infoNotice, setInfoNotice] = useState('');

  const signInIdentifierRef = useRef(null);
  const signInPasswordRef = useRef(null);

  // Student Sign Up State
  const [signUpData, setSignUpData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    studentId: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });
  const [signUpErrors, setSignUpErrors] = useState({});
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [showSignUpConfirm, setShowSignUpConfirm] = useState(false);
  const [isSignUpSubmitting, setIsSignUpSubmitting] = useState(false);
  const [isSignUpSuccess, setIsSignUpSuccess] = useState(false);
  const [signUpFeedback, setSignUpFeedback] = useState('');
  const [linkedStudent, setLinkedStudent] = useState(null);

  const firstNameRef = useRef(null);
  const lastNameRef = useRef(null);
  const emailRef = useRef(null);
  const signUpPasswordRef = useRef(null);
  const confirmPasswordRef = useRef(null);
  const agreeTermsRef = useRef(null);

  // Admin Sign In State
  const [adminData, setAdminData] = useState({ email: '', password: '' });
  const [adminError, setAdminError] = useState('');
  const [adminInfo, setAdminInfo] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [isAdminSubmitting, setIsAdminSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState('');

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  const appleClientId = import.meta.env.VITE_APPLE_CLIENT_ID || '';

  const completeAdminLogin = (data) => {
    localStorage.setItem('adminToken', data.data.token);
    localStorage.setItem('token', data.data.token);
    localStorage.setItem('user', JSON.stringify(data.data.user));
    localStorage.setItem('userType', data.data.user.type);
    setAdminInfo('Login successful!');
    const roleLower = (data.data.user?.role || '').toLowerCase();
    if (roleLower === 'teacher') {
      navigate('/teacher/dashboard/overview', { replace: true });
    } else {
      navigate('/super-admin/dashboard/overview', { replace: true });
    }
  };

  const handleOAuthBackendExchange = async (provider, idToken) => {
    setAdminError('');
    setAdminInfo('');
    setOauthLoading(provider);
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/auth/oauth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, idToken }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        completeAdminLogin(data);
      } else {
        setAdminError(data.message || `${provider} sign-in failed.`);
      }
    } catch {
      setAdminError('Network error while verifying OAuth sign-in.');
    } finally {
      setOauthLoading('');
    }
  };

  useEffect(() => {
    if (!googleClientId) return;
    loadExternalScript('google-gsi-sdk', 'https://accounts.google.com/gsi/client')
      .then(() => {
        if (window.google?.accounts?.id) {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: (res) => {
              if (res?.credential) {
                handleOAuthBackendExchange('google', res.credential);
              }
            },
          });
        }
      })
      .catch(() => {});
  }, [googleClientId]);

  const calculateStrength = (pwd) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[a-zA-Z]/.test(pwd) && /\d/.test(pwd)) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd) || pwd.length >= 12) score += 1;
    return Math.max(1, Math.min(4, score));
  };

  const strength = calculateStrength(signUpData.password);
  const strengthLabels = ['', 'Too weak', 'Weak', 'Good', 'Strong'];

  const handleSignInChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSignInData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setInfoNotice('');
    if (signInErrors[name]) {
      setSignInErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSignUpChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSignUpData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (signUpErrors[name]) {
      setSignUpErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleAdminChange = (e) => {
    setAdminData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setAdminError('');
    setAdminInfo('');
  };

  const validateSignIn = () => {
    const errors = {};
    if (!signInData.identifier.trim()) {
      errors.identifier = 'Please enter your Student ID or email.';
    }
    if (!signInData.password) {
      errors.password = 'Please enter your password.';
    }
    setSignInErrors(errors);

    if (errors.identifier && signInIdentifierRef.current) {
      signInIdentifierRef.current.focus();
    } else if (errors.password && signInPasswordRef.current) {
      signInPasswordRef.current.focus();
    }

    return Object.keys(errors).length === 0;
  };

  const validateSignUp = () => {
    const errors = {};
    if (!signUpData.firstName.trim()) errors.firstName = 'Enter your first name.';
    if (!signUpData.lastName.trim()) errors.lastName = 'Enter your last name.';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!signUpData.email.trim()) {
      errors.email = 'Enter your email address.';
    } else if (!emailRegex.test(signUpData.email.trim())) {
      errors.email = 'Enter a valid email address, like name@example.com.';
    }

    if (!signUpData.password) {
      errors.password = 'Enter a password.';
    } else if (signUpData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    } else if (!/[a-zA-Z]/.test(signUpData.password) || !/\d/.test(signUpData.password)) {
      errors.password = 'Password must include at least one letter and one number.';
    }

    if (!signUpData.confirmPassword) {
      errors.confirmPassword = 'Confirm your password.';
    } else if (signUpData.confirmPassword !== signUpData.password) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (!signUpData.agreeTerms) {
      errors.agreeTerms = 'You must agree to the Terms and Privacy Policy.';
    }

    setSignUpErrors(errors);

    if (errors.firstName && firstNameRef.current) firstNameRef.current.focus();
    else if (errors.lastName && lastNameRef.current) lastNameRef.current.focus();
    else if (errors.email && emailRef.current) emailRef.current.focus();
    else if (errors.password && signUpPasswordRef.current) signUpPasswordRef.current.focus();
    else if (errors.confirmPassword && confirmPasswordRef.current) confirmPasswordRef.current.focus();
    else if (errors.agreeTerms && agreeTermsRef.current) agreeTermsRef.current.focus();

    return Object.keys(errors).length === 0;
  };

  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    if (!validateSignIn()) return;

    setIsSignInSubmitting(true);
    setSignInErrors({});
    setInfoNotice('');

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/students/auth/signin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: signInData.identifier.trim(),
          password: signInData.password,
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
        setSignedInUser(user);
        setIsSignInSuccess(true);
        navigate('/student/dashboard/overview', { replace: true });
      } else {
        const isAdminHint = Boolean(
          resData.isAdminAccount ||
            signInData.identifier.toLowerCase().includes('admin') ||
            (resData.message && resData.message.toLowerCase().includes('admin'))
        );
        setSignInErrors({
          identifier:
            resData.message ||
            'Unable to sign in. Please check your Student ID or email and password.',
          isAdminAccount: isAdminHint,
        });
      }
    } catch {
      setSignInErrors({
        identifier: 'Connection error. Please check if the LMS backend server is running.',
      });
    } finally {
      setIsSignInSubmitting(false);
    }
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
          email: signUpData.email.trim(),
          password: signUpData.password,
          firstName: signUpData.firstName.trim(),
          lastName: signUpData.lastName.trim(),
          studentId: signUpData.studentId.trim(),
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
      } else {
        setSignUpErrors({
          email: resData.message || 'Registration failed. Please verify your details.',
        });
      }
    } catch {
      setSignUpErrors({
        email: 'Connection error. Please check if the LMS backend server is running.',
      });
    } finally {
      setIsSignUpSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setAdminError('');
    setAdminInfo('');

    if (!adminData.email.trim() || !adminData.password) {
      setAdminError('Please enter your admin email and password.');
      return;
    }

    setIsAdminSubmitting(true);
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminData),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        completeAdminLogin(data);
      } else {
        setAdminError(data.message || 'Invalid admin credentials.');
      }
    } catch {
      setAdminError('Network error. Please check if the backend server is running.');
    } finally {
      setIsAdminSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    setAdminError('');
    setAdminInfo('');
    if (!googleClientId) {
      setAdminInfo(
        'Google Sign-In requires VITE_GOOGLE_CLIENT_ID (frontend) and GOOGLE_CLIENT_ID (backend) in .env.'
      );
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          setAdminInfo('Google Sign-In popup was blocked or dismissed. Please try again.');
        }
      });
    } else {
      setAdminError('Google Sign-In SDK is still loading. Please try again.');
    }
  };

  const handleAppleLogin = async () => {
    setAdminError('');
    setAdminInfo('');
    if (!appleClientId) {
      setAdminInfo(
        'Apple Sign-In requires VITE_APPLE_CLIENT_ID (frontend) and APPLE_CLIENT_ID (backend) in .env.'
      );
      return;
    }
    setOauthLoading('apple');
    try {
      await loadExternalScript(
        'apple-auth-sdk',
        'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'
      );
      if (!window.AppleID?.auth) {
        throw new Error('Apple Sign-In SDK failed to initialize.');
      }
      window.AppleID.auth.init({
        clientId: appleClientId,
        scope: 'name email',
        redirectURI: window.location.origin + '/admin/login',
        usePopup: true,
      });
      const response = await window.AppleID.auth.signIn();
      const idToken = response?.authorization?.id_token;
      if (!idToken) {
        throw new Error('Apple did not return an ID token.');
      }
      await handleOAuthBackendExchange('apple', idToken);
    } catch (err) {
      if (err?.error !== 'popup_closed_by_user') {
        setAdminError(err?.message || 'Apple Sign-In could not be completed.');
      }
      setOauthLoading('');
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

      <div className="edu-auth-container">
        {/* LEFT HERO SECTION */}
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
              {si ? 'ඔබේ ඉගෙනුම්' : 'Your Learning'} <br />
              {si ? 'ගමන ' : 'Journey '}<span>{si ? 'මෙතැනින් අරඹන්න' : 'Starts Here'}</span>
            </h2>

            <p className="edu-hero-desc">
              {si
                ? 'EDVORA LMS සමඟ එක්ව වඩාත් දියුණු, සජීවී ඉගෙනුම් අත්දැකීමක් ලබාගන්න.'
                : 'Join EDVORA LMS and explore a smarter, more interactive way of learning.'}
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
            <button
              type="button"
              className={`edu-admin-pill ${mode === 'admin' ? 'active' : ''}`}
              onClick={() => {
                setMode(mode === 'admin' ? 'signin' : 'admin');
                setAdminError('');
                setAdminInfo('');
                setSignInErrors({});
                setInfoNotice('');
              }}
            >
              <ShieldCheck size={15} />
              <span>{mode === 'admin' ? (si ? 'ශිෂ්‍ය පිවිසුම' : 'Student Login') : (si ? 'පරිපාලක පිවිසුම' : 'Admin Login')}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </section>

        {/* RIGHT AUTH CARD */}
        <section className="edu-card-section">
          <div className="edu-auth-card relative">
            <div className="flex items-center justify-between gap-2 mb-2">
              <BackToHomeLink />
              <LanguageToggle variant="light" />
            </div>
            <div className="edu-card-brand">
              <div className="edu-card-logo overflow-hidden">
                <img src={edvoraLogo} alt="Edvora Logo" className="w-full h-full object-cover" />
              </div>
              <h2 className="edu-card-brand-name">EDVORA</h2>
              <p className="edu-card-brand-tag">{si ? 'සීමාවන්ගෙන් ඔබ්බට ඉගෙන ගන්න' : 'Learning Beyond Limits'}</p>
            </div>

            {/* 2-Tab Switcher: Student | Admin */}
            <div className="edu-tab-switcher" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={`edu-tab-btn ${mode === 'signin' ? 'active' : ''}`}
                onClick={() => {
                  setMode('signin');
                  setSignInErrors({});
                  setInfoNotice('');
                }}
              >
                <LogIn size={16} />
                <span>{si ? 'ශිෂ්‍යයා' : 'Student'}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'admin'}
                className={`edu-tab-btn ${mode === 'admin' ? 'active' : ''}`}
                onClick={() => {
                  setMode('admin');
                  setAdminError('');
                  setAdminInfo('');
                }}
              >
                <ShieldCheck size={16} />
                <span>{si ? 'පරිපාලක / ගුරු' : 'Admin'}</span>
              </button>
            </div>

            {/* STUDENT SIGN IN SUCCESS */}
            {mode === 'signin' && isSignInSuccess && (
              <div className="edu-success-box">
                <CheckCircle2 size={44} className="edu-success-icon" />
                <h3>{si ? `නැවතත් සාදරයෙන් පිළිගනිමු, ${signedInUser?.name || 'ශිෂ්‍යයා'}!` : `Welcome back, ${signedInUser?.name || 'Student'}!`}</h3>
                <p>{si ? 'ඔබගේ ඉගෙනුම් පුවරුව වෙත යොමු කරමින්...' : 'Redirecting you to your learning dashboard...'}</p>
              </div>
            )}

            {/* STUDENT SIGN UP SUCCESS */}
            {mode === 'signup' && isSignUpSuccess && (
              <div className="edu-success-box">
                <CheckCircle2 size={44} className="edu-success-icon" />
                <h3>{si ? 'ලියාපදිංචිය සම්පූර්ණයි!' : 'Registration Complete!'}</h3>
                <p>{signUpFeedback}</p>
                {linkedStudent && (
                  <p className="edu-linked-id">{si ? 'ශිෂ්‍ය අංකය' : 'Student ID'}: {linkedStudent.studentId || 'Assigned'}</p>
                )}
              </div>
            )}

            {/* STUDENT SIGN IN FORM (Student ID + Password ONLY) */}
            {mode === 'signin' && !isSignInSuccess && (
              <form key="student-signin-form" className="edu-form" onSubmit={handleSignInSubmit} noValidate>
                <div className="edu-form-header">
                  <h3>{si ? 'ශිෂ්‍ය පිවිසුම' : 'Student Sign In'}</h3>
                  <p>{si ? 'ඔබගේ Student ID හෝ ඊමේල් සහ මුරපදය ඇතුළත් කරන්න' : 'Sign in with your Student ID or email and password'}</p>
                </div>

                {signInErrors.identifier && (
                  <div className="edu-alert-error">
                    <AlertCircle size={16} />
                    <div>
                      <span>{signInErrors.identifier}</span>
                      {signInErrors.isAdminAccount && (
                        <button
                          type="button"
                          className="edu-alert-link-btn"
                          onClick={() => setMode('admin')}
                        >
                          Switch to Admin Tab →
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {infoNotice && (
                  <div className="edu-alert-info">
                    <span>{infoNotice}</span>
                  </div>
                )}

                <div className="edu-input-group">
                  <div className={`edu-input-wrap ${signInErrors.identifier ? 'has-error' : ''}`}>
                    <IdCard size={18} className="edu-input-icon" />
                    <input
                      ref={signInIdentifierRef}
                      type="text"
                      name="identifier"
                      value={signInData.identifier}
                      onChange={handleSignInChange}
                      placeholder={si ? 'Student ID (උදා: EDV-STU-00001) හෝ ඊමේල්' : 'Student ID (e.g. EDV-STU-00001) or email'}
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div className="edu-input-group">
                  <div className={`edu-input-wrap ${signInErrors.password ? 'has-error' : ''}`}>
                    <Lock size={18} className="edu-input-icon" />
                    <input
                      ref={signInPasswordRef}
                      type={showSignInPassword ? 'text' : 'password'}
                      name="password"
                      value={signInData.password}
                      onChange={handleSignInChange}
                      placeholder={si ? 'මුරපදය' : 'Password'}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="edu-eye-btn"
                      onClick={() => setShowSignInPassword(!showSignInPassword)}
                      aria-label={showSignInPassword ? 'Hide password' : 'Show password'}
                    >
                      {showSignInPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {signInErrors.password && (
                    <span className="edu-field-error">{signInErrors.password}</span>
                  )}
                </div>

                <div className="edu-form-meta">
                  <label className="edu-remember">
                    <input
                      type="checkbox"
                      name="rememberMe"
                      checked={signInData.rememberMe}
                      onChange={handleSignInChange}
                    />
                    <span>{si ? 'මතක තබා ගන්න' : 'Remember me'}</span>
                  </label>
                  <button
                    type="button"
                    className="edu-forgot-link"
                    onClick={() =>
                      setInfoNotice(si ? 'මුරපදය reset කිරීමට ආයතනයේ පරිපාලක සම්බන්ධ කරගන්න.' : 'Please contact your institute administrator to reset your password.')
                    }
                  >
                    {si ? 'මුරපදය අමතකද?' : 'Forgot Password?'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSignInSubmitting}
                  className="edu-primary-btn"
                >
                  <ArrowRight size={17} />
                  <span>{isSignInSubmitting ? (si ? 'පිවිසෙමින්...' : 'Signing In...') : (si ? 'පිවිසෙන්න' : 'Sign In')}</span>
                </button>

                <p className="edu-switch-prompt">
                  {si ? 'නව ශිෂ්‍යයෙක්ද?' : 'New student?'}{' '}
                  <Link to="/student/register" className="edu-switch-link">
                    {si ? 'දැන් ලියාපදිංචි වන්න →' : 'Register Now →'}
                  </Link>
                </p>
              </form>
            )}

            {/* STUDENT REGISTER FORM (Students Only) */}
            {mode === 'signup' && !isSignUpSuccess && (
              <form key="signup-form" className="edu-form" onSubmit={handleSignUpSubmit} noValidate>
                <div className="edu-form-header">
                  <h3>Student Registration</h3>
                  <p>Sign up is available for students only</p>
                </div>

                {signUpErrors.email && (
                  <div className="edu-alert-error">
                    <AlertCircle size={16} />
                    <span>{signUpErrors.email}</span>
                  </div>
                )}

                <div className="edu-row-2">
                  <div className="edu-input-group">
                    <div className={`edu-input-wrap ${signUpErrors.firstName ? 'has-error' : ''}`}>
                      <User size={16} className="edu-input-icon" />
                      <input
                        ref={firstNameRef}
                        type="text"
                        name="firstName"
                        value={signUpData.firstName}
                        onChange={handleSignUpChange}
                        placeholder="First Name"
                      />
                    </div>
                    {signUpErrors.firstName && (
                      <span className="edu-field-error">{signUpErrors.firstName}</span>
                    )}
                  </div>

                  <div className="edu-input-group">
                    <div className={`edu-input-wrap ${signUpErrors.lastName ? 'has-error' : ''}`}>
                      <User size={16} className="edu-input-icon" />
                      <input
                        ref={lastNameRef}
                        type="text"
                        name="lastName"
                        value={signUpData.lastName}
                        onChange={handleSignUpChange}
                        placeholder="Last Name"
                      />
                    </div>
                    {signUpErrors.lastName && (
                      <span className="edu-field-error">{signUpErrors.lastName}</span>
                    )}
                  </div>
                </div>

                <div className="edu-input-group">
                  <div className={`edu-input-wrap ${signUpErrors.email ? 'has-error' : ''}`}>
                    <Mail size={17} className="edu-input-icon" />
                    <input
                      ref={emailRef}
                      type="email"
                      name="email"
                      value={signUpData.email}
                      onChange={handleSignUpChange}
                      placeholder="Email Address"
                    />
                  </div>
                </div>

                <div className="edu-input-group">
                  <div className="edu-input-wrap">
                    <IdCard size={17} className="edu-input-icon" />
                    <input
                      type="text"
                      name="studentId"
                      value={signUpData.studentId}
                      onChange={handleSignUpChange}
                      placeholder="Student ID (optional)"
                    />
                  </div>
                </div>

                <div className="edu-input-group">
                  <div className={`edu-input-wrap ${signUpErrors.password ? 'has-error' : ''}`}>
                    <Lock size={17} className="edu-input-icon" />
                    <input
                      ref={signUpPasswordRef}
                      type={showSignUpPassword ? 'text' : 'password'}
                      name="password"
                      value={signUpData.password}
                      onChange={handleSignUpChange}
                      placeholder="Password (min. 8 characters)"
                    />
                    <button
                      type="button"
                      className="edu-eye-btn"
                      onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                    >
                      {showSignUpPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {signUpData.password && (
                    <div className="edu-strength-wrap">
                      <div className="edu-strength-bars">
                        {[1, 2, 3, 4].map((lvl) => (
                          <span
                            key={lvl}
                            className={`edu-strength-bar ${strength >= lvl ? `lvl-${strength}` : ''}`}
                          />
                        ))}
                      </div>
                      <span className="edu-strength-text">{strengthLabels[strength]}</span>
                    </div>
                  )}
                  {signUpErrors.password && (
                    <span className="edu-field-error">{signUpErrors.password}</span>
                  )}
                </div>

                <div className="edu-input-group">
                  <div className={`edu-input-wrap ${signUpErrors.confirmPassword ? 'has-error' : ''}`}>
                    <Lock size={17} className="edu-input-icon" />
                    <input
                      ref={confirmPasswordRef}
                      type={showSignUpConfirm ? 'text' : 'password'}
                      name="confirmPassword"
                      value={signUpData.confirmPassword}
                      onChange={handleSignUpChange}
                      placeholder="Confirm Password"
                    />
                    <button
                      type="button"
                      className="edu-eye-btn"
                      onClick={() => setShowSignUpConfirm(!showSignUpConfirm)}
                    >
                      {showSignUpConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {signUpErrors.confirmPassword && (
                    <span className="edu-field-error">{signUpErrors.confirmPassword}</span>
                  )}
                </div>

                <label className="edu-remember edu-terms">
                  <input
                    ref={agreeTermsRef}
                    type="checkbox"
                    name="agreeTerms"
                    checked={signUpData.agreeTerms}
                    onChange={handleSignUpChange}
                  />
                  <span>I agree to the Terms and Privacy Policy.</span>
                </label>
                {signUpErrors.agreeTerms && (
                  <span className="edu-field-error">{signUpErrors.agreeTerms}</span>
                )}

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
                  <button type="button" onClick={() => setMode('signin')}>
                    Sign In →
                  </button>
                </p>
              </form>
            )}

            {/* ADMIN SIGN IN FORM (Email/Password + Google & Apple) */}
            {mode === 'admin' && (
              <form key="admin-signin-form" className="edu-form" onSubmit={handleAdminSubmit} noValidate>
                <div className="edu-form-header">
                  <h3>{si ? 'පරිපාලක / ගුරු පිවිසුම' : 'Admin Sign In'}</h3>
                  <p>{si ? 'අවසර ලත් ගුරුවරුන් සහ පරිපාලකයින් සඳහා පමණි' : 'Authorized administrators & staff only'}</p>
                </div>

                {adminError && (
                  <div className="edu-alert-error">
                    <AlertCircle size={16} />
                    <span>{adminError}</span>
                  </div>
                )}

                {adminInfo && (
                  <div className="edu-alert-info">
                    <span>{adminInfo}</span>
                  </div>
                )}

                <div className="edu-input-group">
                  <div className="edu-input-wrap">
                    <Mail size={18} className="edu-input-icon" />
                    <input
                      type="email"
                      name="email"
                      value={adminData.email}
                      onChange={handleAdminChange}
                      placeholder={si ? 'පරිපාලක ඊමේල් ලිපිනය' : 'Admin Email Address'}
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="edu-input-group">
                  <div className="edu-input-wrap">
                    <Lock size={18} className="edu-input-icon" />
                    <input
                      type={showAdminPassword ? 'text' : 'password'}
                      name="password"
                      value={adminData.password}
                      onChange={handleAdminChange}
                      placeholder={si ? 'මුරපදය' : 'Password'}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="edu-eye-btn"
                      onClick={() => setShowAdminPassword(!showAdminPassword)}
                      aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                    >
                      {showAdminPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isAdminSubmitting || Boolean(oauthLoading)}
                  className="edu-primary-btn"
                >
                  <ShieldCheck size={17} />
                  <span>{isAdminSubmitting ? (si ? 'පිවිසෙමින්...' : 'Signing In...') : (si ? 'පරිපාලක ලෙස පිවිසෙන්න' : 'Sign In as Admin')}</span>
                </button>

                <div className="edu-divider">
                  <span>or continue with</span>
                </div>

                <div className="edu-social-stack">
                  <button
                    type="button"
                    className="edu-social-btn"
                    disabled={isAdminSubmitting || Boolean(oauthLoading)}
                    onClick={handleGoogleLogin}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                      />
                    </svg>
                    <span>
                      {oauthLoading === 'google' ? 'Connecting Google...' : 'Continue with Google'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="edu-social-btn edu-apple-btn"
                    disabled={isAdminSubmitting || Boolean(oauthLoading)}
                    onClick={handleAppleLogin}
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                    </svg>
                    <span>
                      {oauthLoading === 'apple' ? 'Connecting Apple...' : 'Continue with Apple'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
