import React, { useEffect, useState } from 'react';
import { Platform, Alert, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
// Conditional import for web-only
const useNavigate = Platform.OS === 'web' ? require('react-router-dom').useNavigate : () => null;

// Import shared UI components (Lego pieces)
import {
  ScreenLayout,
  ContentSection,
  FloatingLabelInput,
  Button,
  GoogleButton,
  AccountNotExistsModal,
  GsPharmaLogo
} from '../sharedUI';

// Import shared logic hooks
import { useAuthForm } from '../sharedlogic/hooks/useAuthForm';
import { useAuthActions } from '../sharedlogic/hooks/useAuthActions';
import { useAuth } from '../../../context/AuthContext';

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  Home: undefined;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Platform-specific imports
const isWeb = Platform.OS === 'web';

export default function LoginScreen() {
  // Account not exists modal state
  const [showAccountNotExistsModal, setShowAccountNotExistsModal] = useState(false);
  const [userEmail, setUserEmail] = useState('');

  // Platform-specific navigation
  const navigation = isWeb ? null : useNavigation();
  const navigate = isWeb ? useNavigate() : null;

  // Use shared logic hooks
  const { formState, updateField, validateForm, getFormData } = useAuthForm('login');
  const { loading, error, handleLogin } = useAuthActions();
  const { googleSignIn, setUserState } = useAuth();

  useEffect(() => {
    console.log('LoginScreen rendered');
  }, []);

  // Modal handlers
  const handleCloseModal = () => {
    setShowAccountNotExistsModal(false);
    setUserEmail('');
  };

  const handleSignUpInstead = () => {
    handleCloseModal();
    handleNavigate('Register');
  };

  const handleTryDifferentAccount = async () => {
    handleCloseModal();
    // Force sign-out to show account picker again
    try {
      await GoogleSignin.signOut();
      await handleGoogleSignIn();
    } catch (error) {
      console.log('Error in handleTryDifferentAccount:', error);
      await handleGoogleSignIn();
    }
  };

  const handleSubmit = async () => {
    const validationError = validateForm();
    if (validationError) {
      // Handle validation error
      if (!isWeb) {
        Alert.alert('Error', validationError);
      }
      return;
    }

    await handleLogin(getFormData());
  };

  const handleNavigate = (screen: keyof RootStackParamList) => {
    if (isWeb) {
      navigate?.(`/${screen.toLowerCase()}`);
    } else {
      navigation?.navigate(screen);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      if (isWeb) {
        // Use web-specific Google auth
        const result = await googleSignIn();
        if (result?.isNewUser) {
          // Account doesn't exist - show modal
          console.log('⚠️ Account does not exist, showing warning modal');
          setUserEmail('this email address');
          setShowAccountNotExistsModal(true);
        }
        // If existing user, the googleSignIn already handled login
      } else {
        // Use mobile Google Sign-In
        await GoogleSignin.signOut();

        const userInfo = await GoogleSignin.signIn();
        const idToken = (userInfo as any).data?.idToken;

        if (!idToken) {
          console.log('ℹ️ User canceled Google Sign-In');
          return;
        }

        const email = (userInfo as any).data?.user?.email;

        try {
          const response = await axios.post(getApiUrl('/auth/google'), { idToken });
          const { user: loggedInUser, token, isNewUser } = response.data;

          if (isNewUser) {
            console.log('⚠️ Account does not exist, showing warning modal');
            setUserEmail(email || 'this email address');
            setShowAccountNotExistsModal(true);
            await GoogleSignin.signOut();
          } else {
            console.log('✅ Google Sign-In completed successfully');

            const { secureStorage } = require('../../../utils/secureStorage');
            await secureStorage.setItem('access_token', token);
            setUserState(loggedInUser);
            Alert.alert('Success', 'Welcome back to GSY Pharma!');
          }
        } catch (backendError: any) {
          if (backendError.response?.status === 400 || backendError.response?.status === 404) {
            console.log('⚠️ Account does not exist, showing warning modal');
            setUserEmail(email || 'this email address');
            setShowAccountNotExistsModal(true);
            await GoogleSignin.signOut();
          } else {
            throw backendError;
          }
        }
      }
    } catch (error: any) {
      // Check if it's a user cancellation error
      if (error.code === 'SIGN_IN_CANCELLED' || error.message?.includes('cancelled') || error.message?.includes('canceled')) {
        console.log('ℹ️ User canceled Google Sign-In');
        return; // Don't show error for user cancellation
      }

      console.error('❌ Google Sign-In error:', error);
      if (!isWeb) {
        Alert.alert('Error', error.message || 'Google Sign-In failed');
      }
    }
  };

  return (
    <ScreenLayout variant="auth" showLogo={false} plain>
      <ContentSection variant="header" spacing="small" style={styles.headerSection}>
        <View style={styles.headerContainer}>
          <GsPharmaLogo size={60} />
          <View style={styles.titleContainer}>
            <Text style={styles.welcomeTitle}>Welcome Back</Text>
            <Text style={styles.welcomeSubtitle}>Sign in to GSY Pharma</Text>
          </View>
        </View>
      </ContentSection>

      <ContentSection variant="form" spacing="small" style={styles.formCard}>
        <FloatingLabelInput
          label="Email Address"
          icon="email"
          value={formState.email}
          onChangeText={(value) => updateField('email', value)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <FloatingLabelInput
          label="Password"
          icon="lock"
          value={formState.password}
          onChangeText={(value) => updateField('password', value)}
          secureTextEntry
          autoCapitalize="none"
        />

        <TouchableOpacity 
          onPress={() => handleNavigate('ForgotPassword')} 
          style={styles.forgotBtn}
        >
          <Text style={styles.forgotText}>Forgot Password?</Text>
        </TouchableOpacity>

        <Button
          title="Sign In"
          loading={loading}
          onPress={handleSubmit}
          style={styles.signInBtn}
        />

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or continue with</Text>
          <View style={styles.dividerLine} />
        </View>

        <GoogleButton
          onPress={handleGoogleSignIn}
          loading={loading}
          style={styles.googleBtn}
        />

        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
      </ContentSection>

      <ContentSection variant="footer" spacing="small" style={styles.footerSection}>
        <TouchableOpacity onPress={() => handleNavigate('Register')} style={styles.footerLink}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Text style={styles.footerLinkText}>Sign Up</Text>
        </TouchableOpacity>
      </ContentSection>

      {/* Account Not Exists Modal */}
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

const styles = StyleSheet.create({
  headerSection: {
    marginBottom: 20,
  },
  headerContainer: {
    alignItems: 'center',
    width: '100%',
    paddingTop: 5,
  },
  titleContainer: {
    alignItems: 'center',
    marginTop: 12,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 20,
  },
  formCard: {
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
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 24,
    marginBottom: 16,
    justifyContent: 'center',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    marginHorizontal: 16,
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 10,
  },
  forgotText: {
    color: '#1D4ED8',
    fontSize: 14,
    fontWeight: '600',
  },
  signInBtn: {
    marginTop: 4,
    width: '100%',
  },
  googleBtn: {
    marginBottom: 0,
  },
  errorContainer: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    width: '100%',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
  },
  footerSection: {
    marginTop: 8,
  },
  footerLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
  },
  footerText: {
    color: '#64748b',
    fontSize: 15,
  },
  footerLinkText: {
    color: '#1E40AF',
    fontSize: 15,
    fontWeight: '700',
  },
});
