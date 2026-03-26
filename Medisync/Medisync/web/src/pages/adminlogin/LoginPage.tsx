import { useState, useEffect } from 'react';
import { CSSProperties } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auto-hide error after 2 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError('');
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const handleSubmit = async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data;
      
      // SECURITY: Allow only admin-facing roles to access web interface
      if (
        user.role !== 'ADMIN' &&
        user.role !== 'INVENTORY_ADMIN' &&
        user.role !== 'POS_ADMIN' &&
        user.role !== 'SUPERADMIN'
      ) {
        setError('Access denied. This interface is for administrators only. Patients and doctors should use the mobile app.');
        setIsLoading(false);
        return;
      }
      
      localStorage.setItem('access_token', token);
      login(user, token);
      
      // Route by role
      if (user.role === 'INVENTORY_ADMIN') {
        navigate('/inventory/dashboard');
      } else if (user.role === 'POS_ADMIN') {
        navigate('/pos');
      } else {
        // ADMIN and SUPERADMIN land on admin dashboard
        navigate('/admin/dashboard');
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to login. Please check your credentials.';
      setError(errorMessage);
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && email && password) {
      handleSubmit();
    }
  };

  const theme = isDark ? darkTheme : lightTheme;
  
  // Helper to safely get theme style
  const getThemeStyle = (key: string): CSSProperties => {
    const style = theme[key];
    return typeof style === 'string' ? {} : (style as CSSProperties);
  };
  
  // Helper to get button hover shadow
  const getButtonHoverShadow = (): string => {
    return typeof theme.buttonHoverShadow === 'string' ? theme.buttonHoverShadow : '';
  };

  return (
    <div style={{ ...styles.container, ...getThemeStyle('container') }}>
      <style>{keyframes}</style>
      
      {/* Enhanced Animated Background */}
      <div style={styles.bgEffects}>
        {/* Gradient Orbs */}
        <div style={{ ...styles.orb1, ...getThemeStyle('orb1') }}></div>
        <div style={{ ...styles.orb2, ...getThemeStyle('orb2') }}></div>
        <div style={{ ...styles.orb3, ...getThemeStyle('orb3') }}></div>
        
        {/* Animated Grid Pattern */}
        <div style={{ ...styles.gridPattern, ...getThemeStyle('gridPattern') }}></div>
        
        {/* Floating Particles */}
        <div className="particle" style={{ ...styles.particle1, ...getThemeStyle('particle') }}></div>
        <div className="particle" style={{ ...styles.particle2, ...getThemeStyle('particle') }}></div>
        <div className="particle" style={{ ...styles.particle3, ...getThemeStyle('particle') }}></div>
        <div className="particle" style={{ ...styles.particle4, ...getThemeStyle('particle') }}></div>
        <div className="particle" style={{ ...styles.particle5, ...getThemeStyle('particle') }}></div>
        
        {/* Shimmer Effect */}
        <div style={{ ...styles.shimmer, ...getThemeStyle('shimmer') }}></div>
        
        {/* Geometric Shapes */}
        <div style={{ ...styles.shape1, ...getThemeStyle('shape') }}></div>
        <div style={{ ...styles.shape2, ...getThemeStyle('shape') }}></div>
        <div style={{ ...styles.shape3, ...getThemeStyle('shape') }}></div>
      </div>

      {/* Error Toast Notification - Top of page */}
      {error && (
        <div style={styles.errorToastWrapper}>
          <div className="toast-slide-in" style={{ ...styles.errorToast, ...getThemeStyle('errorToast') }}>
            <div className="toast-vibrate" style={styles.errorToastContent}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <span style={getThemeStyle('errorText')}>{error}</span>
            </div>
          </div>
        </div>
      )}

      {/* Theme Toggle */}
      <button
        onClick={() => setIsDark(!isDark)}
        style={{ ...styles.themeToggle, ...getThemeStyle('themeToggle') }}
        title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      >
        {isDark ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="5"></circle>
            <line x1="12" y1="1" x2="12" y2="3"></line>
            <line x1="12" y1="21" x2="12" y2="23"></line>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
            <line x1="1" y1="12" x2="3" y2="12"></line>
            <line x1="21" y1="12" x2="23" y2="12"></line>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
          </svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
          </svg>
        )}
      </button>

      {/* Main Card */}
      <div className={mounted ? 'card-enter' : ''} style={{ ...styles.card, ...getThemeStyle('card') }}>
        <div className={mounted ? 'content-enter' : ''}>
          
          {/* Logo Section */}
          <div style={styles.logoSection}>
            <div style={{ ...styles.iconRing, ...getThemeStyle('iconRing') }}>
              <div style={{ ...styles.iconInner, ...getThemeStyle('iconInner') }}>
                <svg width="64" height="64" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="logoGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#059669" />
                      <stop offset="50%" stopColor="#10b981" />
                      <stop offset="100%" stopColor="#34d399" />
                    </linearGradient>
                  </defs>
                  {/* Pharmaceutical cross symbol */}
                  <circle cx="50" cy="50" r="45" stroke="url(#logoGradient)" strokeWidth="5" fill="none" />
                  {/* Medical cross with rounded edges */}
                  <rect x="42" y="25" width="16" height="50" rx="3" fill="url(#logoGradient)" />
                  <rect x="25" y="42" width="50" height="16" rx="3" fill="url(#logoGradient)" />
                  {/* Pill/capsule accent */}
                  <ellipse cx="70" cy="30" rx="8" ry="12" fill="url(#logoGradient)" opacity="0.6" transform="rotate(45 70 30)" />
                </svg>
              </div>
            </div>
            <h1 style={{ ...styles.title, ...getThemeStyle('title') }}>
              GYS Pharma
            </h1>
            <div style={{ ...styles.subtitle, ...getThemeStyle('subtitle') }}>
              Healthcare Management System
            </div>
            <div style={{ ...styles.badge, ...getThemeStyle('badge') }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
              <span>Secure Access</span>
            </div>
          </div>

          {/* Form Section */}
          <div style={styles.formSection}>
            
            {/* Email Input */}
            <div style={styles.inputGroup}>
              <label style={{ ...styles.label, ...getThemeStyle('label') }}>
                Email Address
              </label>
              <div style={styles.inputWrapper}>
                <div style={{ ...styles.inputIcon, ...getThemeStyle('inputIcon') }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="admin@example.com"
                  style={{ ...styles.input, ...getThemeStyle('input') }}
                />
              </div>
            </div>

            {/* Password Input */}
            <div style={styles.inputGroup}>
              <label style={{ ...styles.label, ...getThemeStyle('label') }}>
                Password
              </label>
              <div style={styles.inputWrapper}>
                <div style={{ ...styles.inputIcon, ...getThemeStyle('inputIcon') }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Enter your password"
                  style={{ ...styles.input, ...getThemeStyle('input') }}
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ ...styles.eyeButton, ...getThemeStyle('eyeButton') }}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Error Message - Removed from form, now shown as toast at top */}

            {/* Submit Button */}
            <button
              onClick={handleSubmit}
              disabled={isLoading || !email || !password}
              style={{
                ...styles.button,
                ...getThemeStyle('button'),
                ...(isLoading || !email || !password ? getThemeStyle('buttonDisabled') : {}),
              }}
              onMouseEnter={(e) => {
                if (!isLoading && email && password) {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = getButtonHoverShadow();
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                const buttonStyle = getThemeStyle('button');
                e.currentTarget.style.boxShadow = (buttonStyle.boxShadow as string) || '';
              }}
            >
              {isLoading ? (
                <>
                  <svg className="spinner" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10" opacity="0.25"></circle>
                    <path d="M12 2a10 10 0 0 1 10 10"></path>
                  </svg>
                  Authenticating...
                </>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M13.8 12H3"></path>
                  </svg>
                  Sign In
                </>
              )}
            </button>

            {/* Info Box */}
            <div style={{ ...styles.infoBox, ...getThemeStyle('infoBox') }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
              </svg>
              <p style={getThemeStyle('infoText')}>
                Administrative Portal - Authorized Personnel Only
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* Footer */}
      <div style={{ ...styles.footer, ...getThemeStyle('footer') }}>
        <p>© 2024 GYS Pharma. All rights reserved.</p>
      </div>
    </div>
  );
};

const keyframes = `
  @keyframes float {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50% { transform: translateY(-10px) rotate(5deg); }
  }

  @keyframes pulse {
    0%, 100% { transform: scale(1); opacity: 0.4; }
    50% { transform: scale(1.05); opacity: 0.6; }
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @keyframes gridMove {
    0% { transform: translateY(0); }
    100% { transform: translateY(40px); }
  }

  @keyframes card-enter {
    from { opacity: 0; transform: scale(0.95) translateY(20px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }

  @keyframes content-enter {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes error-shake {
    0%, 100% { transform: translateX(0); }
    10%, 30%, 50%, 70%, 90% { transform: translateX(-8px); }
    20%, 40%, 60%, 80% { transform: translateX(8px); }
  }

  @keyframes drift {
    0%, 100% { transform: translate(0, 0) rotate(0deg); }
    33% { transform: translate(30px, -30px) rotate(120deg); }
    66% { transform: translate(-20px, 20px) rotate(240deg); }
  }

  @keyframes shimmer {
    0% { background-position: -1000px 0; }
    100% { background-position: 1000px 0; }
  }

  @keyframes particleFloat {
    0%, 100% { transform: translateY(0) translateX(0); opacity: 0.3; }
    50% { transform: translateY(-100px) translateX(50px); opacity: 0.7; }
  }

  @keyframes toast-slide-in {
    from { 
      opacity: 0;
      transform: translateY(-100px);
    }
    to { 
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes toast-slide-out {
    from { 
      opacity: 1;
      transform: translateY(0);
    }
    to { 
      opacity: 0;
      transform: translateY(-100px);
    }
  }

  @keyframes toast-vibrate {
    0%, 100% { 
      transform: translateX(0) rotate(0deg);
    }
    5% { 
      transform: translateX(-3px) rotate(-1.5deg);
    }
    10% { 
      transform: translateX(3px) rotate(1.5deg);
    }
    15% { 
      transform: translateX(-2px) rotate(-1deg);
    }
    20% { 
      transform: translateX(2px) rotate(1deg);
    }
    25% { 
      transform: translateX(-1px) rotate(-0.5deg);
    }
    30% { 
      transform: translateX(1px) rotate(0.5deg);
    }
    35% { 
      transform: translateX(-1px) rotate(-0.3deg);
    }
    40% { 
      transform: translateX(1px) rotate(0.3deg);
    }
    45%, 100% { 
      transform: translateX(0) rotate(0deg);
    }
  }

  .card-enter { animation: card-enter 0.6s cubic-bezier(0.34, 1.56, 0.64, 1); }
  .content-enter { animation: content-enter 0.8s ease 0.2s both; }
  .error-shake { animation: error-shake 0.5s ease; }
  .spinner { animation: spin 0.8s linear infinite; }
  .particle { animation: particleFloat 15s ease-in-out infinite; }
  .particle:nth-child(2) { animation-delay: -2s; }
  .particle:nth-child(3) { animation-delay: -4s; }
  .particle:nth-child(4) { animation-delay: -6s; }
  .particle:nth-child(5) { animation-delay: -8s; }
  .toast-slide-in { 
    animation: toast-slide-in 0.3s ease-out;
  }
  .toast-vibrate {
    animation: toast-vibrate 0.5s ease 0.3s;
  }
`;

const styles: Record<string, CSSProperties> = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    padding: '80px 20px 40px 20px',
    transition: 'background-color 0.6s ease',
  },
  bgEffects: {
    position: 'absolute',
    inset: 0,
    overflow: 'hidden',
    pointerEvents: 'none' as const,
  },
  orb1: {
    position: 'absolute',
    width: '600px',
    height: '600px',
    borderRadius: '50%',
    top: '-300px',
    right: '-200px',
    animation: 'pulse 6s ease-in-out infinite',
  },
  orb2: {
    position: 'absolute',
    width: '500px',
    height: '500px',
    borderRadius: '50%',
    bottom: '-250px',
    left: '-150px',
    animation: 'pulse 8s ease-in-out infinite',
  },
  gridPattern: {
    position: 'absolute',
    inset: 0,
    opacity: 0.03,
    backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
    backgroundSize: '40px 40px',
    animation: 'gridMove 20s linear infinite',
  },
  themeToggle: {
    position: 'fixed',
    top: '32px',
    right: '32px',
    width: '52px',
    height: '52px',
    border: 'none',
    borderRadius: '14px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.3s ease',
    zIndex: 1000,
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
  },
  card: {
    width: '100%',
    maxWidth: '480px',
    borderRadius: '32px',
    padding: '56px 48px',
    position: 'relative',
    zIndex: 10,
    transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
    marginTop: '0',
    marginBottom: '0',
  },
  logoSection: {
    textAlign: 'center' as const,
    marginBottom: '40px',
  },
  iconRing: {
    width: '80px',
    height: '80px',
    margin: '0 auto 20px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    animation: 'float 4s ease-in-out infinite',
  },
  iconInner: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    margin: '0 0 8px 0',
    fontSize: '42px',
    fontWeight: '800',
    letterSpacing: '-1.5px',
    background: 'linear-gradient(to right, #10b981, #3b82f6)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  subtitle: {
    margin: '0 0 12px 0',
    fontSize: '14px',
    fontWeight: '500',
    letterSpacing: '1.5px',
    opacity: 0.7,
    textTransform: 'uppercase' as const,
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 16px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
    letterSpacing: '0.5px',
  },
  formSection: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontSize: '14px',
    fontWeight: '600',
    letterSpacing: '0.2px',
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none' as const,
    zIndex: 1,
  },
  input: {
    width: '100%',
    padding: '16px 52px',
    fontSize: '16px',
    border: '2px solid transparent',
    borderRadius: '16px',
    outline: 'none',
    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
    boxSizing: 'border-box' as const,
    fontFamily: 'inherit',
  },
  eyeButton: {
    position: 'absolute',
    right: '12px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '8px',
    transition: 'all 0.2s ease',
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '14px 16px',
    marginBottom: '20px',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: '500',
  },
  errorToastWrapper: {
    position: 'fixed',
    top: '24px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 2000,
    minWidth: '320px',
    maxWidth: '90%',
  },
  errorToast: {
    width: '100%',
    borderRadius: '12px',
    padding: '0',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
    transformOrigin: 'center top',
  },
  errorToastContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px 20px',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: '500',
  },
  button: {
    width: '100%',
    padding: '16px 32px',
    fontSize: '16px',
    fontWeight: '700',
    letterSpacing: '0.5px',
    border: 'none',
    borderRadius: '16px',
    cursor: 'pointer',
    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    marginBottom: '24px',
  },
  infoBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '14px 16px',
    borderRadius: '12px',
    marginBottom: '0',
    fontSize: '13px',
    lineHeight: '1.5',
  },
  footer: {
    marginTop: '32px',
    fontSize: '13px',
    opacity: 0.6,
    textAlign: 'center' as const,
    position: 'relative',
    zIndex: 10,
  },
  orb3: {
    position: 'absolute',
    width: '400px',
    height: '400px',
    borderRadius: '50%',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    animation: 'pulse 10s ease-in-out infinite',
  },
  particle1: {
    position: 'absolute',
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    top: '20%',
    left: '10%',
  },
  particle2: {
    position: 'absolute',
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    top: '60%',
    left: '80%',
  },
  particle3: {
    position: 'absolute',
    width: '5px',
    height: '5px',
    borderRadius: '50%',
    top: '80%',
    left: '20%',
  },
  particle4: {
    position: 'absolute',
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    top: '30%',
    left: '70%',
  },
  particle5: {
    position: 'absolute',
    width: '5px',
    height: '5px',
    borderRadius: '50%',
    top: '10%',
    left: '50%',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    left: '-100%',
    width: '100%',
    height: '100%',
    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)',
    animation: 'shimmer 3s infinite',
  },
  shape1: {
    position: 'absolute',
    width: '120px',
    height: '120px',
    top: '10%',
    right: '15%',
    borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%',
    animation: 'drift 20s ease-in-out infinite',
    opacity: 0.1,
  },
  shape2: {
    position: 'absolute',
    width: '80px',
    height: '80px',
    bottom: '15%',
    right: '10%',
    borderRadius: '50%',
    animation: 'drift 15s ease-in-out infinite reverse',
    opacity: 0.1,
  },
  shape3: {
    position: 'absolute',
    width: '100px',
    height: '100px',
    top: '70%',
    left: '5%',
    borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%',
    animation: 'drift 25s ease-in-out infinite',
    opacity: 0.1,
  },
};

// Dark Theme
const darkTheme: Record<string, CSSProperties | string> = {
  container: {
    background: '#020617', // Deep minimalist slate
    color: '#f8fafc',
  },
  card: {
    background: 'rgba(15, 23, 42, 0.5)',
    backdropFilter: 'blur(40px)',
    WebkitBackdropFilter: 'blur(40px)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
  },
  orb1: {
    background: 'radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, transparent 70%)',
  },
  orb2: {
    background: 'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
  },
  orb3: {
    background: 'radial-gradient(circle, rgba(236, 72, 153, 0.1) 0%, transparent 70%)',
  },
  gridPattern: {
    opacity: 0.03,
  },
  particle: {
    background: 'rgba(59, 130, 246, 0.4)',
    boxShadow: '0 0 10px rgba(59, 130, 246, 0.5)',
  },
  shimmer: {
    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)',
  },
  shape: {
    background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(139, 92, 246, 0.2))',
  },
  themeToggle: {
    background: 'rgba(148, 163, 184, 0.1)',
    color: '#94a3b8',
  },
  iconRing: {
    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(5, 150, 105, 0.1))',
    border: '2px solid rgba(16, 185, 129, 0.2)',
  },
  iconInner: {
    background: 'transparent',
    color: '#fff',
  },
  title: {
    color: '#f1f5f9',
  },
  subtitle: {
    color: '#94a3b8',
  },
  badge: {
    background: 'rgba(16, 185, 129, 0.15)',
    color: '#6ee7b7',
    border: '1px solid rgba(16, 185, 129, 0.3)',
  },
  label: {
    color: '#cbd5e1',
  },
  inputIcon: {
    color: '#64748b',
  },
  input: {
    background: 'rgba(15, 23, 42, 0.6)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    color: '#f8fafc',
    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.2)',
  },
  eyeButton: {
    color: '#64748b',
  },
  errorBox: {
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#fca5a5',
  },
  errorToast: {
    background: 'rgba(239, 68, 68, 0.95)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(239, 68, 68, 0.5)',
  },
  errorText: {
    color: '#ffffff',
  },
  button: {
    background: 'linear-gradient(135deg, #059669, #10b981)',
    color: '#fff',
    boxShadow: '0 4px 20px rgba(16, 185, 129, 0.4)',
  },
  buttonHoverShadow: '0 6px 30px rgba(16, 185, 129, 0.6)',
  buttonDisabled: {
    background: 'rgba(59, 130, 246, 0.3)',
    cursor: 'not-allowed',
    boxShadow: 'none',
  },
  infoBox: {
    background: 'rgba(16, 185, 129, 0.1)',
    border: '1px solid rgba(16, 185, 129, 0.2)',
    color: '#94a3b8',
  },
  infoText: {
    color: '#94a3b8',
    margin: 0,
  },
  footer: {
    color: '#64748b',
  },
};

// Light Theme
const lightTheme: Record<string, CSSProperties | string> = {
  container: {
    background: '#f8fafc',
    color: '#0f172a',
  },
  card: {
    background: 'rgba(255, 255, 255, 0.7)',
    backdropFilter: 'blur(40px)',
    WebkitBackdropFilter: 'blur(40px)',
    border: '1px solid rgba(255, 255, 255, 0.4)',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.1)',
  },
  orb1: {
    background: 'radial-gradient(circle, rgba(59, 130, 246, 0.08) 0%, transparent 70%)',
  },
  orb2: {
    background: 'radial-gradient(circle, rgba(139, 92, 246, 0.08) 0%, transparent 70%)',
  },
  orb3: {
    background: 'radial-gradient(circle, rgba(236, 72, 153, 0.05) 0%, transparent 70%)',
  },
  gridPattern: {
    opacity: 0.02,
  },
  particle: {
    background: 'rgba(59, 130, 246, 0.2)',
    boxShadow: '0 0 8px rgba(59, 130, 246, 0.3)',
  },
  shimmer: {
    background: 'linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent)',
  },
  shape: {
    background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(139, 92, 246, 0.1))',
  },
  themeToggle: {
    background: 'rgba(255, 255, 255, 0.8)',
    color: '#475569',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
  },
  iconRing: {
    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(5, 150, 105, 0.08))',
    border: '2px solid rgba(16, 185, 129, 0.15)',
  },
  iconInner: {
    background: 'transparent',
    color: '#fff',
  },
  title: {
    color: '#0f172a',
  },
  subtitle: {
    color: '#64748b',
  },
  badge: {
    background: 'rgba(16, 185, 129, 0.1)',
    color: '#059669',
    border: '1px solid rgba(16, 185, 129, 0.2)',
  },
  label: {
    color: '#334155',
  },
  inputIcon: {
    color: '#64748b',
  },
  input: {
    background: 'rgba(255, 255, 255, 0.8)',
    borderColor: 'rgba(0, 0, 0, 0.1)',
    color: '#0f172a',
    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.05)',
  },
  eyeButton: {
    color: '#64748b',
  },
  errorBox: {
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    color: '#dc2626',
  },
  errorToast: {
    background: 'rgba(239, 68, 68, 0.95)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(239, 68, 68, 0.5)',
  },
  errorText: {
    color: '#ffffff',
  },
  button: {
    background: 'linear-gradient(135deg, #059669, #10b981)',
    color: '#fff',
    boxShadow: '0 4px 20px rgba(16, 185, 129, 0.3)',
  },
  buttonHoverShadow: '0 6px 30px rgba(16, 185, 129, 0.5)',
  buttonDisabled: {
    background: 'rgba(148, 163, 184, 0.3)',
    cursor: 'not-allowed',
    boxShadow: 'none',
  },
  infoBox: {
    background: 'rgba(16, 185, 129, 0.08)',
    border: '1px solid rgba(16, 185, 129, 0.15)',
    color: '#475569',
  },
  infoText: {
    color: '#475569',
    margin: 0,
  },
  footer: {
    color: '#64748b',
  },
};

export default LoginPage;