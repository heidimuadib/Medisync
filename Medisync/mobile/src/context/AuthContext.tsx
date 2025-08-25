import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios'; // Import axios
import { Platform } from 'react-native';
import Constants from 'expo-constants';

type Role = 'PATIENT' | 'DOCTOR';
type User = { id: string; email: string; role: Role; first_name?: string; last_name?: string } | null;

// Define your API base URL (Expo-aware, with emulator/simulator friendly fallbacks)
const expoHost = Constants?.expoConfig?.hostUri?.split(':')[0];
const API_BASE_URL = (expoHost
  ? `http://${expoHost}:3001/api`
  : Platform.select({
      android: 'http://10.0.2.2:3001/api',
      ios: 'http://localhost:3001/api',
      default: 'http://localhost:3001/api',
    })) as string;

// For debugging - log the API URL being used
console.log('API_BASE_URL:', API_BASE_URL);
console.log('Platform:', Platform.OS);
console.log('Expo Host:', expoHost);

type AuthContextType = {
  user: User;
  isAuthenticated: boolean;
  login: (credentials: any) => Promise<void>;
  register: (userData: any) => Promise<any>;
  initiateSignup: (email: string) => Promise<any>;
  verifyEmail: (token: string) => Promise<any>;
  completeSignup: (token: string, password: string) => Promise<any>;
  requestPasswordReset: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);

  useEffect(() => {
    console.log('AuthProvider initialized, user:', user, 'isAuthenticated:', !!user);
    if (user) {
      console.log('User details:', {
        id: user.id,
        email: user.email,
        role: user.role,
        first_name: user.first_name,
        last_name: user.last_name
      });
    }
  }, [user]);

  const value = useMemo<AuthContextType>(() => {
    const authValue = {
      user,
      isAuthenticated: !!user,
      login: async (credentials: any) => {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/login`, credentials);
          const { user: loggedInUser, token } = response.data as { user: any; token: string };
          
          // Store token in both SecureStore (mobile) and web storage (web)
          await SecureStore.setItemAsync('access_token', token);
          
          // Also store in web storage for web compatibility
          if (Platform.OS === 'web') {
            sessionStorage.setItem('access_token', token);
            localStorage.setItem('access_token', token);
          }
          
          setUser(loggedInUser);
          console.log('User logged in successfully:', loggedInUser);
        } catch (error: any) {
          console.error('Error during login:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Login failed. Please check your credentials.');
        }
      },
      register: async (userData: any) => {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/register`, userData);
          console.log('User registered successfully:', (response.data as any).user);
          return (response.data as any).user;
        } catch (error: any) {
          console.error('Error during registration:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Registration failed.');
        }
      },
      initiateSignup: async (email: string) => {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/initiate-signup`, { email });
          console.log('Signup initiated successfully:', response.data);
          return response.data;
        } catch (error: any) {
          console.error('Error during signup initiation:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Failed to initiate signup.');
        }
      },
      verifyEmail: async (token: string) => {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/verify-email`, { token });
          console.log('Email verified successfully:', response.data);
          return response.data;
        } catch (error: any) {
          console.error('Error during email verification:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Email verification failed.');
        }
      },
      completeSignup: async (token: string, password: string) => {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/complete-signup`, { token, password });
          console.log('Signup completed successfully:', response.data);
          return response.data;
        } catch (error: any) {
          console.error('Error during signup completion:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Failed to complete signup.');
        }
      },
      requestPasswordReset: async (email: string) => {
        try {
          await axios.post(`${API_BASE_URL}/auth/forgot-password`, { email });
          console.log('Password reset request successful: Check your email for reset link');
        } catch (error: any) {
          console.error('Error during password reset request:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Password reset request failed.');
        }
      },
      resetPassword: async (token: string, newPassword: string) => {
        try {
          await axios.post(`${API_BASE_URL}/auth/reset-password`, { token, newPassword });
          console.log('Password reset successful: You can now login with your new password');
        } catch (error: any) {
          console.error('Error during password reset:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Password reset failed.');
        }
      },
      logout: async () => {
        try {
          console.log('Logging out user');
          await SecureStore.deleteItemAsync('access_token');
          
          // Also clear web storage
          if (Platform.OS === 'web') {
            sessionStorage.removeItem('access_token');
            localStorage.removeItem('access_token');
          }
          
          setUser(null);
          console.log('User logged out successfully');
        } catch (error) {
          console.error('Error during logout:', error);
          // Still clear the user state even if SecureStore fails
          setUser(null);
        }
      }
    };
    
    console.log('AuthContext value updated:', authValue);
    return authValue;
  }, [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}



