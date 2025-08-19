import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';
type User = { id: string; email: string; role: Role; first_name?: string; last_name?: string } | null;

// Temporarily use mock auth for testing - same as web version
// const API_URL = 'http://10.132.18.86:3001/api/auth'; // Updated to match your current network and backend port

type AuthContextType = {
  user: User;
  isAuthenticated: boolean;
  login: (credentials: any) => Promise<void>;
  register: (userData: any) => Promise<any>;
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
          // Temporarily use mock login for testing - same as web version
          console.log('Using mock login for:', credentials.email);
          
          // Mock user data based on email
          let mockUser;
          if (credentials.email === 'patient1@medisync.com') {
            mockUser = {
              id: '1',
              email: credentials.email,
              role: 'PATIENT' as const,
              first_name: 'Alice',
              last_name: 'Brown'
            };
          } else if (credentials.email === 'dr.smith@medisync.com') {
            mockUser = {
              id: '2',
              email: credentials.email,
              role: 'DOCTOR' as const,
              first_name: 'John',
              last_name: 'Smith'
            };
          } else {
            throw new Error('Invalid credentials');
          }

          const mockToken = 'mock_token_' + Date.now();
          
          console.log('Storing token and user:', { token: mockToken, user: mockUser });
          await SecureStore.setItemAsync('access_token', mockToken);
          setUser(mockUser);
          console.log('User logged in successfully:', mockUser);
        } catch (error) {
          console.error('Error during login:', error);
          throw error;
        }
      },
      register: async (userData: any) => {
        try {
          // Mock registration for testing
          console.log('Mock registration for:', userData.email);
          const mockUser = {
            id: String(Date.now()),
            email: userData.email,
            role: 'PATIENT' as const,
            first_name: userData.first_name || 'New',
            last_name: userData.last_name || 'User'
          };
          console.log('User registered successfully:', mockUser);
          return mockUser;
        } catch (error) {
          console.error('Error during registration:', error);
          throw error;
        }
      },
      requestPasswordReset: async (email: string) => {
        try {
          // Mock password reset for testing
          console.log('Mock password reset request for:', email);
          console.log('Password reset request successful: Check your email for reset link');
        } catch (error) {
          console.error('Error during password reset request:', error);
          throw error;
        }
      },
      resetPassword: async (token: string, newPassword: string) => {
        try {
          // Mock password reset for testing
          console.log('Mock password reset with token:', token);
          console.log('Password reset successful: You can now login with your new password');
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



