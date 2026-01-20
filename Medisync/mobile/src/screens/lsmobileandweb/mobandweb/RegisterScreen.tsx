import React, { useState, useEffect } from 'react';
import { Platform, Alert, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
// Conditional import for web-only
const useNavigate = Platform.OS === 'web' ? require('react-router-dom').useNavigate : () => null;
import {
  ScreenLayout,
  ContentSection,
  Typography,
  FloatingLabelInput,
  Button,
  LinkButton,
  GoogleButton,
  AccountExistsModal,
  TermsAndConditionsModal
} from '../sharedUI';

// Platform-specific imports
const isWeb = Platform.OS === 'web';

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Home: undefined;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Add info fields
// const [firstName, setFirstName] = useState(''); // Moved inside
// const [lastName, setLastName] = useState(''); // Moved inside
// const [phone, setPhone] = useState(''); // Moved inside
// const [address, setAddress] = useState(''); // Moved inside
// const [infoStepLocked, setInfoStepLocked] = useState(false); // Moved inside

// Prefill on email lookup
// useEffect(() => { // Moved inside
//   if (currentStep === 'email' && email && email.includes('@')) {
//     fetch(getApiUrl(`/patient/check-email?email=${encodeURIComponent(email)}`))
//       .then(resp => resp.json())
//       .then(data => {
//         if (data.exists && data.patient) {
//           setFirstName(data.patient.first_name || '');
//           setLastName(data.patient.last_name || '');
//           setPhone(data.patient.phone || '');
//           setAddress(data.patient.address || '');
//           setInfoStepLocked(!!data.patient && data.patient.user_id == null);
//         } else {
//           setFirstName(''); setLastName(''); setPhone(''); setAddress(''); setInfoStepLocked(false);
//         }
//       });
//   }
// }, [currentStep, email]);

// Add render logic for info step
// const renderInfoStep = () => ( // Moved inside
//   <ContentSection variant="form" spacing="large">
//     <Input placeholder="First Name" value={firstName} onChangeText={setFirstName} editable={!infoStepLocked} />
//     <Input placeholder="Last Name" value={lastName} onChangeText={setLastName} editable={!infoStepLocked} />
//     <Input placeholder="Phone (optional)" value={phone} onChangeText={setPhone} editable={!infoStepLocked} />
//     <Input placeholder="Address (optional)" value={address} onChangeText={setAddress} editable={!infoStepLocked} />
//     {infoStepLocked ? <Text style={{ color: '#888', marginVertical: 6 }}>Info entered by staff—complete sign up to access your records.</Text> : null}
//     <Button
//       title="Continue"
//       onPress={() => setCurrentStep('password')}
//       disabled={loading || !firstName || !lastName}
//     />
//     <LinkButton
//       title="← Back to Email"
//       variant="secondary"
//       onPress={() => setCurrentStep('email')}
//       disabled={loading}
//     />
//   </ContentSection>
// );

// Update step flow logic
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

  const { initiateSignup, verifyEmail, completeSignup, googleSignIn, logout, user, setUserState, login } = useAuth();
  const navigation = isWeb ? null : useNavigation();
  const navigate = isWeb ? useNavigate() : null;



  // Modal handlers
  const handleCloseModal = () => {
    setShowAccountExistsModal(false);
    setExistingUserEmail('');
  };

  const handleLoginInstead = async () => {
    handleCloseModal();
    // User wants to log in with the existing account
    // We need to call the Google Sign-In again to log them in properly
    try {
      console.log('🔄 User wants to log in with existing account');
      const { isNewUser } = await googleSignIn();

      if (!isNewUser) {
        // Successfully logged in with existing account
        console.log('✅ User logged in with existing account');
        // Navigation will happen automatically when auth context updates
        // The RootNavigator will detect isAuthenticated=true and show the appropriate screens
      }
    } catch (error) {
      console.error('Error logging in with existing account:', error);
      setError('Failed to log in. Please try again.');
    }
  };

  const handleTryDifferentAccount = async () => {
    handleCloseModal();
    // User wants to try a different Google account
    // Force sign-out again to ensure picker appears
    try {
      console.log('🔄 User wants different account - forcing sign-out...');
      await GoogleSignin.signOut();
      // Now trigger the sign-up flow again
      await handleGoogleSignUp();
    } catch (error) {
      console.log('Error in handleTryDifferentAccount:', error);
      // Fallback - just try the sign-up flow
      await handleGoogleSignUp();
    }
  };

  const handleGoogleSignUp = async () => {
    setLoading(true);
    setError('');

    try {
      if (isWeb) {
        // Use web-specific Google auth
        const result = await googleSignIn();
        if (result?.isNewUser) {
          // New user - navigate to profile completion or dashboard
          console.log('✅ Google Sign-Up completed successfully');
          if (navigate) {
            navigate('/profile-completion');
          }
        } else {
          // Existing user - show modal
          console.log('⚠️ Account already exists, showing warning modal');
          setExistingUserEmail('this email address');
          setShowAccountExistsModal(true);
        }
        return;
      }

      // 🔥 FORCE SIGN-OUT FIRST - This ensures the Google picker always appears!
      console.log('🔄 Forcing Google Sign-Out to show account picker...');
      await GoogleSignin.signOut();

      // Get Google account info WITHOUT logging in yet
      const userInfo = await GoogleSignin.signIn();
      const idToken = (userInfo as any).data?.idToken;

      if (!idToken) {
        // User likely canceled the sign-in process - this is not an error
        console.log('ℹ️ User canceled Google Sign-In');
        return; // Just return without showing an error
      }

      // Check if patient exists with this email before Google signup
      const googleEmail = userInfo.user?.email || (userInfo as any).data?.user?.email;

      let patientInfo = null;
      if (googleEmail) {
        try {
          const patientResponse = await fetch(getApiUrl(`/patient/check-email?email=${encodeURIComponent(googleEmail)}`));
          const patientData = await patientResponse.json();

          if (patientData.exists && patientData.patient) {
            patientInfo = patientData.patient;

            // Store patient data and Google token for profile completion
            setEmail(googleEmail);
            setGoogleIdToken(idToken);

            // Store patient data in a way that ProfileCompletionScreen can access it
            // We'll pass this data to the profile completion screen
            const existingPatientData = {
              firstName: patientInfo.firstName || patientInfo.first_name || '',
              middleName: patientInfo.middleName || patientInfo.middle_name || '',
              lastName: patientInfo.lastName || patientInfo.last_name || '',
              phone: patientInfo.phone || patientInfo.phone_number || '',
              gender: patientInfo.gender || '',
              dateOfBirth: patientInfo.dateOfBirth || patientInfo.date_of_birth || '',
              address: patientInfo.address || ''
            };

            console.log('🔍 Patient data from API:', patientInfo);
            console.log('🔍 Existing patient data being sent to Google auth:', existingPatientData);

            // Store in a way that ProfileCompletionScreen can access
            if (Platform.OS === 'web') {
              localStorage.setItem('pendingPatientData', JSON.stringify(existingPatientData));
            } else {
              const { secureStorage } = require('../../../utils/secureStorage');
              await secureStorage.setItem('pendingPatientData', JSON.stringify(existingPatientData));
            }

            // Complete Google signup immediately and go to profile completion
            const response = await axios.post(getApiUrl('/auth/google'), {
              idToken,
              patientInfo: existingPatientData
            });
            const { user: loggedInUser, token, isNewUser } = response.data;

            // Store token and update auth context
            if (Platform.OS === 'web') {
              localStorage.setItem('access_token', token);
              localStorage.setItem('user', JSON.stringify(loggedInUser));
            } else {
              const { secureStorage } = require('../../../utils/secureStorage');
              await secureStorage.setItem('access_token', token);
            }

            setUserState(loggedInUser);
            setGoogleIdToken(null); // Clear the token

            // Navigate directly to profile completion
            if (isWeb && navigate) {
              navigate('/profile-completion');
            } else if (navigation) {
              navigation.navigate('ProfileCompletion' as never);
            }
            return;
          }
        } catch (err) {
          // No existing patient found, continue with normal flow
        }
      }

      // If no patient found, proceed with normal Google signup
      const response = await axios.post(getApiUrl('/auth/google'), { idToken });
      const { user: loggedInUser, token, isNewUser } = response.data;

      if (isNewUser) {
        // New user - successful signup
        console.log('✅ Google Sign-Up completed successfully');

        // Store token and update auth context properly
        try {
          // Store token
          if (Platform.OS === 'web') {
            localStorage.setItem('access_token', token);
            localStorage.setItem('user', JSON.stringify(loggedInUser));
          } else {
            const { secureStorage } = require('../../../utils/secureStorage');
            await secureStorage.setItem('access_token', token);
          }

          // Update auth context state - mark profile as incomplete for new Google users
          const userWithIncompleteProfile = { ...loggedInUser, profile_completed: false };
          setUserState(userWithIncompleteProfile);

          if (!isWeb) {
            Alert.alert('Success', 'Welcome to GYS Pharma! You are now signed up.');
            // Navigation will happen automatically when auth context updates
            // The RootNavigator will detect isAuthenticated=true and show the appropriate screens
          } else {
            // For web, navigate to root (which will show the appropriate dashboard)
            navigate?.('/');
          }
        } catch (error) {
          console.error('Error setting up user session:', error);
          setError('Sign-up successful but failed to log in. Please try logging in manually.');
        }
      } else {
        // Existing user - show modal BEFORE they get logged in
        console.log('⚠️ Account already exists, showing warning modal');
        setExistingUserEmail(loggedInUser.email);
        setShowAccountExistsModal(true);

        // Sign out the user since we don't want them logged in yet
        await GoogleSignin.signOut();
      }
    } catch (error: any) {
      // Check if it's a user cancellation error
      if (error.code === 'SIGN_IN_CANCELLED' || error.message?.includes('cancelled') || error.message?.includes('canceled')) {
        console.log('ℹ️ User canceled Google Sign-In');
        return; // Don't show error for user cancellation
      }

      const errorMessage = error.message || 'Google sign-up failed';
      setError(errorMessage);
      if (!isWeb) {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (data: {
    email: string;
    password?: string;
    confirmPassword?: string;
    verificationCode?: string;
  }) => {
    setLoading(true);
    setError('');

    try {
      if (currentStep === 'email') {
        await initiateSignup(data.email);
        setCurrentStep('verification');
        const successMsg = 'Verification code sent to your email';
        if (isWeb) {
          setError(''); // Clear any previous errors
          // For web, we could show a success message differently
        } else {
          Alert.alert('Success', successMsg);
        }
      } else if (currentStep === 'verification') {
        if (!data.verificationCode) {
          throw new Error('Verification code is required');
        }
        await verifyEmail(data.verificationCode);
        setCurrentStep('password');
        const successMsg = 'Email verified! Now create your password';
        if (isWeb) {
          setError('');
        } else {
          Alert.alert('Success', successMsg);
        }
      } else if (currentStep === 'password') {
        if (!data.password || !data.confirmPassword) {
          throw new Error('Please fill in all password fields');
        }
        if (data.password !== data.confirmPassword) {
          throw new Error('Passwords do not match');
        }
        if (data.password.length < 6) {
          throw new Error('Password must be at least 6 characters long');
        }
        if (!data.verificationCode) {
          throw new Error('Verification code is required');
        }

        await completeSignup(data.verificationCode, data.password);

        // After successful signup, automatically log in the user
        // This will redirect them to ProfileCompletionScreen (same as Google signup)
        try {
          await login({ email: data.email, password: data.password });

          const successMsg = 'Account created successfully! Please complete your profile.';

          if (isWeb) {
            setError('');
            // The auth context will handle the redirect to profile completion
            // The RootNavigator will detect isAuthenticated=true and show ProfileCompletionScreen
          } else {
            Alert.alert('Account Created!', successMsg);
            // Navigation will happen automatically when auth context updates
            // The RootNavigator will detect isAuthenticated=true and show the appropriate screens
          }
        } catch (loginError: any) {
          // If auto-login fails, show error but account was created
          console.error('Auto-login failed after signup:', loginError);
          const errorMessage = 'Account created but failed to log in automatically. Please try logging in manually.';
          setError(errorMessage);
          if (!isWeb) {
            Alert.alert('Account Created!', errorMessage);
          }
        }
      }
    } catch (err: any) {
      const errorMessage = err.message || 'An error occurred during registration';
      setError(errorMessage);
      if (!isWeb) {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    switch (currentStep) {
      case 'email': return 'Join GYS Pharma';
      case 'verification': return 'Verify Your Email';
      case 'password': return 'Set Your Password';
      default: return 'Sign Up';
    }
  };

  const getSubtitle = () => {
    switch (currentStep) {
      case 'email': return 'Create your account to access healthcare services';
      case 'verification': return `We've sent a 6-digit verification code to ${email}`;
      case 'password': return 'Create a strong password to secure your account';
      default: return '';
    }
  };

  const renderEmailStep = () => (
    <ContentSection variant="form" spacing="small">
      {/* Google Sign-Up at top for quick access */}
      <GoogleButton
        title="Sign up with Google"
        onPress={handleGoogleSignUp}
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
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Button
        title={loading ? 'Sending...' : 'Continue with Email'}
        variant="secondary"
        onPress={() => handleRegister({ email })}
        disabled={loading || !email}
        style={styles.buttonFullWidth}
      />
      
      <View style={styles.termsContainer}>
        <Text style={styles.termsText}>By continuing, you agree to our </Text>
        <TouchableOpacity onPress={() => setShowTermsModal(true)}>
          <Text style={styles.termsLink}>Terms and Conditions</Text>
        </TouchableOpacity>
      </View>
    </ContentSection>
  );

  const renderVerificationStep = () => (
    <ContentSection variant="form" spacing="small">
      <FloatingLabelInput
        label="Verification Code"
        icon="verified-user"
        value={verificationCode}
        onChangeText={setVerificationCode}
        keyboardType="numeric"
        maxLength={6}
        autoCapitalize="none"
      />

      <Button
        title={loading ? 'Verifying...' : 'Verify Code'}
        onPress={() => handleRegister({ email, verificationCode })}
        disabled={loading || !verificationCode}
      />

      <LinkButton
        title="← Back to Email"
        variant="secondary"
        onPress={() => setCurrentStep('email')}
        disabled={loading}
      />
    </ContentSection>
  );


  const renderPasswordStep = () => (
    <ContentSection variant="form" spacing="small">
      <FloatingLabelInput
        label="Password"
        icon="lock"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      <FloatingLabelInput
        label="Confirm Password"
        icon="lock-outline"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoCapitalize="none"
      />

      <Button
        title={loading ? 'Creating Account...' : 'Create Account'}
        onPress={() => handleRegister({ email, verificationCode, password, confirmPassword })}
        disabled={loading || !password || !confirmPassword}
      />

      <LinkButton
        title="← Back to Verification"
        variant="secondary"
        onPress={() => setCurrentStep('verification')}
        disabled={loading}
      />
    </ContentSection>
  );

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
      textAlign: 'center',
    },
    welcomeSubtitle: {
      fontSize: 15,
      color: '#64748b',
      textAlign: 'center',
      lineHeight: 22,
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
    emailInput: {
      marginBottom: 20,
      width: '100%',
    },
    buttonFullWidth: {
      width: '100%',
      marginTop: 8,
    },
    footer: {
      paddingBottom: 24,
    },
    termsContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: 20,
      marginBottom: 4,
      flexWrap: 'wrap',
    },
    termsText: {
      color: '#64748b',
      fontSize: 13,
    },
    termsLink: {
      color: '#10B981',
      fontSize: 13,
      fontWeight: '600',
    },
    googleBtn: {
      marginBottom: 0,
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

  return (
    <ScreenLayout variant="form">
      <ContentSection variant="header" spacing="small">
        <View style={styles.headerContainer}>
          {/* Logo Icon */}
          <View style={styles.logoIcon}>
            <Text style={styles.logoText}>G</Text>
          </View>
          <Text style={styles.welcomeTitle}>{getTitle()}</Text>
          <Text style={styles.welcomeSubtitle}>{getSubtitle()}</Text>
        </View>
      </ContentSection>

      {currentStep === 'email' && renderEmailStep()}
      {currentStep === 'verification' && renderVerificationStep()}
      {currentStep === 'password' && renderPasswordStep()}

      {error && (
        <ContentSection variant="footer" spacing="medium">
          <Typography variant="caption" color="muted" align="center">
            {error}
          </Typography>
        </ContentSection>
      )}

      <ContentSection variant="footer" spacing="medium">
        <TouchableOpacity 
          onPress={() => {
            if (isWeb) {
              navigate?.('/login');
            } else {
              navigation?.navigate('Login');
            }
          }} 
          style={styles.footerLink}
        >
          <Text style={styles.footerText}>Already have an account? </Text>
          <Text style={styles.footerLinkText}>Sign In</Text>
        </TouchableOpacity>
      </ContentSection>

      {/* Account Exists Modal */}
      <AccountExistsModal
        visible={showAccountExistsModal}
        onClose={handleCloseModal}
        onLogin={handleLoginInstead}
        onTryDifferentAccount={handleTryDifferentAccount}
        userEmail={existingUserEmail}
      />

      {/* Terms and Conditions Modal */}
      <TermsAndConditionsModal
        visible={showTermsModal}
        onClose={() => setShowTermsModal(false)}
      />
    </ScreenLayout>
  );
}

