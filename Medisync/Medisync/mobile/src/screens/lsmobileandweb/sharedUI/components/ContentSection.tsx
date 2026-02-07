import React from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';

interface ContentSectionProps extends ViewProps {
  children: React.ReactNode;
  variant?: 'header' | 'form' | 'actions' | 'footer' | 'icon';
  spacing?: 'small' | 'medium' | 'large';
}

export default function ContentSection({ 
  children, 
  variant = 'form',
  spacing = 'medium',
  style, 
  ...props 
}: ContentSectionProps) {
  return (
    <View style={[styles.section, styles[variant], styles[spacing], style]} {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    marginBottom: 32,
    textAlign: 'center',
  },
  form: {
    marginBottom: 24,
    width: '100%',
  },
  actions: {
    marginBottom: 24,
    width: '100%',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    paddingTop: 24,
    width: '100%',
  },
  icon: {
    marginBottom: 24,
  },
  small: {
    marginBottom: 16,
  },
  medium: {
    marginBottom: 24,
  },
  large: {
    marginBottom: 32,
  },
});
