import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  onEmoji: () => void;
}

export default function EmojiButton({ onEmoji }: Props) {
  return (
    <TouchableOpacity onPress={onEmoji} style={styles.btn}>
      <Text style={styles.btnText}>😊</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: 'transparent',
    borderRadius: 16,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 0,
    marginLeft: 6,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#f59e0b',
    fontWeight: '700',
    fontSize: 16,
  },
});
