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
  completeProfileController,
  changePasswordController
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
router.post('/register', registerController);
router.post('/login', loginController);

// Modern signup flow
router.post('/initiate-signup', initiateSignupController);
router.post('/complete-signup', completeSignupController);

// Email verification routes
router.post('/verify-email', verifyEmailController);
router.post('/resend-verification', resendVerificationEmailController);

// Password reset routes
router.post('/forgot-password', requestPasswordResetController);
router.post('/reset-password', resetPasswordController);

// Google OAuth routes
router.post('/google', googleAuthController);

// Profile completion (protected route)
router.post('/complete-profile', protect, completeProfileController);

// Get current user (protected route)
router.get('/me', protect, getCurrentUserController);

// Change password (protected route)
router.post('/change-password', protect, changePasswordController);

export default router;
