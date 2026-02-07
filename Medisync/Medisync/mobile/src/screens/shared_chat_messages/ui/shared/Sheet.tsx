import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export default function Sheet({ visible, onClose, children }: Props) {
  if (!visible) return null;
  if (Platform.OS === 'ios') {
    // You can use ActionSheetIOS for a real native sheet
    // For now, fallback to modal style
    return (
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}><Text style={styles.closeText}>×</Text></TouchableOpacity>
          {children}
        </View>
      </View>
    );
  }
  // Web/Android: drawer/modal style
  return (
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}><Text style={styles.closeText}>×</Text></TouchableOpacity>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.18)',
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 1000,
  },
  sheet: {
    backgroundColor: 'rgba(255,255,255,0.98)',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 24,
    minWidth: 320,
    maxWidth: '100%',
    shadowColor: '#3b82f6',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    alignItems: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: 8,
    right: 12,
    zIndex: 10,
  },
  closeText: {
    fontSize: 28,
    color: '#64748b',
    fontWeight: '700',
  },
});
