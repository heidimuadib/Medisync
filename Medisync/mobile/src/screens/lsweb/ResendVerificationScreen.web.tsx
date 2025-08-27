import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getApiUrl } from '../../utils/networkConfig';

interface RouteParams {
  email: string;
}

export default function ResendVerificationScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();
  const route = useRoute();
  const routeEmail = (route.params as RouteParams)?.email;

  // Use route email if available, otherwise use input
  const currentEmail = routeEmail || email;

  const handleResendVerification = async () => {
    if (!currentEmail) {
      alert('Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(getApiUrl('/auth/resend-verification'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: currentEmail }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to resend verification email');
      }

      alert('Verification email has been resent to your email address');
      navigation.goBack();
    } catch (error: any) {
      alert(error.message || 'Failed to resend verification email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="resend-verification-container">
      <div className="resend-verification-content">
        <div className="resend-verification-header">
          <h1 className="resend-verification-title">Resend Verification</h1>
          <p className="resend-verification-subtitle">
            Enter your email address to resend the verification email
          </p>
        </div>
        
        <div className="resend-verification-form">
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="Enter your email"
              value={currentEmail}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!!routeEmail}
              autoComplete="email"
            />
            {routeEmail && (
              <p className="email-note">
                Email address from previous step: <strong>{routeEmail}</strong>
              </p>
            )}
          </div>
          
          <button
            className={`resend-button ${loading ? 'resend-button-disabled' : ''}`}
            onClick={handleResendVerification}
            disabled={loading}
          >
            {loading ? 'Sending...' : 'Resend Verification Email'}
          </button>
        </div>
        
        <button 
          className="back-button"
          onClick={() => navigation.goBack()}
        >
          ← Back
        </button>
        
        <div className="resend-verification-footer">
          <p className="footer-text">
            Didn't receive the email? Check your spam folder or try a different email address.
          </p>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          .resend-verification-container {
            min-height: 100vh;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          
          .resend-verification-content {
            background: white;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            max-width: 450px;
            width: 100%;
            text-align: center;
          }
          
          .resend-verification-header {
            margin-bottom: 32px;
          }
          
          .resend-verification-title {
            font-size: 28px;
            font-weight: bold;
            color: #2c3e50;
            margin-bottom: 12px;
            margin-top: 0;
          }
          
          .resend-verification-subtitle {
            font-size: 16px;
            color: #7f8c8d;
            line-height: 1.5;
            margin: 0;
          }
          
          .resend-verification-form {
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
          
          .form-input:disabled {
            background: #f1f5f9;
            color: #64748b;
            cursor: not-allowed;
          }
          
          .email-note {
            font-size: 12px;
            color: #64748b;
            margin-top: 6px;
            margin-bottom: 0;
            font-style: italic;
          }
          
          .resend-button {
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
          
          .resend-button:hover:not(:disabled) {
            background: #5a6fd8;
          }
          
          .resend-button-disabled {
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
            margin-bottom: 24px;
          }
          
          .back-button:hover {
            color: #5a6fd8;
          }
          
          .resend-verification-footer {
            border-top: 1px solid #e9ecef;
            padding-top: 24px;
          }
          
          .footer-text {
            font-size: 14px;
            color: #94a3b8;
            line-height: 1.5;
            margin: 0;
            padding: 16px;
            background: #f8f9fa;
            border-radius: 8px;
            border: 1px solid #e9ecef;
          }
          
          @media (max-width: 480px) {
            .resend-verification-content {
              padding: 24px;
            }
            
            .resend-verification-title {
              font-size: 24px;
            }
          }
        `
      }} />
    </div>
  );
}

