import { Request, Response } from 'express';
import {
  login,
  register,
  requestPasswordReset,
  resetPassword,
  verifyEmail,
  resendVerificationEmail,
  initiateSignup,
  completeSignup,
  changePassword
} from './auth.service.js';
import { updateUserProfile } from '../users/user.model.js';
import { verifyGoogleToken, handleGoogleAuth } from '../../../services/google-auth.service.js';
import { socketService } from '../../../services/socket.service.js';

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

    const { findUserById } = await import('../users/user.model.js');
    const user = await findUserById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // If user is a patient, fetch patient data
    let patientData = null;
    let doctorData = null;

    if (user.role === 'PATIENT') {
      const { pool } = await import('../../../config/database.js');
      const { rows } = await pool.query(
        `SELECT first_name, middle_name, last_name, phone_number, date_of_birth, gender, address 
         FROM patients 
         WHERE user_id = $1 AND relationship_to_user = 'SELF'
         ORDER BY created_at ASC
         LIMIT 1`,
        [userId]
      );
      patientData = rows[0] || null;
    } else if (user.role === 'DOCTOR') {
      const { pool } = await import('../../../config/database.js');
      const { rows } = await pool.query(
        `SELECT first_name, middle_name, last_name, specialization, license_number, ptr 
         FROM doctors 
         WHERE user_id = $1`,
        [userId]
      );
      doctorData = rows[0] || null;
    }

    const responseData = {
      id: user.id,
      email: user.email,
      role: user.role,
      is_email_verified: user.is_email_verified,
      profile_picture_url: user.profile_picture_url,
      auth_provider: user.auth_provider,
      profile_completed: user.profile_completed,
      // Include patient data if available
      ...(patientData && {
        first_name: patientData.first_name,
        middle_name: patientData.middle_name,
        last_name: patientData.last_name,
        phone_number: patientData.phone_number,
        date_of_birth: patientData.date_of_birth,
        gender: patientData.gender,
        address: patientData.address,
      }),
      // Include doctor data if available
      ...(doctorData && {
        first_name: doctorData.first_name,
        middle_name: doctorData.middle_name,
        last_name: doctorData.last_name,
        specialization: doctorData.specialization,
        license_number: doctorData.license_number,
        ptr: doctorData.ptr,
      })
    };


    res.json(responseData);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const googleAuthController = async (req: Request, res: Response) => {
  try {
    const { idToken, patientInfo } = req.body;

    if (!idToken) {
      return res.status(400).json({ message: 'Google ID token is required' });
    }

    // Verify Google token
    const googleUserInfo = await verifyGoogleToken(idToken);

    // Handle Google authentication with patient info
    const result = await handleGoogleAuth(googleUserInfo, patientInfo);

    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const completeProfileController = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { first_name, middle_name, last_name, phone_number, date_of_birth, gender, address } = req.body;

    console.log('🔍 Profile completion received:', {
      first_name,
      last_name,
      phone_number,
      user_id: userId
    });

    // Validate required fields
    if (!first_name || !last_name || !phone_number || !date_of_birth || !gender || !address) {
      return res.status(400).json({
        message: 'All fields are required: first_name, last_name, phone_number, date_of_birth, gender, address'
      });
    }

    // Validate phone number length (must be 11 digits)
    if (phone_number.length !== 11 || !/^\d+$/.test(phone_number)) {
      return res.status(400).json({
        message: 'Phone number must be exactly 11 digits'
      });
    }

    // Update user profile
    const updatedUser = await updateUserProfile(userId, {
      first_name,
      middle_name,
      last_name,
      phone_number,
      date_of_birth,
      gender,
      address,
      profile_completed: true,
    });

    // Emit real-time update when profile_completed changes
    const io = socketService.getIO();
    if (io && updatedUser) {
      io.to(userId).emit('user:profile_update', {
        userId,
        profile_completed: updatedUser.profile_completed
      });
    }

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get the complete user data including patient information
    const { pool } = await import('../../../config/database.js');
    const completeUserData = await pool.query(`
      SELECT u.*, p.first_name, p.middle_name, p.last_name, p.phone_number, p.date_of_birth, p.gender, p.address
      FROM users u 
      LEFT JOIN patients p ON u.id = p.user_id AND p.relationship_to_user = 'SELF'
      WHERE u.id = $1
      ORDER BY p.created_at ASC
      LIMIT 1
    `, [userId]);

    const userWithPatientData = completeUserData.rows[0];

    res.json({
      message: 'Profile completed successfully',
      user: {
        id: userWithPatientData.id,
        email: userWithPatientData.email,
        role: userWithPatientData.role,
        profile_picture_url: userWithPatientData.profile_picture_url,
        auth_provider: userWithPatientData.auth_provider,
        profile_completed: userWithPatientData.profile_completed,
        first_name: userWithPatientData.first_name,
        middle_name: userWithPatientData.middle_name,
        last_name: userWithPatientData.last_name,
        phone_number: userWithPatientData.phone_number,
        date_of_birth: userWithPatientData.date_of_birth,
        gender: userWithPatientData.gender,
        address: userWithPatientData.address,
      }
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const changePasswordController = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters' });
    }

    const result = await changePassword(userId, currentPassword, newPassword);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};
