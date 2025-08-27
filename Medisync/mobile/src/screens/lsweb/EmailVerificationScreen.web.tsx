import React from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';

interface RouteParams {
  email: string;
}

type NavigationProps = {
  navigate: (screen: string, params?: any) => void;
};

export default function EmailVerificationScreen() {
  const navigation = useNavigation<NavigationProps>();
  const route = useRoute();
  const { email } = route.params as RouteParams;

  return (
    <div className="email-verification-container">
      <div className="email-verification-content">
        <div className="email-verification-icon">📧</div>
        <h1 className="email-verification-title">Check Your Email</h1>
        <p className="email-verification-subtitle">
          We've sent a verification link to:
        </p>
        <div className="email-verification-email">{email}</div>
        
        <p className="email-verification-description">
          Click the link in your email to verify your account and complete the registration process.
        </p>
        
        <div className="email-verification-actions">
          <button 
            className="primary-button"
            onClick={() => navigation.navigate('Login')}
          >
            Go to Login
          </button>
          
          <button 
            className="secondary-button"
            onClick={() => navigation.navigate('ResendVerification', { email })}
          >
            Resend Email
          </button>
        </div>
        
        <p className="email-verification-footer">
          Didn't receive the email? Check your spam folder or try resending.
        </p>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          .email-verification-container {
            min-height: 100vh;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          
          .email-verification-content {
            background: white;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            max-width: 450px;
            width: 100%;
            text-align: center;
          }
          
          .email-verification-icon {
            font-size: 64px;
            margin-bottom: 24px;
          }
          
          .email-verification-title {
            font-size: 28px;
            font-weight: bold;
            color: #2c3e50;
            margin-bottom: 16px;
            margin-top: 0;
          }
          
          .email-verification-subtitle {
            font-size: 16px;
            color: #7f8c8d;
            margin-bottom: 8px;
            margin-top: 0;
          }
          
          .email-verification-email {
            font-size: 18px;
            font-weight: 600;
            color: #667eea;
            margin-bottom: 24px;
            padding: 12px 20px;
            background: #f8f9fa;
            border-radius: 8px;
            border: 1px solid #e9ecef;
            word-break: break-all;
          }
          
          .email-verification-description {
            font-size: 16px;
            color: #64748b;
            line-height: 1.6;
            margin-bottom: 32px;
            margin-top: 0;
          }
          
          .email-verification-actions {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-bottom: 24px;
          }
          
          .primary-button {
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
          
          .primary-button:hover {
            background: #5a6fd8;
          }
          
          .secondary-button {
            background: none;
            color: #667eea;
            border: 1px solid #667eea;
            border-radius: 12px;
            padding: 16px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
          }
          
          .secondary-button:hover {
            background: #667eea;
            color: white;
          }
          
          .email-verification-footer {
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
            .email-verification-content {
              padding: 24px;
            }
            
            .email-verification-title {
              font-size: 24px;
            }
            
            .email-verification-icon {
              font-size: 48px;
            }
          }
        `
      }} />
    </div>
  );
}

