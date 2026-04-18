import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface GsPharmaLogoProps {
  size?: number;
}

/**
 * Image-based GS Pharma logo with subtle gradient ring.
 */
export default function GsPharmaLogo({ size = 60 }: GsPharmaLogoProps) {
  return (
    <View style={[styles.outerGlow, { width: size + 8, height: size + 8 }]}>
      <LinearGradient
        colors={['rgba(99, 102, 241, 0.12)', 'rgba(139, 92, 246, 0.08)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.glowRing, { width: size + 8, height: size + 8, borderRadius: (size + 8) / 2 * 0.3 + 4 }]}
      >
        <View style={[styles.container, { width: size, height: size, borderRadius: size * 0.25 }]}>
          <Image
            source={require('../../../../assets/images/logo.png')}
            style={{ width: '80%', height: '80%' }}
            resizeMode="contain"
          />
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  outerGlow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowRing: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
});
