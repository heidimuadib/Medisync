import { useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../../../../context/AuthContext';
import { AuthFormData } from './useAuthForm';

export const useAuthActions = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, initiateSignup, verifyEmail, completeSignup, requestPasswordReset } = useAuth();

  const handleLogin = async (data: AuthFormData): Promise<boolean> => {
    if (!data.password) {
      const errorMsg = 'Password is required';
      setError(errorMsg);
      return false;
    }

    setLoading(true);
    setError('');
    let debugInfo = undefined;
    let networkDebug;
    try {
      networkDebug = require('../../../../utils/networkConfig');
      debugInfo = networkDebug.getDebugInfo();
      console.log('LOGIN DEBUG:', debugInfo);
      const test = await networkDebug.testNetworkConnection();
      console.log('LOGIN API CONNECTION TEST:', test);
      // Auto-set manual backend IP if connection test fails and IP is obvious
      if (!test.success && test.url) {
        const urlParts = /http:\/\/(.+?):\d+/.exec(test.url);
        if (urlParts && urlParts[1]) {
          networkDebug.setManualBackendIP(urlParts[1]);
          console.log('AUTO-SET MANUAL BACKEND IP to:', urlParts[1]);
        }
      }
    } catch (e) {
      console.warn('LOGIN DEBUG failed:', e);
    }
    
    try {
      console.log('Attempting login with:', data.email);
      await login({ email: data.email, password: data.password });
      console.log('Login successful');
      return true;
    } catch (error: any) {
      // Deeply extract the best possible error message from Axios for the user and developers
      let extractedError = error?.message;
      if (error.response?.data?.message) {
        extractedError = error.response.data.message;
      } else if (error.response?.data) {
        extractedError = JSON.stringify(error.response.data);
      } else if (error.message) {
        extractedError = error.message;
      } else {
        extractedError = 'Login failed, unknown error.';
      }
      setError(extractedError);
      console.error('Login error:', extractedError, error);
      
      if (error.response?.data?.message) {
        setError(error.response.data.message);
      } else if (error.message?.includes('verify your email')) {
        const message = 'Please verify your email before logging in.';
        setError(message);
      } else {
        setError(error.message || 'Login failed. Please try again.');
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (data: AuthFormData, currentStep: string) => {
    setLoading(true);
    setError('');

    try {
      if (currentStep === 'email') {
        await initiateSignup(data.email);
        return { success: true, nextStep: 'verification' };
      } else if (currentStep === 'verification') {
        if (!data.verificationCode) {
          throw new Error('Verification code is required');
        }
        await verifyEmail(data.verificationCode);
        return { success: true, nextStep: 'password' };
      } else if (currentStep === 'password') {
        if (!data.password || !data.confirmPassword) {
          throw new Error('Please fill in all password fields');
        }
        if (data.password !== data.confirmPassword) {
          throw new Error('Passwords do not match');
        }
        if (data.password.length < 6) {
          throw new Error('Password must be at least 6 characters long');
        }
        if (!data.verificationCode) {
          throw new Error('Verification code is required');
        }
        
        await completeSignup(data.verificationCode, data.password);
        return { success: true, nextStep: 'complete' };
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      setError(error.message || 'Registration failed. Please try again.');
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (data: AuthFormData) => {
    setLoading(true);
    setError('');

    try {
      await requestPasswordReset(data.email);
      return { success: true };
    } catch (error: any) {
      console.error('Forgot password error:', error);
      setError(error.message || 'Failed to send reset link. Please try again.');
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const clearError = () => {
    setError('');
  };

  return {
    loading,
    error,
    handleLogin,
    handleRegister,
    handleForgotPassword,
    clearError,
  };
};










