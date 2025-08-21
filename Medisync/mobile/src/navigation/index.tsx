import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import EmailVerificationScreen from '../screens/EmailVerificationScreen';
import ResendVerificationScreen from '../screens/ResendVerificationScreen';
import HomeScreen from '../screens/HomeScreen';
import ChatScreen from '../screens/ChatScreen';
import DoctorBottomTabNavigator from './DoctorBottomTabNavigator';
import PatientBottomTabNavigator from './PatientBottomTabNavigator';
import DoctorChatScreen from '../screens/DoctorChatScreen';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { isAuthenticated, user } = useAuth();
  
  console.log('RootNavigator - Auth State:', { isAuthenticated, user });
  console.log('RootNavigator - Will render:', isAuthenticated ? 'HomeScreen' : 'LoginScreen');
  
  // Determine which screen to show based on user role
  const getInitialRoute = () => {
    if (!isAuthenticated) return 'Login';
    
    console.log('Determining route for user role:', user?.role);
    
    switch (user?.role) {
      case 'DOCTOR':
        console.log('Routing DOCTOR to DoctorTabs');
        return 'DoctorTabs';
      case 'PATIENT':
        console.log('Routing PATIENT to PatientTabs');
        return 'PatientTabs';
      case 'ADMIN':
        console.log('Routing ADMIN to Home');
        return 'Home';
      default:
        console.log('Routing default to Home');
        return 'Home';
    }
  };
  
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
               </>
             ) : user?.role === 'PATIENT' ? (
               <>
                 <Stack.Screen name="PatientTabs" component={PatientBottomTabNavigator} />
                 <Stack.Screen name="Chat" component={ChatScreen} />
               </>
             ) : user?.role === 'ADMIN' ? (
               <>
                 <Stack.Screen name="Home" component={HomeScreen} />
                 <Stack.Screen name="Chat" component={ChatScreen} />
               </>
             ) : (
               // Fallback for any other roles (shouldn't happen in mobile)
               <Stack.Screen name="Login" component={LoginScreen} />
             )}
           </>
         )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}



