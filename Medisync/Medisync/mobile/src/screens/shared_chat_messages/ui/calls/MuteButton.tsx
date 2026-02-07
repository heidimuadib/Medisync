import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  isMuted: boolean;
  onToggle: () => void;
}

export default function MuteButton({ isMuted, onToggle }: Props) {
  return (
    <TouchableOpacity onPress={onToggle} style={[styles.btn, isMuted && styles.activeBtn]}>
      <Text style={styles.btnText}>{isMuted ? 'Unmute' : 'Mute'}</Text>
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
