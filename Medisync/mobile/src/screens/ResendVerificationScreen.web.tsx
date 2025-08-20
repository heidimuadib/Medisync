import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';

type RootStackParamList = {
  ResendVerification: { email: string };
  Login: undefined;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RoutePropType = RouteProp<RootStackParamList, 'ResendVerification'>;

export default function ResendVerificationScreen() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RoutePropType>();
  const { email } = route.params;

  const handleResendCode = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:3001/api/auth/resend-verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to resend code');
      }

      const result = await response.json();
      setSent(true);
      console.log(result.message);
      
      // Navigate back to login after a delay
      setTimeout(() => {
        navigation.navigate('Login');
      }, 2000);
      
    } catch (error: any) {
      console.log(error.message || 'Failed to resend verification code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <button
          onClick={() => navigation.goBack()}
          className="text-blue-500 hover:text-blue-700 mb-6 flex items-center"
        >
          ← Back
        </button>

        <div className="text-center mb-8">
          <div className="text-blue-500 text-6xl mb-4">📧</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Resend Verification Code</h1>
          <p className="text-gray-600 mb-4">
            We'll send a new verification code to:
          </p>
          <p className="text-blue-600 font-semibold text-lg">{email}</p>
        </div>
        
        {!sent ? (
          <button
            onClick={handleResendCode}
            disabled={loading}
            className="w-full bg-blue-500 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed mb-6"
          >
            {loading ? 'Sending...' : 'Send New Code'}
          </button>
        ) : (
          <div className="text-center mb-6">
            <div className="text-green-500 text-6xl mb-4">✓</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Code Sent!</h2>
            <p className="text-gray-600">
              Check your email for the verification code
            </p>
          </div>
        )}
        
        <button
          onClick={() => navigation.navigate('Login')}
          className="w-full text-blue-500 py-2 px-4 rounded-lg font-medium hover:bg-blue-50"
        >
          Back to Login
        </button>
      </div>
    </div>
  );
}
