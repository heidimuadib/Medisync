import { Request, Response } from 'express';
import { 
  login, 
  register, 
  requestPasswordReset, 
  resetPassword,
  verifyEmail,
  resendVerificationEmail,
  initiateSignup,
  completeSignup
} from '../services/auth.service';

export const loginController = async (req: Request, res: Response) => {
  try {
    const result = await login(req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const registerController = async (req: Request, res: Response) => {
  try {
    const result = await register(req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const requestPasswordResetController = async (req: Request, res: Response) => {
  try {
    const result = await requestPasswordReset(req.body.email);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const resetPasswordController = async (req: Request, res: Response) => {
  try {
    const result = await resetPassword(req.body.token, req.body.newPassword);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const verifyEmailController = async (req: Request, res: Response) => {
  try {
    const result = await verifyEmail(req.body.token);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const resendVerificationEmailController = async (req: Request, res: Response) => {
  try {
    const result = await resendVerificationEmail(req.body.email);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const initiateSignupController = async (req: Request, res: Response) => {
  try {
    const result = await initiateSignup(req.body.email);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const completeSignupController = async (req: Request, res: Response) => {
  try {
    const result = await completeSignup(req.body.token, req.body.password);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const getCurrentUserController = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Import the user model to find the current user
    const { findUserById } = await import('../models/user.model');
    const user = await findUserById(userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Return user data without sensitive information
    res.json({
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      is_email_verified: user.is_email_verified,
      profile_picture_url: user.profile_picture_url,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
