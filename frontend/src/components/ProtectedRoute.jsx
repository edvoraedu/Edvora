import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('adminToken');
  const user = localStorage.getItem('user');

  if (!token || !user) {
    return <Navigate to="/admin/login" replace />;
  }

  // Verify user is actually an admin/employee
  try {
    const userData = JSON.parse(user);
    if (!userData.role) {
      return <Navigate to="/admin/login" replace />;
    }
  } catch {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
