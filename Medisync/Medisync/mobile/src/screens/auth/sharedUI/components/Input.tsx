import React from 'react';
import { TextInput, View, StyleSheet, TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  variant?: 'default' | 'password';
  error?: string;
  containerStyle?: any;
}

export default function Input({
  variant = 'default',
  error,
  containerStyle,
  style,
  ...props
}: InputProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      <TextInput
        style={[
          styles.input,
          variant === 'password' && styles.passwordInput,
          error && styles.inputError,
          style
        ]}
        {...props}
      />
      {error && (
        <View style={styles.errorContainer}>
          {/* Error message can be added here */}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 18,
    fontSize: 16,
    width: '100%',
    minHeight: 56,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  passwordInput: {
    paddingRight: 50, // Space for eye icon
  },
  inputError: {
    borderColor: '#e74c3c',
  },
  errorContainer: {
    marginTop: 4,
  },
});




