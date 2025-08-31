import React from 'react';
import { Text, StyleSheet, TextProps } from 'react-native';

interface TypographyProps extends TextProps {
  variant?: 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'subtitle';
  color?: 'primary' | 'secondary' | 'accent' | 'muted';
  align?: 'left' | 'center' | 'right';
  children: React.ReactNode;
}

export default function Typography({ 
  variant = 'body',
  color = 'primary',
  align = 'left',
  style, 
  children, 
  ...props 
}: TypographyProps) {
  return (
    <Text style={[styles[variant], styles[color], styles[align], style]} {...props}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  h1: {
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 40,
  },
  h2: {
    fontSize: 28,
    fontWeight: 'bold',
    lineHeight: 36,
  },
  h3: {
    fontSize: 24,
    fontWeight: '600',
    lineHeight: 32,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
  },
  primary: {
    color: '#2c3e50',
  },
  secondary: {
    color: '#7f8c8d',
  },
  accent: {
    color: '#667eea',
  },
  muted: {
    color: '#94a3b8',
  },
  left: {
    textAlign: 'left',
  },
  center: {
    textAlign: 'center',
  },
  right: {
    textAlign: 'right',
  },
});
