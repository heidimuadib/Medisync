import React, { useEffect } from 'react';
import { Platform, Alert, View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
// Conditional import for web-only
const useNavigate = Platform.OS === 'web' ? require('react-router-dom').useNavigate : () => null;

// Import shared UI components (Lego pieces)
import { 
  ScreenLayout, 
  ContentSection, 
  Typography, 
  Input, 
  PasswordInput, 
  Button, 
  LinkButton 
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
  // Platform-specific navigation
  const navigation = isWeb ? null : useNavigation<NavigationProp>();
  const navigate = isWeb ? useNavigate() : null;
  
  // Use shared logic hooks
  const { formState, updateField, validateForm, getFormData } = useAuthForm('login');
  const { loading, error, handleLogin } = useAuthActions();
  const { googleSignIn } = useAuth();

  useEffect(() => {
    console.log('LoginScreen rendered');
  }, []);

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
      const { isNewUser } = await googleSignIn();
      
      // Google Sign-In successful - user is now authenticated
      // Navigation will be handled automatically by the navigation system
      console.log('Google Sign-In completed successfully');
      
      if (!isWeb) {
        Alert.alert('Success', 'Welcome back to MediSync!');
      }
    } catch (error: any) {
      if (!isWeb) {
        Alert.alert('Error', error.message);
      }
    }
  };

  return (
    <ScreenLayout variant="auth">
      <ContentSection variant="header" spacing="large">
        <Typography variant="h1" color="primary" align="center">
          Welcome Back
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center">
          Sign in to your MediSync account
        </Typography>
      </ContentSection>
      
      <ContentSection variant="form" spacing="large">
        <Button
          title="Continue with Google"
          variant="secondary"
          onPress={handleGoogleSignIn}
          style={{ marginBottom: 16 }}
        />
        
        <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 16 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: '#e0e0e0' }} />
          <Text style={{ marginHorizontal: 16, color: '#666', fontSize: 14 }}>Or</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: '#e0e0e0' }} />
        </View>
        
        <Input
          placeholder="Email"
          value={formState.email}
          onChangeText={(value) => updateField('email', value)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        
        <PasswordInput
          placeholder="Password"
          value={formState.password}
          onChangeText={(value) => updateField('password', value)}
        />
        
        <Button
          title="Sign In"
          loading={loading}
          onPress={handleSubmit}
        />
      </ContentSection>
      
      <ContentSection variant="actions" spacing="medium">
        <LinkButton
          title="Forgot Password?"
          variant="secondary"
          onPress={() => handleNavigate('ForgotPassword')}
        />
      </ContentSection>
      
      <ContentSection variant="footer" spacing="medium">
        <Typography variant="caption" color="secondary" align="center">
          Don't have an account? Sign Up
        </Typography>
        <LinkButton
          title="Sign Up"
          variant="primary"
          onPress={() => handleNavigate('Register')}
        />
      </ContentSection>
      
      {error && (
        <ContentSection variant="footer" spacing="medium">
          <Typography variant="caption" color="muted" align="center">
            {error}
          </Typography>
        </ContentSection>
      )}
      
    </ScreenLayout>
  );
}
