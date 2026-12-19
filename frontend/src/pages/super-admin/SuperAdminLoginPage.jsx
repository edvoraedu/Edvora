import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API_CONFIG from '../../config/api';
import { useLanguage } from '../../context/LanguageContext';
import '../admin/LoginPage.css';
import BackToHomeLink from '../../components/common/BackToHomeLink';
import LanguageToggle from '../../components/LanguageToggle';

const SuperAdminLoginPage = () => {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const si = lang === 'si';
  const [email, setEmail] = useState('edvoraeduofficial@gmail.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please provide email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        const u = data.data.user;
        if (u.role !== 'super_admin') {
          setError('Access Denied: This portal is strictly for Institute Owners (Super Admin). Teachers and Staff should use the Admin Portal.');
          setLoading(false);
          return;
        }

        localStorage.setItem('adminToken', data.data.token);
        localStorage.setItem('token', data.data.token);
        localStorage.setItem('user', JSON.stringify(u));
        localStorage.setItem('userType', u.type || 'admin');

        navigate('/super-admin/dashboard/overview', { replace: true });
      } else {
        setError(data.message || 'Invalid credentials.');
      }
    } catch {
      setError('Network error. Ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(circle at top, #241044 0%, #17092e 55%, #0c0419 100%)',
      padding: '1.5rem',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      color: '#f8fafc'
    }}>
      <div className="owner-auth-card" style={{
        width: '100%',
        maxWidth: '440px',
        background: 'rgba(36, 16, 68, 0.92)',
        border: '1px solid rgba(237, 229, 245, 0.22)',
        borderRadius: '20px',
        padding: '2.5rem 2rem',
        boxShadow: '0 20px 50px -10px rgba(109, 40, 217, 0.45)',
        backdropFilter: 'blur(16px)'
      }}>
        {/* Header Badge */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <BackToHomeLink variant="dark" />
          <LanguageToggle variant="dark" />
        </div>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '60px',
            height: '60px',
            margin: '0 auto 1rem',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #6D28D9 0%, #8B5CF6 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(109, 40, 217, 0.5)'
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 20h20M4 20L2 8l5 4 5-6 5 6 5-4-2 12H4z" />
            </svg>
          </div>
          <h1 style={{ fontSize: '1.55rem', fontWeight: 800, margin: '0 0 0.35rem 0', color: '#ffffff' }}>
            {si ? 'ප්‍රධාන පරිපාලක පිවිසුම' : 'Owner Executive Portal'}
          </h1>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#EDE5F5' }}>
            {si ? 'LMS-EDVORA • ප්‍රධාන පරිපාලක ප්‍රවේශය' : 'LMS-EDVORA • Super Admin Access'}
          </p>
        </div>

        {error && (
          <div style={{
            padding: '0.75rem 1rem',
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: '10px',
            color: '#fca5a5',
            fontSize: '0.82rem',
            marginBottom: '1.25rem',
            lineHeight: 1.4
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#c4b5fd', marginBottom: '0.4rem' }}>
              Owner Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@edvora.lk"
              required
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                background: 'rgba(12, 6, 26, 0.7)',
                border: '1px solid rgba(147, 51, 234, 0.35)',
                borderRadius: '10px',
                color: '#ffffff',
                fontSize: '0.9rem',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#c4b5fd', marginBottom: '0.4rem' }}>
              Security Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                style={{
                  width: '100%',
                  padding: '0.75rem 2.5rem 0.75rem 1rem',
                  background: 'rgba(12, 6, 26, 0.7)',
                  border: '1px solid rgba(147, 51, 234, 0.35)',
                  borderRadius: '10px',
                  color: '#ffffff',
                  fontSize: '0.9rem',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '0.5rem',
              padding: '0.85rem',
              background: '#8B5CF6',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: 800,
              fontSize: '0.92rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 16px rgba(139, 92, 246, 0.4)',
              opacity: loading ? 0.7 : 1,
              transition: 'all 0.2s'
            }}
          >
            {loading ? 'Authenticating...' : 'Sign In as Owner →'}
          </button>
        </form>

        <div style={{ marginTop: '1.75rem', textAlign: 'center', borderTop: '1px solid rgba(147, 51, 234, 0.15)', paddingTop: '1.25rem' }}>
          <a
            href="/admin/login"
            style={{ color: '#a78bfa', fontSize: '0.82rem', textDecoration: 'none' }}
          >
            Are you a Teacher or Staff member? <strong>Go to Admin Portal →</strong>
          </a>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminLoginPage;
