import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { 
  findUserByEmail, 
  createUser as createUserInDb, 
  updateUser, 
  findUserByResetToken,
  findUserByVerificationToken,
  verifyUserEmail 
} from '../models/user.model';
import crypto from 'crypto';
import { User, UserRole } from '../interfaces/user.interface';
import { config } from '../../config';
import { 
  sendVerificationEmail, 
  sendPasswordResetEmail, 
  generateVerificationCode 
} from '../../services/email.service';

// Type for temporary user storage
interface TempUserData {
  email: string;
  verificationToken: string;
  verificationExpires: Date;
  createdAt: Date;
}

// Extend global to include our temp storage
declare global {
  var tempUsers: Map<string, TempUserData>;
}

export const initiateSignup = async (email: string) => {
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  const verificationToken = generateVerificationCode();
  const verificationExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  // Store verification data temporarily (NOT in users table yet)
  // We'll use a temporary storage approach
  const tempUserData = {
    email,
    verificationToken,
    verificationExpires,
    createdAt: new Date()
  };

  // For now, we'll store this in memory (in production, use Redis or similar)
  // This prevents unverified users from being saved to the database
  global.tempUsers = global.tempUsers || new Map();
  global.tempUsers.set(email, tempUserData);
  
  // Send verification email
  await sendVerificationEmail(email, verificationToken, 'User');

  return {
    message: 'Verification code sent to your email. Please check and enter the code.',
    email: email
  };
};

export const completeSignup = async (token: string, password: string) => {
  // Find the temporary user data by token
  let tempUserData: TempUserData | undefined;
  let userEmail: string | undefined;

  // Search through temp users to find matching token
  for (const [email, data] of global.tempUsers.entries()) {
    if (data.verificationToken === token) {
      tempUserData = data;
      userEmail = email;
      break;
    }
  }

  if (!tempUserData || !userEmail) {
    throw new Error('Invalid or expired verification token');
  }

  // Check if token is expired
  if (new Date() > tempUserData.verificationExpires) {
    // Remove expired temp user
    global.tempUsers.delete(userEmail);
    throw new Error('Verification token has expired. Please request a new one.');
  }

  // Check if user already exists in database
  const existingUser = await findUserByEmail(userEmail);
  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  const password_hash = await bcrypt.hash(password, 10);

  // Now create the actual user in database - simplified signup
  const newUser: Omit<User, 'id' | 'created_at' | 'updated_at'> = {
    email: userEmail,
    password_hash,
    first_name: '', // No names required for simplified signup
    last_name: '', // No names required for simplified signup
    role: 'PATIENT', // Default role
    is_active: true,
    is_email_verified: true, // Mark as verified since they completed verification
    email_verification_token: undefined,
    email_verification_expires: undefined,
    reset_password_token: undefined,
    reset_password_expires: undefined,
    phone_number: undefined,
    profile_picture_url: undefined,
  };

  const user = await createUserInDb(newUser);

  // Remove from temp storage
  global.tempUsers.delete(userEmail);

  return { 
    message: 'Account created successfully. You can now log in.',
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      is_email_verified: user.is_email_verified,
      profile_picture_url: user.profile_picture_url,
    }
  };
};

export const register = async (userData: any) => {
  const existingUser = await findUserByEmail(userData.email);
  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  const password_hash = await bcrypt.hash(userData.password, 10);
  const verificationToken = generateVerificationCode();
  const verificationExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  const newUser: Omit<User, 'id' | 'created_at' | 'updated_at'> = {
    ...userData,
    password_hash,
    role: userData.role || 'PATIENT', // Default role for self-registration
    is_active: true,
    is_email_verified: false,
    email_verification_token: verificationToken,
    email_verification_expires: verificationExpires,
  };

  const user = await createUserInDb(newUser);
  
  // Send verification email
  await sendVerificationEmail(user.email, verificationToken, user.first_name);

  return {
    user: {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      is_email_verified: user.is_email_verified,
      profile_picture_url: user.profile_picture_url,
    },
    message: 'Registration successful. Please check your email for verification code.',
  };
};

export const login = async (credentials: any) => {
  const user = await findUserByEmail(credentials.email);
  if (!user) {
    throw new Error('Invalid credentials');
  }

  const isPasswordCorrect = await bcrypt.compare(credentials.password, user.password_hash);
  if (!isPasswordCorrect) {
    throw new Error('Invalid credentials');
  }

  // Skip email verification for existing users - only require it for new signups
  // if (!user.is_email_verified) {
  //   throw new Error('Please verify your email before logging in');
  // }

  if (!user.is_active) {
    throw new Error('Account is deactivated');
  }

  const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: '1d' });

  return { 
    user: {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      is_email_verified: user.is_email_verified,
      profile_picture_url: user.profile_picture_url,
    }, 
    token 
  };
};

export const requestPasswordReset = async (email: string) => {
  const user = await findUserByEmail(email);
  if (!user) {
    // Don't reveal if email exists for security
    return { message: 'If an account with that email exists, a password reset link has been sent.' };
  }

  // Generate a reset token
  const resetToken = generateVerificationCode();
  const resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  await updateUser(user.id, {
    reset_password_token: resetToken,
    reset_password_expires: resetTokenExpires,
  });

  // Send password reset email
  await sendPasswordResetEmail(user.email, resetToken, user.first_name);

  return { message: 'If an account with that email exists, a password reset link has been sent.' };
};

export const resetPassword = async (token: string, newPassword: string) => {
  const user = await findUserByResetToken(token);

  if (!user) {
    throw new Error('Password reset token is invalid or has expired.');
  }

  const password_hash = await bcrypt.hash(newPassword, 10);

  await updateUser(user.id, {
    password_hash: password_hash,
    reset_password_token: undefined,
    reset_password_expires: undefined,
  });

  return { message: 'Password has been reset successfully.' };
};

export const verifyEmail = async (token: string) => {
  // Find the temporary user data by token
  let tempUserData: TempUserData | undefined;
  let userEmail: string | undefined;

  // Search through temp users to find matching token
  for (const [email, data] of global.tempUsers.entries()) {
    if (data.verificationToken === token) {
      tempUserData = data;
      userEmail = email;
      break;
    }
  }

  if (!tempUserData || !userEmail) {
    throw new Error('Invalid or expired verification token.');
  }

  // Check if token is expired
  if (new Date() > tempUserData.verificationExpires) {
    // Remove expired temp user
    global.tempUsers.delete(userEmail);
    throw new Error('Verification token has expired. Please request a new one.');
  }

  return { 
    message: 'Email verified successfully. You can now set your password.',
    email: userEmail
  };
};

export const resendVerificationEmail = async (email: string) => {
  const user = await findUserByEmail(email);
  
  if (!user) {
    throw new Error('User not found.');
  }

  if (user.is_email_verified) {
    throw new Error('Email is already verified.');
  }

  const verificationToken = generateVerificationCode();
  const verificationExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  await updateUser(user.id, {
    email_verification_token: verificationToken,
    email_verification_expires: verificationExpires,
  });

  await sendVerificationEmail(user.email, verificationToken, user.first_name);

  return { message: 'Verification email sent successfully.' };
};

// Clean up expired unverified users (run this periodically)
export const cleanupExpiredUnverifiedUsers = async () => {
  try {
    // Clean up expired temp users
    let expiredCount = 0;
    if (global.tempUsers) {
      for (const [email, data] of global.tempUsers.entries()) {
        if (new Date() > data.verificationExpires) {
          global.tempUsers.delete(email);
          expiredCount++;
        }
      }
    }
    
    // Also clean up expired users in database (legacy cleanup)
    const { pool } = await import('../../config/database');
    const result = await pool.query(
      'DELETE FROM users WHERE is_email_verified = false AND email_verification_expires < NOW()'
    );
    
    console.log(`Cleaned up ${expiredCount} expired temp users and ${result.rowCount || 0} expired database users`);
    return expiredCount + (result.rowCount || 0);
  } catch (error) {
    console.error('Error cleaning up expired users:', error);
    return 0;
  }
};
