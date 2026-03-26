import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../../../../../context/AuthContext';
import { usePatient } from '../../../../../context/PatientContext';

interface ProfileCompletionModalProps {
  visible: boolean;
  onClose: () => void;
  actionType: 'queue' | 'booking';
  onCompleteProfile: () => void;
}

export default function ProfileCompletionModal({ visible, onClose, actionType, onCompleteProfile }: ProfileCompletionModalProps) {
  const { user } = useAuth();
  const { selectedPatient } = usePatient();

  const handleCompleteProfile = () => {
    onClose();
    onCompleteProfile();
  };

  const handleCancel = () => {
    onClose();
  };

  const getActionText = () => {
    switch (actionType) {
      case 'queue':
        return 'join the queue';
      case 'booking':
        return 'book an appointment';
      default:
        return 'continue';
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>👋</Text>
            </View>
            
            <Text style={styles.title}>Complete Your Profile</Text>
            
            <Text style={styles.message}>
              To {getActionText()}, we need a few details. Please complete {selectedPatient ? `${selectedPatient.first_name}'s` : 'your'} profile to continue.
            </Text>
            
            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={handleCancel}
              >
                <Text style={styles.cancelButtonText}>Maybe Later</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.completeButton} 
                onPress={handleCompleteProfile}
              >
                <Text style={styles.completeButtonText}>Complete Profile</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  modalContent: {
    padding: 32,
    alignItems: 'center',
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F0F9FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  icon: {
    fontSize: 36,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#64748B',
  },
  completeButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
  },
  completeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
});
