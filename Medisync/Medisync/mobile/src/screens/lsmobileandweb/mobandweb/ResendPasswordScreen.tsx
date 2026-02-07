import React, { useState } from 'react';
import { Alert } from 'react-native';
import { 
  ScreenLayout, 
  ContentSection, 
  Typography, 
  Input, 
  Button 
} from '../sharedUI';

export default function ResendPasswordScreen() {
  const [resetCode, setResetCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async () => {
    if (!resetCode || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      // TODO: Implement password reset logic
      Alert.alert('Success', 'Password has been reset successfully.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenLayout variant="form">
      <ContentSection variant="header" spacing="large">
        <Typography variant="h1" color="primary" align="center">
          Reset Password
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center">
          Enter the reset code from your email and your new password.
        </Typography>
      </ContentSection>
      
      <ContentSection variant="form" spacing="large">
        <Input
          placeholder="Reset Code (6 digits)"
          value={resetCode}
          onChangeText={setResetCode}
          keyboardType="numeric"
          maxLength={6}
          autoCapitalize="none"
        />
        
        <Input
          placeholder="New Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
        />

        <Input
          placeholder="Confirm New Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
        />

        <Button
          title={loading ? 'Resetting...' : 'Reset Password'}
          onPress={handleResetPassword}
          disabled={loading}
        />
      </ContentSection>
    </ScreenLayout>
  );
}
