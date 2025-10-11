import React from 'react';
// @ts-ignore - Temporary fix for TypeScript language server issue
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { LoadingScreen } from './shared';
import LoginScreen from '../screens/lsmobileandweb/mobandweb/LoginScreen';
import RegisterScreen from '../screens/lsmobileandweb/mobandweb/RegisterScreen';
import ForgotPasswordScreen from '../screens/lsmobileandweb/mobandweb/ForgotPasswordScreen';
import ResendPasswordScreen from '../screens/lsmobileandweb/mobandweb/ResendPasswordScreen';
import EmailVerificationScreen from '../screens/lsmobileandweb/mobandweb/EmailVerificationScreen';
import ResendVerificationScreen from '../screens/lsmobileandweb/mobandweb/ResendVerificationScreen';
import ProfileCompletionScreen from '../screens/lsmobileandweb/mobandweb/ProfileCompletionScreen';
import DoctorBottomTabNavigator from './native/DoctorBottomTabNavigator';
import PatientBottomTabNavigator from './native/PatientBottomTabNavigator';
import StaffBottomTabNavigator from './native/StaffBottomTabNavigator';
import DoctorChatScreen from '../screens/doctorscreen/messagesTab/ChatScreen';
import ChatScreen from '../screens/patientscreen/messagestab/ChatScreen';
import { StaffChatScreen } from '../screens/STAFF/messages';

const Stack = createNativeStackNavigator();

       export default function RootNavigator() {
         const { isAuthenticated, user, isInitializing } = useAuth();

         // Show loading screen while initializing
         if (isInitializing) {
           return (
             <NavigationContainer>
               <Stack.Navigator screenOptions={{ headerShown: false }}>
                 <Stack.Screen name="Loading" component={LoadingScreen} />
               </Stack.Navigator>
             </NavigationContainer>
           );
         }

         return (
           <NavigationContainer>
             <Stack.Navigator screenOptions={{ headerShown: false }}>
               {!isAuthenticated ? (
                 // Auth screens when not authenticated - using unified mobandweb screens
                 <>
                   <Stack.Screen name="Login" component={LoginScreen} />
                   <Stack.Screen name="Register" component={RegisterScreen} />
                   <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
                   <Stack.Screen name="ResendPassword" component={ResendPasswordScreen} />
                   <Stack.Screen name="EmailVerification" component={EmailVerificationScreen} />
                   <Stack.Screen name="ResendVerification" component={ResendVerificationScreen} />
                 </>
        ) : (
          // App screens when authenticated
          <>
            {/* Profile completion screen for users who haven't completed their profile */}
            {!user?.profile_completed ? (
              <Stack.Screen name="ProfileCompletion" component={ProfileCompletionScreen} />
            ) : (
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
                ) : user?.role === 'STAFF' ? (
                  <>
                    <Stack.Screen name="StaffTabs" component={StaffBottomTabNavigator} />
                    <Stack.Screen name="StaffChat" component={StaffChatScreen} />
                  </>
                ) : (
                  // Fallback for any other roles
                  <Stack.Screen name="Login" component={LoginScreen} />
                )}
              </>
            )}
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}



