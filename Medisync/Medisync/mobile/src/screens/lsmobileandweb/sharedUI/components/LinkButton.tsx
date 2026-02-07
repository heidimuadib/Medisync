import React from 'react';
import { TouchableOpacity, Text, StyleSheet, TouchableOpacityProps } from 'react-native';

interface LinkButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'accent';
  size?: 'small' | 'medium';
}

export default function LinkButton({ 
  title, 
  variant = 'primary', 
  size = 'medium', 
  style, 
  ...props 
}: LinkButtonProps) {
  const getTextStyle = () => {
    const baseStyle: any[] = [styles.text, styles[size]];
    
    if (variant === 'primary') {
      baseStyle.push(styles.primaryText);
    } else if (variant === 'secondary') {
      baseStyle.push(styles.secondaryText);
    } else if (variant === 'accent') {
      baseStyle.push(styles.accentText);
    }
    
    return baseStyle;
  };

  return (
    <TouchableOpacity style={[styles.container, style]} {...props}>
      <Text style={getTextStyle()}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 8,
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  small: {
    fontSize: 12,
  },
  medium: {
    fontSize: 14,
  },
  primaryText: {
    color: '#2563eb',
  },
  secondaryText: {
    color: '#64748b',
  },
  accentText: {
    color: '#2563eb',
  },
});

