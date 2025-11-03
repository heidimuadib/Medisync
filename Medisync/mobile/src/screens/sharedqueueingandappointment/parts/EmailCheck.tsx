import React, { useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, TouchableWithoutFeedback } from 'react-native';

interface EmailCheckProps {
  value: string;
  onChange: (value: string) => void;
  onCheck: () => void;
  loading?: boolean;
  error?: string | null;
}

const EmailCheck: React.FC<EmailCheckProps> = ({ value, onChange, onCheck, loading, error }) => {
  const inputRef = useRef<TextInput>(null);

  // Auto-focus the input when component mounts
  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  const handleInputPress = () => {
    inputRef.current?.focus();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Patient Email</Text>
      
      <View style={styles.inputContainer}>
        <TextInput
          ref={inputRef}
          placeholder="Enter patient email address"
          value={value}
          onChangeText={onChange}
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          editable={true}
          returnKeyType="next"
          onSubmitEditing={onCheck}
          blurOnSubmit={false}
          selectTextOnFocus={true}
          onPressIn={() => console.log('Input pressed')}
          onFocus={() => console.log('Input focused')}
        />
      </View>
      
      {error && <Text style={styles.error}>{error}</Text>}
      <TouchableOpacity
        style={[styles.button, (!value || loading) && styles.buttonDisabled]}
        disabled={!value || loading}
        onPress={onCheck}
      >
        <Text style={styles.buttonText}>{loading ? 'Checking…' : 'Next'}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingVertical: 20,
    justifyContent: 'center',
    width: '100%',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 12,
  },
  input: {
    borderColor: '#D1D5DB',
    borderWidth: 2,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
    minHeight: 48,
    width: '100%',
  },
  button: {
    marginTop: 0,
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#A7F3D0',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  error: {
    color: '#dc2626',
    fontSize: 14,
    marginBottom: 5,
    textAlign: 'center',
  },
});

export default EmailCheck;

