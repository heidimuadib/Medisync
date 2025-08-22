import React, { useEffect } from 'react';
import 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { AuthProvider } from './src/context/AuthContext';
import { SocketProvider } from './src/context/SocketContext';
import RootNavigator from './src/navigation';

export default function App() {
  useEffect(() => {
    console.log('App component mounted');
  }, []);

  return (
    <PaperProvider>
      <AuthProvider>
        <SocketProvider>
          <RootNavigator />
        </SocketProvider>
      </AuthProvider>
    </PaperProvider>
  );
}


