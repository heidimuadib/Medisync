import React from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import Logo from './Logo';

interface ScreenLayoutProps extends ViewProps {
  children: React.ReactNode;
  showLogo?: boolean;
  variant?: 'auth' | 'form' | 'content';
}

export default function ScreenLayout({ 
  children, 
  showLogo = true, 
  variant = 'auth',
  style, 
  ...props 
}: ScreenLayoutProps) {
  return (
    <View style={[styles.container, styles[variant], style]} {...props}>
      {showLogo && (
        <View style={styles.logoContainer}>
          <Logo />
        </View>
      )}
      
      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 20,
  },
  auth: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  form: {
    justifyContent: 'flex-start',
    paddingTop: 40,
  },
  content: {
    justifyContent: 'flex-start',
    paddingTop: 20,
    flex: 1,
    width: '100%',
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 40,
    alignItems: 'center',
  },
});
