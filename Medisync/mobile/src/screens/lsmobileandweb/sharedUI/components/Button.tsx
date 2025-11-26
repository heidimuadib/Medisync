import React from 'react';
import { TouchableOpacity, Text, StyleSheet, TouchableOpacityProps, Platform, Dimensions } from 'react-native';

interface ButtonProps extends TouchableOpacityProps {
  variant?: 'primary' | 'secondary' | 'text' | 'google';
  size?: 'small' | 'medium' | 'large';
  loading?: boolean;
  title: string;
}

const { width: screenWidth } = Dimensions.get('window');
const isLargeScreen = screenWidth > 768;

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
      baseStyle.push(styles.textVariant);
    } else if (variant === 'google') {
      baseStyle.push(styles.google);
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
    } else if (variant === 'google') {
      baseStyle.push(styles.googleText);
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
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    ...(isLargeScreen && {
      borderRadius: 14,
    }),
  },
  small: {
    paddingVertical: 12,
    minHeight: 44,
  },
  medium: {
    paddingVertical: 18,
    minHeight: 56,
  },
  large: {
    paddingVertical: 18,
    minHeight: 56,
  },
  primary: {
    backgroundColor: '#3B82F6',
    shadowColor: '#3B82F6',
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  secondary: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  google: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  textVariant: {
    backgroundColor: 'transparent',
  },
  disabled: {
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    shadowOpacity: 0,
    elevation: 0,
  },
  textBase: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
    ...(isLargeScreen && {
      fontSize: 16,
    }),
  },
  primaryText: {
    color: '#ffffff',
  },
  secondaryText: {
    color: '#475569',
  },
  googleText: {
    color: '#374151',
  },
  textVariantText: {
    color: '#2563eb',
  },
  disabledText: {
    color: '#94a3b8',
  },
});

