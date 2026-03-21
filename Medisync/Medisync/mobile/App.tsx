import React from 'react';
import 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './src/context/AuthContext';
import { ChatProvider } from './src/context/ChatContext';
import { PatientProvider } from './src/context/PatientContext';
import { SocketProvider } from './src/context/SocketContext';
import { AppointmentProvider } from './src/screens/shared_appointments/context';
import { QueueProvider } from './src/screens/shared_queueing/context/QueueContext';
import RootNavigator from './src/navigation';
import { StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ToastProvider } from './src/context/ToastContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { MaterialIcons } from '@expo/vector-icons';
import { AppTheme } from './src/theme/AppTheme';
import axios from 'axios';

// Add global axios interceptor for local debugging
axios.interceptors.request.use(request => {
  console.log(`[Axios Request] ${request.method?.toUpperCase()} ${request.url}`);
  if (request.data) {
    console.log('[Axios Request Data]', JSON.stringify(request.data, null, 2));
  }
  return request;
});

axios.interceptors.response.use(
  response => {
    console.log(`[Axios Response] ${response.status} ${response.config.url}`);
    return response;
  },
  error => {
    console.log(`[Axios Error] ${error.response?.status} on ${error.config?.url}`);
    if (error.response?.data) {
      console.log('[Axios Error Data]', JSON.stringify(error.response.data, null, 2));
    }
    return Promise.reject(error);
  }
);

// Preload MaterialIcons globally to prevent async loading
const IconPreloader: React.FC = () => {
  return (
    <View style={{ position: 'absolute', left: -9999, opacity: 0, pointerEvents: 'none' }}>
      <MaterialIcons name="email" size={16} />
      <MaterialIcons name="phone" size={16} />
      <MaterialIcons name="location-on" size={16} />
      <MaterialIcons name="cake" size={16} />
      <MaterialIcons name="person" size={16} />
      <MaterialIcons name="family-restroom" size={16} />
      <MaterialIcons name="event" size={16} />
      <MaterialIcons name="tag" size={16} />
      <MaterialIcons name="info" size={16} />
      <MaterialIcons name="note" size={16} />
      <MaterialIcons name="description" size={16} />
      <MaterialIcons name="close" size={24} />
    </View>
  );
};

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
        <PaperProvider theme={AppTheme}>
          <SocketProvider>
            <AuthProvider>
              <ChatProvider>
                <PatientProvider>
                  <AppointmentProvider>
                    <QueueProvider>
                      <ToastProvider>
                        {/* Preload icons globally to prevent async loading */}
                        <IconPreloader />
                        {Constants.appOwnership === 'expo' ? (
                          <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                            <RootNavigator />
                          </SafeAreaView>
                        ) : (
                          <RootNavigator />
                        )}
                      </ToastProvider>
                    </QueueProvider>
                  </AppointmentProvider>
                </PatientProvider>
              </ChatProvider>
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

