import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getApiUrl } from '../../utils/networkConfig';

interface RouteParams {
  token: string;
}

export default function ResetPasswordScreen() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation<any>();
  const route = useRoute();
  const { token } = route.params as RouteParams;

  const handleResetPassword = async () => {
    if (!password || !confirmPassword) {
      alert('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(getApiUrl('/auth/reset-password'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          token, 
          password 
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to reset password');
      }

      alert('Your password has been reset successfully');
      navigation.navigate('Login');
    } catch (error: any) {
      alert(error.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reset-password-container">
      <div className="reset-password-content">
        <div className="reset-password-header">
          <h1 className="reset-password-title">Set New Password</h1>
          <p className="reset-password-subtitle">
            Enter your new password below
          </p>
        </div>
        
        <div className="reset-password-form">
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Enter new password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          
          <button
            className={`reset-button ${loading ? 'reset-button-disabled' : ''}`}
            onClick={handleResetPassword}
            disabled={loading}
          >
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </div>
        
        <button 
          className="back-button"
          onClick={() => navigation.navigate('Login')}
        >
          ← Back to Login
        </button>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          .reset-password-container {
            min-height: 100vh;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          
          .reset-password-content {
            background: white;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            max-width: 400px;
            width: 100%;
            text-align: center;
          }
          
          .reset-password-header {
            margin-bottom: 32px;
          }
          
          .reset-password-title {
            font-size: 28px;
            font-weight: bold;
            color: #2c3e50;
            margin-bottom: 12px;
          }
          
          .reset-password-subtitle {
            font-size: 16px;
            color: #7f8c8d;
            line-height: 1.5;
            margin: 0;
          }
          
          .reset-password-form {
            margin-bottom: 24px;
            text-align: left;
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
          
          .reset-button {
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
          
          .reset-button:hover:not(:disabled) {
            background: #5a6fd8;
          }
          
          .reset-button-disabled {
            background: #bdc3c7;
            cursor: not-allowed;
          }
          
          .back-button {
            background: none;
            border: none;
            color: #667eea;
            font-size: 14px;
            cursor: pointer;
            text-decoration: underline;
            font-weight: 500;
          }
          
          .back-button:hover {
            color: #5a6fd8;
          }
          
          @media (max-width: 480px) {
            .reset-password-content {
              padding: 24px;
            }
            
            .reset-password-title {
              font-size: 24px;
            }
          }
        `
      }} />
    </div>
  );
}

