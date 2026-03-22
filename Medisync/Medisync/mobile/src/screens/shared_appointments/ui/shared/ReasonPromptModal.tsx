import React, { useState, useRef, useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, TextInput, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, ActivityIndicator } from 'react-native';

interface ReasonPromptModalProps {
  visible: boolean;
  title?: string;
  description?: string; // new prop
  placeholder?: string;
  loading?: boolean;
  onCancel: () => void;
  onSubmit: (reason: string) => void;
  confirmLabel?: string;
  cancelLabel?: string;
}

const ReasonPromptModal: React.FC<ReasonPromptModalProps> = ({ visible, title = 'Enter reason', description, placeholder = 'Reason...', loading = false, onCancel, onSubmit, confirmLabel = 'Confirm', cancelLabel = 'Cancel' }) => {
  const [reason, setReason] = useState('');
  const inputRef = useRef<TextInput>(null);
  useEffect(() => { if (visible) setReason(''); }, [visible]);

  useEffect(() => {
    if (visible && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 250);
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
            <View style={styles.backdrop} />
          </TouchableWithoutFeedback>
          <View style={styles.modal}>
            <Text style={styles.title}>{title}</Text>
            {description && <Text style={{ color: '#374151', marginBottom: 10, textAlign: 'center' }}>{description}</Text>}
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={reason}
              onChangeText={setReason}
              placeholder={placeholder}
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={3}
              autoFocus={true}
              editable={!loading}
              returnKeyType="done"
              onSubmitEditing={() => { if (!loading) onSubmit(reason.trim()); }}
              maxLength={500}
            />
            <View style={styles.buttonRow}>
              <TouchableOpacity onPress={onCancel} style={styles.cancelButton} disabled={loading}>
                <Text style={styles.cancelText}>{cancelLabel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { if (!loading) onSubmit(reason.trim()); }}
                style={[styles.confirmButton, loading && styles.confirmButtonDisabled]}
                disabled={loading}
              >
                {loading
                  ? <ActivityIndicator color="#FFF" />
                  : <Text style={styles.confirmText}>{confirmLabel}</Text>}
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
