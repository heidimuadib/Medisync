import { Router } from 'express';
import { 
  register, 
  login, 
  requestPasswordReset, 
  resetPassword,
  verifyEmail,
  resendVerificationEmail,
  initiateSignup,
  completeSignup
} from '../controllers/auth.controller';

const router = Router();

// Authentication routes
router.post('/register', register);
router.post('/login', login);

// Modern signup flow
router.post('/initiate-signup', initiateSignup);
router.post('/complete-signup', completeSignup);

// Email verification routes
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerificationEmail);

// Password reset routes
router.post('/forgot-password', requestPasswordReset);
router.post('/reset-password', resetPassword);

export default router;
