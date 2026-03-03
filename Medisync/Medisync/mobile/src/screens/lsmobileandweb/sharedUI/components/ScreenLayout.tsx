import React from 'react';
import { View, StyleSheet, ViewProps, Platform, Dimensions, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

interface ScreenLayoutProps extends ViewProps {
  children: React.ReactNode;
  variant?: 'auth' | 'form' | 'content';
}

const { width: screenWidth } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';
const isLargeScreen = isWeb && screenWidth > 768;

export default function ScreenLayout({
  children,
  variant = 'auth',
  style,
  ...props
}: ScreenLayoutProps) {
  const Wrapper = Platform.OS === 'web' ? View : SafeAreaView;

  // Web large — center a card
  if (isLargeScreen) {
    return (
      <LinearGradient
        colors={['#EEF2FF', '#E0E7FF', '#EDE9FE']}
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
      colors={['#EEF2FF', '#E0E7FF', '#EDE9FE']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.fill, style]}
    >
      <Wrapper style={styles.fill}>
        <ScrollView
          contentContainerStyle={styles.mobileScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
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
  mobileScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 40,
  },
  webCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 36,
    paddingVertical: 44,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.08,
    shadowRadius: 32,
    elevation: 12,
  },
});