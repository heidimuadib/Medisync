import React, { useState, useEffect } from 'react';
import { Platform, Alert, View } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
// Conditional import for web-only
const useNavigate = Platform.OS === 'web' ? require('react-router-dom').useNavigate : () => null;
import { 
  ScreenLayout, 
  ContentSection, 
  Typography, 
  FloatingLabelInput, 
  Button, 
  LinkButton,
  GsPharmaLogo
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
  const navigation = isWeb ? null : useNavigation();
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
        <ContentSection variant="header" spacing="medium">
          <View style={{ alignItems: 'center', marginBottom: 20 }}>
            <GsPharmaLogo size={60} />
          </View>
          <Typography variant="h2" color="primary" align="center" style={{ fontWeight: '800', fontSize: 24 }}>
            Check Your Email
          </Typography>
          <Typography variant="subtitle" color="secondary" align="center" style={{ marginTop: 8 }}>
            We've sent password reset instructions to:
          </Typography>
          <Typography variant="body" color="accent" align="center" style={{ fontWeight: '700', color: '#1E40AF', marginTop: 4 }}>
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
      <ContentSection variant="header" spacing="medium">
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          <GsPharmaLogo size={60} />
        </View>
        <Typography variant="h2" color="primary" align="center" style={{ fontWeight: '800', fontSize: 24 }}>
          Forgot Password?
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center" style={{ marginTop: 8 }}>
          Enter your email address and we'll send you instructions to reset your password.
        </Typography>
      </ContentSection>
      
      <ContentSection variant="form" spacing="medium" style={{ 
        backgroundColor: 'rgba(255, 255, 255, 0.9)', 
        borderRadius: 28, 
        paddingHorizontal: 24, 
        paddingVertical: 32,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.6)',
        shadowColor: '#1e293b',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.08,
        shadowRadius: 24,
        elevation: 4,
      }}>
        <FloatingLabelInput
          label="Email Address"
          icon="email"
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
          style={{ marginTop: 16 }}
        />
      </ContentSection>
      
      <ContentSection variant="actions" spacing="medium">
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

