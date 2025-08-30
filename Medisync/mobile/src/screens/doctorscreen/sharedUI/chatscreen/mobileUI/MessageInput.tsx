import React from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from 'react-native';

type Props = {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
};

export default function MessageInput({ value, onChange, onSend }: Props) {
  const disabled = !value.trim();
  return (
    <View style={styles.container}>
      <View style={styles.wrapper}>
        <TextInput
          style={styles.input}
          placeholder="Type Your Message"
          value={value}
          onChangeText={onChange}
          multiline
          maxLength={500}
          placeholderTextColor="#94a3b8"
        />
        <TouchableOpacity
          style={[styles.sendButton, disabled ? styles.sendButtonInactive : styles.sendButtonActive]}
          onPress={onSend}
          disabled={disabled}
        >
          <Text style={styles.sendText}>📤</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  wrapper: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20, paddingVertical: 12, gap: 12 },
  input: { flex: 1, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 24, paddingHorizontal: 20, paddingVertical: 12, fontSize: 16, color: '#1e293b', maxHeight: 100, minHeight: 44 },
  sendButton: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  sendButtonActive: { backgroundColor: '#3b82f6' },
  sendButtonInactive: { backgroundColor: '#e2e8f0' },
  sendText: { fontSize: 18 },
});


