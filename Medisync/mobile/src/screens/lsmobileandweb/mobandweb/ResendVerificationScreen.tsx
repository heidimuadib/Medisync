import React, { useState } from 'react';
import { Alert } from 'react-native';
import { 
  ScreenLayout, 
  ContentSection, 
  Typography, 
  Input, 
  Button, 
  LinkButton 
} from '../sharedUI';

export default function ResendVerificationScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleResendVerification = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      // TODO: Implement resend verification logic
      Alert.alert('Success', 'Verification email has been resent');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to resend verification email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenLayout variant="form">
      <ContentSection variant="header" spacing="large">
        <Typography variant="h2" color="primary" align="center">
          Resend Verification
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center">
          Enter your email address to resend the verification email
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
          title={loading ? 'Sending...' : 'Resend Verification Email'} 
          onPress={handleResendVerification}
          disabled={loading}
        />
      </ContentSection>
      
      <ContentSection variant="actions" spacing="large">
        <LinkButton 
          title="← Back" 
          variant="secondary"
          onPress={() => {/* navigation logic */}}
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
