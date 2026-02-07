import React from 'react';
import { Modal as RNModal, View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export default function Modal({ visible, onClose, children }: Props) {
  if (Platform.OS === 'web') {
    if (!visible) return null;
    return (
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}><Text style={styles.closeText}>×</Text></TouchableOpacity>
          {children}
        </View>
      </View>
    );
  }
  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}><Text style={styles.closeText}>×</Text></TouchableOpacity>
          {children}
        </View>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 1000,
  },
  modal: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 18,
    padding: 24,
    minWidth: 320,
    maxWidth: '90%',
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
