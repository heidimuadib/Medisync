import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Image,
  Linking,
} from 'react-native';
import { fetchAllPatients, fetchPatientMedicalRecords, addPatientMedicalRecord } from '../../../services/doctorService';
import { useAuth } from '../../../context/AuthContext';

// Import file pickers
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

interface MedicalRecord {
  record_id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id?: string;
  visit_date: string;
  chief_complaint?: string;
  diagnosis?: string;
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  document_url?: string;
  created_at: string;
  updated_at: string;
}

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  profilePictureUrl?: string;
}

export default function PatientListScreen() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newRecord, setNewRecord] = useState({
    doctor_id: user?.id || '',
    appointment_id: '',
    visit_date: new Date().toISOString().split('T')[0],
    chief_complaint: '',
    diagnosis: '',
    treatment_prescription: '',
    lab_requests: '',
    notes: ''
  });
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchAllPatientsData = async () => {
    try {
      const data = await fetchAllPatients();
      // data.patients is an array of all patients
      const patientsList = (data.patients || []).map((patient: any) => ({
        id: patient.id,
        firstName: patient.firstName || '',
        lastName: patient.lastName || '',
        email: patient.email || '',
        phoneNumber: patient.phoneNumber || '',
        dateOfBirth: patient.dateOfBirth || '',
        gender: patient.gender || '',
        address: patient.address || '',
        profilePictureUrl: patient.profilePictureUrl || undefined,
      }));
      setPatients(patientsList);
    } catch (error) {
      console.error('Error fetching all patients:', error);
      setPatients([]);
    }
  };

  // Fetch all patients in the system
  useEffect(() => {
    fetchAllPatientsData();
  }, []);

  const searchPatients = async (query: string) => {
    try {
      setIsSearching(true);
      const data = await fetchAllPatients(query);
      const patientsList = (data.patients || []).map((patient: any) => ({
        id: patient.id,
        firstName: patient.firstName || '',
        lastName: patient.lastName || '',
        email: patient.email || '',
        phoneNumber: patient.phoneNumber || '',
        dateOfBirth: patient.dateOfBirth || '',
        gender: patient.gender || '',
        address: patient.address || '',
        profilePictureUrl: patient.profilePictureUrl || undefined,
      }));
      setPatients(patientsList);
    } catch (error) {
      console.error('Error searching patients:', error);
      setPatients([]);
    } finally {
      setIsSearching(false);
    }
  };

  const fetchRecords = async (patientId: string) => {
    try {
      setLoading(true);
      console.log('Fetching medical records for patient:', patientId);
      const records = await fetchPatientMedicalRecords(patientId);
      console.log('Medical records received:', records);
      setMedicalRecords(records);
    } catch (error: any) {
      console.error('Error fetching medical records:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to fetch medical records';
      Alert.alert('Error', `Failed to fetch medical records: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    if (selectedPatient) {
      setRefreshing(true);
      await fetchRecords(selectedPatient.id);
      setRefreshing(false);
    }
  };

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
    setSearchQuery('');
    fetchRecords(patient.id);
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    if (text.trim()) {
      // Debounce search to avoid too many API calls
      const timeoutId = setTimeout(() => {
        searchPatients(text);
      }, 300);
      return () => clearTimeout(timeoutId);
    } else {
      // If search is empty, fetch all patients
      fetchAllPatientsData();
    }
  };

  const handleAddRecord = async () => {
    if (!selectedPatient || !newRecord.chief_complaint.trim()) {
      Alert.alert('Error', 'Please enter a chief complaint for the medical record');
      return;
    }
    try {
      setSubmitting(true);
      const recordData = {
        ...newRecord,
        doctor_id: user?.id || '',
        document: selectedFile,
      };
      await addPatientMedicalRecord(selectedPatient.id, recordData);
      await fetchRecords(selectedPatient.id);
      setNewRecord({
        doctor_id: user?.id || '',
        appointment_id: '',
        visit_date: new Date().toISOString().split('T')[0],
        chief_complaint: '',
        diagnosis: '',
        treatment_prescription: '',
        lab_requests: '',
        notes: ''
      });
      setSelectedFile(null);
      setShowAddModal(false);
      Alert.alert('Success', 'Medical record added successfully');
    } catch (error) {
      console.error('Error adding medical record:', error);
      Alert.alert('Error', 'Failed to add medical record');
    } finally {
      setSubmitting(false);
    }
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

  const openDocument = (documentUrl: string) => {
    // In a real app, you'd handle opening PDFs/images
    Alert.alert('Document', `Would open: ${documentUrl}`);
  };


  const filteredRecords = medicalRecords.filter(record =>
    (record.chief_complaint || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (record.diagnosis || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (record.treatment_prescription || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (record.notes || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!selectedPatient) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Patient Medical Records</Text>
          <Text style={styles.headerSubtitle}>Select a patient to view their medical records</Text>
        </View>

        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search patients..."
            value={searchQuery}
            onChangeText={handleSearchChange}
            placeholderTextColor="#9ca3af"
          />
          {isSearching && (
            <ActivityIndicator size="small" color="#3b82f6" style={styles.searchLoader} />
          )}
        </View>

        <ScrollView style={styles.patientsList} showsVerticalScrollIndicator={false}>
          {patients.map((patient) => (
            <TouchableOpacity
              key={patient.id}
              style={styles.patientCard}
              onPress={() => handlePatientSelect(patient)}
            >
              <View style={styles.patientInfo}>
                <View style={styles.patientAvatar}>
                  <Text style={styles.patientInitials}>
                    {patient.firstName[0]}{patient.lastName[0]}
                  </Text>
                </View>
                <View style={styles.patientDetails}>
                  <Text style={styles.patientName}>
                    {patient.firstName} {patient.lastName}
                  </Text>
                  <Text style={styles.patientEmail}>{patient.email}</Text>
                  <Text style={styles.patientPhone}>{patient.phoneNumber}</Text>
                </View>
              </View>
              <View style={styles.arrowContainer}>
                <Text style={styles.arrow}>›</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setSelectedPatient(null)}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.patientHeader}>
          <Text style={styles.headerTitle}>
            {selectedPatient.firstName} {selectedPatient.lastName}
          </Text>
          <Text style={styles.headerSubtitle}>Medical Records</Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Text style={styles.addButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search medical records..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#9ca3af"
        />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.loadingText}>Loading medical records...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.recordsList}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {filteredRecords.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>📋</Text>
              <Text style={styles.emptyStateTitle}>No Medical Records</Text>
              <Text style={styles.emptyStateText}>
                {searchQuery ? 'No records match your search.' : 'No medical records found for this patient.'}
              </Text>
              {!searchQuery && (
                <TouchableOpacity
                  style={styles.emptyStateButton}
                  onPress={() => setShowAddModal(true)}
                >
                  <Text style={styles.emptyStateButtonText}>Add First Record</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            filteredRecords.map((record) => (
              <View key={record.record_id} style={styles.recordCard}>
                <View style={styles.recordHeader}>
                  <Text style={styles.recordTitle}>
                    {record.chief_complaint || 'Medical Record'}
                  </Text>
                  <Text style={styles.recordDate}>
                    {new Date(record.visit_date).toLocaleDateString()}
                  </Text>
                </View>
                
                {record.diagnosis && (
                  <View style={styles.recordSection}>
                    <Text style={styles.recordSectionTitle}>Diagnosis:</Text>
                    <Text style={styles.recordSectionText}>{record.diagnosis}</Text>
                  </View>
                )}
                
                {record.treatment_prescription && (
                  <View style={styles.recordSection}>
                    <Text style={styles.recordSectionTitle}>Treatment:</Text>
                    <Text style={styles.recordSectionText}>{record.treatment_prescription}</Text>
                  </View>
                )}
                
                {record.lab_requests && (
                  <View style={styles.recordSection}>
                    <Text style={styles.recordSectionTitle}>Lab Requests:</Text>
                    <Text style={styles.recordSectionText}>{record.lab_requests}</Text>
                  </View>
                )}
                
                {record.notes && (
                  <View style={styles.recordSection}>
                    <Text style={styles.recordSectionTitle}>Notes:</Text>
                    <Text style={styles.recordSectionText}>{record.notes}</Text>
                  </View>
                )}
                
                {record.document_url && (
                  <TouchableOpacity
                    style={styles.documentButton}
                    onPress={() => openDocument(record.document_url!)}
                  >
                    <Text style={styles.documentButtonText}>📎 View Document</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}
        </ScrollView>
      )}

      {/* Add Record Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => setShowAddModal(false)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add Medical Record</Text>
            <TouchableOpacity
              style={styles.modalSaveButton}
              onPress={handleAddRecord}
              disabled={submitting || !newRecord.chief_complaint.trim()}
            >
              <Text style={[
                styles.modalSaveText,
                (!newRecord.chief_complaint.trim() || submitting) && styles.modalSaveTextDisabled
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
                value={newRecord.visit_date}
                onChangeText={(text) => setNewRecord({ ...newRecord, visit_date: text })}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#9ca3af"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Chief Complaint *</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={newRecord.chief_complaint}
                onChangeText={(text) => setNewRecord({ ...newRecord, chief_complaint: text })}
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
                value={newRecord.diagnosis}
                onChangeText={(text) => setNewRecord({ ...newRecord, diagnosis: text })}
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
                value={newRecord.treatment_prescription}
                onChangeText={(text) => setNewRecord({ ...newRecord, treatment_prescription: text })}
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
                value={newRecord.lab_requests}
                onChangeText={(text) => setNewRecord({ ...newRecord, lab_requests: text })}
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
                value={newRecord.notes}
                onChangeText={(text) => setNewRecord({ ...newRecord, notes: text })}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    marginRight: 15,
  },
  backButtonText: {
    fontSize: 16,
    color: '#3b82f6',
    fontWeight: '600',
  },
  patientHeader: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  addButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
    flex: 1,
  },
  searchLoader: {
    marginLeft: 12,
  },
  patientsList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  patientCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    boxShadow: '0px 1px 4px rgba(0,0,0,0.05)',
    elevation: 1,
  },
  patientInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  patientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  patientInitials: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  patientDetails: {
    flex: 1,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  patientEmail: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 2,
  },
  patientPhone: {
    fontSize: 14,
    color: '#6b7280',
  },
  arrowContainer: {
    marginLeft: 12,
  },
  arrow: {
    fontSize: 20,
    color: '#9ca3af',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  recordsList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyStateButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyStateButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  recordCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    boxShadow: '0px 1px 4px rgba(0,0,0,0.05)',
    elevation: 1,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  recordTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 12,
  },
  recordDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  recordDescription: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
    marginBottom: 12,
  },
  recordSection: {
    marginBottom: 12,
  },
  recordSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  recordSectionText: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  documentButton: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  documentButtonText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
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


