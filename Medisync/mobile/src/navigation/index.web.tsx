import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext.web';
import LoginScreen from '../screens/lsmobileandweb/lsweb/LoginScreen.web';
import RegisterScreen from '../screens/lsmobileandweb/lsweb/RegisterScreen.web';
import ForgotPasswordScreen from '../screens/lsmobileandweb/lsweb/ForgotPasswordScreen.web';
import ResetPasswordScreen from '../screens/lsmobileandweb/lsweb/ResetPasswordScreen.web';
import EmailVerificationScreen from '../screens/lsmobileandweb/lsweb/EmailVerificationScreen.web';
import ResendVerificationScreen from '../screens/lsmobileandweb/lsweb/ResendVerificationScreen.web';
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
