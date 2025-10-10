import React from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface GoogleAuthButtonProps {
  onSuccess: (isNewUser: boolean) => void;
  onError: (error: string) => void;
  mode?: 'signin' | 'signup';
}

export default function GoogleAuthButton({ onSuccess, onError, mode = 'signin' }: GoogleAuthButtonProps) {
  const { login } = useAuth();

  const handleGoogleAuth = async () => {
    try {
      console.log('🚀 Starting Google OAuth 2.0 Sign-In');
      console.log('📱 User Agent:', navigator.userAgent);
      
      // Detect if we're on mobile web
      const isMobileWeb = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      console.log('📱 Is Mobile Web:', isMobileWeb);
      
      // Use Google Identity Services for REAL authentication
      return new Promise<void>((resolve, reject) => {
        const handleGoogleSignIn = () => {
          try {
            // Initialize Google Identity Services with mobile compatibility
            window.google.accounts.id.initialize({
              client_id: '926860185031-3s49s8ifpoqc67fb6k61m5a7h9q3nqf0.apps.googleusercontent.com', // Real Client ID
              callback: async (response: any) => {
                try {
                  console.log('🔑 Google callback received');
                  
                  // Send credential to backend
                  const backendResponse = await api.post('/auth/google', {
                    idToken: response.credential
                  });
                  
                  const { user, token, isNewUser } = backendResponse.data;
                  
                  // Store token and update auth context
                  localStorage.setItem('access_token', token);
                  login(user, token);
                  
                  console.log('🎉 Google Sign-In successful - user authenticated:', user);
                  onSuccess(isNewUser);
                  resolve();
                } catch (error: any) {
                  console.error('❌ Backend authentication error:', error);
                  onError('Authentication failed');
                  reject(error);
                }
              },
              auto_select: false,
              cancel_on_tap_outside: true,
              // Mobile web compatibility settings
              use_fedcm_for_prompt: !isMobileWeb, // Disable FedCM on mobile web
              itp_support: !isMobileWeb, // Disable ITP support on mobile web
              // Add COOP policy handling
              context: 'signin',
              ux_mode: 'popup'
            });
            
            if (isMobileWeb) {
              // For mobile web, use renderButton instead of prompt to avoid COOP issues
              console.log('📱 Using mobile web Google Sign-In approach');
              
              // Create a visible button for mobile web
              const buttonDiv = document.createElement('div');
              buttonDiv.id = 'google-signin-button-mobile';
              buttonDiv.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                z-index: 9999;
                background: white;
                padding: 20px;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.3);
              `;
              document.body.appendChild(buttonDiv);
              
              // Render the Google Sign-In button
              window.google.accounts.id.renderButton(buttonDiv, {
                theme: 'outline',
                size: 'large',
                text: 'signin_with',
                shape: 'rectangular',
                logo_alignment: 'left',
                width: '300px'
              });
              
              // Auto-click after a short delay to ensure button is rendered
              setTimeout(() => {
                const button = buttonDiv.querySelector('div[role="button"]') as HTMLElement;
                if (button) {
                  button.click();
                }
                
                // Clean up the button after use
                setTimeout(() => {
                  if (document.body.contains(buttonDiv)) {
                    document.body.removeChild(buttonDiv);
                  }
                }, 2000);
              }, 500);
              
            } else {
              // For desktop web, use the original approach
              console.log('🖥️ Using desktop web Google Sign-In approach');
              
              // Trigger the sign-in popup
              window.google.accounts.id.prompt((notification: any) => {
                if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
                  console.log('Google sign-in was skipped or not displayed');
                  onError('Google sign-in was cancelled');
                  reject(new Error('Google sign-in was cancelled'));
                }
              });
            }
            
          } catch (error: any) {
            console.error('❌ Google sign-in initialization error:', error);
            onError('Google sign-in initialization failed');
            reject(error);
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
            onError('Google API failed to initialize');
            reject(new Error('Google API failed to initialize'));
          }
        };
        
        script.onerror = () => {
          console.error('❌ Failed to load Google API script');
          onError('Failed to load Google API script');
          reject(new Error('Failed to load Google API script'));
        };
        
        document.head.appendChild(script);
      });
      
    } catch (error: any) {
      console.error('❌ Google OAuth 2.0 error:', error);
      onError(error.message || 'Google ' + mode + ' failed');
    }
  };

  const buttonText = mode === 'signin' ? 'Continue with Google' : 'Sign up with Google';

  return (
    <button
      onClick={handleGoogleAuth}
      className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
    >
      <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      {buttonText}
    </button>
  );
}

// Extend Window interface for Google Identity Services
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
