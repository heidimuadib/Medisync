import React, { useState, useEffect } from 'react';
import { Platform, Alert, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
const useNavigate = Platform.OS === 'web' ? require('react-router-dom').useNavigate : () => null;
import {
  ScreenLayout,
  FloatingLabelInput,
  Button,
  LinkButton,
  GsPharmaLogo
} from '../sharedUI';

const isWeb = Platform.OS === 'web';

type RootStackParamList = { Login: undefined; Register: undefined; Home: undefined; };

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const { requestPasswordReset } = useAuth();
  const navigation = isWeb ? null : useNavigation();
  const navigate = isWeb ? useNavigate() : null;

  const handleRequestReset = async () => {
    if (!email) { setError('Please enter your email address'); if (!isWeb) Alert.alert('Error', 'Please enter your email address'); return; }
    setLoading(true); setError(''); setSuccess(false);
    try {
      await requestPasswordReset(email); setSuccess(true);
      if (!isWeb) Alert.alert('Success', 'Password reset instructions have been sent to your email');
    } catch (err: any) {
      const msg = err.message || 'Failed to send reset email';
      setError(msg); if (!isWeb) Alert.alert('Error', msg);
    } finally { setLoading(false); }
  };

  const handleNavigate = (screen: string) => {
    if (isWeb) navigate?.(`/${screen.toLowerCase()}`);
    else navigation?.navigate(screen as any);
  };

  if (success) {
    return (
      <ScreenLayout variant="auth">
        <View style={s.logoRow}><GsPharmaLogo size={56} /></View>
        <Text style={s.title}>Check Your Email</Text>
        <Text style={s.subtitle}>We've sent password reset instructions to:</Text>
        <Text style={s.emailHighlight}>{email}</Text>
        <View style={{ marginTop: 32, width: '100%' }}>
          <Button title="Back to Login" onPress={() => handleNavigate('Login')} />
        </View>
        <Text style={s.hint}>Didn't receive the email? Check your spam folder.</Text>
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout variant="auth">
      <View style={s.logoRow}><GsPharmaLogo size={56} /></View>
      <Text style={s.title}>Forgot Password?</Text>
      <Text style={s.subtitle}>Enter your email and we'll send you reset instructions.</Text>

      <View style={s.form}>
        <FloatingLabelInput label="Email Address" icon="email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <Button title={loading ? 'Sending...' : 'Send Reset Instructions'} onPress={handleRequestReset} disabled={loading} />
      </View>

      <LinkButton title="← Back to Login" variant="secondary" onPress={() => handleNavigate('Login')} />

      {error ? <View style={s.errorBox}><Text style={s.errorText}>{error}</Text></View> : null}
    </ScreenLayout>
  );
}

const s = StyleSheet.create({
  logoRow: { alignItems: 'center', marginBottom: 24 },
  title: { fontSize: 30, fontWeight: '800', color: '#1E1B4B', textAlign: 'center', letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: '#6B7280', textAlign: 'center', marginTop: 4, marginBottom: 32, lineHeight: 22 },
  emailHighlight: { fontSize: 16, fontWeight: '700', color: '#6366F1', textAlign: 'center', marginTop: 4 },
  hint: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', marginTop: 24 },
  form: { width: '100%', marginBottom: 16 },
  errorBox: { backgroundColor: '#FEF2F2', borderRadius: 12, padding: 12, marginTop: 16, borderWidth: 1, borderColor: '#FECACA' },
  errorText: { color: '#DC2626', fontSize: 14, textAlign: 'center' },
});
