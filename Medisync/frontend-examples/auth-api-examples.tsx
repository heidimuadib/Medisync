// React Frontend API Examples for Email-Based Authentication
// These examples show how to integrate with the backend auth system

import React, { useState } from 'react';

const API_BASE_URL = 'http://localhost:3001/api';

// API helper function with fetch
const api = {
  post: async (endpoint: string, data: any) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` })
      },
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return { data: await response.json() };
  }
};

// ============================================
// 1. SIGN UP COMPONENT WITH EMAIL VERIFICATION
// ============================================

const SignUpForm: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone_number: '',
    role: 'PATIENT' // or 'DOCTOR'
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showVerification, setShowVerification] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await api.post('/auth/register', formData);
      
      setMessage(response.data.message);
      setShowVerification(true);
      
      console.log('Registration successful:', response.data);
    } catch (error: any) {
      setMessage(error.response?.data?.message || 'Registration failed');
      console.error('Registration error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="signup-form">
      <h2>Sign Up</h2>
      
      {!showVerification ? (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email:</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Password:</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              minLength={8}
            />
          </div>

          <div className="form-group">
            <label>First Name:</label>
            <input
              type="text"
              name="first_name"
              value={formData.first_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Last Name:</label>
            <input
              type="text"
              name="last_name"
              value={formData.last_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Phone Number:</label>
            <input
              type="tel"
              name="phone_number"
              value={formData.phone_number}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Role:</label>
            <select name="role" value={formData.role} onChange={handleChange}>
              <option value="PATIENT">Patient</option>
              <option value="DOCTOR">Doctor</option>
            </select>
          </div>

          <button type="submit" disabled={loading}>
            {loading ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>
      ) : (
        <EmailVerificationForm email={formData.email} />
      )}

      {message && <div className="message">{message}</div>}
    </div>
  );
};

// ============================================
// 2. EMAIL VERIFICATION COMPONENT
// ============================================

interface EmailVerificationProps {
  email: string;
}

const EmailVerificationForm: React.FC<EmailVerificationProps> = ({ email }) => {
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await api.post('/auth/verify-email', {
        token: verificationCode
      });
      
      setMessage(response.data.message);
      
      // Redirect to login page after successful verification
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
      
    } catch (error: any) {
      setMessage(error.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await api.post('/auth/resend-verification', {
        email: email
      });
      
      setMessage(response.data.message);
    } catch (error: any) {
      setMessage(error.response?.data?.message || 'Failed to resend code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="verification-form">
      <h3>Verify Your Email</h3>
      <p>We've sent a verification code to {email}</p>
      
      <form onSubmit={handleVerification}>
        <div className="form-group">
          <label>Verification Code:</label>
          <input
            type="text"
            value={verificationCode}
            onChange={(e) => setVerificationCode(e.target.value)}
            placeholder="Enter 6-digit code"
            maxLength={6}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Verifying...' : 'Verify Email'}
        </button>
      </form>

      <div className="resend-section">
        <p>Didn't receive the code?</p>
        <button type="button" onClick={handleResendCode} disabled={loading}>
          Resend Code
        </button>
      </div>

      {message && <div className="message">{message}</div>}
    </div>
  );
};

// ============================================
// 3. LOGIN COMPONENT
// ============================================

const LoginForm: React.FC = () => {
  const [credentials, setCredentials] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await api.post('/auth/login', credentials);
      
      // Store JWT token
      localStorage.setItem('access_token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      setMessage('Login successful!');
      
      // Redirect based on user role
      const user = response.data.user;
      if (user.role === 'DOCTOR') {
        window.location.href = '/doctor-dashboard';
      } else if (user.role === 'PATIENT') {
        window.location.href = '/patient-dashboard';
      } else {
        window.location.href = '/dashboard';
      }
      
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      setMessage(errorMessage);
      
      // If email not verified, show verification option
      if (errorMessage.includes('verify your email')) {
        setMessage(errorMessage + ' Would you like to resend the verification code?');
        // You can show a resend button here
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="login-form">
      <h2>Login</h2>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email:</label>
          <input
            type="email"
            name="email"
            value={credentials.email}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Password:</label>
          <input
            type="password"
            name="password"
            value={credentials.password}
            onChange={handleChange}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Signing In...' : 'Sign In'}
        </button>
      </form>

      <div className="forgot-password">
        <a href="/forgot-password">Forgot Password?</a>
      </div>

      {message && <div className="message">{message}</div>}
    </div>
  );
};

// ============================================
// 4. FORGOT PASSWORD COMPONENT
// ============================================

const ForgotPasswordForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showResetForm, setShowResetForm] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await api.post('/auth/forgot-password', { email });
      
      setMessage(response.data.message);
      setShowResetForm(true);
      
    } catch (error: any) {
      setMessage(error.response?.data?.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  if (showResetForm) {
    return <PasswordResetForm />;
  }

  return (
    <div className="forgot-password-form">
      <h2>Forgot Password</h2>
      <p>Enter your email address and we'll send you a reset code.</p>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email:</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Sending...' : 'Send Reset Code'}
        </button>
      </form>

      {message && <div className="message">{message}</div>}
    </div>
  );
};

// ============================================
// 5. PASSWORD RESET COMPONENT
// ============================================

const PasswordResetForm: React.FC = () => {
  const [formData, setFormData] = useState({
    token: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    if (formData.newPassword !== formData.confirmPassword) {
      setMessage('Passwords do not match');
      setLoading(false);
      return;
    }

    if (formData.newPassword.length < 8) {
      setMessage('Password must be at least 8 characters long');
      setLoading(false);
      return;
    }

    try {
      const response = await api.post('/auth/reset-password', {
        token: formData.token,
        newPassword: formData.newPassword
      });
      
      setMessage(response.data.message);
      
      // Redirect to login after successful reset
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
      
    } catch (error: any) {
      setMessage(error.response?.data?.message || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="password-reset-form">
      <h2>Reset Password</h2>
      <p>Enter the code you received and your new password.</p>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Reset Code:</label>
          <input
            type="text"
            name="token"
            value={formData.token}
            onChange={handleChange}
            placeholder="Enter reset code"
            required
          />
        </div>

        <div className="form-group">
          <label>New Password:</label>
          <input
            type="password"
            name="newPassword"
            value={formData.newPassword}
            onChange={handleChange}
            minLength={8}
            required
          />
        </div>

        <div className="form-group">
          <label>Confirm Password:</label>
          <input
            type="password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            minLength={8}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>

      {message && <div className="message">{message}</div>}
    </div>
  );
};

// ============================================
// 6. AUTH UTILITIES & HOOKS
// ============================================

// Custom hook for authentication state
export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('access_token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    setUser(null);
    window.location.href = '/login';
  };

  return { user, loading, logout };
};

// Auth utility functions
export const authUtils = {
  // Check if user is authenticated
  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('access_token');
  },

  // Get current user
  getCurrentUser: () => {
    const userData = localStorage.getItem('user');
    return userData ? JSON.parse(userData) : null;
  },

  // Check if user has specific role
  hasRole: (role: string): boolean => {
    const user = authUtils.getCurrentUser();
    return user?.role === role;
  },

  // Get auth headers for API calls
  getAuthHeaders: () => {
    const token = localStorage.getItem('access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
};

// Export components
export {
  SignUpForm,
  EmailVerificationForm,
  LoginForm,
  ForgotPasswordForm,
  PasswordResetForm
};
