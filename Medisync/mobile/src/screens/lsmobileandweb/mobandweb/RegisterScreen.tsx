import React, { useState, useEffect } from 'react';
import { Platform, Alert } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
// Conditional import for web-only
const useNavigate = Platform.OS === 'web' ? require('react-router-dom').useNavigate : () => null;
import { 
  ScreenLayout, 
  ContentSection, 
  Typography, 
  Input, 
  Button, 
  LinkButton 
} from '../sharedUI';

// Platform-specific imports
const isWeb = Platform.OS === 'web';

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Home: undefined;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type SignupStep = 'email' | 'verification' | 'password';

export default function RegisterScreen() {
  const [currentStep, setCurrentStep] = useState<SignupStep>('email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const { initiateSignup, verifyEmail, completeSignup } = useAuth();
  
  // Platform-specific navigation
  const navigation = isWeb ? null : useNavigation<NavigationProp>();
  const navigate = isWeb ? useNavigate() : null;

  useEffect(() => {
    console.log(`RegisterScreen rendered on ${isWeb ? 'web' : 'mobile'}`);
  }, []);

  const handleRegister = async (data: { 
    email: string; 
    password?: string; 
    confirmPassword?: string; 
    verificationCode?: string; 
  }) => {
    setLoading(true);
    setError('');

    try {
      if (currentStep === 'email') {
        await initiateSignup(data.email);
        setCurrentStep('verification');
        const successMsg = 'Verification code sent to your email';
        if (isWeb) {
          setError(''); // Clear any previous errors
          // For web, we could show a success message differently
        } else {
          Alert.alert('Success', successMsg);
        }
      } else if (currentStep === 'verification') {
        if (!data.verificationCode) {
          throw new Error('Verification code is required');
        }
        await verifyEmail(data.verificationCode);
        setCurrentStep('password');
        const successMsg = 'Email verified! Now create your password';
        if (isWeb) {
          setError('');
        } else {
          Alert.alert('Success', successMsg);
        }
      } else if (currentStep === 'password') {
        if (!data.password || !data.confirmPassword) {
          throw new Error('Please fill in all password fields');
        }
        if (data.password !== data.confirmPassword) {
          throw new Error('Passwords do not match');
        }
        if (data.password.length < 6) {
          throw new Error('Password must be at least 6 characters long');
        }
        if (!data.verificationCode) {
          throw new Error('Verification code is required');
        }
        
        await completeSignup(data.verificationCode, data.password);
        const successMsg = 'Your account has been created successfully. You can now log in.';
        
        if (isWeb) {
          setError('');
          // Navigate to login
          navigate?.('/login');
        } else {
          Alert.alert('Account Created!', successMsg, [
            {
              text: 'OK',
              onPress: () => navigation?.navigate('Login')
            }
          ]);
        }
      }
    } catch (err: any) {
      const errorMessage = err.message || 'An error occurred during registration';
      setError(errorMessage);
      if (!isWeb) {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    switch (currentStep) {
      case 'email': return 'Create Your Account';
      case 'verification': return 'Verify Your Email';
      case 'password': return 'Set Your Password';
      default: return 'Register';
    }
  };

  const getSubtitle = () => {
    switch (currentStep) {
      case 'email': return 'Enter your email address to get started with MediSync';
      case 'verification': return `We've sent a 6-digit verification code to ${email}`;
      case 'password': return 'Create a strong password to secure your account';
      default: return '';
    }
  };

  const renderEmailStep = () => (
    <ContentSection variant="form" spacing="large">
      <Input
        placeholder="Enter your email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      
      <Button
        title={loading ? 'Sending...' : 'Continue'}
        onPress={() => handleRegister({ email })}
        disabled={loading || !email}
      />
    </ContentSection>
  );

  const renderVerificationStep = () => (
    <ContentSection variant="form" spacing="large">
      <Input
        placeholder="Enter 6-digit code"
        value={verificationCode}
        onChangeText={setVerificationCode}
        keyboardType="numeric"
        maxLength={6}
        autoCapitalize="none"
      />
      
      <Button
        title={loading ? 'Verifying...' : 'Verify Code'}
        onPress={() => handleRegister({ email, verificationCode })}
        disabled={loading || !verificationCode}
      />
      
      <LinkButton
        title="← Back to Email"
        variant="secondary"
        onPress={() => setCurrentStep('email')}
        disabled={loading}
      />
    </ContentSection>
  );

  const renderPasswordStep = () => (
    <ContentSection variant="form" spacing="large">
      <Input
        placeholder="Enter your password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      
      <Input
        placeholder="Confirm your password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      
      <Button
        title={loading ? 'Creating Account...' : 'Create Account'}
        onPress={() => handleRegister({ email, verificationCode, password, confirmPassword })}
        disabled={loading || !password || !confirmPassword}
      />
      
      <LinkButton
        title="← Back to Verification"
        variant="secondary"
        onPress={() => setCurrentStep('verification')}
        disabled={loading}
      />
    </ContentSection>
  );

  return (
    <ScreenLayout variant="form">
      <ContentSection variant="header" spacing="large">
        <Typography variant="h1" color="primary" align="center">
          {getTitle()}
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center">
          {getSubtitle()}
        </Typography>
      </ContentSection>
      
      {currentStep === 'email' && renderEmailStep()}
      {currentStep === 'verification' && renderVerificationStep()}
      {currentStep === 'password' && renderPasswordStep()}
      
      {error && (
        <ContentSection variant="footer" spacing="medium">
          <Typography variant="caption" color="muted" align="center">
            {error}
          </Typography>
        </ContentSection>
      )}
      
      <ContentSection variant="footer" spacing="medium">
        <Typography variant="caption" color="secondary" align="center">
          Already have an account?{' '}
        </Typography>
        <LinkButton
          title="Sign In"
          variant="primary"
          onPress={() => {
            if (isWeb) {
              navigate?.('/login');
            } else {
              navigation?.navigate('Login');
            }
          }}
        />
      </ContentSection>
    </ScreenLayout>
  );
}

