import React from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity, Text, Platform } from 'react-native';

type Props = {
  newMessage: string;
  setNewMessage: (text: string) => void;
  sendMessage: () => void;
};

export default function DesktopComposer({ newMessage, setNewMessage, sendMessage }: Props) {
  const disabled = !newMessage?.trim();
  return (
    <View style={styles.wrap}>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Type your message..."
          value={newMessage || ''}
          onChangeText={setNewMessage}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendBtn, disabled ? styles.sendDisabled : styles.sendActive, Platform.OS === 'web' && { cursor: disabled ? 'not-allowed' : 'pointer' } as any]}
          onPress={sendMessage}
          disabled={disabled}
        >
          <Text style={styles.sendIcon}>📤</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', padding: 20, minHeight: 80 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end' },
  input: { flex: 1, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 24, paddingHorizontal: 20, paddingVertical: 12, fontSize: 16, color: '#1e293b' },
  sendBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginLeft: 12 },
  sendActive: { backgroundColor: '#3b82f6' },
  sendDisabled: { backgroundColor: '#e2e8f0' },
  sendIcon: { fontSize: 18, color: '#ffffff' },
});


