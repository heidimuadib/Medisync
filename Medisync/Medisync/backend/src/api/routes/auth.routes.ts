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

const router = Router();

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

export default router;
