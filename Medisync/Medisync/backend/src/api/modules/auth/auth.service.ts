import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { 
  findUserByEmail, 
  createUser as createUserInDb, 
  updateUser, 
  findUserByResetToken,
  findUserByVerificationToken,
  findUserByEmailAndVerificationToken,
  verifyUserEmail 
} from '../../modules/users/user.model.js';
import crypto from 'crypto';
import type { User, UserRole } from '../../modules/users/user.interface.js';
import { config } from '../../../config/index.js';
import { 
  sendVerificationEmail, 
  sendPasswordResetEmail, 
  generateVerificationCode 
} from '../../../services/email.service.js';
import { socketService } from '../../../services/socket.service.js';

interface TempUserData {
  email: string;
  verificationToken: string;
  verificationExpires: Date;
  createdAt: Date;
  firstName?: string;
  lastName?: string;
  phone?: string;
  address?: string;
}

declare global {
  var tempUsers: Map<string, TempUserData>;
}

export const initiateSignup = async (email: string) => {
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  const verificationToken = generateVerificationCode();
  const verificationExpires = new Date(Date.now() + 15 * 60 * 1000);

  const tempUserData = { email, verificationToken, verificationExpires, createdAt: new Date() };
  global.tempUsers = global.tempUsers || new Map();
  global.tempUsers.set(email, tempUserData);
  
  const emailSent = await sendVerificationEmail(email, verificationToken, 'User');
  if (!emailSent) {
    throw new Error('Failed to send verification email. Please contact support or try again later.');
  }
  
  return { message: 'Verification code sent to your email. Please check and enter the code.', email };
};

export const completeSignup = async (token: string, password: string) => {
  let tempUserData: TempUserData | undefined;
  let userEmail: string | undefined;
  for (const [email, data] of global.tempUsers.entries()) {
    if (data.verificationToken === token) { tempUserData = data; userEmail = email; break; }
  }
  if (!tempUserData || !userEmail) { throw new Error('Invalid or expired verification token'); }
  if (new Date() > tempUserData.verificationExpires) { global.tempUsers.delete(userEmail); throw new Error('Verification token has expired. Please request a new one.'); }
  const existingUser = await findUserByEmail(userEmail);
  if (existingUser) { throw new Error('User with this email already exists'); }
  const password_hash = await bcrypt.hash(password, 10);
  const newUser: Omit<User, 'id' | 'created_at' | 'updated_at'> = {
    email: userEmail,
    password_hash,
    role: 'PATIENT',
    is_active: true,
    is_email_verified: true,
    email_verification_token: undefined,
    email_verification_expires: undefined,
    reset_password_token: undefined,
    reset_password_expires: undefined,
    profile_picture_url: undefined,
    profile_completed: false, // Explicitly set to false for new users
  };
  const user = await createUserInDb(newUser);
  
  
  // After user is created, create primary patient record
  if (user.role === 'PATIENT') {
    // Check if there's an existing patient record to merge with
    const { pool } = await import('../../../config/database.js');
    const existingPatientRows = await pool.query('SELECT id, user_id FROM patients WHERE email = $1', [user.email]);
    
    if ((existingPatientRows.rowCount || 0) > 0) {
      // Merge with existing patient record
      const patient = existingPatientRows.rows[0];
      if (!patient.user_id) {
        await pool.query(
          `UPDATE patients SET user_id = $1,
           first_name = COALESCE(first_name, $2),
           last_name = COALESCE(last_name, $3),
           phone_number = COALESCE(phone_number, $4),
           address = COALESCE(address, $5),
           relationship_to_user = 'SELF'
           WHERE id = $6`,
          [user.id, tempUserData?.firstName || null, tempUserData?.lastName || null, tempUserData?.phone || null, tempUserData?.address || null, patient.id]
        );
      }
    } else {
      // Create new primary patient record
      await pool.query(
        `INSERT INTO patients (user_id, first_name, last_name, phone_number, address, relationship_to_user, profile_completed, email) 
         VALUES ($1, $2, $3, $4, $5, 'SELF', false, $6)`,
        [user.id, tempUserData?.firstName || '', tempUserData?.lastName || '', tempUserData?.phone || null, tempUserData?.address || null, user.email]
      );
    }
  }
  
  global.tempUsers.delete(userEmail);
  
  // Real-time update for staff/doctors to see the new patient and merged records
  try {
    socketService.broadcastUserMerged(user.id, user.email);
  } catch (err) {
    console.error('Socket emission failure for signup completion:', err);
  }
  
  return { message: 'Account created successfully. You can now log in.', user: { id: user.id, email: user.email, role: user.role, is_email_verified: user.is_email_verified, profile_picture_url: user.profile_picture_url, profile_completed: user.profile_completed } };
};

export const register = async (userData: any) => {
  const existingUser = await findUserByEmail(userData.email);
  if (existingUser) { throw new Error('User with this email already exists'); }
  const password_hash = await bcrypt.hash(userData.password, 10);
  const verificationToken = generateVerificationCode();
  const verificationExpires = new Date(Date.now() + 15 * 60 * 1000);
  const newUser: Omit<User, 'id' | 'created_at' | 'updated_at'> = {
    ...userData,
    password_hash,
    role: userData.role || 'PATIENT',
    is_active: true,
    is_email_verified: false,
    email_verification_token: verificationToken,
    email_verification_expires: verificationExpires,
  };
  const user = await createUserInDb(newUser);
  
  // When merging partial or creating new patient, also use explicit firstName, lastName, phone, address from the registration payload/tempUserData if available, in both completeSignup and register.
  // In the merge/UPDATE, only update fields if they are NULL (using COALESCE as before). In the INSERT for new records, fill the provided info.
  // After user is created, merge with partial patient row if exists
  if (user.role === 'PATIENT') {
    const { pool } = await import('../../../config/database.js');
    const existingPatientRows = await pool.query('SELECT id, user_id FROM patients WHERE email = $1', [user.email]);
    if ((existingPatientRows.rowCount || 0) > 0) {
      // Merge!
      const patient = existingPatientRows.rows[0];
      if (!patient.user_id) {
        await pool.query(
          `UPDATE patients SET user_id = $1,
           first_name = COALESCE(first_name, $2),
           last_name = COALESCE(last_name, $3),
           phone_number = COALESCE(phone_number, $4),
           address = COALESCE(address, $5),
           relationship_to_user = 'SELF'
           WHERE id = $6`,
          [user.id, userData.firstName || null, userData.lastName || null, userData.phone || null, userData.address || null, patient.id]
        );
      }
      // Already merged or full, do nothing
    } else {
      // Only insert if did not find any patient for the email at all
      await pool.query(
        'INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, date_of_birth, gender, address, email, relationship_to_user, profile_completed) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
        [user.id, userData.firstName || 'First Name', null, userData.lastName || 'Last Name', userData.phone || null, '1990-01-01', 'OTHER', userData.address || 'Address not provided', user.email, 'SELF', false]
      );
    }
  }
  
  const emailSent = await sendVerificationEmail(user.email, verificationToken, 'User');
  
  // Real-time update for staff/doctors to see the new patient and merged records
  try {
    socketService.broadcastUserMerged(user.id, user.email);
  } catch (err) {
    console.error('Socket emission failure for registration:', err);
  }

  if (!emailSent) {
    // We don't necessarily want to fail registration if the user is already created,
    // but we should at least log it or inform the user they need to resend it.
    return { 
      user: { id: user.id, email: user.email, role: user.role, is_email_verified: user.is_email_verified, profile_picture_url: user.profile_picture_url }, 
      message: 'Registration successful, but we failed to send the verification email. Please try resending it from the login screen.' 
    };
  }
  
  return { user: { id: user.id, email: user.email, role: user.role, is_email_verified: user.is_email_verified, profile_picture_url: user.profile_picture_url }, message: 'Registration successful. Please check your email for verification code.' };
};

export const login = async (credentials: any) => {
  const user = await findUserByEmail(credentials.email);
  if (!user) { throw new Error('Invalid credentials'); }
  const isPasswordCorrect = await bcrypt.compare(credentials.password || '', user.password_hash || '');
  if (!isPasswordCorrect) { throw new Error('Invalid credentials'); }
  if (!user.is_active) { throw new Error('Account is deactivated'); }
  const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: '1d' });
  
  // Return basic user info - frontend should call /auth/me for complete data
  return { 
    user: { 
      id: user.id, 
      email: user.email, 
      role: user.role, 
      is_email_verified: user.is_email_verified, 
      profile_picture_url: user.profile_picture_url,
      auth_provider: user.auth_provider,
      profile_completed: user.profile_completed
    }, 
    token 
  };
};

export const requestPasswordReset = async (email: string) => {
  const user = await findUserByEmail(email);
  if (!user) { return { message: 'If an account with that email exists, a password reset link has been sent.' }; }
  const resetToken = generateVerificationCode();
  const resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);
  await updateUser(user.id, { reset_password_token: resetToken, reset_password_expires: resetTokenExpires });
  
  const emailSent = await sendPasswordResetEmail(user.email, resetToken, (user as any).first_name || '');
  if (!emailSent) {
    throw new Error('Failed to send password reset email. Please try again later.');
  }
  
  return { message: 'If an account with that email exists, a password reset link has been sent.' };
};

export const resetPassword = async (token: string, newPassword: string) => {
  const user = await findUserByResetToken(token);
  if (!user) { throw new Error('Password reset token is invalid or has expired.'); }
  const password_hash = await bcrypt.hash(newPassword, 10);
  await updateUser(user.id, { password_hash, reset_password_token: undefined, reset_password_expires: undefined });
  return { message: 'Password has been reset successfully.' };
};

export const verifyEmail = async (token: string) => {
  let tempUserData: TempUserData | undefined; let userEmail: string | undefined;
  for (const [email, data] of global.tempUsers.entries()) { if (data.verificationToken === token) { tempUserData = data; userEmail = email; break; } }
  if (!tempUserData || !userEmail) { throw new Error('Invalid or expired verification token.'); }
  if (new Date() > tempUserData.verificationExpires) { global.tempUsers.delete(userEmail); throw new Error('Verification token has expired. Please request a new one.'); }
  return { message: 'Email verified successfully. You can now set your password.', email: userEmail };
};

export const resendVerificationEmail = async (email: string) => {
  const user = await findUserByEmail(email);
  if (!user) { throw new Error('User not found.'); }
  if (user.is_email_verified) { throw new Error('Email is already verified.'); }
  const verificationToken = generateVerificationCode();
  const verificationExpires = new Date(Date.now() + 15 * 60 * 1000);
  await updateUser(user.id, { email_verification_token: verificationToken, email_verification_expires: verificationExpires });
  
  const emailSent = await sendVerificationEmail(user.email, verificationToken, (user as any).first_name || '');
  if (!emailSent) {
    throw new Error('Failed to send verification email. Please try again later.');
  }
  
  return { message: 'Verification email sent successfully.' };
};

export const cleanupExpiredUnverifiedUsers = async () => {
  try {
    let expiredCount = 0;
    if (global.tempUsers) {
      for (const [email, data] of global.tempUsers.entries()) {
        if (new Date() > data.verificationExpires) { global.tempUsers.delete(email); expiredCount++; }
      }
    }
    const { pool } = await import('../../../config/database.js');
    const result = await pool.query('DELETE FROM users WHERE is_email_verified = false AND email_verification_expires < NOW()');
    return expiredCount + (result.rowCount || 0);
  } catch {
    return 0;
  }
};

export const changePassword = async (userId: string, currentPassword: string, newPassword: string) => {
  const { findUserById } = await import('../users/user.model.js');
  const user = await findUserById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  // Verify current password
  const isMatch = await bcrypt.compare(currentPassword, user.password_hash || '');
  if (!isMatch) {
    throw new Error('Current password is incorrect');
  }

  // Hash new password and update
  const password_hash = await bcrypt.hash(newPassword, 10);
  await updateUser(userId, { password_hash });

  return { message: 'Password changed successfully' };
};
