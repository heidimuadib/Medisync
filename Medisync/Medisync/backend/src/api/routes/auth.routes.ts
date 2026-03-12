import { Router } from 'express';
import {
  loginController,
  registerController,
  requestPasswordResetController,
  resetPasswordController,
  verifyEmailController,
  resendVerificationEmailController,
  initiateSignupController,
  completeSignupController,
  getCurrentUserController,
  googleAuthController,
  completeProfileController
} from '../modules/auth/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import rateLimit from 'express-rate-limit';

const router = Router();

// Strict rate limit for authentication (e.g., login, password resets)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20, // Limit each IP to 20 requests per `window` (here, per 15 minutes)
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts, please try again later.' }
});

// Authentication routes
router.post('/register', authLimiter, registerController);
router.post('/login', authLimiter, loginController);

// Modern signup flow
router.post('/initiate-signup', authLimiter, initiateSignupController);
router.post('/complete-signup', authLimiter, completeSignupController);

// Email verification routes
router.post('/verify-email', authLimiter, verifyEmailController);
router.post('/resend-verification', authLimiter, resendVerificationEmailController);

// Password reset routes
router.post('/forgot-password', authLimiter, requestPasswordResetController);
router.post('/reset-password', authLimiter, resetPasswordController);

// Google OAuth routes
router.post('/google', googleAuthController);

// Profile completion (protected route)
router.post('/complete-profile', protect, completeProfileController);

// Get current user (protected route)
router.get('/me', protect, getCurrentUserController);

export default router;
