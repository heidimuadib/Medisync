import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { findUserByEmail, createUser as createUserInDb } from '../models/user.model';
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
