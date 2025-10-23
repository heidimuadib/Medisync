import React from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { PaperProvider } from 'react-native-paper';
import { AuthProvider } from './src/context/AuthContext.web';
import { SocketProvider } from './src/context/SocketContext.web';
import RootNavigator from './src/navigation/index.web';
import { AppointmentProvider } from './src/screens/shared_appointments/context/AppointmentContext';
import { ToastProvider } from './src/context/ToastContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PatientProvider } from './src/context/PatientContext';

export default function App() {
  return (
    <Router>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <PaperProvider>
          <SocketProvider>
            <AuthProvider>
              <PatientProvider>
                <AppointmentProvider>
                  <ToastProvider>
                    <RootNavigator />
                  </ToastProvider>
                </AppointmentProvider>
              </PatientProvider>
            </AuthProvider>
          </SocketProvider>
        </PaperProvider>
      </GestureHandlerRootView>
    </Router>
  );
}
