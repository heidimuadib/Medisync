import React from 'react';
import { View, StyleSheet, ViewProps, Platform, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Logo from './Logo';

interface ScreenLayoutProps extends ViewProps {
  children: React.ReactNode;
  showLogo?: boolean;
  variant?: 'auth' | 'form' | 'content';
}

const { width: screenWidth } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';
const isLargeScreen = screenWidth > 768;

export default function ScreenLayout({ 
  children, 
  showLogo = true, 
  variant = 'auth',
  style, 
  ...props 
}: ScreenLayoutProps) {
  const Wrapper = Platform.OS === 'web' ? View : SafeAreaView;
  return (
    <Wrapper style={[styles.container, styles[variant], style]} {...props}>
      {showLogo && (
        <View style={styles.logoContainer}>
          <Logo />
        </View>
      )}
      
      <View style={styles.content}>
        {children}
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: isLargeScreen ? 40 : 20,
    ...(isLargeScreen && {
      backgroundColor: '#f8fafc',
      justifyContent: 'center',
      alignItems: 'center',
    }),
  },
  auth: {
    justifyContent: 'center',
    alignItems: 'center',
    ...(isLargeScreen && {
      paddingVertical: 40,
    }),
  },
  form: {
    justifyContent: 'flex-start',
    paddingTop: isLargeScreen ? 20 : 40,
    ...(isLargeScreen && {
      paddingVertical: 20,
    }),
  },
  content: {
    justifyContent: 'flex-start',
    paddingTop: isLargeScreen ? 10 : 20,
    flex: 1,
    width: '100%',
    alignItems: 'center',
    ...(isLargeScreen && {
      maxWidth: 400,
      backgroundColor: '#ffffff',
      borderRadius: 16,
      paddingHorizontal: 32,
      paddingVertical: 40,
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 8,
      alignSelf: 'center',
      marginHorizontal: 'auto',
    }),
  },
  logoContainer: {
    marginBottom: isLargeScreen ? 24 : 40,
    alignItems: 'center',
  },
});