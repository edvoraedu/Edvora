import API_CONFIG from '../config/api';

export const SESSION_KICKED_KEY = 'edvora_student_session_kicked';
export const SESSION_REVOKED_EVENT = 'edvora:student-session-revoked';

let lastRevokeAt = 0;

export const isSessionRevokedCode = (code) =>
  code === 'SESSION_REPLACED' || code === 'SESSION_EXPIRED';

export const clearStudentStorage = () => {
  try {
    localStorage.removeItem('studentToken');
    localStorage.removeItem('studentUser');
    localStorage.removeItem('student');
  } catch {
    // ignore
  }
};

export const handleStudentSessionRevoked = ({
  code = 'SESSION_REPLACED',
  message = '',
  deviceName = '',
} = {}) => {
  const now = Date.now();
  // Deduplicate simultaneous 401 responses from parallel API calls
  if (now - lastRevokeAt < 1500) return;
  lastRevokeAt = now;

  const payload = {
    code,
    deviceName: deviceName || '',
    message:
      message ||
      'You were signed out because your account was logged in on another device. Only 1 device is allowed at a time.',
    at: now,
  };

  try {
    sessionStorage.setItem(SESSION_KICKED_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }

  clearStudentStorage();

  try {
    window.dispatchEvent(new CustomEvent(SESSION_REVOKED_EVENT, { detail: payload }));
  } catch {
    // ignore
  }
};

export const consumeStudentSessionKickedNotice = () => {
  try {
    const raw = sessionStorage.getItem(SESSION_KICKED_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(SESSION_KICKED_KEY);
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const logoutStudentSession = () => {
  const token = localStorage.getItem('studentToken') || '';
  clearStudentStorage();

  if (token) {
    try {
      fetch(`${API_CONFIG.API_URL}/students/auth/signout`, {
        method: 'POST',
        keepalive: true,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }).catch(() => {});
    } catch {
      // ignore
    }
  }
};
