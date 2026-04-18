import React from 'react';
import { Text, StyleSheet, ViewProps } from 'react-native';

interface IconProps extends ViewProps {
  emoji: string;
  size?: 'small' | 'medium' | 'large';
}

export default function Icon({ 
  emoji, 
  size = 'medium',
  style, 
  ...props 
}: IconProps) {
  return (
    <Text style={[styles.icon, styles[size], style]} {...props}>
      {emoji}
    </Text>
  );
}

const styles = StyleSheet.create({
  icon: {
    textAlign: 'center',
  },
  small: {
    fontSize: 48,
  },
  medium: {
    fontSize: 64,
  },
  large: {
    fontSize: 80,
  },
});
