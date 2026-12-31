import express from 'express';
import { register, registerTeacher, login, oauthLogin, logout, getMe, changePassword, closeZoraPopup } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.post('/login', login);
router.post('/oauth', oauthLogin);

// Protected routes
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);
router.post('/zora-popup-closed', protect, closeZoraPopup);
router.put('/change-password', protect, changePassword);

// Teacher logins are created by the super admin only (was public before)
const requireAdmin = (req, res, next) => {
  if (req.userType !== 'admin') {
    return res.status(403).json({ success: false, message: 'Only the super admin can create teacher logins' });
  }
  next();
};
router.post('/register-teacher', protect, requireAdmin, registerTeacher);

// Admin accounts can only be created by a signed-in admin (was public before).
// Site operators are already blocked from this path by protect.
router.post('/register', protect, requireAdmin, register);

export default router;
