import React from 'react';
import { TextInput, StyleSheet } from 'react-native';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

export default function TextComposer({ value, onChange, onFocus, onBlur }: Props) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder="Type a message"
      placeholderTextColor="#6b7280"
      style={styles.input}
      multiline
    />
  );
}

const styles = StyleSheet.create({
  input: {
    flex: 1,
    backgroundColor: 'transparent',
    color: '#0f172a',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 0,
    borderWidth: 0,
    fontSize: 16,
    minHeight: 20,
    maxHeight: 100,
    textAlignVertical: 'center',
  },
});
