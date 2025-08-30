import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/lsmobileandweb/lsmobile/LoginScreen';
import RegisterScreen from '../screens/lsmobileandweb/lsmobile/RegisterScreen';
import ForgotPasswordScreen from '../screens/lsmobileandweb/lsmobile/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/lsmobileandweb/lsmobile/ResendPasswordScreen';
import EmailVerificationScreen from '../screens/lsmobileandweb/lsmobile/EmailVerificationScreent';
import ResendVerificationScreen from '../screens/lsmobileandweb/lsmobile/ResendVerificationScreen';
import DoctorBottomTabNavigator from './DoctorBottomTabNavigator';
import PatientBottomTabNavigator from './PatientBottomTabNavigator';
import DoctorChatScreen from '../screens/doctorscreen/messagesTab/ChatScreen';
import ChatScreen from '../screens/patientscreen/messagestab/ChatScreen';
import ProfileScreen from '../screens/sharedprofile/ProfileScreen';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { isAuthenticated, user } = useAuth();
  
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          // Auth screens when not authenticated
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
            <Stack.Screen name="EmailVerification" component={EmailVerificationScreen} />
            <Stack.Screen name="ResendVerification" component={ResendVerificationScreen} />
          </>
        ) : (
          // App screens when authenticated
          <>
            {user?.role === 'DOCTOR' ? (
              <>
                <Stack.Screen name="DoctorTabs" component={DoctorBottomTabNavigator} />
                <Stack.Screen name="DoctorChat" component={DoctorChatScreen} />
                <Stack.Screen name="Profile" component={ProfileScreen} />
              </>
            ) : user?.role === 'PATIENT' ? (
              <>
                <Stack.Screen name="PatientTabs" component={PatientBottomTabNavigator} />
                <Stack.Screen name="Chat" component={ChatScreen} />
                <Stack.Screen name="Profile" component={ProfileScreen} />
              </>
            ) : (
              // Fallback for any other roles
              <Stack.Screen name="Login" component={LoginScreen} />
            )}
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}



