import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext.web';
import { getApiUrl } from '../../utils/networkConfig';

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  EmailVerification: { email: string };
  ForgotPassword: undefined;
  ResetPassword: { token: string };
  ResendVerification: { email: string };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigation = useNavigation<NavigationProp>();

  const handleLogin = async () => {
    if (!email || !password) {
      alert('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const apiUrl = getApiUrl('/auth/login');
      
      const response = await fetch(
        apiUrl,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        }
      );
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Invalid credentials');
      }
      
      const { user, token } = await response.json();
      await login(user, token);
    } catch (error: any) {
      // Handle email verification errors
      if (error.message?.includes('verify your email')) {
        if (confirm('Please verify your email before logging in. Would you like to resend the verification code?')) {
          navigation.navigate('ResendVerification', { email });
        }
      } else {
        alert(error.message || 'Login failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-content">
        <h1 className="login-title">MediSync</h1>
        <p className="login-subtitle">Your Health, Simplified</p>
        
        <div className="login-form">
          <input
            className="login-input"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
          />
          
          <input
            className="login-input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoCapitalize="none"
          />
          
          <button
            className={`login-button ${loading ? 'login-button-disabled' : ''}`}
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </div>
        
        <button 
          className="login-forgot-password"
          onClick={() => navigation.navigate('ForgotPassword')}
        >
          Forgot Password?
        </button>
        
        <div className="login-footer">
          <span className="login-footer-text">Don't have an account? </span>
          <button 
            className="login-signup-link"
            onClick={() => navigation.navigate('Register')}
          >
            Sign Up
          </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          .login-container {
            min-height: 100vh;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          
          .login-content {
            background: white;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            max-width: 400px;
            width: 100%;
            text-align: center;
          }
          
          .login-title {
            font-size: 32px;
            font-weight: bold;
            color: #2c3e50;
            margin-bottom: 8px;
          }
          
          .login-subtitle {
            font-size: 16px;
            color: #7f8c8d;
            margin-bottom: 40px;
          }
          
          .login-form {
            margin-bottom: 24px;
          }
          
          .login-input {
            width: 100%;
            background: #f8f9fa;
            border: 2px solid #e9ecef;
            border-radius: 12px;
            padding: 14px 16px;
            font-size: 16px;
            transition: border-color 0.3s ease;
            box-sizing: border-box;
            margin-bottom: 16px;
          }
          
          .login-input:focus {
            outline: none;
            border-color: #667eea;
            background: white;
          }
          
          .login-button {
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
          }
          
          .login-button:hover:not(:disabled) {
            background: #5a6fd8;
          }
          
          .login-button-disabled {
            background: #bdc3c7;
            cursor: not-allowed;
          }
          
          .login-forgot-password {
            background: none;
            border: none;
            color: #667eea;
            font-size: 14px;
            cursor: pointer;
            margin-bottom: 24px;
            text-decoration: underline;
          }
          
          .login-forgot-password:hover {
            color: #5a6fd8;
          }
          
          .login-footer {
            border-top: 1px solid #e9ecef;
            padding-top: 24px;
          }
          
          .login-footer-text {
            color: #7f8c8d;
            font-size: 14px;
          }
          
          .login-signup-link {
            background: none;
            border: none;
            color: #667eea;
            font-size: 14px;
            cursor: pointer;
            text-decoration: underline;
            font-weight: 600;
          }
          
          .login-signup-link:hover {
            color: #5a6fd8;
          }
        `
      }} />
    </div>
  );
}

