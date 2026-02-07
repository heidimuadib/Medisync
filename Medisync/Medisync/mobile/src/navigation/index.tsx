import React, { useState, useEffect } from 'react';
// @ts-ignore - Temporary fix for TypeScript language server issue
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { LoadingScreen } from './shared';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from '../screens/lsmobileandweb/mobandweb/LoginScreen';
import RegisterScreen from '../screens/lsmobileandweb/mobandweb/RegisterScreen';
import ForgotPasswordScreen from '../screens/lsmobileandweb/mobandweb/ForgotPasswordScreen';
import ResendPasswordScreen from '../screens/lsmobileandweb/mobandweb/ResendPasswordScreen';
import EmailVerificationScreen from '../screens/lsmobileandweb/mobandweb/EmailVerificationScreen';
import ResendVerificationScreen from '../screens/lsmobileandweb/mobandweb/ResendVerificationScreen';
import ProfileCompletionScreen from '../screens/lsmobileandweb/mobandweb/ProfileCompletionScreen';
import PatientProfileSettingsScreen from '../screens/sharedprofile/PatientProfileSettingsScreen';
import DoctorBottomTabNavigator from './native/DoctorBottomTabNavigator';
import PatientBottomTabNavigator from './native/PatientBottomTabNavigator';
import StaffBottomTabNavigator from './native/StaffBottomTabNavigator';
import DoctorChatScreen from '../screens/doctorscreen/messagesTab/ChatScreen';
import ChatScreen from '../screens/patientscreen/messagestab/ChatScreen';
import { StaffChatScreen } from '../screens/STAFF/messages';
import PatientCallScreen from '../screens/patientscreen/calls/CallScreen';
import MedicalRecordsScreen from '../screens/patientscreen/medicalrecords/MedicalRecordsScreen';
import PrescriptionsScreen from '../screens/patientscreen/medicalrecords/PrescriptionsScreen';
import DoctorCallScreen from '../screens/doctorscreen/calls/CallScreen';
import StaffCallScreen from '../screens/STAFF/calls/CallScreen';
import ProfileInformationScreen from '../screens/sharedprofile/profileInformation';
import IncomingCallHandler from '../components/IncomingCallHandler';
import SecurityScreen from '../screens/sharedprofile/SecurityScreen';
import PreferencesScreen from '../screens/sharedprofile/PreferencesScreen';
import SupportScreen from '../screens/sharedprofile/SupportScreen';

const Stack = createNativeStackNavigator();

       export default function RootNavigator() {
         const { isAuthenticated, user, isInitializing } = useAuth();
         const [hasSeenProfileCompletion, setHasSeenProfileCompletion] = useState<boolean | null>(null);

         // Reset flag whenever user changes
         useEffect(() => {
           setHasSeenProfileCompletion(null);
         }, [user?.id]);

         // Only load flag when authenticated and user?.id exists
         useEffect(() => {
           const checkProfileCompletionStatus = async () => {
             if (user?.id) {
               try {
                 const key = `profile_completion_seen_${user.id}`;
                 const seen = await AsyncStorage.getItem(key);
                 setHasSeenProfileCompletion(seen === 'true');
               } catch (error) {
                 setHasSeenProfileCompletion(false);
               }
             }
           };
           if (isAuthenticated && user?.id) checkProfileCompletionStatus();
         }, [isAuthenticated, user?.id]);

         // Block navigation render only for:
         // - initializing
         // - or if authenticated and either user/flag missing
         if (isInitializing || (isAuthenticated && (!user || hasSeenProfileCompletion === null))) {
           return <LoadingScreen />;
         }

         return (
           <NavigationContainer>
             <Stack.Navigator screenOptions={{ headerShown: false }}>
               {!isAuthenticated ? (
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
                   {/* Show ProfileCompletionScreen only for first-time users with incomplete profiles */}
                   {user?.role === 'PATIENT' && !user?.profile_completed && hasSeenProfileCompletion === false ? (
                     <Stack.Screen name="ProfileCompletion">
                       {(props: any) => <ProfileCompletionScreen {...props} initialPrompt={true} />}
                     </Stack.Screen>
                   ) : (
                     <>
                       {user?.role === 'DOCTOR' ? (
                         <>
                           <Stack.Screen name="DoctorTabs" component={DoctorBottomTabNavigator} />
                           <Stack.Screen name="DoctorChat" component={DoctorChatScreen} options={{ headerShown: false }} />
                           <Stack.Screen name="DoctorCall" component={DoctorCallScreen} options={{ headerShown: false }} />
                         </>
                       ) : user?.role === 'PATIENT' ? (
                         <>
                           <Stack.Screen name="PatientTabs" component={PatientBottomTabNavigator} />
                           <Stack.Screen name="Chat" component={ChatScreen} options={{ headerShown: false }} />
                           <Stack.Screen name="Call" component={PatientCallScreen} options={{ headerShown: false }} />
                           <Stack.Screen name="PatientProfileSettingsScreen" component={PatientProfileSettingsScreen} />
                           <Stack.Screen name="MedicalRecords" component={MedicalRecordsScreen} options={{ headerShown: false }} />
                           <Stack.Screen name="Prescriptions" component={PrescriptionsScreen} options={{ headerShown: false }} />
                         </>
                       ) : user?.role === 'STAFF' ? (
                         <>
                           <Stack.Screen name="StaffTabs" component={StaffBottomTabNavigator} />
                           <Stack.Screen name="StaffChat" component={StaffChatScreen} options={{ headerShown: false }} />
                           <Stack.Screen name="StaffCall" component={StaffCallScreen} options={{ headerShown: false }} />
                         </>
                       ) : (
                         // Fallback for any other roles
                         <Stack.Screen name="Login" component={LoginScreen} />
                       )}
                       <Stack.Screen name="ProfileInformation" component={ProfileInformationScreen} />
                      <Stack.Screen name="SecurityScreen" component={SecurityScreen} options={{ headerShown: false }} />
                      <Stack.Screen name="PreferencesScreen" component={PreferencesScreen} options={{ headerShown: false }} />
                      <Stack.Screen name="SupportScreen" component={SupportScreen} options={{ headerShown: false }} />
                     </>
                   )}
                 </>
               )}
             </Stack.Navigator>
             <IncomingCallHandler />
           </NavigationContainer>
         );
       }



