import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import axios from 'axios';
import { getApiUrl } from '../utils/networkConfig';
import { useSocket } from './SocketContext.web';

type Role = 'PATIENT' | 'DOCTOR' | 'STAFF';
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
  is_email_verified?: boolean;
  specialization?: string;
  profile_picture_url?: string;
  auth_provider?: 'email' | 'google';
  profile_completed?: boolean;
} | null;

type AuthContextType = {
  user: User;
  isAuthenticated: boolean;
  isInitializing: boolean;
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
  googleSignIn: () => Promise<{ isNewUser: boolean; googleUser?: any }>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const { socket, connectSocket } = useSocket();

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
    const initializeAuth = async () => {
      const token = localStorage.getItem('access_token');
      const storedUser = localStorage.getItem('user');
      
      if (token && storedUser) {
        try {
          // Set user optimistically first (show dashboard immediately)
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
          
          // Connect to socket with the restored user's ID
          if (parsedUser?.id) {
            connectSocket(parsedUser.id);
          }
          
          setIsInitializing(false);
          
          // Then verify token in background
          try {
            const response = await axios.get(getApiUrl('/auth/me'), {
              headers: { Authorization: `Bearer ${token}` }
            });
            const realUser = response.data as User;
            localStorage.setItem('user', JSON.stringify(realUser));
            setUser(realUser);
            
            // Re-connect if user changed
            if (realUser?.id && realUser.id !== parsedUser.id) {
              connectSocket(realUser.id);
            }
            
            console.log('User session restored from stored token (web)');
          } catch (error) {
            // Token is invalid, clear it and show login
            console.log('Token verification failed, clearing session (web)');
            localStorage.removeItem('access_token');
            localStorage.removeItem('user');
            setUser(null);
          }
        } catch (error) {
          console.error('Error parsing stored user:', error);
          localStorage.removeItem('user');
          localStorage.removeItem('access_token');
          setIsInitializing(false);
        }
      } else {
        setIsInitializing(false);
      }
    };

    initializeAuth();
  }, [connectSocket]);

  const value = useMemo<AuthContextType>(() => ({
    user,
    isAuthenticated: !!user,
    isInitializing,
    login: async (credentials: any) => {
      const response = await axios.post(getApiUrl('/auth/login'), credentials);
      const { user: u, token } = response.data as { user: NonNullable<User>; token: string };
      localStorage.setItem('access_token', token);
      localStorage.setItem('user', JSON.stringify(u));
      setUser(u);
      
      // Connect socket on successful login
      if (u?.id) {
        connectSocket(u.id);
      }
      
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
        const token = localStorage.getItem('access_token');
        if (!token) {
          console.warn('No access_token found, skipping refresh');
          return;
        }
        const response = await axios.get(getApiUrl('/auth/me'), {
          headers: { Authorization: `Bearer ${token}` }
        });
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
    googleSignIn: async () => {
      try {
        console.log('🚀 Starting Google OAuth 2.0 Sign-In with FedCM');
        console.log('🌐 Current origin:', window.location.origin);
        console.log('🌐 Current URL:', window.location.href);
        
        // Use the same real Google client ID as mobile
        const clientId = '926860185031-3s49s8ifpoqc67fb6k61m5a7h9q3nqf0.apps.googleusercontent.com'; // Real Client ID
        
        // Use Google Identity Services for web - REAL authentication
        return new Promise((resolve, reject) => {
          const handleGoogleSignIn = () => {
            try {
              // Initialize Google Identity Services with proper FedCM configuration
              window.google.accounts.id.initialize({
                client_id: clientId,
                callback: async (response: any) => {
                  try {
                    // JWT Decoding - Handle UTF-8 safely
                    const base64Url = response.credential.split('.')[1];
                    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
                    const jwtPayload = JSON.parse(window.atob(base64));
                    
                    const googleData = {
                      firstName: jwtPayload.given_name || '',
                      lastName: jwtPayload.family_name || '',
                      email: jwtPayload.email || ''
                    };
                    
                    console.log('🔍 [AuthContext Web] Decoded JWT Payload:', jwtPayload);
                    localStorage.setItem('pendingGoogleData', JSON.stringify(googleData));

                    // Send credential to backend
                    const backendResponse = await axios.post(getApiUrl('/auth/google'), {
                      idToken: response.credential
                    });
                    
                    const { user: loggedInUser, token, isNewUser } = backendResponse.data;
                    
                    // Store token and update auth context
                    localStorage.setItem('access_token', token);
                    localStorage.setItem('user', JSON.stringify(loggedInUser));
                    setUser(loggedInUser);
                    
                    console.log('🎉 Google Sign-In successful - user authenticated:', loggedInUser);
                    resolve({ isNewUser, googleUser: { data: { user: { givenName: googleData.firstName, familyName: googleData.lastName, email: googleData.email } } } });
                  } catch (error: any) {
                    console.error('❌ Backend authentication error:', error);
                    reject(new Error('Authentication failed'));
                  }
                },
                auto_select: false,
                cancel_on_tap_outside: true
              });
              
              // Use renderButton instead of prompt for better compatibility
              const buttonDiv = document.createElement('div');
              buttonDiv.id = 'google-signin-button';
              buttonDiv.style.display = 'none';
              document.body.appendChild(buttonDiv);
              
              // Render the Google Sign-In button
              window.google.accounts.id.renderButton(buttonDiv, {
                theme: 'outline',
                size: 'large',
                text: 'signin_with',
                shape: 'rectangular',
                logo_alignment: 'left'
              });
              
              // Simulate button click to trigger sign-in
              const button = buttonDiv.querySelector('div[role="button"]') as HTMLElement;
              if (button) {
                button.click();
                // Clean up the button after use
                setTimeout(() => {
                  document.body.removeChild(buttonDiv);
                }, 1000);
              } else {
                reject(new Error('Google Sign-In button not rendered'));
              }
              
            } catch (error: any) {
              console.error('❌ Google sign-in initialization error:', error);
              reject(new Error('Google sign-in initialization failed'));
            }
          };
          
          // Check if Google API is already loaded
          if (window.google && window.google.accounts) {
            handleGoogleSignIn();
            return;
          }
          
          // Load Google API script
          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client';
          script.async = true;
          script.defer = true;
          
          script.onload = () => {
            console.log('✅ Google API script loaded successfully');
            if (window.google && window.google.accounts) {
              handleGoogleSignIn();
            } else {
              reject(new Error('Google API failed to initialize'));
            }
          };
          
          script.onerror = () => {
            console.error('❌ Failed to load Google API script');
            reject(new Error('Failed to load Google API script'));
          };
          
          document.head.appendChild(script);
        });
        
      } catch (error: any) {
        console.error('❌ Google OAuth 2.0 error:', error);
        throw new Error(error.message || 'Google Sign-In failed');
      }
    },
  }), [user, isInitializing]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

// Extend Window interface for Google API
declare global {
  interface Window {
    google: {
      accounts: {
        id: {
          initialize: (config: any) => void;
          prompt: (callback: (notification: any) => void) => void;
          renderButton: (element: HTMLElement, config: any) => void;
        };
      };
    };
  }
}
