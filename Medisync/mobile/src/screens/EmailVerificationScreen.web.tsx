import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';

type RootStackParamList = {
  EmailVerification: { email: string };
  Login: undefined;
  ResendVerification: { email: string };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RoutePropType = RouteProp<RootStackParamList, 'EmailVerification'>;

export default function EmailVerificationScreen() {
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RoutePropType>();
  const { email } = route.params;

  const handleVerification = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      console.log('Please enter the 6-digit verification code');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://localhost:3001/api/auth/verify-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: verificationCode }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Verification failed');
      }

      const result = await response.json();
      setVerified(true);
      console.log(result.message);
      
      // Navigate to login after successful verification
      setTimeout(() => {
        navigation.navigate('Login');
      }, 2000);
      
    } catch (error: any) {
      console.log(error.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = () => {
    navigation.navigate('ResendVerification', { email });
  };

  if (verified) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8 text-center">
          <div className="text-green-500 text-6xl mb-4">✓</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Email Verified!</h1>
          <p className="text-gray-600 mb-6">
            Your email has been successfully verified. You can now log in to your account.
          </p>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-500">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <div className="text-center mb-8">
          <div className="text-blue-500 text-6xl mb-4">📧</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Verify Your Email</h1>
          <p className="text-gray-600 mb-4">
            We've sent a verification code to:
          </p>
          <p className="text-blue-600 font-semibold text-lg">{email}</p>
        </div>
        
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Verification Code:
          </label>
          <input
            type="text"
            value={verificationCode}
            onChange={(e) => setVerificationCode((e.target as any).value)}
            placeholder="Enter 6-digit code"
            maxLength={6}
            className="w-full px-4 py-3 border-2 border-blue-300 rounded-lg text-center text-2xl font-bold tracking-widest focus:border-blue-500 focus:outline-none"
            autoFocus
          />
        </div>
        
        <button
          onClick={handleVerification}
          disabled={loading}
          className="w-full bg-blue-500 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed mb-4"
        >
          {loading ? 'Verifying...' : 'Verify Email'}
        </button>
        
        <button
          onClick={handleResendCode}
          className="w-full text-blue-500 py-2 px-4 rounded-lg font-medium hover:bg-blue-50"
        >
          Didn't receive the code? Resend
        </button>
      </div>
    </div>
  );
}
