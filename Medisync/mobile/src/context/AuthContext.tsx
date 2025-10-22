import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { secureStorage } from '../utils/secureStorage';
import axios from 'axios';
import { getApiUrl } from '../utils/networkConfig';
import { Platform } from 'react-native';
import { useSocket } from './SocketContext';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { preloadContacts } from '../screens/shared_chat_messages/hooks/useContacts';
import notificationService from '../services/notificationService';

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
  middle_name?: string;
  last_name?: string;
  phone_number?: string;
  date_of_birth?: string;
  gender?: string;
  address?: string;
  profile_picture_url?: string;
  auth_provider?: 'email' | 'google';
  profile_completed?: boolean;
} | null;

type AuthContextType = {
  user: User;
  isAuthenticated: boolean;
  isInitializing: boolean;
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
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const { socket, connectSocket } = useSocket();

  // Initialize user from stored token on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const token = await secureStorage.getItem('access_token');
        if (token) {
          // Set user optimistically first (show dashboard immediately)
          setUser({ 
            id: 'temp', 
            email: 'loading...', 
            role: 'PATIENT', // Default role, will be updated
            profile_completed: false // Will be updated with real data from server
          } as User);
          setIsInitializing(false);
          
          // Then verify token in background
          try {
            const response = await axios.get(getApiUrl('/auth/me'), {
              headers: { Authorization: `Bearer ${token}` }
            });
            const realUser = response.data as User;
            if (realUser) {
              setUser(realUser);
              console.log('User session restored from stored token');
              
              // Ensure push token is sent to backend
              try {
                await notificationService.ensureTokenSent();
                console.log('Push token ensured for restored session');
              } catch (error) {
                console.error('Error ensuring push token for restored session:', error);
              }
              
              // Preload contacts data for instant navigation
              const userRole = realUser.role;
              if (userRole === 'PATIENT') {
                preloadContacts({ includeDoctors: true, includeStaff: true });
              } else if (userRole === 'DOCTOR') {
                preloadContacts({ includePatients: true, includeDoctors: true, includeStaff: true });
              } else if (userRole === 'STAFF') {
                preloadContacts({ includePatients: true, includeDoctors: true });
              }
            }
          } catch (error) {
            // Token is invalid, clear it and show login
            console.log('Token verification failed, clearing session');
            await secureStorage.removeItem('access_token');
            setUser(null);
          }
        } else {
          setIsInitializing(false);
        }
      } catch (error) {
        console.log('No stored session found');
        setIsInitializing(false);
      }
    };

    initializeAuth();
  }, []);

  // Handle socket profile updates
  useEffect(() => {
    if (!socket) return;

    // Accepts any user field! (profile_completed, profile_picture_url, etc)
    const handleProfileUpdate = (data: { userId: string; [key: string]: any }) => {
      if (user?.id === data.userId) {
        // Update all fields sent (but never overwrite ID)
        setUser(prev => prev ? { ...prev, ...data, id: prev.id } : null);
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
    
    // Ensure push token is sent to backend after successful authentication
    try {
      await notificationService.ensureTokenSent();
      console.log('Push token ensured after authentication');
    } catch (error) {
      console.error('Error ensuring push token after authentication:', error);
    }
  };

  const value = useMemo<AuthContextType>(() => ({
    user,
    isAuthenticated: !!user,
    isInitializing,

    login: async (credentials: any) => {
      try {
        const response = await axios.post(getApiUrl('/auth/login'), credentials);
        const { user: loggedInUser, token } = response.data;
        
        // Fetch complete user data including profile_completed and patient data
        const userResponse = await axios.get(getApiUrl('/auth/me'), {
          headers: { Authorization: `Bearer ${token}` }
        });
        const completeUser = userResponse.data as User;
        
        if (completeUser) {
          await handleAuthSuccess(completeUser, token);
          
          // Preload contacts data for instant navigation
          const userRole = completeUser.role;
          if (userRole === 'PATIENT') {
            preloadContacts({ includeDoctors: true, includeStaff: true });
          } else if (userRole === 'DOCTOR') {
            preloadContacts({ includePatients: true, includeDoctors: true, includeStaff: true });
          } else if (userRole === 'STAFF') {
            preloadContacts({ includePatients: true, includeDoctors: true });
          }
        }
      } catch (error: any) {
        let errMsg = 'Login failed.';
        if (error.response?.data?.message) {
          errMsg = error.response.data.message;
        } else if (error.message) {
          errMsg = error.message;
        }
        console.error('Login error:', errMsg);
        throw new Error(errMsg);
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
      const token = await secureStorage.getItem('access_token');
      const response = await axios.get(getApiUrl('/auth/me'), {
        headers: { Authorization: `Bearer ${token}` }
      });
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

        // Fetch complete user data including profile_completed and patient data
        const userResponse = await axios.get(getApiUrl('/auth/me'), {
          headers: { Authorization: `Bearer ${token}` }
        });
        const completeUser = userResponse.data as User;
        
        if (completeUser) {
          await handleAuthSuccess(completeUser, token);
          
          // Preload contacts data for instant navigation
          const userRole = completeUser.role;
          if (userRole === 'PATIENT') {
            preloadContacts({ includeDoctors: true, includeStaff: true });
          } else if (userRole === 'DOCTOR') {
            preloadContacts({ includePatients: true, includeDoctors: true, includeStaff: true });
          } else if (userRole === 'STAFF') {
            preloadContacts({ includePatients: true, includeDoctors: true });
          }
        }
        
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
  }), [user, socket, connectSocket, isInitializing]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
