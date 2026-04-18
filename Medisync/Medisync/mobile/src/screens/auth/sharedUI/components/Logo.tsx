import React from 'react';
import { View, Text, StyleSheet, Image, Platform } from 'react-native';

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  showSubtitle?: boolean;
  style?: any;
  showImage?: boolean; // New prop to control image visibility
}

export default function Logo({ size = 'medium', showSubtitle = true, style, showImage = true }: LogoProps) {
  const getImageSize = () => {
    switch (size) {
      case 'small': return 32;
      case 'large': return 64;
      default: return 48;
    }
  };

  const getTitleStyle = () => {
    switch (size) {
      case 'small': return styles.titleSmall;
      case 'large': return styles.titleLarge;
      default: return styles.titleMedium;
    }
  };

  const getSubtitleStyle = () => {
    switch (size) {
      case 'small': return styles.subtitleSmall;
      case 'large': return styles.subtitleLarge;
      default: return styles.subtitleMedium;
    }
  };

  return (
    <View style={[styles.container, style]}>
      {showImage && (
        <View style={[styles.imageContainer, { width: getImageSize() + 12, height: getImageSize() + 12 }]}>
          <Image
            source={require('../../../../assets/images/logo.png')}
            style={{ width: getImageSize(), height: getImageSize() }}
            resizeMode="contain"
          />
        </View>
      )}
      <View style={styles.textContainer}>
        <Text style={getTitleStyle()}>GYS Pharma</Text>
        {showSubtitle && (
          <Text style={getSubtitleStyle()}>Healthcare Management System</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  imageContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      },
    }),
  },
  textContainer: {
    alignItems: 'center',
  },
  titleSmall: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  titleMedium: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  titleLarge: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -1,
  },
  subtitleSmall: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  subtitleMedium: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 4,
  },
  subtitleLarge: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginTop: 6,
  },
});

