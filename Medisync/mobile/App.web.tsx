import React from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { PaperProvider } from 'react-native-paper';
import { AuthProvider } from './src/context/AuthContext.web';
import { SocketProvider } from './src/context/SocketContext.web';
import RootNavigator from './src/navigation/index.web';

export default function App() {
  return (
    <Router>
      <PaperProvider>
        <SocketProvider>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
        </SocketProvider>
      </PaperProvider>
    </Router>
  );
}
