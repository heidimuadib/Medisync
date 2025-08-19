import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../../config';

// Mock users for testing without database
const mockUsers = [
  {
    id: '1',
    email: 'patient1@medisync.com',
    password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password123
    role: 'PATIENT',
    first_name: 'Alice',
    last_name: 'Brown'
  },
  {
    id: '2',
    email: 'dr.smith@medisync.com',
    password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password123
    role: 'DOCTOR',
    first_name: 'John',
    last_name: 'Smith'
  },
  {
    id: '3',
    email: 'admin@medisync.com',
    password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password123
    role: 'ADMIN',
    first_name: 'Admin',
    last_name: 'User'
  }
];

export const register = async (userData: any) => {
  const existingUser = mockUsers.find(user => user.email === userData.email);
  if (existingUser) {
    throw new Error('User already exists');
  }

  const hashedPassword = await bcrypt.hash(userData.password, 10);
  
  const newUser = {
    id: String(mockUsers.length + 1),
    email: userData.email,
    password_hash: hashedPassword,
    role: userData.role || 'PATIENT',
    first_name: userData.first_name,
    last_name: userData.last_name
  };

  mockUsers.push(newUser);
  return newUser;
};

export const login = async (credentials: any) => {
  const user = mockUsers.find(user => user.email === credentials.email);
  if (!user) {
    throw new Error('Invalid credentials');
  }

  const isPasswordCorrect = await bcrypt.compare(credentials.password, user.password_hash);
  if (!isPasswordCorrect) {
    throw new Error('Invalid credentials');
  }

  const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: '1d' });

  // Return user without password hash
  const { password_hash, ...userWithoutPassword } = user;
  return { user: userWithoutPassword, token };
};

export const requestPasswordReset = async (email: string) => {
  return { message: 'Password reset link sent to your email.' };
};

export const resetPassword = async (token: string, newPassword: string) => {
  return { message: 'Password has been reset successfully.' };
};
