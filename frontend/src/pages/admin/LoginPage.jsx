import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import API_CONFIG from '../../config/api';
import {
  GraduationCap,
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import './LoginPage.css';
import edvoraLogo from '../../images/logo.jpg';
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

const LoginPage = () => {
  const isOperatorLogin = useLocation().pathname.startsWith('/operator');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const si = lang === 'si';

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  const appleClientId = import.meta.env.VITE_APPLE_CLIENT_ID || '';

  const completeAdminLogin = (data) => {
    localStorage.setItem('adminToken', data.data.token);
    localStorage.setItem('token', data.data.token);
    localStorage.setItem('user', JSON.stringify(data.data.user));
    localStorage.setItem('userType', data.data.user.type);
    setInfoNotice('Login successful!');
    const roleLower = (data.data.user?.role || '').toLowerCase();
    if (roleLower === 'teacher') {
      navigate('/teacher/dashboard/overview', { replace: true });
    } else if (roleLower === 'site_operator') {
      navigate('/operator/dashboard/overview', { replace: true });
    } else {
      navigate('/super-admin/dashboard/overview', { replace: true });
    }
  };

  const handleOAuthBackendExchange = async (provider, idToken) => {
    setError('');
    setInfoNotice('');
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
        setError(data.message || `${provider} sign-in failed.`);
      }
    } catch {
      setError('Network error while verifying OAuth sign-in.');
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

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
    setInfoNotice('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoNotice('');

    if (!formData.email.trim() || !formData.password) {
      setError('Please enter your admin email and password.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        completeAdminLogin(data);
      } else {
        setError(data.message || 'Login failed. Please try again.');
      }
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setError('');
    setInfoNotice('');
    if (!googleClientId) {
      setInfoNotice(
        'Google Sign-In requires VITE_GOOGLE_CLIENT_ID (frontend) and GOOGLE_CLIENT_ID (backend) in .env.'
      );
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          setInfoNotice('Google Sign-In popup was blocked or dismissed. Please try again.');
        }
      });
    } else {
      setError('Google Sign-In SDK is still loading. Please try again.');
    }
  };

  const handleAppleLogin = async () => {
    setError('');
    setInfoNotice('');
    if (!appleClientId) {
      setInfoNotice(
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
        setError(err?.message || 'Apple Sign-In could not be completed.');
      }
      setOauthLoading('');
    }
  };

  return (
    <div className="admin-auth-page">
      <div className="admin-auth-glow admin-glow-1" />
      <div className="admin-auth-glow admin-glow-2" />

      <div className="admin-auth-container">
        {/* LEFT HERO PANEL */}
        <aside className="admin-hero-panel">
          <div className="admin-brand-row">
            <div className="admin-brand-icon overflow-hidden">
              <img src={edvoraLogo} alt="Edvora Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="admin-brand-name">EDVORA</h1>
              <p className="admin-brand-sub">{si ? 'පරිපාලක / ගුරු පිවිසුම' : 'Administrator Portal'}</p>
            </div>
          </div>

          <div className="admin-hero-body">
            <span className="admin-badge">
              <ShieldCheck size={14} />
              <span>{si ? 'අවසර ලත් ගුරුවරුන් සහ පරිපාලකයින් සඳහා පමණි' : 'Authorized Staff & Admins Only'}</span>
            </span>

            <h2 className="admin-hero-title">
              {si ? 'ඔබේ ආයතනය,' : 'Manage Your Institute,'} <span>{si ? 'එකම තැනකින් පාලනය කරන්න.' : 'All From One Place.'}</span>
            </h2>

            <p className="admin-hero-desc">
              {si
                ? 'ශිෂ්‍ය තොරතුරු, පාඨමාලා, පන්ති, ගෙවීම්, පැමිණීම සහ විශ්ලේෂණ ආරක්ෂිත පරිපාලක පිවිසුමකින් කළමනාකරණය කරන්න.'
                : 'Oversee student records, courses, classes, payments, attendance, and analytics with a secure administrator login.'}
            </p>
          </div>

          <div className="admin-hero-footer">
            <Link to="/" className="admin-back-link">
              <ArrowLeft size={15} />
              <span>{si ? 'මුල් පිටුවට ආපසු' : 'Back to Home'}</span>
            </Link>
            <span className="admin-copyright">
              © {new Date().getFullYear()} EDVORA LMS
            </span>
          </div>
        </aside>

        {/* RIGHT LOGIN CARD */}
        <main className="admin-card-wrap">
          <div className="admin-auth-card">
            <div className="flex items-center justify-between gap-2 mb-2">
              <BackToHomeLink />
              <LanguageToggle variant="light" />
            </div>
            <div className="admin-card-header">
              <div className="admin-card-logo overflow-hidden">
                <img src={edvoraLogo} alt="Edvora Logo" className="w-full h-full object-cover" />
              </div>
              <h2>{isOperatorLogin ? (si ? 'අඩවි ක්‍රියාකරු පිවිසුම' : 'Site Operator Sign In') : (si ? 'පරිපාලක / ගුරු පිවිසුම' : 'Admin Sign In')}</h2>
              <p>{si ? 'ඔබගේ පරිපාලක හෝ ගුරු ගිණුමෙන් පිවිසෙන්න' : 'Sign in with your administrator account'}</p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="admin-form">
              {error && (
                <div className="admin-alert-error">
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}

              {infoNotice && (
                <div className="admin-alert-info">
                  <span>{infoNotice}</span>
                </div>
              )}

              <div className="admin-input-group">
                <label htmlFor="email">{si ? 'ඊමේල් ලිපිනය' : 'Admin Email'}</label>
                <div className="admin-input-wrap">
                  <Mail size={17} className="admin-input-icon" />
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="admin@edvora.com"
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="admin-input-group">
                <label htmlFor="password">{si ? 'මුරපදය' : 'Password'}</label>
                <div className="admin-input-wrap">
                  <Lock size={17} className="admin-input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder={si ? 'ඔබගේ මුරපදය ඇතුළත් කරන්න' : 'Enter your password'}
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="admin-eye-btn"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading || Boolean(oauthLoading)} className="admin-submit-btn">
                <ArrowRight size={17} />
                <span>{loading ? (si ? 'පිවිසෙමින්...' : 'Signing In...') : (si ? 'පුවරුවට පිවිසෙන්න' : 'Sign In to Dashboard')}</span>
              </button>

              <div className="admin-divider">
                <span>or continue with</span>
              </div>

              <div className="admin-oauth-stack">
                <button
                  type="button"
                  className="admin-oauth-btn"
                  disabled={loading || Boolean(oauthLoading)}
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
                  className="admin-oauth-btn admin-apple-btn"
                  disabled={loading || Boolean(oauthLoading)}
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
          </div>
        </main>
      </div>
    </div>
  );
};

export default LoginPage;
