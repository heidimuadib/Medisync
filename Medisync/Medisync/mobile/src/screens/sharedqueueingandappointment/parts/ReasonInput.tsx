import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';

interface ReasonInputProps {
  value: string;
  onChange: (reason: string) => void;
  disabled?: boolean;
}

const ReasonInput: React.FC<ReasonInputProps> = ({ value, onChange, disabled }) => (
  <View style={styles.container}>
    <Text style={styles.label}>Reason for Visit *</Text>
    <TextInput
      style={styles.input}
      placeholder="Enter reason for visit"
      placeholderTextColor="#9ca3af"
      value={value}
      onChangeText={onChange}
      editable={!disabled}
      multiline
      numberOfLines={3}
    />
  </View>
);

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 14,
    fontSize: 16,
    color: '#374151',
    minHeight: 72,
    textAlignVertical: 'top',
  },
});

export default ReasonInput;

