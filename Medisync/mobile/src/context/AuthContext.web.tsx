import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import axios from 'axios';
import { getApiUrl } from '../utils/networkConfig';
import { useSocket } from './SocketContext.web';

type Role = 'PATIENT' | 'DOCTOR';
type User = { 
  id: string; 
  email: string; 
  role: Role; 
  first_name?: string; 
  last_name?: string;
  is_email_verified?: boolean;
  specialization?: string;
  profile_picture_url?: string;
} | null;

type AuthContextType = {
  user: User;
  isAuthenticated: boolean;
  login: (credentials: any) => Promise<void>;
  logout: () => Promise<void>;
  register: (userData: any) => Promise<any>;
  initiateSignup: (email: string) => Promise<any>;
  verifyEmail: (token: string) => Promise<any>;
  completeSignup: (token: string, password: string) => Promise<any>;
  requestPasswordReset: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
  setUserState: (u: NonNullable<User>) => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const { socket } = useSocket();

  // Listen for real-time profile updates
  useEffect(() => {
    if (!socket) return;

    const handleProfileUpdate = (data: { userId: string; profilePictureUrl: string }) => {
      console.log('AuthContext (web) - Profile update received:', data);
      
      // Update user state if it's the current user
      if (user && user.id === data.userId) {
        const updatedUser = { ...user, profile_picture_url: data.profilePictureUrl };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
        console.log('AuthContext (web) - Updated user profile picture:', data.profilePictureUrl);
      }
    };

    socket.on('user:profile_update', handleProfileUpdate);

    return () => {
      socket.off('user:profile_update', handleProfileUpdate);
    };
  }, [socket, user]);

  // Initialize user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error('Error parsing stored user:', error);
        localStorage.removeItem('user');
      }
    }
  }, []);

  const value = useMemo<AuthContextType>(() => ({
    user,
    isAuthenticated: !!user,
    login: async (credentials: any) => {
      const response = await axios.post(getApiUrl('/auth/login'), credentials);
      const { user: u, token } = response.data as { user: NonNullable<User>; token: string };
      localStorage.setItem('access_token', token);
      localStorage.setItem('user', JSON.stringify(u));
      setUser(u);
      console.log('User logged in successfully (web):', u);
    },
    logout: async () => {
      // Clear localStorage for web
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      setUser(null);
    },
    register: async (userData: any) => {
      const response = await axios.post(getApiUrl('/auth/register'), userData);
      return response.data;
    },
    initiateSignup: async (email: string) => {
      const response = await axios.post(getApiUrl('/auth/initiate-signup'), { email });
      return response.data;
    },
    verifyEmail: async (token: string) => {
      const response = await axios.post(getApiUrl('/auth/verify-email'), { token });
      return response.data;
    },
    completeSignup: async (token: string, password: string) => {
      const response = await axios.post(getApiUrl('/auth/complete-signup'), { token, password });
      return response.data;
    },
    requestPasswordReset: async (email: string) => {
      const response = await axios.post(getApiUrl('/auth/request-password-reset'), { email });
      return response.data;
    },
    resetPassword: async (token: string, newPassword: string) => {
      const response = await axios.post(getApiUrl('/auth/reset-password'), { token, newPassword });
      return response.data;
    },
    setUserState: (u: NonNullable<User>) => {
      localStorage.setItem('user', JSON.stringify(u));
      setUser(u);
    },
    refreshUser: async () => {
      try {
        const response = await axios.get(getApiUrl('/auth/me'));
        const userData = response.data as User; // The endpoint returns user data directly
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
        console.log('User refreshed successfully (web):', userData);
      } catch (error) {
        console.error('Error refreshing user:', error);
        // Don't clear user state on error - just log the error
        // This prevents logout when refresh fails
      }
    },
  }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
