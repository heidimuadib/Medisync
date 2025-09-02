import React, { useEffect } from 'react';
import 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { AuthProvider } from './src/context/AuthContext';
import { SocketProvider } from './src/context/SocketContext';
import RootNavigator from './src/navigation';
import { View, StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function App() {
  useEffect(() => {
    console.log('App component mounted');
  }, []);

  return (
    <PaperProvider>
      <SocketProvider>
        <AuthProvider>
          {Constants.appOwnership === 'expo' ? (
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
              <RootNavigator />
            </SafeAreaView>
          ) : (
            <RootNavigator />
          )}
        </AuthProvider>
      </SocketProvider>
    </PaperProvider>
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


