import React from 'react';
import 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './src/context/AuthContext';
import { PatientProvider } from './src/context/PatientContext';
import { SocketProvider } from './src/context/SocketContext';
import { AppointmentProvider } from './src/screens/shared_appointments/context';
import RootNavigator from './src/navigation';
import { StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ToastProvider } from './src/context/ToastContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 10,
      gcTime: 1000 * 60 * 60,
      refetchOnMount: false,
      refetchOnReconnect: true,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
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
    </QueryClientProvider>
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

