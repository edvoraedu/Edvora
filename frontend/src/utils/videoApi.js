import API_CONFIG from '../config/api';
import { resilientFetch } from './resilientFetch';
import { handleStudentSessionRevoked, isSessionRevokedCode } from './studentSession';

// Small fetch helpers for the secure video feature.
// Student requests use the student token; teacher/admin requests use the staff token.

export class ApiError extends Error {
  constructor(message, { status = 0, code = '', retryAfter = 0, retryable = false } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
    this.retryable = retryable;
  }
}

const studentToken = () => localStorage.getItem('studentToken') || '';
const staffToken = () => localStorage.getItem('adminToken') || localStorage.getItem('token') || '';

const request = async (path, { method = 'GET', body, token, headers = {}, keepalive = false, raw = false, isStudent = false } = {}) => {
  let res;
  try {
    res = await resilientFetch(`${API_CONFIG.API_URL}${path}`, {
      method,
      keepalive,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Network problem. Check your internet connection.', { code: 'NETWORK', retryable: true });
  }
  if (raw && res.ok) return res;
  let data = {};
  try {
    data = await res.json();
  } catch {
    // non-JSON body
  }
  if (isStudent && res.status === 401 && isSessionRevokedCode(data.code)) {
    handleStudentSessionRevoked(data);
  }
  if (!res.ok || data.success === false) {
    throw new ApiError(data.message || `Request failed (${res.status})`, {
      status: res.status,
      code: data.code || '',
      retryAfter: data.retryAfter || 0,
      retryable: res.status >= 500 || res.status === 429 || data.code === 'TOKEN_EXPIRED',
    });
  }
  return data;
};

export const studentApi = (path, opts = {}) => request(path, { ...opts, token: studentToken(), isStudent: true });
export const staffApi = (path, opts = {}) => request(path, { ...opts, token: staffToken() });

// Fetch an image that needs auth and return an object URL
export const studentImageUrl = async (path) => {
  const res = await request(path, { token: studentToken(), raw: true, isStudent: true });
  const blob = await res.blob();
  return URL.createObjectURL(blob);
};

export const formatDuration = (seconds = 0) => {
  const s = Math.max(0, Math.round(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${sec ? `${sec}s` : ''}`.trim();
  return `${sec}s`;
};

export const formatClock = (seconds = 0) => {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};

export const formatDateTime = (d) => (d ? new Date(d).toLocaleString() : '—');

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

// CSV export of student-wise video activity
export const downloadActivityCsv = (rows, filename = 'video-activity.csv') => {
  const header = ['Student', 'Student ID', 'Course', 'Lesson', 'Play attempts', 'Technical retries', 'Successful', 'Failed',
    'First access', 'Last access', 'Watch time (s)', 'Last position (s)', 'Completion %', 'Last error'];
  const lines = rows.map((r) => [r.studentName, r.studentIdNumber, r.courseName, r.lessonTitle, r.userInitiatedAttempts,
    r.technicalRetries, r.successfulPlaybacks, r.failedPlaybacks, formatDateTime(r.firstAccessAt), formatDateTime(r.lastAccessAt),
    r.totalWatchDuration, Math.round(r.lastWatchPosition || 0), r.completionPercentage, r.lastError].map(csvCell).join(','));
  const blob = new Blob([[header.map(csvCell).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
