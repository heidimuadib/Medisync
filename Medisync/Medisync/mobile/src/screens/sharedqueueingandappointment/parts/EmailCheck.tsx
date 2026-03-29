import React, { useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, TouchableWithoutFeedback } from 'react-native';

interface EmailCheckProps {
  value: string;
  onChange: (value: string) => void;
  onCheck: () => void;
  onSkip?: () => void;
  loading?: boolean;
  error?: string | null;
}

const EmailCheck: React.FC<EmailCheckProps> = ({ value, onChange, onCheck, onSkip, loading, error }) => {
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
          onPressIn={() => {}}
          onFocus={() => {}}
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
      
      {onSkip && (
        <TouchableOpacity
          style={styles.skipButton}
          disabled={loading}
          onPress={onSkip}
        >
          <Text style={styles.skipButtonText}>Continue without email</Text>
        </TouchableOpacity>
      )}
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
    fontSize: 20,
    fontWeight: '900',
    color: '#1e293b',
    marginBottom: 16,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  inputContainer: {
    marginBottom: 16,
  },
  input: {
    borderColor: '#e2e8f0',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    backgroundColor: '#f8fafc',
    color: '#1e293b',
    minHeight: 52,
    width: '100%',
  },
  button: {
    marginTop: 8,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonDisabled: {
    backgroundColor: '#94a3b8',
    elevation: 0,
    shadowOpacity: 0,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  error: {
    color: '#dc2626',
    fontSize: 14,
    marginBottom: 5,
    textAlign: 'center',
  },
  skipButton: {
    marginTop: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  skipButtonText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default EmailCheck;

