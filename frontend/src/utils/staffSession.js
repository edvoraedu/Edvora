import API_CONFIG from '../config/api';

// Tells the server that a staff member signed out, for the audit log. Call it before the token is
// cleared. The page does not wait for it, and signing out works without it.
export const reportStaffSignOut = () => {
  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  if (!token) return;
  fetch(`${API_CONFIG.API_URL}/admin/auth/logout`, {
    method: 'POST',
    keepalive: true,
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
};
