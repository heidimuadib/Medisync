import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  onSend: () => void;
}

export default function SendButton({ onSend }: Props) {
  return (
    <TouchableOpacity onPress={onSend} style={styles.btn}>
      <Text style={styles.btnText}>Send</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: '#3b82f6',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 45,
    height: 36,
  },
  btnText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 12,
  },
});
