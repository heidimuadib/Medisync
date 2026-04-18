import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { 
  ScreenLayout, 
  ContentSection, 
  Typography, 
  FloatingLabelInput, 
  Button, 
  LinkButton,
  GsPharmaLogo
} from '../sharedUI';

export default function ResendVerificationScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();
  const { initiateSignup } = useAuth();

  const handleResendVerification = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      await initiateSignup(email);
      Alert.alert('Success', 'Verification email has been resent');
      navigation.navigate('EmailVerification');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to resend verification email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenLayout variant="auth">
      <ContentSection variant="header" spacing="medium">
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <GsPharmaLogo size={60} />
        </View>
        <Typography variant="h2" color="primary" align="center" style={{ fontWeight: '800', fontSize: 24 }}>
          Resend Verification
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center" style={{ marginTop: 8 }}>
          Enter your email address to resend the verification email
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
          title={loading ? 'Sending...' : 'Resend Verification Email'} 
          onPress={handleResendVerification}
          disabled={loading}
          style={{ marginTop: 16 }}
        />
      </ContentSection>
      
      <ContentSection variant="actions" spacing="medium">
        <LinkButton 
          title="← Back to Login" 
          variant="secondary"
          onPress={() => navigation.navigate('Login')}
        />
      </ContentSection>
      
      <ContentSection variant="footer" spacing="medium">
        <Typography variant="caption" color="muted" align="center">
          Didn't receive the email? Check your spam folder or try a different email address.
        </Typography>
      </ContentSection>
    </ScreenLayout>
  );
}
