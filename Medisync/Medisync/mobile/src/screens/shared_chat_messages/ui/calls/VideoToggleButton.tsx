import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  isVideoEnabled: boolean;
  onToggle: () => void;
}

export default function VideoToggleButton({ isVideoEnabled, onToggle }: Props) {
  return (
    <TouchableOpacity onPress={onToggle} style={[styles.btn, !isVideoEnabled && styles.activeBtn]}>
      <Text style={styles.btnText}>{isVideoEnabled ? 'Video On' : 'Video Off'}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#e0e7ef',
    margin: 6,
  },
  activeBtn: {
    backgroundColor: '#3b82f6',
  },
  btnText: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 15,
  },
});
