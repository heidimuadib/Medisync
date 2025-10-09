import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { UserRole } from '../../permissions';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  userRole?: UserRole;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
};

export default function FloatingActionButton({ 
  label, 
  onPress, 
  disabled = false,
  variant = 'primary',
  userRole = UserRole.PATIENT,
  isMobile,
  isTablet,
  isDesktop
}: Props) {
  const getButtonStyle = () => {
    if (isMobile) return styles.button;
    if (isTablet) return styles.buttonTablet;
    if (isDesktop) return styles.buttonDesktop;
    return styles.button;
  };

  const getButtonTextStyle = () => {
    if (isMobile) return styles.buttonText;
    if (isTablet) return styles.buttonTextTablet;
    if (isDesktop) return styles.buttonTextDesktop;
    return styles.buttonText;
  };

  const getContainerStyle = () => {
    if (isMobile) return styles.container;
    if (isTablet) return styles.containerTablet;
    if (isDesktop) return styles.containerDesktop;
    return styles.container;
  };

  const getVariantStyle = () => {
    if (variant === 'secondary') {
      return styles.secondaryButton;
    }
    return styles.primaryButton;
  };

  const getDisabledStyle = () => {
    return disabled ? styles.buttonDisabled : {};
  };

  const getDisabledTextStyle = () => {
    return disabled ? styles.buttonTextDisabled : {};
  };

  return (
    <View style={getContainerStyle()}>
      <TouchableOpacity
        style={[
          getButtonStyle(),
          getVariantStyle(),
          getDisabledStyle()
        ]}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.7}
      >
        <Text style={[
          getButtonTextStyle(),
          getDisabledTextStyle()
        ]}>
          {label}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
  container: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  button: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },

  // Tablet styles
  containerTablet: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  buttonTablet: {
    paddingVertical: 18,
    paddingHorizontal: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 240,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  buttonTextTablet: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },

  // Desktop styles
  containerDesktop: {
    position: 'absolute',
    bottom: 32,
    left: '50%',
    transform: [{ translateX: -120 }], // Half of button width
    alignItems: 'center',
  },
  buttonDesktop: {
    paddingVertical: 20,
    paddingHorizontal: 40,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 280,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  buttonTextDesktop: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },

  // Button variants
  primaryButton: {
    backgroundColor: '#3b82f6',
  },
  secondaryButton: {
    backgroundColor: '#ef4444',
  },
  buttonDisabled: {
    backgroundColor: '#e5e7eb',
    shadowOpacity: 0.1,
  },
  buttonTextDisabled: {
    color: '#9ca3af',
  },
});

