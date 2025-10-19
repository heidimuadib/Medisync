import React, { useState, useRef, useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, TextInput, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, ActivityIndicator } from 'react-native';

interface ReasonPromptModalProps {
  visible: boolean;
  title?: string;
  placeholder?: string;
  loading?: boolean;
  onCancel: () => void;
  onSubmit: (reason: string) => void;
}

const ReasonPromptModal: React.FC<ReasonPromptModalProps> = ({ visible, title = 'Enter reason', placeholder = 'Reason...', loading = false, onCancel, onSubmit }) => {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<TextInput>(null);
  useEffect(() => { if (visible) setReason(''); }, [visible]);

  const isValid = reason.trim().length > 0;
  const showError = touched && !isValid;

  useEffect(() => {
    if (visible && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 250); // wait for modal animation
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onCancel}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            {/* DO NOT close modal on overlay tap. Only dismiss keyboard. */}
            <View style={styles.backdrop} />
          </TouchableWithoutFeedback>
          <View style={styles.modal}>
            <Text style={styles.title}>{title}</Text>
            <TextInput
              ref={inputRef}
              style={[styles.input, showError && styles.inputError]}
              value={reason}
              onChangeText={setReason}
              placeholder={placeholder}
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={3}
              autoFocus={true}
              editable={!loading}
              onBlur={() => setTouched(true)}
              returnKeyType="done"
              onSubmitEditing={() => { setTouched(true); if (isValid && !loading) onSubmit(reason.trim()); }}
              maxLength={500}
            />
            {showError && <Text style={styles.errorText}>Reason is required</Text>}
            <View style={styles.buttonRow}>
              <TouchableOpacity onPress={onCancel} style={styles.cancelButton} disabled={loading}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { setTouched(true); if (isValid && !loading) onSubmit(reason.trim()); }}
                style={[styles.confirmButton, (!isValid || loading) && styles.confirmButtonDisabled]}
                disabled={!isValid || loading}
              >
                {loading
                  ? <ActivityIndicator color="#FFF" />
                  : <Text style={styles.confirmText}>Confirm</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.34)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  modal: {
    width: 320,
    maxWidth: '90%',
    backgroundColor: '#FFF',
    borderRadius: 18,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 18,
    alignSelf: 'center',
    zIndex: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    color: '#111827',
    textAlign: 'center',
  },
  input: {
    borderColor: '#D1D5DB',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    minHeight: 64,
    maxHeight: 128,
    color: '#111827',
    backgroundColor: '#F9FAFB',
    marginBottom: 3,
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 13,
    marginBottom: 5,
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 14,
    gap: 10,
  },
  cancelButton: {
    paddingHorizontal: 15, paddingVertical: 8,
    borderRadius: 7,
    backgroundColor: '#F3F4F6',
    marginRight: 6,
  },
  cancelText: {
    color: '#4B5563',
    fontWeight: '600',
    fontSize: 15,
  },
  confirmButton: {
    paddingHorizontal: 18, paddingVertical: 8,
    borderRadius: 7,
    backgroundColor: '#3B82F6',
  },
  confirmButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  confirmText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 15,
  },
});

export default ReasonPromptModal;
