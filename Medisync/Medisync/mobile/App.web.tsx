import React from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { PaperProvider } from 'react-native-paper';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './src/context/AuthContext.web';
import { ChatProvider } from './src/context/ChatContext';
import { SocketProvider } from './src/context/SocketContext.web';
import RootNavigator from './src/navigation/index.web';
import { AppointmentProvider } from './src/screens/shared_appointments/context/AppointmentContext';
import { QueueProvider } from './src/screens/shared_queueing/context/QueueContext';
import { ToastProvider } from './src/context/ToastContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PatientProvider } from './src/context/PatientContext';
import { AppTheme } from './src/theme/AppTheme';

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
      <Router>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <PaperProvider theme={AppTheme}>
            <SocketProvider>
              <AuthProvider>
                <ChatProvider>
                  <PatientProvider>
                    <AppointmentProvider>
                      <QueueProvider>
                        <ToastProvider>
                          <RootNavigator />
                        </ToastProvider>
                      </QueueProvider>
                    </AppointmentProvider>
                  </PatientProvider>
                </ChatProvider>
              </AuthProvider>
            </SocketProvider>
          </PaperProvider>
        </GestureHandlerRootView>
      </Router>
    </QueryClientProvider>
  );
}
