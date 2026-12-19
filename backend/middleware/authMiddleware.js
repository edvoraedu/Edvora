import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import Employee from '../models/Employee.js';
import Student from '../models/Student.js';

export const protectStudent = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, no token'
      });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');

      if (decoded.userType && decoded.userType !== 'student') {
        return res.status(401).json({
          success: false,
          message: 'Not authorized as a student'
        });
      }

      const student = await Student.findById(decoded.id);

      if (!student) {
        return res.status(401).json({
          success: false,
          message: 'Not authorized, student not found'
        });
      }

      if (student.registrationStatus !== 'Active') {
        return res.status(401).json({
          success: false,
          message: 'Student account is inactive'
        });
      }

      // Single-Device Session Lock enforcement
      if (student.activeSessionId && (!decoded.sid || decoded.sid !== student.activeSessionId)) {
        return res.status(401).json({
          success: false,
          code: 'SESSION_REPLACED',
          deviceName: student.activeDeviceName || 'another device',
          loggedInAt: student.lastLoginAt || null,
          message: 'You were signed out because your account was logged in on another device. Only 1 device is allowed at a time.'
        });
      }

      if (decoded.sid && !student.activeSessionId) {
        return res.status(401).json({
          success: false,
          code: 'SESSION_EXPIRED',
          message: 'Your session has ended. Please sign in again.'
        });
      }

      req.student = student;
      req.user = student;
      req.userType = 'student';
      req.studentSessionId = decoded.sid || '';

      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const protectStudentOptional = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.query && req.query.token) {
      token = req.query.token;
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');

        if (!decoded.userType || decoded.userType === 'student') {
          const student = await Student.findById(decoded.id);

          if (
            student &&
            student.registrationStatus === 'Active' &&
            (!student.activeSessionId || (decoded.sid && decoded.sid === student.activeSessionId)) &&
            !(decoded.sid && !student.activeSessionId)
          ) {
            req.student = student;
            req.user = student;
            req.userType = 'student';
            req.studentSessionId = decoded.sid || '';
          }
        }
      } catch (err) {
        // Optional auth: continue even if token is invalid or expired
      }
    }
    next();
  } catch (error) {
    next();
  }
};

// Every staff endpoint a Site Operator is allowed to call. Anything not listed
// here is rejected for that role, whatever router it lives in.
const OBJECT_ID = '[a-fA-F0-9]{24}';
const SITE_OPERATOR_ALLOWLIST = [
  // Own account
  ['GET', '/api/admin/auth/me'],
  ['PUT', '/api/admin/auth/change-password'],
  // Student registrations
  ['GET', '/api/super-admin/registrations'],
  ['PUT', `/api/super-admin/registrations/${OBJECT_ID}`],
  ['GET', `/api/super-admin/registrations/${OBJECT_ID}/payments`],
  ['PUT', `/api/super-admin/registrations/${OBJECT_ID}/approve`],
  ['PUT', `/api/super-admin/registrations/${OBJECT_ID}/reject`],
  ['POST', `/api/super-admin/registrations/${OBJECT_ID}/send-credentials`],
  ['GET', '/api/super-admin/students/lookup'],
  // Adding students to classes
  ['GET', '/api/super-admin/enrollments/pending'],
  ['PUT', `/api/super-admin/enrollments/${OBJECT_ID}/approve`],
  ['PUT', `/api/super-admin/enrollments/${OBJECT_ID}/reject`],
  ['GET', '/api/super-admin/operator/classes'],
  ['POST', '/api/super-admin/enrollments/manual'],
  // Payments
  ['GET', '/api/students/finance/slips'],
  ['PUT', `/api/students/finance/slips/${OBJECT_ID}/approve`],
  ['PUT', `/api/students/finance/slips/${OBJECT_ID}/reject`],
  ['GET', '/api/students/finance/payments'],
  ['POST', '/api/students/finance/collect'],
  ['GET', '/api/students/finance/student-fees'],
  ['GET', '/api/students/manage']
].map(([method, path]) => ({ method, pattern: new RegExp(`^${path}/?$`) }));

export const isSiteOperatorRouteAllowed = (req) => {
  const path = String(req.originalUrl || '').split('?')[0];
  return SITE_OPERATOR_ALLOWLIST.some((rule) => rule.method === req.method && rule.pattern.test(path));
};

export const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, no token'
      });
    }

    let decoded;
    try {
      // Verify token
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    } catch (jwtErr) {
      console.error('JWT verify failed:', jwtErr.message);
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed'
      });
    }

    try {
      // Try to get admin first
      let user = await Admin.findById(decoded.id);
      let userType = 'admin';

      // If not admin, try to get employee
      if (!user) {
        user = await Employee.findById(decoded.id);
        userType = 'employee';
      }

      if (!user) {
        // Fallback support for emergency / offline Super Admin accounts
        if (decoded.id === '65f0123456789abcdef01234' || decoded.role === 'super_admin') {
          user = {
            _id: decoded.id || '65f0123456789abcdef01234',
            name: 'Super Admin Executive',
            email: 'edvoraeduofficial@gmail.com',
            role: 'super_admin',
            status: 'active',
            type: 'admin'
          };
          userType = 'admin';
        } else {
          return res.status(401).json({
            success: false,
            message: 'Not authorized, user not found'
          });
        }
      }

      // Check if user is active
      if (user.status !== 'active') {
        return res.status(401).json({
          success: false,
          message: 'Account has been deactivated'
        });
      }

      // Attach user and type to request
      req.user = user;
      req.userType = userType;
      req.admin = user; // For backward compatibility

      // Site Operators may only reach the endpoints on their allowlist
      if (userType === 'admin' && user.role === 'site_operator' && !isSiteOperatorRouteAllowed(req)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Site Operators can only approve registrations, approve payments and add students to classes.'
        });
      }

      next();
    } catch (dbError) {
      console.error('Auth DB error:', dbError.message);
      return res.status(500).json({
        success: false,
        message: 'Database error during authentication: ' + dbError.message
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Role-based authorization
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        message: `Admin role '${req.admin.role}' is not authorized to access this route`
      });
    }
    next();
  };
};
