import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';
type User = { id: string; email: string; role: Role } | null;

const API_URL = 'http://192.168.1.100:3000/api/auth'; // Replace with your computer's IP address

type AuthContextType = {
  user: User;
  isAuthenticated: boolean;
  login: (credentials: any) => Promise<void>;
  register: (userData: any) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);

  useEffect(() => {
    console.log('AuthProvider initialized, user:', user, 'isAuthenticated:', !!user);
  }, [user]);

  const value = useMemo<AuthContextType>(() => {
    const authValue = {
      user,
      isAuthenticated: !!user,
      login: async (credentials: any) => {
        try {
          const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(credentials),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Login failed');
          }

          console.log('Storing token and user:', { token: data.token, user: data.user });
          await SecureStore.setItemAsync('access_token', data.token);
          setUser(data.user);
          console.log('User logged in successfully:', data.user);
        } catch (error) {
          console.error('Error during login:', error);
          throw error;
        }
      },
      register: async (userData: any) => {
        try {
          const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Registration failed');
          }
          console.log('User registered successfully:', data.user);
        } catch (error) {
          console.error('Error during registration:', error);
          throw error;
        }
      },
      requestPasswordReset: async (email: string) => {
        try {
          const response = await fetch(`${API_URL}/forgot-password`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email }),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Password reset request failed');
          }
          console.log('Password reset request successful:', data.message);
        } catch (error) {
          console.error('Error during password reset request:', error);
          throw error;
        }
      },
      resetPassword: async (token: string, newPassword: string) => {
        try {
          const response = await fetch(`${API_URL}/reset-password`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ token, newPassword }),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Password reset failed');
          }
          console.log('Password reset successful:', data.message);
        } catch (error) {
          console.error('Error during password reset:', error);
          throw error;
        }
      },
      logout: async () => {
        try {
          console.log('Logging out user');
          await SecureStore.deleteItemAsync('access_token');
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



