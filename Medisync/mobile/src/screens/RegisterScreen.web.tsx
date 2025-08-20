import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext.web';

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  EmailVerification: { email: string };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function RegisterScreen() {
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: email, 2: verification, 3: password only

  const navigation = useNavigation<NavigationProp>();

  const handleInitiateSignup = async () => {
    if (!email) {
      console.log('Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      console.log('Attempting to connect to:', 'http://localhost:3001/api/auth/initiate-signup');
      console.log('Sending data:', { email });
      
      const response = await fetch('http://localhost:3001/api/auth/initiate-signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to initiate signup');
      }

      const result = await response.json();
      console.log('Success result:', result);
      setStep(2); // Move to verification step
    } catch (error: any) {
      console.error('Signup error details:', error);
      console.log('Error message:', error.message);
      console.log('Error type:', error.constructor.name);
      
      if (error.message === 'Network request failed') {
        console.log('This suggests a CORS or connection issue. Check:');
        console.log('1. Backend is running on port 3001');
        console.log('2. Frontend port is allowed in CORS');
        console.log('3. No firewall blocking the connection');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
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

      setStep(3); // Move to password & profile step
    } catch (error: any) {
      console.error('Verification error:', error);
      console.log(error.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteSignup = async () => {
    if (!password || !confirmPassword) {
      console.log('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      console.log('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      console.log('Password must be at least 8 characters long');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://localhost:3001/api/auth/complete-signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          token: verificationCode, 
          password
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to complete signup');
      }

      const result = await response.json();
      console.log(result.message);
      navigation.navigate('Login');
    } catch (error: any) {
      console.error('Signup completion error:', error);
      console.log(error.message || 'Failed to complete signup. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const testBackendConnection = async () => {
    try {
      console.log('Testing backend connection...');
      
      // Test simple GET endpoint
      console.log('Testing GET endpoint...');
      const getResponse = await fetch('http://localhost:3001/api/simple-test');
      const getResult = await getResponse.json();
      console.log('GET test result:', getResult);
      
      // Test POST endpoint
      console.log('Testing POST endpoint...');
      const postResponse = await fetch('http://localhost:3001/api/test-post', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ test: 'data' }),
      });
      const postResult = await postResponse.json();
      console.log('POST test result:', postResult);
      
      console.log('All backend tests passed! Backend is reachable.');
    } catch (error: any) {
      console.error('Backend connection test failed:', error);
      console.log('Error details:', {
        message: error.message,
        type: error.constructor.name,
        stack: error.stack
      });
    }
  };

  const renderStep1 = () => (
    <div className="bg-white rounded-lg shadow-md p-8">
      <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
        <p className="text-sm text-yellow-800 mb-2">
          <strong>Debug:</strong> Test backend connection first
        </p>
        <button
          onClick={testBackendConnection}
          className="text-xs bg-yellow-500 text-white px-2 py-1 rounded hover:bg-yellow-600"
        >
          Test Backend Connection
        </button>
        <button
          onClick={async () => {
            try {
              console.log('Testing auth endpoint specifically...');
              const response = await fetch('http://localhost:3001/api/auth/initiate-signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'test@example.com' })
              });
              const result = await response.json();
              console.log('Auth endpoint test result:', result);
            } catch (error: any) {
              console.error('Auth endpoint test failed:', error);
            }
          }}
          className="text-xs bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600 ml-2"
        >
          Test Auth Endpoint
        </button>
      </div>
      
      <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); handleInitiateSignup(); }}>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail((e.target as any).value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter your email"
            required
          />
        </div>
        
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
        >
          {loading ? 'Sending Code...' : 'Send Verification Code'}
        </button>
      </form>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white rounded-lg shadow-md p-8">
      <div className="text-center mb-6">
        <div className="text-blue-500 text-4xl mb-2">📧</div>
        <h2 className="text-xl font-semibold text-gray-900">Check Your Email</h2>
        <p className="text-gray-600">We've sent a 6-digit code to:</p>
        <p className="text-blue-600 font-semibold">{email}</p>
      </div>
      
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Verification Code
          </label>
          <input
            type="text"
            value={verificationCode}
            onChange={(e) => setVerificationCode((e.target as any).value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-center text-lg font-mono"
            placeholder="Enter 6-digit code"
            maxLength={6}
            required
          />
        </div>
        
        <button
          onClick={handleVerifyCode}
          disabled={loading}
          className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
        >
          {loading ? 'Verifying...' : 'Verify Code'}
        </button>
        
        <button
          onClick={handleInitiateSignup}
          disabled={loading}
          className="w-full text-blue-500 py-2 px-4 rounded-md hover:bg-blue-50 font-medium"
        >
          Resend Code
        </button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white rounded-lg shadow-md p-8">
      <div className="text-center mb-6">
        <div className="text-green-500 text-4xl mb-2">✓</div>
        <h2 className="text-xl font-semibold text-gray-900">Set Your Password</h2>
        <p className="text-gray-600">Create a secure password for your account</p>
      </div>
      
      <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); handleCompleteSignup(); }}>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword((e.target as any).value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Create a password"
            minLength={8}
            required
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Confirm Password
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword((e.target as any).value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Confirm your password"
            minLength={8}
            required
          />
        </div>
        
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
        >
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">
            {step === 1 ? 'Create Account' : step === 2 ? 'Verify Email' : 'Set Password'}
          </h1>
          <p className="mt-2 text-gray-600">
            {step === 1 ? 'Join MediSync Today' : step === 2 ? 'Enter the code from your email' : 'Create a secure password'}
          </p>
        </div>
        
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        
        <div className="text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <button
              onClick={() => navigation.navigate('Login')}
              className="text-blue-500 hover:text-blue-700 font-medium"
            >
              Sign In
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
