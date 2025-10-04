import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { secureStorage } from '../utils/secureStorage';
import axios from 'axios'; // Import axios
import { getApiUrl } from '../utils/networkConfig';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { useSocket } from './SocketContext';

type Role = 'PATIENT' | 'DOCTOR';
type User = { id: string; email: string; role: Role; first_name?: string; last_name?: string; profile_picture_url?: string } | null;

// For debugging - log the API URL being used
console.log('Platform:', Platform.OS);
console.log('Resolved API (login):', getApiUrl('/auth/login'));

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
  setUserState: (u: NonNullable<User>) => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const { socket, connectSocket } = useSocket();

  // Listen for real-time profile updates
  useEffect(() => {
    if (!socket) return;

    const handleProfileUpdate = (data: { userId: string; profilePictureUrl: string }) => {
      console.log('AuthContext - Profile update received:', data);
      
      // Update user state if it's the current user
      if (user && user.id === data.userId) {
        setUser(prevUser => prevUser ? { ...prevUser, profile_picture_url: data.profilePictureUrl } : null);
        console.log('AuthContext - Updated user profile picture:', data.profilePictureUrl);
      }
    };

    socket.on('user:profile_update', handleProfileUpdate);

    return () => {
      socket.off('user:profile_update', handleProfileUpdate);
    };
  }, [socket, user]);

  useEffect(() => {
    console.log('AuthProvider initialized, user:', user, 'isAuthenticated:', !!user);
    if (user) {
      console.log('User details:', {
        id: user.id,
        email: user.email,
        role: user.role,
        first_name: user.first_name,
        last_name: user.last_name,
        profile_picture_url: user.profile_picture_url
      });
    }
  }, [user]);

  const value = useMemo<AuthContextType>(() => {
    const authValue = {
      user,
      isAuthenticated: !!user,
      login: async (credentials: any) => {
        try {
          const apiUrl = getApiUrl('/auth/login');
          console.log('AuthContext - Attempting login to:', apiUrl);
          console.log('AuthContext - Credentials:', { email: credentials.email, password: '[HIDDEN]' });
          
          // Test basic connectivity first
          try {
            const healthUrl = getApiUrl('/health');
            console.log('AuthContext - Testing connectivity to:', healthUrl);
            const healthResponse = await fetch(healthUrl);
            console.log('AuthContext - Health check response:', healthResponse.status, healthResponse.ok);
          } catch (healthError) {
            console.warn('AuthContext - Health check failed:', healthError);
          }
          
          const response = await axios.post(apiUrl, credentials);
          console.log('AuthContext - Login response status:', response.status);
          console.log('AuthContext - Login response data:', response.data);
          
          const { user: loggedInUser, token } = response.data as { user: any; token: string };
          
          // Store token in both SecureStore (mobile) and web storage (web)
          await secureStorage.setItem('access_token', token);
          
          // Also store in web storage for web compatibility
          if (Platform.OS === 'web') {
            sessionStorage.setItem('access_token', token);
            localStorage.setItem('access_token', token);
          }
          
          setUser(loggedInUser);
          console.log('User logged in successfully:', loggedInUser);

          // Ensure socket connection after login
          try {
            if (!socket || !socket.connected) {
              await connectSocket();
            }
          } catch (e) {
            console.warn('Failed to connect socket after login:', e);
          }
        } catch (error: any) {
          console.error('AuthContext - Login error details:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status,
            statusText: error.response?.statusText,
            config: {
              url: error.config?.url,
              method: error.config?.method,
              headers: error.config?.headers
            }
          });
          throw new Error(error.response?.data?.message || 'Login failed. Please check your credentials.');
        }
      },
      register: async (userData: any) => {
        try {
          const response = await axios.post(getApiUrl('/auth/register'), userData);
          console.log('User registered successfully:', (response.data as any).user);
          return (response.data as any).user;
        } catch (error: any) {
          console.error('Error during registration:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Registration failed.');
        }
      },
      initiateSignup: async (email: string) => {
        try {
          const response = await axios.post(getApiUrl('/auth/initiate-signup'), { email });
          console.log('Signup initiated successfully:', response.data);
          return response.data;
        } catch (error: any) {
          console.error('Error during signup initiation:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Failed to initiate signup.');
        }
      },
      verifyEmail: async (token: string) => {
        try {
          const response = await axios.post(getApiUrl('/auth/verify-email'), { token });
          console.log('Email verified successfully:', response.data);
          return response.data;
        } catch (error: any) {
          console.error('Error during email verification:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Email verification failed.');
        }
      },
      completeSignup: async (token: string, password: string) => {
        try {
          const response = await axios.post(getApiUrl('/auth/complete-signup'), { token, password });
          console.log('Signup completed successfully:', response.data);
          return response.data;
        } catch (error: any) {
          console.error('Error during signup completion:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Failed to complete signup.');
        }
      },
      requestPasswordReset: async (email: string) => {
        try {
          await axios.post(getApiUrl('/auth/forgot-password'), { email });
          console.log('Password reset request successful: Check your email for reset link');
        } catch (error: any) {
          console.error('Error during password reset request:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Password reset request failed.');
        }
      },
      resetPassword: async (token: string, newPassword: string) => {
        try {
          await axios.post(getApiUrl('/auth/reset-password'), { token, newPassword });
          console.log('Password reset successful: You can now login with your new password');
        } catch (error: any) {
          console.error('Error during password reset:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Password reset failed.');
        }
      },
      logout: async () => {
        try {
          console.log('Logging out user');
          await secureStorage.removeItem('access_token');
          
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
      },
      setUserState: (u: NonNullable<User>) => {
        setUser(u);
      },
      refreshUser: async () => {
        try {
          const response = await axios.get(getApiUrl('/auth/me'));
          setUser(response.data as User);
          console.log('User refreshed successfully:', response.data);
        } catch (error: any) {
          console.error('Error refreshing user:', error.response?.data || error.message);
          throw new Error(error.response?.data?.message || 'Failed to refresh user data.');
        }
      }
    };
    
    console.log('AuthContext value updated:', authValue);
    return authValue;
  }, [user, socket]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}



