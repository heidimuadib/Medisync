import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext.web';
import LoginScreen from '../screens/LoginScreen.web';
import HomeScreen from '../screens/HomeScreen.web';
import DoctorWebNavigator from './DoctorWebNavigator';
import PatientWebNavigator from './PatientWebNavigator';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { isAuthenticated, user } = useAuth();
  
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated && (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
        {isAuthenticated && user?.role === 'DOCTOR' && (
          <Stack.Screen name="DoctorApp" component={DoctorWebNavigator} />
        )}
        {isAuthenticated && user?.role === 'PATIENT' && (
          <Stack.Screen name="PatientApp" component={PatientWebNavigator} />
        )}
        {isAuthenticated && user?.role === 'ADMIN' && (
          <Stack.Screen name="Home" component={HomeScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
