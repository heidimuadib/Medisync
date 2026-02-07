import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  onNew: () => void;
}

export default function NewChatButton({ onNew }: Props) {
  return (
    <TouchableOpacity onPress={onNew} style={styles.btn}>
      <Text style={styles.btnText}>+ New Chat</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: '#3b82f6',
    borderRadius: 10,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    margin: 8,
  },
  btnText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 16,
  },
});
