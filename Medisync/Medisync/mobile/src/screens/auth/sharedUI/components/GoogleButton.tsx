import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View, TouchableOpacityProps, Platform } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface GoogleButtonProps extends TouchableOpacityProps {
  loading?: boolean;
  title?: string;
}

// Official Google "G" Logo - Pixel Perfect SVG
const GoogleIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 48 48">
    <Path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.63 13.02 17.86 9.5 24 9.5z"
    />
    <Path
      fill="#4285F4"
      d="M46.5 24.5c0-1.67-.15-3.27-.44-4.82H24v9.13h12.7c-.55 2.77-2.1 5.14-4.47 6.77l7.12 5.52C43.84 37.32 46.5 31.4 46.5 24.5z"
    />
    <Path
      fill="#FBBC05"
      d="M10.54 28.41c-.48-1.43-.74-2.95-.74-4.41 0-1.54.27-3.04.74-4.41l-7.98-6.19C.89 16 0 19.41 0 23c0 3.59.89 7 2.56 10.19l7.98-6.19z"
    />
    <Path
      fill="#34A853"
      d="M24 46c6.47 0 11.9-2.38 15.92-6.5l-7.12-5.52c-2.03 1.38-4.64 2.22-7.84 2.22-6.14 0-11.37-3.52-13.46-8.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </Svg>
);

export default function GoogleButton({
  loading = false,
  title = "Continue with Google",
  style,
  disabled,
  ...props
}: GoogleButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.disabled, style]}
      disabled={disabled || loading}
      activeOpacity={0.8}
      {...props}
    >
      <View style={styles.content}>
        <GoogleIcon />
        <Text style={styles.text}>
          {loading ? 'Signing in...' : title}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 20,
    minHeight: 56,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  disabled: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
    shadowOpacity: 0,
    elevation: 0,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    letterSpacing: 0.3,
  },
});
