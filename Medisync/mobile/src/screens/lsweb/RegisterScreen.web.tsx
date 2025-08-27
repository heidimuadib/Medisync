import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext.web';
import { getApiUrl } from '../../utils/networkConfig';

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
      alert('Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      console.log('Attempting to connect to:', getApiUrl('/auth/initiate-signup'));
      console.log('Sending data:', { email });
      
      const response = await fetch(getApiUrl('/auth/initiate-signup'), {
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
      
      alert(error.message || 'Failed to initiate signup. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      alert('Please enter the 6-digit verification code');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(getApiUrl('/auth/verify-email'), {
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
      alert(error.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteSignup = async () => {
    if (!password || !confirmPassword) {
      alert('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(getApiUrl('/auth/complete-signup'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: verificationCode,
          password,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to complete signup');
      }

      alert('Registration successful! Please log in.');
      navigation.navigate('Login');
    } catch (error: any) {
      console.error('Complete signup error:', error);
      alert(error.message || 'Failed to complete signup. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <div className="register-step">
      <h2 className="step-title">Create Your Account</h2>
      <p className="step-description">
        Enter your email address to get started with MediSync
      </p>
      
      <div className="form-group">
        <label className="form-label">Email Address</label>
        <input
          type="email"
          className="form-input"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </div>
      
      <button
        className={`register-button ${loading ? 'register-button-disabled' : ''}`}
        onClick={handleInitiateSignup}
        disabled={loading}
      >
        {loading ? 'Sending...' : 'Continue'}
      </button>
    </div>
  );

  const renderStep2 = () => (
    <div className="register-step">
      <h2 className="step-title">Verify Your Email</h2>
      <p className="step-description">
        We've sent a 6-digit verification code to <strong>{email}</strong>
      </p>
      
      <div className="form-group">
        <label className="form-label">Verification Code</label>
        <input
          type="text"
          className="form-input verification-input"
          placeholder="Enter 6-digit code"
          value={verificationCode}
          onChange={(e) => setVerificationCode(e.target.value)}
          maxLength={6}
          autoComplete="one-time-code"
        />
      </div>
      
      <button
        className={`register-button ${loading ? 'register-button-disabled' : ''}`}
        onClick={handleVerifyCode}
        disabled={loading}
      >
        {loading ? 'Verifying...' : 'Verify Code'}
      </button>
      
      <button
        className="back-button"
        onClick={() => setStep(1)}
        disabled={loading}
      >
        ← Back to Email
      </button>
    </div>
  );

  const renderStep3 = () => (
    <div className="register-step">
      <h2 className="step-title">Set Your Password</h2>
      <p className="step-description">
        Create a strong password to secure your account
      </p>
      
      <div className="form-group">
        <label className="form-label">Password</label>
        <input
          type="password"
          className="form-input"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
        />
      </div>
      
      <div className="form-group">
        <label className="form-label">Confirm Password</label>
        <input
          type="password"
          className="form-input"
          placeholder="Confirm your password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
        />
      </div>
      
      <button
        className={`register-button ${loading ? 'register-button-disabled' : ''}`}
        onClick={handleCompleteSignup}
        disabled={loading}
      >
        {loading ? 'Creating Account...' : 'Create Account'}
      </button>
      
      <button
        className="back-button"
        onClick={() => setStep(2)}
        disabled={loading}
      >
        ← Back to Verification
      </button>
    </div>
  );

  return (
    <div className="register-container">
      <div className="register-content">
        <div className="register-header">
          <h1 className="register-title">MediSync</h1>
          <p className="register-subtitle">Join the Future of Healthcare</p>
        </div>
        
        <div className="register-form">
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
        </div>
        
        <div className="register-footer">
          <span className="footer-text">Already have an account? </span>
          <button 
            className="login-link"
            onClick={() => navigation.navigate('Login')}
          >
            Sign In
          </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          .register-container {
            min-height: 100vh;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          
          .register-content {
            background: white;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            max-width: 450px;
            width: 100%;
            text-align: center;
          }
          
          .register-header {
            margin-bottom: 32px;
          }
          
          .register-title {
            font-size: 32px;
            font-weight: bold;
            color: #2c3e50;
            margin-bottom: 8px;
          }
          
          .register-subtitle {
            font-size: 16px;
            color: #7f8c8d;
            margin: 0;
          }
          
          .register-form {
            margin-bottom: 24px;
          }
          
          .register-step {
            text-align: left;
          }
          
          .step-title {
            font-size: 24px;
            font-weight: 600;
            color: #1e293b;
            margin-bottom: 8px;
            text-align: center;
          }
          
          .step-description {
            font-size: 14px;
            color: #64748b;
            margin-bottom: 24px;
            text-align: center;
            line-height: 1.5;
          }
          
          .form-group {
            margin-bottom: 20px;
          }
          
          .form-label {
            display: block;
            font-size: 14px;
            font-weight: 500;
            color: #374151;
            margin-bottom: 6px;
            text-align: left;
          }
          
          .form-input {
            width: 100%;
            background: #f8f9fa;
            border: 2px solid #e9ecef;
            border-radius: 12px;
            padding: 14px 16px;
            font-size: 16px;
            transition: border-color 0.3s ease;
            box-sizing: border-box;
          }
          
          .form-input:focus {
            outline: none;
            border-color: #667eea;
            background: white;
          }
          
          .verification-input {
            text-align: center;
            letter-spacing: 2px;
            font-size: 18px;
            font-weight: 600;
          }
          
          .register-button {
            width: 100%;
            background: #667eea;
            color: white;
            border: none;
            border-radius: 12px;
            padding: 16px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: background-color 0.3s ease;
            margin-bottom: 16px;
          }
          
          .register-button:hover:not(:disabled) {
            background: #5a6fd8;
          }
          
          .register-button-disabled {
            background: #bdc3c7;
            cursor: not-allowed;
          }
          
          .back-button {
            width: 100%;
            background: none;
            color: #667eea;
            border: 1px solid #667eea;
            border-radius: 12px;
            padding: 14px;
            font-size: 14px;
            cursor: pointer;
            transition: all 0.3s ease;
          }
          
          .back-button:hover:not(:disabled) {
            background: #667eea;
            color: white;
          }
          
          .register-footer {
            border-top: 1px solid #e9ecef;
            padding-top: 24px;
          }
          
          .footer-text {
            color: #7f8c8d;
            font-size: 14px;
          }
          
          .login-link {
            background: none;
            border: none;
            color: #667eea;
            font-size: 14px;
            cursor: pointer;
            text-decoration: underline;
            font-weight: 600;
          }
          
          .login-link:hover {
            color: #5a6fd8;
          }
          
          @media (max-width: 480px) {
            .register-content {
              padding: 24px;
            }
            
            .register-title {
              font-size: 28px;
            }
            
            .step-title {
              font-size: 20px;
            }
          }
        `
      }} />
    </div>
  );
}

