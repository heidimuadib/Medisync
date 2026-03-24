import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { usePatient } from '../../context/PatientContext';
import type { Patient } from '../../services/patientService';

interface PatientSelectorModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectPatient: (patient: Patient) => void;
  title?: string;
  subtitle?: string;
}

const relationshipLabels: any = {
  'SELF': 'Self',
  'SON': 'Son',
  'DAUGHTER': 'Daughter',
  'SPOUSE': 'Spouse',
  'FATHER': 'Father',
  'MOTHER': 'Mother',
  'BROTHER': 'Brother',
  'SISTER': 'Sister',
  'GRANDFATHER': 'Grandfather',
  'GRANDMOTHER': 'Grandmother',
  'UNCLE': 'Uncle',
  'AUNT': 'Aunt',
  'COUSIN': 'Cousin',
  'OTHER': 'Other',
};

const getPatientIcon = (relationship: string) => {
  switch (relationship) {
    case 'SELF': return '👤';
    case 'SON': return '👦';
    case 'DAUGHTER': return '👧';
    case 'SPOUSE': return '💑';
    case 'FATHER': return '👨';
    case 'MOTHER': return '👩';
    case 'BROTHER': return '👨‍💼';
    case 'SISTER': return '👩‍💼';
    case 'GRANDFATHER': return '👴';
    case 'GRANDMOTHER': return '👵';
    default: return '👤';
  }
};

const calculateAge = (dateOfBirth: string): string => {
  if (!dateOfBirth) return 'Age not set';
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age.toString();
};

export default function PatientSelectorModal({
  visible,
  onClose,
  onSelectPatient,
  title = 'Select Patient',
  subtitle = 'Choose which patient to proceed with'
}: PatientSelectorModalProps) {
  const { patients } = usePatient();

  const handleSelectPatient = (patient: Patient) => {
    onSelectPatient(patient);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <Text style={styles.modalSubtitle}>{subtitle}</Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.patientList} showsVerticalScrollIndicator={false}>
            {patients.map((patient) => (
              <TouchableOpacity
                key={patient.id}
                style={[
                  styles.patientCard,
                  patient.relationship_to_user === 'SELF' && styles.selfCard
                ]}
                onPress={() => handleSelectPatient(patient)}
              >
                <View style={styles.patientInfo}>
                  <Text style={styles.patientIcon}>
                    {getPatientIcon(patient.relationship_to_user)}
                  </Text>
                  <View style={styles.patientDetails}>
                    <Text style={styles.patientName}>
                      {[patient.first_name, patient.middle_name, patient.last_name]
                        .filter(Boolean)
                        .join(' ')}
                    </Text>
                    <Text style={styles.patientRelationship}>
                      {relationshipLabels[patient.relationship_to_user] || patient.relationship_to_user}
                    </Text>
                    {patient.date_of_birth && (
                      <Text style={styles.patientAge}>
                        {calculateAge(patient.date_of_birth)} years old
                      </Text>
                    )}
                  </View>
                </View>
                <View style={styles.selectIndicator}>
                  <Text style={styles.selectArrow}>→</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    maxWidth: 440,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    position: 'relative',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#64748b',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: 'bold',
  },
  patientList: {
    maxHeight: 400,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  selfCard: {
    backgroundColor: '#eff6ff',
    borderColor: '#2563eb',
    borderWidth: 2,
  },
  patientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  patientIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  patientDetails: {
    flex: 1,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  patientRelationship: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 2,
  },
  patientAge: {
    fontSize: 12,
    color: '#94a3b8',
  },
  selectIndicator: {
    marginLeft: 12,
  },
  selectArrow: {
    fontSize: 18,
    color: '#2563eb',
    fontWeight: 'bold',
  },
});
