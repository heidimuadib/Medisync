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
            Alert.alert('Success', 'Welcome back to GYS Pharma!');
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
          {/* Logo Icon */}
          <View style={styles.logoIcon}>
            <Text style={styles.logoText}>G</Text>
          </View>
          <Text style={styles.welcomeTitle}>Welcome Back</Text>
          <Text style={styles.welcomeSubtitle}>Sign in to GYS Pharma</Text>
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
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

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
        
        {/* Forgot Password inline */}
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
      </ContentSection>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <ContentSection variant="footer" spacing="small">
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
  headerContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  logoIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    marginBottom: 20,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  logoText: {
    fontSize: 36,
    fontWeight: '800',
    color: '#ffffff',
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  welcomeSubtitle: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    fontWeight: '500',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginVertical: 20,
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
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: 4,
    marginBottom: 8,
  },
  forgotText: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '600',
  },
  signInBtn: {
    marginTop: 8,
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
    color: '#10B981',
    fontSize: 15,
    fontWeight: '700',
  },
});

// Add more social login options or branding enhancement below if needed.
