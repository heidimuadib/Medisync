import React, { useEffect, useState, useRef } from 'react';
import { Platform, Alert, View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import { MaterialIcons } from '@expo/vector-icons';
const useNavigate = Platform.OS === 'web' ? require('react-router-dom').useNavigate : () => null;

import {
  ScreenLayout,
  FloatingLabelInput,
  Button,
  GoogleButton,
  AccountNotExistsModal,
  GsPharmaLogo
} from '../sharedUI';

import { useAuthForm } from '../sharedlogic/hooks/useAuthForm';
import { useAuthActions } from '../sharedlogic/hooks/useAuthActions';
import { useAuth } from '../../../context/AuthContext';
import { secureStorage } from '../../../utils/secureStorage';

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  Home: undefined;
};

const isWeb = Platform.OS === 'web';

export default function LoginScreen() {
  const [showAccountNotExistsModal, setShowAccountNotExistsModal] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const navigation = isWeb ? null : useNavigation();
  const navigate = isWeb ? useNavigate() : null;

  const { formState, updateField, validateForm, getFormData } = useAuthForm('login');
  const { loading, error, handleLogin } = useAuthActions();
  const { googleSignIn, setUserState } = useAuth();

  const passwordRef = useRef<TextInput>(null);

  useEffect(() => {
    const loadSavedEmail = async () => {
      try {
        const savedEmail = await secureStorage.getItem('remember_email');
        if (savedEmail) {
          updateField('email', savedEmail);
          setRememberMe(true);
        }
      } catch (error) {
        console.error('Error loading saved email:', error);
      }
    };
    loadSavedEmail();
  }, []);

  useEffect(() => { console.log('LoginScreen rendered'); }, []);

  const handleCloseModal = () => { setShowAccountNotExistsModal(false); setUserEmail(''); };
  const handleSignUpInstead = () => { handleCloseModal(); handleNavigate('Register'); };
  const handleTryDifferentAccount = async () => {
    handleCloseModal();
    try { await GoogleSignin.signOut(); await handleGoogleSignIn(); }
    catch (e) { console.log('Error:', e); await handleGoogleSignIn(); }
  };

  const handleSubmit = async () => {
    const validationError = validateForm();
    if (validationError) { if (!isWeb) Alert.alert('Error', validationError); return; }
    
    const success = await handleLogin(getFormData());
    
    if (success) {
      if (rememberMe) {
        await secureStorage.setItem('remember_email', formState.email);
      } else {
        await secureStorage.removeItem('remember_email');
      }
    }
  };

  const handleNavigate = (screen: keyof RootStackParamList) => {
    if (isWeb) navigate?.(`/${screen.toLowerCase()}`);
    else navigation?.navigate(screen);
  };

  const handleGoogleSignIn = async () => {
    try {
      if (isWeb) {
        const result = await googleSignIn();
        if (result?.isNewUser) { setUserEmail('this email address'); setShowAccountNotExistsModal(true); }
      } else {
        await GoogleSignin.signOut();
        const userInfo = await GoogleSignin.signIn();
        const idToken = (userInfo as any).data?.idToken;
        if (!idToken) { console.log('ℹ️ User canceled'); return; }
        const email = (userInfo as any).data?.user?.email;
        try {
          const response = await axios.post(getApiUrl('/auth/google'), { idToken });
          const { user: loggedInUser, token, isNewUser } = response.data;
          if (isNewUser) {
            setUserEmail(email || 'this email address'); 
            
            // Store google data for profile completion pre-fill
            const googleData = {
              firstName: (userInfo as any).user?.givenName || (userInfo as any).data?.user?.givenName || '',
              lastName: (userInfo as any).user?.familyName || (userInfo as any).data?.user?.familyName || '',
              email: email || ''
            };
            console.log('🔍 [Login] Storing Google Data for pre-fill:', googleData);
            
            if (isWeb) {
               localStorage.setItem('pendingGoogleData', JSON.stringify(googleData));
            } else {
               const { secureStorage } = require('../../../utils/secureStorage');
               await secureStorage.setItem('pendingGoogleData', JSON.stringify(googleData));
            }

            setShowAccountNotExistsModal(true); 
            await GoogleSignin.signOut();
          } else {
            const { secureStorage } = require('../../../utils/secureStorage');
            await secureStorage.setItem('access_token', token); setUserState(loggedInUser);
            Alert.alert('Success', 'Welcome back to GSY Pharma!');
          }
        } catch (backendError: any) {
          if (backendError.response?.status === 400 || backendError.response?.status === 404) {
            setUserEmail(email || 'this email address'); setShowAccountNotExistsModal(true); await GoogleSignin.signOut();
          } else throw backendError;
        }
      }
    } catch (error: any) {
      if (error.code === 'SIGN_IN_CANCELLED' || error.message?.includes('cancelled') || error.message?.includes('canceled')) return;
      console.error('❌ Google Sign-In error:', error);
      if (!isWeb) Alert.alert('Error', error.message || 'Google Sign-In failed');
    }
  };

  return (
    <ScreenLayout variant="auth">
      {/* Logo */}
      <View style={s.logoRow}>
        <GsPharmaLogo size={56} />
      </View>

      {/* Title */}
      <Text style={s.title}>Welcome Back</Text>
      <Text style={s.subtitle}>Sign in to continue</Text>

      {/* Form */}
      <View style={s.form}>
        <FloatingLabelInput
          label="Email Address"
          icon="email"
          value={formState.email}
          onChangeText={(v) => updateField('email', v)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          blurOnSubmit={false}
        />
        <FloatingLabelInput
          label="Password"
          icon="lock"
          ref={passwordRef}
          value={formState.password}
          onChangeText={(v) => updateField('password', v)}
          secureTextEntry
          autoCapitalize="none"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />

        <View style={s.optionsRow}>
          <TouchableOpacity
            style={s.checkboxContainer}
            onPress={() => setRememberMe(!rememberMe)}
            activeOpacity={0.7}
          >
            <MaterialIcons
              name={rememberMe ? "check-box" : "check-box-outline-blank"}
              size={22}
              color={rememberMe ? "#2563EB" : "#9CA3AF"}
            />
            <Text style={s.checkboxText}>Remember me</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => handleNavigate('ForgotPassword')}>
            <Text style={s.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>

        <Button title="Sign In" loading={loading} onPress={handleSubmit} />

        {/* Divider */}
        <View style={s.divider}>
          <View style={s.dividerLine} />
          <Text style={s.dividerText}>OR</Text>
          <View style={s.dividerLine} />
        </View>

        <GoogleButton onPress={handleGoogleSignIn} loading={loading} />

        {error ? (
          <View style={s.errorBox}>
            <Text style={s.errorText}>{error}</Text>
          </View>
        ) : null}
      </View>

      {/* Footer */}
      <TouchableOpacity onPress={() => handleNavigate('Register')} style={s.footerRow}>
        <Text style={s.footerText}>Don't have an account? </Text>
        <Text style={s.footerLink}>Sign Up</Text>
      </TouchableOpacity>

      <AccountNotExistsModal
        visible={showAccountNotExistsModal}
        onClose={handleCloseModal}
        onSignUp={handleSignUpInstead}
        onTryDifferentAccount={handleTryDifferentAccount}
        userEmail={userEmail}
      />
    </ScreenLayout>
  );
}

const s = StyleSheet.create({
  logoRow: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 30,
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
    marginBottom: 32,
  },
  form: {
    width: '100%',
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: -4,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },
  forgotText: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '600',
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
