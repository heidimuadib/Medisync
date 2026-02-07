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

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const { requestPasswordReset } = useAuth();
  
  // Platform-specific navigation
  const navigation = isWeb ? null : useNavigation<NavigationProp>();
  const navigate = isWeb ? useNavigate() : null;

  useEffect(() => {
    console.log(`ForgotPasswordScreen rendered on ${isWeb ? 'web' : 'mobile'}`);
  }, []);

  const handleRequestReset = async () => {
    if (!email) {
      const errorMsg = 'Please enter your email address';
      setError(errorMsg);
      if (!isWeb) {
        Alert.alert('Error', errorMsg);
      }
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      await requestPasswordReset(email);
      setSuccess(true);
      const successMsg = 'Password reset instructions have been sent to your email';
      
      if (isWeb) {
        setError(''); // Clear any previous errors
      } else {
        Alert.alert('Success', successMsg);
      }
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to send password reset email. Please try again.';
      setError(errorMessage);
      if (!isWeb) {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNavigate = (screen: string) => {
    if (isWeb) {
      navigate?.(`/${screen.toLowerCase()}`);
    } else {
      navigation?.navigate(screen as keyof RootStackParamList);
    }
  };

  if (success) {
    return (
      <ScreenLayout variant="auth">
        <ContentSection variant="header" spacing="large">
          <Typography variant="h2" color="primary" align="center">
            Check Your Email
          </Typography>
          <Typography variant="subtitle" color="secondary" align="center">
            We've sent password reset instructions to:
          </Typography>
          <Typography variant="body" color="accent" align="center">
            {email}
          </Typography>
        </ContentSection>
        
        <ContentSection variant="actions" spacing="large">
          <Button
            title="Back to Login"
            onPress={() => handleNavigate('Login')}
          />
        </ContentSection>
        
        <ContentSection variant="footer" spacing="medium">
          <Typography variant="caption" color="muted" align="center">
            Didn't receive the email? Check your spam folder or try again.
          </Typography>
        </ContentSection>
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout variant="auth">
      <ContentSection variant="header" spacing="large">
        <Typography variant="h2" color="primary" align="center">
          Forgot Password?
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center">
          Enter your email address and we'll send you instructions to reset your password.
        </Typography>
      </ContentSection>
      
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
          title={loading ? 'Sending...' : 'Send Reset Instructions'}
          onPress={handleRequestReset}
          disabled={loading}
        />
      </ContentSection>
      
      <ContentSection variant="actions" spacing="large">
        <LinkButton
          title="← Back to Login"
          variant="secondary"
          onPress={() => handleNavigate('Login')}
        />
      </ContentSection>
      
      {error && (
        <ContentSection variant="footer" spacing="medium">
          <Typography variant="caption" color="muted" align="center">
            {error}
          </Typography>
        </ContentSection>
      )}
    </ScreenLayout>
  );
}

