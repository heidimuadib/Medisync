import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Modal, ScrollView, ActivityIndicator } from 'react-native';
import { fetchDoctors } from '../../../../../services/patientService';

type Doctor = {
  id: string;
  first_name: string;
  last_name: string;
  department?: string;
  specialization?: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onJoin: (doctorUserId: string, reasonForVisit?: string) => void;
  loading: boolean;
};

export default function JoinQueueModal({ visible, onClose, onJoin, loading }: Props) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<string>('');
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [loadingDoctors, setLoadingDoctors] = useState(false);

  useEffect(() => {
    if (visible) {
      loadDoctors();
    }
  }, [visible]);

  const loadDoctors = async () => {
    setLoadingDoctors(true);
    try {
      const data = await fetchDoctors() as Doctor[];
      setDoctors(Array.isArray(data) ? data : []);
      if (data && data.length > 0) {
        setSelectedDoctor(data[0].id);
      }
    } catch (error) {
      console.error('Failed to load doctors:', error);
    } finally {
      setLoadingDoctors(false);
    }
  };

  const handleJoin = () => {
    if (selectedDoctor) {
      onJoin(selectedDoctor, reasonForVisit.trim() || undefined);
    }
  };

  const resetForm = () => {
    setSelectedDoctor('');
    setReasonForVisit('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.title}>Join Queue</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select Doctor</Text>
              {loadingDoctors ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator />
                  <Text style={styles.loadingText}>Loading doctors...</Text>
                </View>
              ) : (
                <View style={styles.doctorList}>
                  {doctors.map(doctor => (
                    <TouchableOpacity
                      key={doctor.id}
                      style={[
                        styles.doctorOption,
                        selectedDoctor === doctor.id && styles.doctorOptionSelected
                      ]}
                      onPress={() => setSelectedDoctor(doctor.id)}
                    >
                      <View style={styles.doctorInfo}>
                        <Text style={styles.doctorName}>
                          Dr. {doctor.first_name} {doctor.last_name}
                        </Text>
                        {(doctor.department || doctor.specialization) && (
                          <Text style={styles.doctorDetails}>
                            {doctor.department || doctor.specialization}
                          </Text>
                        )}
                      </View>
                      {selectedDoctor === doctor.id && (
                        <View style={styles.selectedIndicator}>
                          <Text style={styles.selectedIndicatorText}>✓</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Reason for Visit (Optional)</Text>
              <TextInput
                style={styles.reasonInput}
                placeholder="Brief description of your visit..."
                value={reasonForVisit}
                onChangeText={setReasonForVisit}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity onPress={handleClose} style={styles.cancelButton}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleJoin}
              style={[styles.joinButton, (!selectedDoctor || loading) && styles.joinButtonDisabled]}
              disabled={!selectedDoctor || loading}
            >
              <Text style={styles.joinButtonText}>
                {loading ? 'Joining...' : 'Join Queue'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb'
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a'
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center'
  },
  closeButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#64748b'
  },
  content: {
    padding: 24
  },
  section: {
    marginBottom: 24
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 16
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 20
  },
  loadingText: {
    marginTop: 8,
    color: '#64748b'
  },
  doctorList: {
    gap: 12
  },
  doctorOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    backgroundColor: '#fafafa'
  },
  doctorOptionSelected: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff'
  },
  doctorInfo: {
    flex: 1
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4
  },
  doctorDetails: {
    fontSize: 14,
    color: '#64748b'
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center'
  },
  selectedIndicatorText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#ffffff',
    minHeight: 80
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    padding: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e5e7eb'
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center'
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#475569'
  },
  joinButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#3b82f6',
    alignItems: 'center'
  },
  joinButtonDisabled: {
    backgroundColor: '#94a3b8'
  },
  joinButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff'
  }
});
