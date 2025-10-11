import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { 
  findUserByEmail, 
  createUser as createUserInDb, 
  updateUser, 
  findUserByResetToken,
  findUserByVerificationToken,
  verifyUserEmail 
} from '../../modules/users/user.model';
import crypto from 'crypto';
import type { User, UserRole } from '../../modules/users/user.interface';
import { config } from '../../../config';
import { 
  sendVerificationEmail, 
  sendPasswordResetEmail, 
  generateVerificationCode 
} from '../../../services/email.service';

interface TempUserData {
  email: string;
  verificationToken: string;
  verificationExpires: Date;
  createdAt: Date;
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
  await sendVerificationEmail(email, verificationToken, 'User');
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
  };
  const user = await createUserInDb(newUser);
  
  // Create patient profile for PATIENT role users
  if (user.role === 'PATIENT') {
    const { pool } = await import('../../../config/database');
        await pool.query(
          'INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, date_of_birth, gender, address) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [user.id, 'First Name', null, 'Last Name', null, '1990-01-01', 'OTHER', 'Address not provided']
        );
  }
  
  global.tempUsers.delete(userEmail);
  return { message: 'Account created successfully. You can now log in.', user: { id: user.id, email: user.email, role: user.role, is_email_verified: user.is_email_verified, profile_picture_url: user.profile_picture_url } };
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
  
  // Create patient profile for PATIENT role users
  if (user.role === 'PATIENT') {
    const { pool } = await import('../../../config/database');
        await pool.query(
          'INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, date_of_birth, gender, address) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [user.id, 'First Name', null, 'Last Name', null, '1990-01-01', 'OTHER', 'Address not provided']
        );
  }
  
  await sendVerificationEmail(user.email, verificationToken, 'User');
  return { user: { id: user.id, email: user.email, role: user.role, is_email_verified: user.is_email_verified, profile_picture_url: user.profile_picture_url }, message: 'Registration successful. Please check your email for verification code.' };
};

export const login = async (credentials: any) => {
  const user = await findUserByEmail(credentials.email);
  if (!user) { throw new Error('Invalid credentials'); }
  const isPasswordCorrect = await bcrypt.compare(credentials.password, user.password_hash);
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
  await sendPasswordResetEmail(user.email, resetToken, user.first_name);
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
  await sendVerificationEmail(user.email, verificationToken, user.first_name);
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
    const { pool } = await import('../../../config/database');
    const result = await pool.query('DELETE FROM users WHERE is_email_verified = false AND email_verification_expires < NOW()');
    console.log(`Cleaned up ${expiredCount} expired temp users and ${result.rowCount || 0} expired database users`);
    return expiredCount + (result.rowCount || 0);
  } catch {
    return 0;
  }
};


