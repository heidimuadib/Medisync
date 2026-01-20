import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  showSubtitle?: boolean;
  style?: any;
}

export default function Logo({ size = 'medium', showSubtitle = true, style }: LogoProps) {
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
      <Text style={getTitleStyle()}>GYS Pharma</Text>
      {showSubtitle && (
        <Text style={getSubtitleStyle()}>Healthcare Management System</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  titleSmall: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 4,
  },
  titleMedium: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 6,
  },
  titleLarge: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitleSmall: {
    fontSize: 12,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  subtitleMedium: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  subtitleLarge: {
    fontSize: 18,
    color: '#7f8c8d',
    textAlign: 'center',
  },
});

