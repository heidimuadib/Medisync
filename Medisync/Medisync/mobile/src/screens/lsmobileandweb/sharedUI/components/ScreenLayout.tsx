import React from 'react';
import { View, StyleSheet, ViewProps, Platform, Dimensions, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Logo from './Logo';
import GsPharmaLogo from './GsPharmaLogo';

interface ScreenLayoutProps extends ViewProps {
  children: React.ReactNode;
  showLogo?: boolean;
  variant?: 'auth' | 'form' | 'content';
  plain?: boolean;
}

const { width: screenWidth } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';
const isLargeScreen = isWeb && screenWidth > 768;

export default function ScreenLayout({
  children,
  showLogo = true,
  variant = 'auth',
  plain = false,
  style,
  ...props
}: ScreenLayoutProps) {
  const isAuthSurface = variant === 'auth' || variant === 'form';
  const Wrapper = Platform.OS === 'web' ? View : SafeAreaView;

  // Plain mode: no gradients, no watermarks.
  if (plain) {
    return (
      <LinearGradient
        colors={["#F8FAFC", "#EEF2FF", "#E0EAFF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.plainGradient}
      >
        <Wrapper style={[styles.plainContainer, style]}>
          <ScrollView
            contentContainerStyle={styles.plainScrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.plainInner}>
              {showLogo && (
                <View style={styles.logoContainer}>
                  <Logo />
                </View>
              )}
              <View style={styles.authCardSurface}>
                <LinearGradient
                  colors={["rgba(30,64,175,0.08)", "rgba(30,64,175,0.0)"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.cardAccent}
                />
                {children}
              </View>
            </View>
          </ScrollView>
        </Wrapper>
      </LinearGradient>
    );
  }

  // For web large screens only - use gradient background
  if (isLargeScreen) {
    return (
      <LinearGradient
        colors={['#F8FAFC', '#E2E8F0', '#EFF6FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradientBg, style]}
      >
        {isAuthSurface ? (
          <View style={styles.backgroundLogoCard}>
            <GsPharmaLogo size={240} />
          </View>
        ) : null}
        <View style={styles.decorCircle1} />
        <View style={styles.decorCircle2} />
        <View style={styles.decorCircle3} />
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
  return (
    <LinearGradient
      colors={['#F8FAFC', '#EFF6FF', '#E2E8F0']}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[styles.gradientBg, style]}
    >
      {isAuthSurface ? (
        <View style={styles.backgroundLogoCardMobile}>
          <GsPharmaLogo size={180} />
        </View>
      ) : null}
      <View style={styles.decorCircle1Mobile} />
      <View style={styles.decorCircle2Mobile} />

      <Wrapper style={styles.container}>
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
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientBg: {
    flex: 1,
  },
  backgroundLogoCard: {
    position: 'absolute',
    top: 60,
    left: 60,
    opacity: 0.04,
    transform: [{ rotate: '-15deg' }],
  },
  backgroundLogoCardMobile: {
    position: 'absolute',
    top: 40,
    right: -40,
    opacity: 0.03,
    transform: [{ rotate: '15deg' }],
  },
  decorCircle1: {
    position: 'absolute',
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    top: -100,
    right: -100,
  },
  decorCircle2: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(239, 68, 68, 0.06)',
    bottom: -50,
    left: -50,
  },
  decorCircle3: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(59, 130, 246, 0.06)',
    top: '45%',
    right: '12%',
  },
  decorCircle1Mobile: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(59,130,246,0.08)',
    top: -60,
    left: -50,
  },
  decorCircle2Mobile: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(239,68,68,0.06)',
    bottom: -40,
    right: -30,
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
    backgroundColor: 'transparent',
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
  plainGradient: {
    flex: 1,
  },
  plainContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  plainScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  plainInner: {
    width: '100%',
    maxWidth: 520,
    gap: 16,
  },
  authCardSurface: {
    position: 'relative',
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 28,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15, 23, 42, 0.06)',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.08,
    shadowRadius: 32,
    elevation: 10,
    overflow: 'hidden',
  },
  cardAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 86,
    opacity: 0.8,
  },
});