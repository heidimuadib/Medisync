import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext.web';
import LoginScreen from '../screens/web/LoginScreen.web';
import RegisterScreen from '../screens/web/RegisterScreen.web';
import ForgotPasswordScreen from '../screens/web/ForgotPasswordScreen.web';
import ResetPasswordScreen from '../screens/web/ResetPasswordScreen.web';
import EmailVerificationScreen from '../screens/web/EmailVerificationScreen.web';
import ResendVerificationScreen from '../screens/web/ResendVerificationScreen.web';
import HomeScreen from '../screens/web/HomeScreen.web';
import DoctorWebNavigator from './DoctorWebNavigator';
import PatientWebNavigator from './PatientWebNavigator';


const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { isAuthenticated, user } = useAuth();
  
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated && (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
            <Stack.Screen name="EmailVerification" component={EmailVerificationScreen} />
            <Stack.Screen name="ResendVerification" component={ResendVerificationScreen} />
          </>
        )}
        {isAuthenticated && user?.role === 'DOCTOR' && (
          <Stack.Screen name="DoctorApp" component={DoctorWebNavigator} />
        )}
        {isAuthenticated && user?.role === 'PATIENT' && (
          <Stack.Screen name="PatientApp" component={PatientWebNavigator} />
        )}

      </Stack.Navigator>
    </NavigationContainer>
  );
}
