import React from 'react';
import { View, StyleSheet, ViewProps, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { HeartPulse, Pill, Syringe, Stethoscope } from 'lucide-react-native';

interface ScreenLayoutProps extends ViewProps {
  children: React.ReactNode;
  variant?: 'auth' | 'form' | 'content';
  scrollable?: boolean;
}

export default function ScreenLayout({
  children,
  variant = 'auth',
  scrollable = true,
  style,
  ...props
}: ScreenLayoutProps) {
  // Mobile-focused Blueish-inspired gradient
  const bgColors = variant === 'auth'
    ? ['#EFF6FF', '#DBEAFE', '#E0E7FF'] as const
    : ['#F9FAFB', '#F3F4F6', '#F9FAFB'] as const;

  const renderContent = () => {
    const content = variant !== 'content' ? (
      <View style={styles.mobileCard}>
        {children}
      </View>
    ) : children;

    if (scrollable) {
      return (
        <ScrollView
          contentContainerStyle={styles.mobileScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {content}
        </ScrollView>
      );
    }

    return (
      <View style={[styles.mobileScrollContent, { flex: 1 }]}>
        {content}
      </View>
    );
  };

  return (
    <LinearGradient
      colors={bgColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.fill, style]}
    >
      <SafeAreaView style={styles.fill}>
        {/* Background Decorative Icons */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {/* @ts-ignore */}
          <HeartPulse color="rgba(37,99,235,0.05)" size={160} style={{ position: 'absolute', top: -40, right: -40, transform: [{ rotate: '15deg' }] }} />
          {/* @ts-ignore */}
          <Pill color="rgba(37,99,235,0.03)" size={120} style={{ position: 'absolute', bottom: 40, left: -30, transform: [{ rotate: '-20deg' }] }} />
        </View>
        {renderContent()}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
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
});