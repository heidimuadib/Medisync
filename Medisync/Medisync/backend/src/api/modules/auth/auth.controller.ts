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
        `SELECT first_name, middle_name, last_name, specialization, license_number, ptr, phone_number, date_of_birth, gender, address 
         FROM doctors 
         WHERE user_id = $1`,
        [userId]
      );
      doctorData = rows[0] || null;
    } else if (user.role === 'STAFF') {
      const { pool } = await import('../../../config/database.js');
      const { rows } = await pool.query(
        `SELECT s.*, d.first_name as doc_first_name, d.last_name as doc_last_name, d.specialization as doc_specialization
         FROM staff s
         LEFT JOIN doctors d ON s.assigned_doctor_id = d.user_id
         WHERE s.user_id = $1`,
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
      ...(doctorData && {
        first_name: doctorData.first_name,
        middle_name: doctorData.middle_name,
        last_name: doctorData.last_name,
        specialization: doctorData.specialization,
        license_number: doctorData.license_number,
        ptr: doctorData.ptr,
        phone_number: doctorData.phone_number,
        date_of_birth: doctorData.date_of_birth,
        gender: doctorData.gender,
        address: doctorData.address,
        employee_id: doctorData.employee_id,
        department: doctorData.department,
        job_title: doctorData.job_title,
        doc_first_name: doctorData.doc_first_name,
        doc_last_name: doctorData.doc_last_name,
        doc_specialization: doctorData.doc_specialization,
      })
    };


    res.json(responseData);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const googleAuthController = async (req: Request, res: Response) => {
  try {
    const { idToken, accessToken, patientInfo } = req.body;

    if (!idToken && !accessToken) {
      return res.status(400).json({ message: 'Google ID token or Access token is required' });
    }

    // Verify Google token (ID token or Access token)
    const googleUserInfo = await verifyGoogleToken(idToken || accessToken);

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

    const { pool } = await import('../../../config/database.js');

    if (updatedUser.role === 'STAFF') {
      // Update staff profile fields
      await pool.query(
        `UPDATE staff SET 
          first_name = COALESCE($1, first_name), 
          middle_name = COALESCE($2, middle_name), 
          last_name = COALESCE($3, last_name), 
          phone_number = COALESCE($4, phone_number), 
          date_of_birth = COALESCE($5, date_of_birth), 
          gender = COALESCE($6, gender), 
          address = COALESCE($7, address), 
          updated_at = NOW() 
         WHERE user_id = $8`,
        [first_name, middle_name, last_name, phone_number, date_of_birth, gender, address, userId]
      );
    } else if (updatedUser.role === 'DOCTOR') {
      // Update doctor profile fields
      await pool.query(
        `UPDATE doctors SET 
          first_name = COALESCE($1, first_name), 
          middle_name = COALESCE($2, middle_name), 
          last_name = COALESCE($3, last_name), 
          phone_number = COALESCE($4, phone_number), 
          date_of_birth = COALESCE($5, date_of_birth), 
          gender = COALESCE($6, gender), 
          address = COALESCE($7, address), 
          updated_at = NOW() 
         WHERE user_id = $8`,
        [first_name, middle_name, last_name, phone_number, date_of_birth, gender, address, userId]
      );
    }

    // Get the complete user data depending on role
    let completeUserDataResult;
    if (updatedUser.role === 'STAFF') {
      completeUserDataResult = await pool.query(`
          SELECT u.*, s.first_name, s.middle_name, s.last_name, s.phone_number, s.date_of_birth, s.gender, s.address, s.employee_id, s.department, s.job_title,
                 d.first_name as doc_first_name, d.last_name as doc_last_name, d.specialization as doc_specialization
          FROM users u 
          LEFT JOIN staff s ON u.id = s.user_id
          LEFT JOIN doctors d ON s.assigned_doctor_id = d.user_id
          WHERE u.id = $1
        `, [userId]);
    } else if (updatedUser.role === 'DOCTOR') {
      completeUserDataResult = await pool.query(`
          SELECT u.*, d.first_name, d.middle_name, d.last_name, d.phone_number, d.date_of_birth, d.gender, d.address, d.specialization, d.license_number, d.ptr
          FROM users u 
          LEFT JOIN doctors d ON u.id = d.user_id
          WHERE u.id = $1
        `, [userId]);
    } else {
      completeUserDataResult = await pool.query(`
          SELECT u.*, p.first_name, p.middle_name, p.last_name, p.phone_number, p.date_of_birth, p.gender, p.address
          FROM users u 
          LEFT JOIN patients p ON u.id = p.user_id AND p.relationship_to_user = 'SELF'
          WHERE u.id = $1
          ORDER BY p.created_at ASC
          LIMIT 1
        `, [userId]);
    }

  const userWithFullData = completeUserDataResult.rows[0];

  res.json({
    message: 'Profile completed successfully',
    user: {
      id: userWithFullData.id,
      email: userWithFullData.email,
      role: userWithFullData.role,
      profile_picture_url: userWithFullData.profile_picture_url,
      auth_provider: userWithFullData.auth_provider,
      profile_completed: userWithFullData.profile_completed,
      first_name: userWithFullData.first_name,
      middle_name: userWithFullData.middle_name,
      last_name: userWithFullData.last_name,
      phone_number: userWithFullData.phone_number,
      date_of_birth: userWithFullData.date_of_birth,
      gender: userWithFullData.gender,
      address: userWithFullData.address,
      employee_id: userWithFullData.employee_id,
      department: userWithFullData.department,
      job_title: userWithFullData.job_title,
      doc_first_name: userWithFullData.doc_first_name,
      doc_last_name: userWithFullData.doc_last_name,
      doc_specialization: userWithFullData.doc_specialization,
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
