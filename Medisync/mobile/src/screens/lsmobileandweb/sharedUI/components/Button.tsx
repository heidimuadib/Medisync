import React from 'react';
import { TouchableOpacity, Text, StyleSheet, TouchableOpacityProps, Platform, Dimensions, View, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface ButtonProps extends TouchableOpacityProps {
  variant?: 'primary' | 'secondary' | 'text' | 'google';
  size?: 'small' | 'medium' | 'large';
  loading?: boolean;
  title: string;
}

const { width: screenWidth } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';
const isLargeScreen = isWeb && screenWidth > 768;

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

    if (variant === 'secondary') {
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

  const buttonContent = (
    <View style={styles.contentRow}>
      {loading ? (
        <ActivityIndicator size="small" color={variant === 'primary' ? '#fff' : '#3B82F6'} style={styles.loader} />
      ) : null}
      <Text style={getTextStyle()}>{loading ? 'Please wait...' : title}</Text>
    </View>
  );

  // Primary button with gradient - WEB ONLY
  if (variant === 'primary' && !disabled && !loading && isWeb) {
    return (
      <TouchableOpacity
        style={[styles.button, styles[size], styles.primaryWrapper, style]}
        disabled={disabled || loading}
        activeOpacity={0.85}
        {...props}
      >
        <LinearGradient
          colors={['#3B82F6', '#2563EB', '#1D4ED8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {buttonContent}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  // Primary button solid color - for mobile or disabled state
  if (variant === 'primary') {
    return (
      <TouchableOpacity
        style={[styles.button, styles[size], styles.primary, disabled && styles.disabled, style]}
        disabled={disabled || loading}
        activeOpacity={0.8}
        {...props}
      >
        {buttonContent}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[getButtonStyle(), style]}
      disabled={disabled || loading}
      activeOpacity={0.7}
      {...props}
    >
      {buttonContent}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader: {
    marginRight: 8,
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
    paddingVertical: 20,
    minHeight: 60,
  },
  primary: {
    backgroundColor: '#3B82F6',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryWrapper: {
    shadowColor: '#1D4ED8',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  gradient: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    paddingVertical: 18,
  },
  primaryDisabled: {
    backgroundColor: '#93c5fd',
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
    letterSpacing: 0.5,
  },
  primaryText: {
    color: '#ffffff',
    textShadowColor: 'rgba(0,0,0,0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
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

