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
  GsPharmaLogo
} from '../sharedUI';

export default function ResendPasswordScreen() {
  const [resetCode, setResetCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();
  const { resetPassword } = useAuth();

  const handleResetPassword = async () => {
    if (!resetCode || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      await resetPassword(resetCode, password);
      Alert.alert('Success', 'Password has been reset successfully.');
      navigation.navigate('Login');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenLayout variant="form">
      <ContentSection variant="header" spacing="medium">
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <GsPharmaLogo size={60} />
        </View>
        <Typography variant="h2" color="primary" align="center" style={{ fontWeight: '800', fontSize: 24 }}>
          Reset Password
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center" style={{ marginTop: 8 }}>
          Enter the reset code from your email and your new password.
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
          label="Reset Code (6 digits)"
          icon="verified-user"
          value={resetCode}
          onChangeText={setResetCode}
          keyboardType="numeric"
          maxLength={6}
          autoCapitalize="none"
        />
        
        <FloatingLabelInput
          label="New Password"
          icon="lock"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
        />

        <FloatingLabelInput
          label="Confirm New Password"
          icon="lock-outline"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
        />

        <Button
          title={loading ? 'Resetting...' : 'Reset Password'}
          onPress={handleResetPassword}
          disabled={loading}
          style={{ marginTop: 16 }}
        />
      </ContentSection>
    </ScreenLayout>
  );
}
