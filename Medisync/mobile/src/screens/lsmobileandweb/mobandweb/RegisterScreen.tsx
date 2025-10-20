import React, { useState, useEffect } from 'react';
import { Platform, Alert, View, Text } from 'react-native';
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
  Input, 
  Button, 
  LinkButton,
  AccountExistsModal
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
type SignupStep = 'email' | 'verification' | 'info' | 'password';
// make sure after successful code verification, call setCurrentStep('info')
// Render info step after verification
// top-level JSX: {currentStep === 'info' && renderInfoStep()} // Moved inside

export default function RegisterScreen() {
  const [currentStep, setCurrentStep] = useState<SignupStep>('email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [infoStepLocked, setInfoStepLocked] = useState(false);
  const [showAccountExistsModal, setShowAccountExistsModal] = useState(false);
  const [existingUserEmail, setExistingUserEmail] = useState('');
  const [googleIdToken, setGoogleIdToken] = useState<string | null>(null);

  const { initiateSignup, verifyEmail, completeSignup, googleSignIn, logout, user, setUserState } = useAuth();
  const navigation = isWeb ? null : useNavigation();
  const navigate = isWeb ? useNavigate() : null;


  useEffect(() => {
    const shouldFetch = (currentStep === 'email' || currentStep === 'info');
    if (shouldFetch && email && email.includes('@')) {
      fetch(getApiUrl(`/patient/check-email?email=${encodeURIComponent(email)}`))
        .then(resp => resp.json())
        .then(data => {
          if (data.exists && data.patient) {
            const p = data.patient;
            setFirstName(p.firstName || p.first_name || '');
            setLastName(p.lastName || p.last_name || '');
            setPhone(p.phone || p.phone_number || '');
            setAddress(p.address || '');
            setInfoStepLocked(!!p && (p.user_id == null || p.userId == null));
          } else {
            setFirstName(''); setLastName(''); setPhone(''); setAddress(''); setInfoStepLocked(false);
          }
        })
        .catch((err) => {
          console.error('Patient check error:', err);
        });
    }
  }, [currentStep, email]);

  // Also trigger fetch when moving to info step if we have email but no firstName yet
  useEffect(() => {
    if (currentStep === 'info' && email && !firstName) {
      fetch(getApiUrl(`/patient/check-email?email=${encodeURIComponent(email)}`))
        .then(resp => resp.json())
        .then(data => {
          if (data.exists && data.patient) {
            const p = data.patient;
            setFirstName(p.firstName || p.first_name || '');
            setLastName(p.lastName || p.last_name || '');
            setPhone(p.phone || p.phone_number || '');
            setAddress(p.address || '');
            setInfoStepLocked(!!p && (p.user_id == null || p.userId == null));
          }
        })
        .catch(console.error);
    }
  }, [currentStep, email, firstName]);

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
            Alert.alert('Success', 'Welcome to MediSync! You are now signed up.');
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
        setCurrentStep('info'); // Changed from 'password' to 'info'
        const successMsg = 'Email verified! Now create your password';
        if (isWeb) {
          setError('');
        } else {
          Alert.alert('Success', successMsg);
        }
      } else if (currentStep === 'info') {
        // If we have a Google token, complete Google signup with patient data
        if (googleIdToken) {
          console.log('🔍 Completing Google signup with patient data...');
          const response = await axios.post(getApiUrl('/auth/google'), { 
            idToken: googleIdToken,
            patientInfo: {
              firstName: firstName,
              lastName: lastName,
              phone: phone,
              address: address
            }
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
          
          // Navigate based on platform
          if (isWeb && navigate) {
            navigate('/patient-dashboard');
          } else if (navigation) {
            navigation.navigate('PatientDashboard' as never);
          }
          return;
        }
        
        // No specific validation needed here, just proceed to password
        setCurrentStep('password');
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
        const successMsg = 'Your account has been created successfully. You can now log in.';
        
        if (isWeb) {
          setError('');
          // Navigate to login
          navigate?.('/login');
        } else {
          Alert.alert('Account Created!', successMsg, [
            {
              text: 'OK',
              onPress: () => navigation?.navigate('Login')
            }
          ]);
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
      case 'email': return 'Join MediSync';
      case 'verification': return 'Verify Your Email';
      case 'info': return 'Complete Your Profile';
      case 'password': return 'Set Your Password';
      default: return 'Sign Up';
    }
  };

  const getSubtitle = () => {
    switch (currentStep) {
      case 'email': return 'Sign up with Google for quick access, or use your email';
      case 'verification': return `We've sent a 6-digit verification code to ${email}`;
      case 'info': return 'Please complete your profile to access your medical records.';
      case 'password': return 'Create a strong password to secure your account';
      default: return '';
    }
  };

  const renderEmailStep = () => (
    <ContentSection variant="form" spacing="large">
      {/* Google Sign Up Button - Primary Option */}
      <Button
        title={loading ? 'Signing up...' : 'Sign up with Google'}
        variant="primary"
        onPress={handleGoogleSignUp}
        disabled={loading}
        style={{ marginBottom: 16 }}
      />
      
      {/* Divider */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 16 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: '#e0e0e0' }} />
        <Text style={{ marginHorizontal: 16, color: '#666', fontSize: 14 }}>Or</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: '#e0e0e0' }} />
      </View>
      
      {/* Traditional Email Sign Up */}
      <Input
        placeholder="Enter your email"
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
      />
    </ContentSection>
  );

  const renderVerificationStep = () => (
    <ContentSection variant="form" spacing="large">
      <Input
        placeholder="Enter 6-digit code"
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

  const renderInfoStep = () => (
    <ContentSection variant="form" spacing="large">
      <Input placeholder="First Name" value={firstName} onChangeText={setFirstName} editable={!infoStepLocked} />
      <Input placeholder="Last Name" value={lastName} onChangeText={setLastName} editable={!infoStepLocked} />
      <Input placeholder="Phone (optional)" value={phone} onChangeText={setPhone} editable={!infoStepLocked} />
      <Input placeholder="Address (optional)" value={address} onChangeText={setAddress} editable={!infoStepLocked} />
      {infoStepLocked ? <Text style={{ color: '#888', marginVertical: 6 }}>Info entered by staff—complete sign up to access your records.</Text> : null}
      <Button
        title={googleIdToken ? "Continue with Google" : "Continue"}
        onPress={() => handleRegister({ email })}
        disabled={loading || !firstName || !lastName}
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
    <ContentSection variant="form" spacing="large">
      <Input
        placeholder="Enter your password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      
      <Input
        placeholder="Confirm your password"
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

  return (
    <ScreenLayout variant="form">
      <ContentSection variant="header" spacing="large">
        <Typography variant="h1" color="primary" align="center">
          {getTitle()}
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center">
          {getSubtitle()}
        </Typography>
      </ContentSection>
      
      {currentStep === 'email' && renderEmailStep()}
      {currentStep === 'verification' && renderVerificationStep()}
      {currentStep === 'info' && renderInfoStep()}
      {currentStep === 'password' && renderPasswordStep()}
      
      {error && (
        <ContentSection variant="footer" spacing="medium">
          <Typography variant="caption" color="muted" align="center">
            {error}
          </Typography>
        </ContentSection>
      )}
      
      <ContentSection variant="footer" spacing="medium">
        <Typography variant="caption" color="secondary" align="center">
          Already have an account? Sign In
        </Typography>
        <LinkButton
          title="Sign In"
          variant="primary"
          onPress={() => {
            if (isWeb) {
              navigate?.('/login');
            } else {
              navigation?.navigate('Login');
            }
          }}
        />
      </ContentSection>

      {/* Account Exists Modal */}
      <AccountExistsModal
        visible={showAccountExistsModal}
        onClose={handleCloseModal}
        onLogin={handleLoginInstead}
        onTryDifferentAccount={handleTryDifferentAccount}
        userEmail={existingUserEmail}
      />
    </ScreenLayout>
  );
}

