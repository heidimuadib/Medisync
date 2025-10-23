import React, { useEffect } from 'react';
import 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { AuthProvider } from './src/context/AuthContext';
import { PatientProvider } from './src/context/PatientContext';
import { SocketProvider } from './src/context/SocketContext';
import { AppointmentProvider } from './src/screens/shared_appointments/context';
import RootNavigator from './src/navigation';
import { View, StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ToastProvider } from './src/context/ToastContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function App() {
  useEffect(() => {
    // Removed debugging log
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PaperProvider>
        <SocketProvider>
          <AuthProvider>
            <PatientProvider>
              <AppointmentProvider>
                <ToastProvider>
                {Constants.appOwnership === 'expo' ? (
                  <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                    <RootNavigator />
                  </SafeAreaView>
                ) : (
                  <RootNavigator />
                )}
              </ToastProvider>
            </AppointmentProvider>
            </PatientProvider>
          </AuthProvider>
        </SocketProvider>
      </PaperProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    
    borderRadius: 16,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
});


