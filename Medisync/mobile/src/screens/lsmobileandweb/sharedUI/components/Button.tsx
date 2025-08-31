import React from 'react';
import { TouchableOpacity, Text, StyleSheet, TouchableOpacityProps } from 'react-native';

interface ButtonProps extends TouchableOpacityProps {
  variant?: 'primary' | 'secondary' | 'text';
  size?: 'small' | 'medium' | 'large';
  loading?: boolean;
  title: string;
}

export default function Button({ 
  variant = 'primary', 
  size = 'medium', 
  loading = false, 
  title, 
  style, 
  disabled,
  ...props 
}: ButtonProps) {
  const getButtonStyle = () => {
    const baseStyle: any[] = [styles.button, styles[size]];
    
    if (variant === 'primary') {
      baseStyle.push(styles.primary);
    } else if (variant === 'secondary') {
      baseStyle.push(styles.secondary);
    } else if (variant === 'text') {
      baseStyle.push(styles.textVariantText);
    }
    
    if (disabled || loading) {
      baseStyle.push(styles.disabled);
    }
    
    return baseStyle;
  };

  const getTextStyle = () => {
    const baseStyle: any[] = [styles.textBase];
    
    if (variant === 'primary') {
      baseStyle.push(styles.primaryText);
    } else if (variant === 'secondary') {
      baseStyle.push(styles.secondaryText);
    } else if (variant === 'text') {
      baseStyle.push(styles.textVariantText);
    }
    
    if (disabled || loading) {
      baseStyle.push(styles.disabledText);
    }
    
    return baseStyle;
  };

  const getButtonText = () => {
    if (loading) {
      return 'Loading...';
    }
    return title;
  };

  return (
    <TouchableOpacity
      style={[getButtonStyle(), style]}
      disabled={disabled || loading}
      {...props}
    >
      <Text style={getTextStyle()}>{getButtonText()}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  small: {
    paddingVertical: 12,
    minHeight: 40,
  },
  medium: {
    paddingVertical: 16,
    minHeight: 50,
  },
  large: {
    paddingVertical: 20,
    minHeight: 60,
  },
  primary: {
    backgroundColor: '#3498db',
  },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3498db',
  },
  textVariant: {
    backgroundColor: 'transparent',
  },
  disabled: {
    backgroundColor: '#bdc3c7',
    borderColor: '#bdc3c7',
  },
  textBase: {
    fontSize: 16,
    fontWeight: '600',
  },
  primaryText: {
    color: '#ffffff',
  },
  secondaryText: {
    color: '#3498db',
  },
  textVariantText: {
    color: '#3498db',
  },
  disabledText: {
    color: '#7f8c8d',
  },
});

