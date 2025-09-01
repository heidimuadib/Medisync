import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Modal, ScrollView, ActivityIndicator, Platform, useWindowDimensions } from 'react-native';
import { fetchDoctors } from '../../../../services/patientService';

type Doctor = {
  id: string;
  first_name: string;
  last_name: string;
  specialization?: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onJoin: (doctorUserId: string, reasonForVisit?: string, doctorInfo?: {name: string, department: string}) => void;
  loading: boolean;
};

export default function JoinQueueModal({ visible, onClose, onJoin, loading }: Props) {
  const { height: screenHeight } = useWindowDimensions(); // Get screen height for consistent sizing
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
      const selectedDoctorData = doctors.find(d => d.id === selectedDoctor);
      const doctorInfo = selectedDoctorData ? {
        name: `Dr. ${selectedDoctorData.first_name} ${selectedDoctorData.last_name}`,
        department: selectedDoctorData.specialization || 'General Medicine'
      } : undefined;
      
      onJoin(selectedDoctor, reasonForVisit.trim() || undefined, doctorInfo);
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

  // Use unified styles for both mobile and web with dynamic height calculation
  const overlayStyle = styles.overlay;
  const modalStyle = [
    styles.modal,
    { 
      minHeight: Platform.OS === 'web' ? screenHeight * 0.4 : screenHeight * 0.6, // Web: 40%, Native: 60%
      maxHeight: Platform.OS === 'web' ? screenHeight * 0.7 : screenHeight * 0.9, // Web: 70%, Native: 90%
    }
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={overlayStyle}>
        <View style={modalStyle}>
          <View style={styles.header}>
            <Text style={styles.title}>Join Queue</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.content} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select Doctor</Text>
              {loadingDoctors ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size={Platform.OS === 'web' ? 'large' : 'small'} />
                  <Text style={styles.loadingText}>Loading doctors...</Text>
                </View>
              ) : doctors.length > 0 ? (
                <View style={styles.doctorList}>
                  {doctors.map((doctor) => (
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
                        <Text style={styles.doctorSpecialization}>
                          {doctor.specialization || 'General Medicine'}
                        </Text>
                      </View>
                      {selectedDoctor === doctor.id && (
                        <View style={styles.selectedIndicator}>
                          <Text style={styles.selectedIndicatorText}>✓</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <Text style={styles.noDoctorsText}>No doctors available</Text>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Reason for Visit (Optional)</Text>
              <TextInput
                style={styles.reasonInput}
                placeholder="Describe your symptoms or reason for visit..."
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
  // Unified styles for both mobile and web
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 5,
  },
  
  // Shared styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginTop: 8,
    color: '#6b7280',
  },
  doctorList: {
    gap: 8,
  },
  doctorOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  doctorOptionSelected: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  doctorInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  doctorSpecialization: {
    fontSize: 14,
    color: '#6b7280',
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedIndicatorText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  noDoctorsText: {
    textAlign: 'center',
    color: '#6b7280',
    fontStyle: 'italic',
    paddingVertical: 20,
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1f2937',
    backgroundColor: '#ffffff',
    minHeight: 80,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  joinButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
  },
  joinButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  joinButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});
