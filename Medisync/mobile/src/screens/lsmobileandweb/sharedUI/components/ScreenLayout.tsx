import React from 'react';
import { View, StyleSheet, ViewProps, Platform, Dimensions, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Logo from './Logo';

interface ScreenLayoutProps extends ViewProps {
  children: React.ReactNode;
  showLogo?: boolean;
  variant?: 'auth' | 'form' | 'content';
}

const { width: screenWidth } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';
const isLargeScreen = isWeb && screenWidth > 768;

export default function ScreenLayout({
  children,
  showLogo = true,
  variant = 'auth',
  style,
  ...props
}: ScreenLayoutProps) {
  // For web large screens only - use gradient background
  if (isLargeScreen) {
    return (
      <LinearGradient
        colors={['#f0f9ff', '#e0f2fe', '#f0f9ff']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradientBg, style]}
      >
        <View style={styles.decorCircle1} />
        <View style={styles.decorCircle2} />
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {showLogo && (
            <View style={styles.logoContainer}>
              <Logo />
            </View>
          )}
          <View style={styles.webCard}>
            {children}
          </View>
        </ScrollView>
      </LinearGradient>
    );
  }

  // Mobile - simple layout
  const Wrapper = Platform.OS === 'web' ? View : SafeAreaView;
  
  return (
    <Wrapper style={[styles.container, style]}>
      <ScrollView 
        contentContainerStyle={styles.mobileScrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {showLogo && (
          <View style={styles.logoContainer}>
            <Logo />
          </View>
        )}
        {children}
      </ScrollView>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  gradientBg: {
    flex: 1,
  },
  decorCircle1: {
    position: 'absolute',
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    top: -100,
    right: -100,
  },
  decorCircle2: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(14, 165, 233, 0.06)',
    bottom: -50,
    left: -50,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  mobileScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  webCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    paddingHorizontal: 40,
    paddingVertical: 48,
    shadowColor: '#1e40af',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.08,
    shadowRadius: 40,
    elevation: 16,
  },
  logoContainer: {
    marginBottom: 32,
    alignItems: 'center',
  },
});