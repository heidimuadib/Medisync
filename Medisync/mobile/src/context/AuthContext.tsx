import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { secureStorage } from '../utils/secureStorage';
import axios from 'axios';
import { getApiUrl } from '../utils/networkConfig';
import { Platform } from 'react-native';
import { useSocket } from './SocketContext';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// Configure Google Sign-In
GoogleSignin.configure({
  webClientId: '926860185031-3s49s8ifpoqc67fb6k61m5a7h9q3nqf0.apps.googleusercontent.com',
  offlineAccess: true,
});

type Role = 'PATIENT' | 'DOCTOR';
type User = {
  id: string;
  email: string;
  role: Role;
  first_name?: string;
  last_name?: string;
  profile_picture_url?: string;
  auth_provider?: 'email' | 'google';
  profile_completed?: boolean;
} | null;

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
  googleSignIn: () => Promise<{ isNewUser: boolean }>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const { socket, connectSocket } = useSocket();

  // Initialize user from stored token on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const token = await secureStorage.getItem('access_token');
        if (token) {
          // Verify token is still valid by fetching user data
          const response = await axios.get(getApiUrl('/auth/me'), {
            headers: { Authorization: `Bearer ${token}` }
          });
          setUser(response.data as User);
          console.log('User session restored from stored token');
        }
      } catch (error) {
        console.log('No valid stored session found');
        // Clear invalid token
        await secureStorage.removeItem('access_token');
      }
    };

    initializeAuth();
  }, []);

  // Handle socket profile updates
  useEffect(() => {
    if (!socket) return;

    const handleProfileUpdate = (data: { userId: string; profilePictureUrl: string }) => {
      if (user?.id === data.userId) {
        setUser(prev => prev ? { ...prev, profile_picture_url: data.profilePictureUrl } : null);
      }
    };

    socket.on('user:profile_update', handleProfileUpdate);
    return () => {
      socket.off('user:profile_update', handleProfileUpdate);
    };
  }, [socket, user]);

  // Helper function to store tokens
  const storeToken = async (token: string) => {
    await secureStorage.setItem('access_token', token);
    if (Platform.OS === 'web') {
      localStorage.setItem('access_token', token);
    }
  };

  // Helper function to remove tokens
  const removeToken = async () => {
    await secureStorage.removeItem('access_token');
    if (Platform.OS === 'web') {
      localStorage.removeItem('access_token');
    }
  };

  // Helper function to handle authentication success
  const handleAuthSuccess = async (loggedInUser: User, token: string) => {
    await storeToken(token);
    setUser(loggedInUser);
    if (!socket?.connected) await connectSocket();
  };

  const value = useMemo<AuthContextType>(() => ({
    user,
    isAuthenticated: !!user,

    login: async (credentials: any) => {
      try {
        const response = await axios.post(getApiUrl('/auth/login'), credentials);
        const { user: loggedInUser, token } = response.data;
        await handleAuthSuccess(loggedInUser, token);
      } catch (error: any) {
        console.error('Login error:', error.response?.data || error.message);
        throw new Error(error.response?.data?.message || 'Login failed.');
      }
    },

    register: async (userData: any) => {
      const response = await axios.post(getApiUrl('/auth/register'), userData);
      return response.data.user;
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
      await axios.post(getApiUrl('/auth/forgot-password'), { email });
    },

    resetPassword: async (token: string, newPassword: string) => {
      await axios.post(getApiUrl('/auth/reset-password'), { token, newPassword });
    },

    logout: async () => {
      await removeToken();
      setUser(null);
    },

    setUserState: (u: NonNullable<User>) => setUser(u),

    refreshUser: async () => {
      const response = await axios.get(getApiUrl('/auth/me'));
      setUser(response.data as User);
    },

    googleSignIn: async () => {
      try {
        await GoogleSignin.hasPlayServices();
        const userInfo = await GoogleSignin.signIn();
        
        const idToken = (userInfo as any).data?.idToken;
        if (!idToken) {
          throw new Error('No ID token received from Google Sign-In');
        }

        const response = await axios.post(getApiUrl('/auth/google'), { idToken });
        const { user: loggedInUser, token, isNewUser } = response.data;

        await handleAuthSuccess(loggedInUser, token);
        return { isNewUser };
      } catch (error: any) {
        console.error('❌ Google Sign-In error:', error);
        
        const errorMessages: Record<string, string> = {
          'SIGN_IN_CANCELLED': 'Sign-in was cancelled',
          'IN_PROGRESS': 'Sign-in is already in progress',
          'PLAY_SERVICES_NOT_AVAILABLE': 'Google Play Services not available'
        };

        if (error.code && errorMessages[error.code]) {
          throw new Error(errorMessages[error.code]);
        }
        
        if (error.response?.status === 400) {
          const errorMessage = error.response.data?.message || 'Invalid request';
          // Check if it's an account already exists error
          if (errorMessage.includes('already exists') || errorMessage.includes('already registered')) {
            throw new Error('Account already exists');
          }
          throw new Error(`Backend error: ${errorMessage}`);
        }
        
        throw new Error(error.message || 'Google Sign-In failed');
      }
    },
  }), [user, socket, connectSocket]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
