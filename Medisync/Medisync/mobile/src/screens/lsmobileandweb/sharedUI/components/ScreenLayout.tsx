import React from 'react';
import { View, StyleSheet, ViewProps, Platform, Dimensions, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

interface ScreenLayoutProps extends ViewProps {
  children: React.ReactNode;
  variant?: 'auth' | 'form' | 'content';
}

const { width: screenWidth } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';
const isLargeScreen = isWeb && screenWidth > 768;

import { HeartPulse, Pill, Syringe, Stethoscope } from 'lucide-react-native';

export default function ScreenLayout({
  children,
  variant = 'auth',
  style,
  ...props
}: ScreenLayoutProps) {
  const Wrapper = Platform.OS === 'web' ? View : SafeAreaView;

  // Blueish-inspired gradient (very light blue, soft indigo)
  const bgColors = variant === 'auth'
    ? ['#EFF6FF', '#DBEAFE', '#E0E7FF'] as const
    : ['#F9FAFB', '#F3F4F6', '#F9FAFB'] as const;

  // Web large — center a card
  if (isLargeScreen) {
    if (variant === 'auth') {
      return (
        <LinearGradient
          colors={bgColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.fill, style]}
        >
          <ScrollView
            contentContainerStyle={styles.webScrollContentAuth}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.webAuthCard}>
              {/* Left Side: Illustration */}
              <LinearGradient
                colors={['#1E40AF', '#3B82F6']} // Blue gradient for the left panel
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.illustrationPanel}
              >
                <View style={styles.illustrationIcons}>
                  {/* @ts-ignore */}
                  <HeartPulse color="rgba(255,255,255,0.15)" size={140} style={{ position: 'absolute', top: -30, left: -30, transform: [{ rotate: '-15deg' }] }} />
                  {/* @ts-ignore */}
                  <Pill color="rgba(255,255,255,0.12)" size={100} style={{ position: 'absolute', bottom: 60, right: 30, transform: [{ rotate: '30deg' }] }} />
                  {/* @ts-ignore */}
                  <Syringe color="rgba(255,255,255,0.08)" size={120} style={{ position: 'absolute', top: '25%', right: -40, transform: [{ rotate: '-45deg' }] }} />
                  {/* @ts-ignore */}
                  <Stethoscope color="rgba(255,255,255,0.1)" size={110} style={{ position: 'absolute', bottom: -20, left: 20, transform: [{ rotate: '15deg' }] }} />
                </View>
                <View style={styles.illustrationContent}>
                  <Text style={styles.illustrationTitle}>GSY Pharma</Text>
                  <Text style={styles.illustrationSubtitle}>
                    Advanced Inventory & Healthcare{"\n"}Management System
                  </Text>
                </View>
              </LinearGradient>

              {/* Right Side: Form */}
              <ScrollView 
                style={{ flex: 1, backgroundColor: '#FFFFFF' }} 
                contentContainerStyle={styles.authFormPanel}
                showsVerticalScrollIndicator={false}
              >
                {children}
              </ScrollView>
            </View>
          </ScrollView>
        </LinearGradient>
      );
    }

    return (
      <LinearGradient
        colors={bgColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.fill, style]}
      >
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.webCard}>
            {children}
          </View>
        </ScrollView>
      </LinearGradient>
    );
  }

  // Mobile — full screen, no card wrapping
  return (
    <LinearGradient
      colors={bgColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.fill, style]}
    >
      <Wrapper style={styles.fill}>
        {/* Background Decorative Icons for Mobile */}
        {!isLargeScreen && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {/* @ts-ignore */}
            <HeartPulse color="rgba(37,99,235,0.05)" size={160} style={{ position: 'absolute', top: -40, right: -40, transform: [{ rotate: '15deg' }] }} />
            {/* @ts-ignore */}
            <Pill color="rgba(37,99,235,0.03)" size={120} style={{ position: 'absolute', bottom: 40, left: -30, transform: [{ rotate: '-20deg' }] }} />
          </View>
        )}
        <ScrollView
          contentContainerStyle={styles.mobileScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {variant !== 'content' ? (
            <View style={styles.mobileCard}>
              {children}
            </View>
          ) : children}
        </ScrollView>
      </Wrapper>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  webScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  webScrollContentAuth: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  mobileScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 40,
  },
  mobileCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 32,
    paddingHorizontal: 24,
    paddingVertical: 36,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  webCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 36,
    paddingVertical: 44,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.08,
    shadowRadius: 32,
    elevation: 12,
  },
  webAuthCard: {
    width: '100%',
    maxWidth: 1000,
    height: 720, // Fixed height to allow right-side scrolling
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    flexDirection: 'row',
    overflow: 'hidden',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.12,
    shadowRadius: 48,
    elevation: 20,
  },
  illustrationPanel: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
    padding: 40,
  },
  illustrationIcons: {
    ...StyleSheet.absoluteFillObject,
  },
  illustrationContent: {
    zIndex: 10,
    marginTop: 'auto',
    marginBottom: 'auto',
  },
  illustrationTitle: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  illustrationSubtitle: {
    fontSize: 18,
    color: '#DBEAFE',
    fontWeight: '500',
    lineHeight: 28,
    maxWidth: '90%',
  },
  authFormPanel: {
    flexGrow: 1,
    paddingHorizontal: 48,
    paddingVertical: 48,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
});