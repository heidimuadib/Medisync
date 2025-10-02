import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  onVoice: () => void;
}

export default function VoiceButton({ onVoice }: Props) {
  return (
    <TouchableOpacity onPress={onVoice} style={styles.btn}>
      <Text style={styles.btnText}>🎤</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: '#f1f5f9',
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#e0e7ef',
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#3b82f6',
    fontWeight: '700',
    fontSize: 14,
  },
});
