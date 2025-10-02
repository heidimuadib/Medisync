import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  onEnd: () => void;
}

export default function EndCallButton({ onEnd }: Props) {
  return (
    <TouchableOpacity onPress={onEnd} style={styles.btn}>
      <Text style={styles.btnText}>End Call</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: '#ef4444',
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 12,
    alignItems: 'center',
    margin: 8,
  },
  btnText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 16,
  },
});
