import React, { useState, useRef } from 'react';
import { Platform, Alert, View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
const useNavigate = Platform.OS === 'web' ? require('react-router-dom').useNavigate : () => null;
import {
  ScreenLayout,
  FloatingLabelInput,
  Button,
  LinkButton,
  GoogleButton,
  AccountExistsModal,
  TermsAndConditionsModal,
  GsPharmaLogo
} from '../sharedUI';

const isWeb = Platform.OS === 'web';

type RootStackParamList = { Login: undefined; Register: undefined; Home: undefined; };
type SignupStep = 'email' | 'verification' | 'password';

export default function RegisterScreen() {
  const [currentStep, setCurrentStep] = useState<SignupStep>('email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showAccountExistsModal, setShowAccountExistsModal] = useState(false);
  const [existingUserEmail, setExistingUserEmail] = useState('');
  const [googleIdToken, setGoogleIdToken] = useState<string | null>(null);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const confirmPasswordRef = useRef<TextInput>(null);

  const { initiateSignup, verifyEmail, completeSignup, googleSignIn, logout, user, setUserState, login } = useAuth();
  const navigation = isWeb ? null : useNavigation();
  const navigate = isWeb ? useNavigate() : null;

  const handleCloseModal = () => { setShowAccountExistsModal(false); setExistingUserEmail(''); };

  const handleLoginInstead = async () => {
    handleCloseModal();
    try {
      const { isNewUser } = await googleSignIn();
      if (!isNewUser) console.log('✅ User logged in with existing account');
    } catch (error) { console.error('Error:', error); setError('Failed to log in.'); }
  };

  const handleTryDifferentAccount = async () => {
    handleCloseModal();
    try { await GoogleSignin.signOut(); await handleGoogleSignUp(); }
    catch (e) { await handleGoogleSignUp(); }
  };

  const handleGoogleSignUp = async () => {
    setLoading(true); setError('');
    try {
      if (isWeb) {
        const result = await googleSignIn();
        if (result?.isNewUser) { if (navigate) navigate('/profile-completion'); }
        else { setExistingUserEmail('this email address'); setShowAccountExistsModal(true); }
        return;
      }
      await GoogleSignin.signOut();
      const userInfo = await GoogleSignin.signIn();
      const idToken = (userInfo as any).data?.idToken;
      if (!idToken) return;
      const googleEmail = userInfo.user?.email || (userInfo as any).data?.user?.email;

      let patientInfo = null;
      if (googleEmail) {
        try {
          const patientResponse = await fetch(getApiUrl(`/patient/check-email?email=${encodeURIComponent(googleEmail)}`));
          const patientData = await patientResponse.json();
          if (patientData.exists && patientData.patient) {
            patientInfo = patientData.patient;
            setEmail(googleEmail); setGoogleIdToken(idToken);
            const existingPatientData = {
              firstName: patientInfo.firstName || patientInfo.first_name || '',
              middleName: patientInfo.middleName || patientInfo.middle_name || '',
              lastName: patientInfo.lastName || patientInfo.last_name || '',
              phone: patientInfo.phone || patientInfo.phone_number || '',
              gender: patientInfo.gender || '',
              dateOfBirth: patientInfo.dateOfBirth || patientInfo.date_of_birth || '',
              address: patientInfo.address || ''
            };
            if (Platform.OS === 'web') localStorage.setItem('pendingPatientData', JSON.stringify(existingPatientData));
            else { const { secureStorage } = require('../../../utils/secureStorage'); await secureStorage.setItem('pendingPatientData', JSON.stringify(existingPatientData)); }
            const response = await axios.post(getApiUrl('/auth/google'), { idToken, patientInfo: existingPatientData });
            const { user: loggedInUser, token } = response.data;
            if (Platform.OS === 'web') { localStorage.setItem('access_token', token); localStorage.setItem('user', JSON.stringify(loggedInUser)); }
            else { const { secureStorage } = require('../../../utils/secureStorage'); await secureStorage.setItem('access_token', token); }
            setUserState(loggedInUser); setGoogleIdToken(null);
            if (isWeb && navigate) navigate('/profile-completion');
            else if (navigation) navigation.navigate('ProfileCompletion' as never);
            return;
          }
        } catch (err) { /* continue normal flow */ }
      }

      const response = await axios.post(getApiUrl('/auth/google'), { idToken });
      const { user: loggedInUser, token, isNewUser } = response.data;
      if (isNewUser) {
        try {
          // Store google data for profile completion pre-fill
          const googleData = {
            firstName: userInfo.user?.givenName || (userInfo as any).data?.user?.givenName || '',
            lastName: userInfo.user?.familyName || (userInfo as any).data?.user?.familyName || '',
            email: googleEmail || ''
          };
          console.log('🔍 [Register] Storing Google Data for pre-fill:', googleData);
          if (Platform.OS === 'web') { 
            localStorage.setItem('access_token', token); 
            localStorage.setItem('user', JSON.stringify(loggedInUser)); 
            localStorage.setItem('pendingGoogleData', JSON.stringify(googleData));
          }
          else { 
            const { secureStorage } = require('../../../utils/secureStorage'); 
            await secureStorage.setItem('access_token', token); 
            await secureStorage.setItem('pendingGoogleData', JSON.stringify(googleData));
          }
          setUserState({ ...loggedInUser, profile_completed: false });
          if (!isWeb) Alert.alert('Success', 'Welcome to GYS Pharma!');
          else navigate?.('/');
        } catch (e) { setError('Sign-up successful but failed to log in.'); }
      } else {
        setExistingUserEmail(loggedInUser.email); setShowAccountExistsModal(true); await GoogleSignin.signOut();
      }
    } catch (error: any) {
      if (error.code === 'SIGN_IN_CANCELLED' || error.message?.includes('cancelled') || error.message?.includes('canceled')) return;
      setError(error.message || 'Google sign-up failed');
      if (!isWeb) Alert.alert('Error', error.message || 'Google sign-up failed');
    } finally { setLoading(false); }
  };

  const handleRegister = async (data: { email: string; password?: string; confirmPassword?: string; verificationCode?: string; }) => {
    setLoading(true); setError('');
    try {
      if (currentStep === 'email') {
        await initiateSignup(data.email); setCurrentStep('verification');
        if (!isWeb) Alert.alert('Success', 'Verification code sent to your email');
      } else if (currentStep === 'verification') {
        if (!data.verificationCode) throw new Error('Verification code is required');
        await verifyEmail(data.verificationCode); setCurrentStep('password');
        if (!isWeb) Alert.alert('Success', 'Email verified! Now create your password');
      } else if (currentStep === 'password') {
        if (!data.password || !data.confirmPassword) throw new Error('Please fill in all password fields');
        if (data.password !== data.confirmPassword) throw new Error('Passwords do not match');
        if (data.password.length < 6) throw new Error('Password must be at least 6 characters long');
        if (!data.verificationCode) throw new Error('Verification code is required');
        await completeSignup(data.verificationCode, data.password);
        try {
          await login({ email: data.email, password: data.password });
          if (!isWeb) Alert.alert('Account Created!', 'Please complete your profile.');
        } catch (loginError: any) {
          setError('Account created but failed to log in automatically.');
          if (!isWeb) Alert.alert('Account Created!', 'Please try logging in manually.');
        }
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred'); if (!isWeb) Alert.alert('Error', err.message);
    } finally { setLoading(false); }
  };

  const getTitle = () => {
    switch (currentStep) {
      case 'email': return 'Create Account';
      case 'verification': return 'Verify Email';
      case 'password': return 'Set Password';
    }
  };

  const getSubtitle = () => {
    switch (currentStep) {
      case 'email': return 'Join GSY Pharma today';
      case 'verification': return `Enter the 6-digit code sent to ${email}`;
      case 'password': return 'Choose a strong password';
    }
  };

  return (
    <ScreenLayout variant="auth">
      {/* Logo */}
      <View style={s.logoRow}>
        <GsPharmaLogo size={56} />
      </View>

      {/* Title */}
      <Text style={s.title}>{getTitle()}</Text>
      <Text style={s.subtitle}>{getSubtitle()}</Text>

      {/* Step dots */}
      <View style={s.stepRow}>
        {['email', 'verification', 'password'].map((step, i) => (
          <View key={step} style={s.stepItem}>
            <View style={[s.dot, i <= ['email', 'verification', 'password'].indexOf(currentStep) ? s.dotActive : s.dotInactive]} />
            {i < 2 && <View style={[s.line, i < ['email', 'verification', 'password'].indexOf(currentStep) ? s.lineActive : s.lineInactive]} />}
          </View>
        ))}
      </View>

      {/* Form */}
      <View style={s.form}>
        {currentStep === 'email' && (
          <>
            <FloatingLabelInput label="Email Address" icon="email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} returnKeyType="next" onSubmitEditing={() => handleRegister({ email })} />
            <Button title={loading ? 'Sending...' : 'Continue with Email'} variant="primary" onPress={() => handleRegister({ email })} disabled={loading || !email} />
            <View style={s.divider}>
              <View style={s.dividerLine} />
              <Text style={s.dividerText}>OR</Text>
              <View style={s.dividerLine} />
            </View>
            <GoogleButton title="Sign up with Google" onPress={handleGoogleSignUp} loading={loading} />
            <View style={s.termsRow}>
              <Text style={s.termsText}>By continuing, you agree to our </Text>
              <TouchableOpacity onPress={() => setShowTermsModal(true)} activeOpacity={0.7}>
                <Text style={s.termsLink}>Terms & Conditions</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {currentStep === 'verification' && (
          <>
            <FloatingLabelInput label="Verification Code" icon="verified-user" value={verificationCode} onChangeText={setVerificationCode} keyboardType="numeric" maxLength={6} autoCapitalize="none" returnKeyType="done" onSubmitEditing={() => handleRegister({ email, verificationCode })} />
            <Button title={loading ? 'Verifying...' : 'Verify Code'} variant="primary" onPress={() => handleRegister({ email, verificationCode })} disabled={loading || !verificationCode} />
            <LinkButton title="← Back to Email" onPress={() => setCurrentStep('email')} disabled={loading} />
          </>
        )}

        {currentStep === 'password' && (
          <>
            <FloatingLabelInput label="Password" icon="lock" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" returnKeyType="next" onSubmitEditing={() => confirmPasswordRef.current?.focus()} blurOnSubmit={false} />
            <FloatingLabelInput label="Confirm Password" icon="lock-outline" ref={confirmPasswordRef} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry autoCapitalize="none" returnKeyType="done" onSubmitEditing={() => handleRegister({ email, verificationCode, password, confirmPassword })} />
            <Button title={loading ? 'Creating...' : 'Create Account'} variant="primary" onPress={() => handleRegister({ email, verificationCode, password, confirmPassword })} disabled={loading || !password || !confirmPassword} />
            <LinkButton title="← Back to Verification" onPress={() => setCurrentStep('verification')} disabled={loading} />
          </>
        )}

        {error ? <View style={s.errorBox}><Text style={s.errorText}>{error}</Text></View> : null}
      </View>

      {/* Footer */}
      <TouchableOpacity onPress={() => { if (isWeb) navigate?.('/login'); else navigation?.navigate('Login'); }} style={s.footerRow}>
        <Text style={s.footerText}>Already have an account? </Text>
        <Text style={s.footerLink}>Sign In</Text>
      </TouchableOpacity>

      <AccountExistsModal visible={showAccountExistsModal} onClose={handleCloseModal} onLogin={handleLoginInstead} onTryDifferentAccount={handleTryDifferentAccount} userEmail={existingUserEmail} />
      <TermsAndConditionsModal visible={showTermsModal} onClose={() => setShowTermsModal(false)} />
    </ScreenLayout>
  );
}

const s = StyleSheet.create({
  logoRow: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1E3A8A',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 24,
    lineHeight: 22,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  dotActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
    transform: [{ scale: 1.2 }],
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
  dotInactive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D1D5DB',
  },
  line: {
    width: 40,
    height: 3,
    marginHorizontal: 2,
    borderRadius: 1.5,
  },
  lineActive: {
    backgroundColor: '#2563EB',
  },
  lineInactive: {
    backgroundColor: '#E5E7EB',
  },
  form: {
    width: '100%',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    marginHorizontal: 14,
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
  },
  termsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
    flexWrap: 'wrap',
    paddingHorizontal: 10,
  },
  termsText: {
    color: '#6B7280',
    fontSize: 13,
    textAlign: 'center',
  },
  termsLink: {
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
    paddingVertical: 8,
  },
  footerText: {
    color: '#6B7280',
    fontSize: 15,
  },
  footerLink: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '700',
  },
});
