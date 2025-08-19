import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { findUserByEmail, createUser as createUserInDb, updateUser, findUserByResetToken } from '../models/user.model';
import crypto from 'crypto';
import { User, UserRole } from '../interfaces/user.interface';
import { config } from '../../config';

export const register = async (userData: any) => {
  const existingUser = await findUserByEmail(userData.email);
  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  const password_hash = await bcrypt.hash(userData.password, 10);

  const newUser: Omit<User, 'id' | 'created_at' | 'updated_at'> = {
    ...userData,
    password_hash,
    role: 'PATIENT', // Default role for self-registration
  };

  return createUserInDb(newUser);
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

  const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: '1d' });

  return { user, token };
};

export const requestPasswordReset = async (email: string) => {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new Error('User with that email does not exist.');
  }

  // Generate a reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenExpires = new Date(Date.now() + 3600000); // 1 hour from now

  await updateUser(user.id, {
    reset_password_token: resetToken,
    reset_password_expires: resetTokenExpires,
  });

  // In a real application, you would send an email here
  console.log(`Password reset token for ${user.email}: ${resetToken}`);
  console.log(`Reset link: /reset-password?token=${resetToken}`);

  return { message: 'Password reset link sent to your email.' };
};

export const resetPassword = async (token: string, newPassword: string) => {
  const user = await findUserByResetToken(token);

  if (!user) {
    throw new Error('Password reset token is invalid or has expired.');
  }

  const password_hash = await bcrypt.hash(newPassword, 10);

  await updateUser(user.id, {
    password_hash: password_hash,
    reset_password_token: null,
    reset_password_expires: null,
  });

  return { message: 'Password has been reset successfully.' };
};
