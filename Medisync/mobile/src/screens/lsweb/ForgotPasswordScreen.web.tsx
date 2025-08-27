import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { getApiUrl } from '../../utils/networkConfig';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();

  const handleResetPassword = async () => {
    if (!email) {
      alert('Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(getApiUrl('/auth/forgot-password'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to send reset email');
      }

      alert('Password reset instructions have been sent to your email');
      navigation.goBack();
    } catch (error: any) {
      alert(error.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-password-container">
      <div className="forgot-password-content">
        <div className="forgot-password-header">
          <h1 className="forgot-password-title">Reset Password</h1>
          <p className="forgot-password-subtitle">
            Enter your email address and we'll send you instructions to reset your password
          </p>
        </div>
        
        <div className="forgot-password-form">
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
            className={`reset-button ${loading ? 'reset-button-disabled' : ''}`}
            onClick={handleResetPassword}
            disabled={loading}
          >
            {loading ? 'Sending...' : 'Send Reset Email'}
          </button>
        </div>
        
        <button 
          className="back-button"
          onClick={() => navigation.goBack()}
        >
          ← Back to Login
        </button>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          .forgot-password-container {
            min-height: 100vh;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          
          .forgot-password-content {
            background: white;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            max-width: 400px;
            width: 100%;
            text-align: center;
          }
          
          .forgot-password-header {
            margin-bottom: 32px;
          }
          
          .forgot-password-title {
            font-size: 28px;
            font-weight: bold;
            color: #2c3e50;
            margin-bottom: 12px;
          }
          
          .forgot-password-subtitle {
            font-size: 16px;
            color: #7f8c8d;
            line-height: 1.5;
            margin: 0;
          }
          
          .forgot-password-form {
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
            .forgot-password-content {
              padding: 24px;
            }
            
            .forgot-password-title {
              font-size: 24px;
            }
          }
        `
      }} />
    </div>
  );
}

