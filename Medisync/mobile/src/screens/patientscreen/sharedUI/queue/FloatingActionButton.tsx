import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, Platform } from 'react-native';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  style?: ViewStyle;
};

export default function FloatingActionButton({ label, onPress, disabled, variant = 'primary', style }: Props) {
  return (
    <TouchableOpacity
      style={[
        styles.fab, 
        variant === 'secondary' && styles.fabSecondary, 
        style
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      accessibilityRole="button"
    >
      <Text style={styles.fabText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: { 
    position: 'absolute', 
    right: 16, 
    bottom: 24, 
    backgroundColor: '#3b82f6', 
    borderRadius: 999, 
    paddingVertical: 14, 
    paddingHorizontal: 20, 
    shadowColor: '#000', 
    shadowOpacity: 0.2, 
    shadowRadius: 8, 
    elevation: 3
  },
  fabSecondary: { 
    backgroundColor: '#ef4444' 
  },
  fabText: { 
    color: '#ffffff', 
    fontWeight: '800', 
    fontSize: 14 
  }
});


