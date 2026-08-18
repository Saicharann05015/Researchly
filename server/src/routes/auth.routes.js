const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { register, login, getMe, logout, logoutAll, updateProfile, updatePassword, forgotPassword, resetPassword } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');

// Rate limit: max 100 login attempts per 15 min per IP (temp increased for admin)
const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Only count failed attempts
  message: {
    success: false,
    message: 'Too many login attempts. Please try again in 15 minutes.',
  },
});

// Rate limit: max 5 registrations per hour per IP
const registerRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many accounts created from this IP. Please try again later.',
  },
});

// Rate limit: max 3 forgot password requests per 15 min
const forgotPasswordRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many password reset requests. Please try again later.',
  },
});

router.post('/register', registerRateLimit, register);
router.post('/login', loginRateLimit, login);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);
router.post('/logout-all', protect, logoutAll);

// Password Reset Flow
router.post('/forgotpassword', forgotPasswordRateLimit, forgotPassword);
router.put('/resetpassword/:resettoken', forgotPasswordRateLimit, resetPassword);

// User settings routes
router.put('/profile', protect, updateProfile);
router.put('/password', protect, updatePassword);

module.exports = router;
