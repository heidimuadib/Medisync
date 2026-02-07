import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

interface MedicalRecordData {
  doctor_id: string;
  appointment_id: string;
  visit_date: string;
  chief_complaint: string;
  diagnosis: string;
  treatment_prescription: string;
  lab_requests: string;
  notes: string;
}

interface MedicalRecordModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (recordData: MedicalRecordData, file: any) => Promise<void>;
  submitting: boolean;
  initialData?: Partial<MedicalRecordData>;
}

export default function MedicalRecordModal({
  visible,
  onClose,
  onSubmit,
  submitting,
  initialData,
}: MedicalRecordModalProps) {
  const [recordData, setRecordData] = React.useState<MedicalRecordData>({
    doctor_id: initialData?.doctor_id || '',
    appointment_id: initialData?.appointment_id || '',
    visit_date: initialData?.visit_date || new Date().toISOString().split('T')[0],
    chief_complaint: initialData?.chief_complaint || '',
    diagnosis: initialData?.diagnosis || '',
    treatment_prescription: initialData?.treatment_prescription || '',
    lab_requests: initialData?.lab_requests || '',
    notes: initialData?.notes || '',
  });
  const [selectedFile, setSelectedFile] = React.useState<any>(null);

  React.useEffect(() => {
    if (initialData) {
      setRecordData({
        doctor_id: initialData.doctor_id || '',
        appointment_id: initialData.appointment_id || '',
        visit_date: initialData.visit_date || new Date().toISOString().split('T')[0],
        chief_complaint: initialData.chief_complaint || '',
        diagnosis: initialData.diagnosis || '',
        treatment_prescription: initialData.treatment_prescription || '',
        lab_requests: initialData.lab_requests || '',
        notes: initialData.notes || '',
      });
    }
  }, [initialData]);

  const handleSubmit = async () => {
    if (!recordData.chief_complaint.trim()) {
      Alert.alert('Error', 'Please enter a chief complaint for the medical record');
      return;
    }
    await onSubmit(recordData, selectedFile);
    // Reset form after successful submit
    setRecordData({
      doctor_id: recordData.doctor_id,
      appointment_id: '',
      visit_date: new Date().toISOString().split('T')[0],
      chief_complaint: '',
      diagnosis: '',
      treatment_prescription: '',
      lab_requests: '',
      notes: '',
    });
    setSelectedFile(null);
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedFile(result.assets[0]);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedFile(result.assets[0]);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity
            style={styles.modalCancelButton}
            onPress={onClose}
          >
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Add Medical Record</Text>
          <TouchableOpacity
            style={styles.modalSaveButton}
            onPress={handleSubmit}
            disabled={submitting || !recordData.chief_complaint.trim()}
          >
            <Text style={[
              styles.modalSaveText,
              (!recordData.chief_complaint.trim() || submitting) && styles.modalSaveTextDisabled
            ]}>
              {submitting ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Visit Date *</Text>
            <TextInput
              style={styles.textInput}
              value={recordData.visit_date}
              onChangeText={(text) => setRecordData({ ...recordData, visit_date: text })}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#9ca3af"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Chief Complaint *</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={recordData.chief_complaint}
              onChangeText={(text) => setRecordData({ ...recordData, chief_complaint: text })}
              placeholder="Enter chief complaint"
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Diagnosis</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={recordData.diagnosis}
              onChangeText={(text) => setRecordData({ ...recordData, diagnosis: text })}
              placeholder="Enter diagnosis"
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Treatment/Prescription</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={recordData.treatment_prescription}
              onChangeText={(text) => setRecordData({ ...recordData, treatment_prescription: text })}
              placeholder="Enter treatment or prescription details"
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Lab Requests</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={recordData.lab_requests}
              onChangeText={(text) => setRecordData({ ...recordData, lab_requests: text })}
              placeholder="Enter lab requests"
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Notes</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={recordData.notes}
              onChangeText={(text) => setRecordData({ ...recordData, notes: text })}
              placeholder="Enter additional notes"
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Document (Optional)</Text>
            {selectedFile ? (
              <View style={styles.selectedFileContainer}>
                <Text style={styles.selectedFileName}>{selectedFile.name}</Text>
                <TouchableOpacity
                  style={styles.removeFileButton}
                  onPress={() => setSelectedFile(null)}
                >
                  <Text style={styles.removeFileText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.fileButtonsContainer}>
                <TouchableOpacity style={styles.fileButton} onPress={pickDocument}>
                  <Text style={styles.fileButtonText}>📄 Pick Document</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.fileButton} onPress={pickImage}>
                  <Text style={styles.fileButtonText}>📷 Pick Image</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalCancelButton: {
    paddingVertical: 8,
  },
  modalCancelText: {
    fontSize: 16,
    color: '#6b7280',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalSaveButton: {
    paddingVertical: 8,
  },
  modalSaveText: {
    fontSize: 16,
    color: '#3b82f6',
    fontWeight: '600',
  },
  modalSaveTextDisabled: {
    color: '#9ca3af',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  selectedFileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    padding: 12,
    borderRadius: 8,
  },
  selectedFileName: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  removeFileButton: {
    marginLeft: 12,
  },
  removeFileText: {
    fontSize: 14,
    color: '#ef4444',
    fontWeight: '500',
  },
  fileButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  fileButton: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  fileButtonText: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
});

