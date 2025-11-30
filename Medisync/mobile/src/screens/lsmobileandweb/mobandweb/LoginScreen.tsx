import React, { useEffect, useState } from 'react';
import { Platform, Alert, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
  Typography,
  FloatingLabelInput,
  Button,
  LinkButton,
  GoogleButton,
  AccountNotExistsModal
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
            Alert.alert('Success', 'Welcome back to MediSync!');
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
    <ScreenLayout variant="auth">
      <ContentSection variant="header" spacing="small">
        <View style={styles.headerContainer}>
          <View style={styles.iconContainer}>
            <Text style={styles.iconEmoji}>🏥</Text>
          </View>
          <Typography variant="h1" color="primary" align="center">
            Welcome Back
          </Typography>
          <Typography variant="subtitle" color="secondary" align="center">
            Sign in to MediSync
          </Typography>
        </View>
      </ContentSection>

      <ContentSection variant="form" spacing="small">
        {/* Google Sign-In at top for quick access */}
        <GoogleButton
          onPress={handleGoogleSignIn}
          loading={loading}
          style={styles.googleBtn}
        />
        
        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or continue with email</Text>
          <View style={styles.dividerLine} />
        </View>

        <FloatingLabelInput
          label="Email"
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
        <Button
          title="Sign In"
          loading={loading}
          onPress={handleSubmit}
          style={styles.signInBtn}
        />
      </ContentSection>

      <ContentSection variant="actions" spacing="small">
        <LinkButton
          title="Forgot Password?"
          variant="secondary"
          onPress={() => handleNavigate('ForgotPassword')}
        />
      </ContentSection>

      <ContentSection variant="footer" spacing="small">
        <TouchableOpacity onPress={() => handleNavigate('Register')} style={styles.footerLink}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Text style={styles.footerLinkText}>Sign Up</Text>
        </TouchableOpacity>
      </ContentSection>

      {error && (
        <ContentSection variant="footer" spacing="small">
          <Typography variant="caption" color="muted" align="center">
            {error}
          </Typography>
        </ContentSection>
      )}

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
  headerContainer: {
    alignItems: 'center',
    gap: 8,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  iconEmoji: {
    fontSize: 28,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginVertical: 8,
    justifyContent: 'center',
  },
  dividerLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    marginHorizontal: 20,
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  signInBtn: {
    marginTop: 16,
    width: '100%',
  },
  googleBtn: {
    marginBottom: 4,
  },
  footerLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: '#6b7280',
    fontSize: 14,
  },
  footerLinkText: {
    color: '#3B82F6',
    fontSize: 14,
    fontWeight: '600',
  },
});

// Add more social login options or branding enhancement below if needed.
