import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  onAttach: () => void;
}

export default function AttachmentButton({ onAttach }: Props) {
  return (
    <TouchableOpacity onPress={onAttach} style={styles.btn}>
      <Text style={styles.btnText}>📎</Text>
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
    marginRight: 2,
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
