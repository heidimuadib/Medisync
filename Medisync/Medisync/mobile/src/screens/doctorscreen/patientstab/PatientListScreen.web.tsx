import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { usePatients } from './hooks/usePatients';
import { useMedicalRecords } from './hooks/useMedicalRecords';
import PatientCard from './components/PatientCard';
import MedicalRecordCard from './components/MedicalRecordCard';
import MedicalRecordModal from './components/MedicalRecordModal';
import MedicalRecordDetailsModal from './components/MedicalRecordDetailsModal';
import PatientDetailsModal from './components/PatientDetailsModal';
import { formatDate } from './utils/date.utils';
import type { Patient } from './types/patient.types';
import type { MedicalRecord } from './types/patient.types';
import VitalsModal from './components/VitalsModal';
import { createPatientVitals } from '../../../services/staffService';
import { StaffPatientVitalsContent } from '../../STAFF/patients/StaffPatientVitalsScreen';

type StaffVitalsViewState = {
  visible: boolean;
  patient: Patient | null;
};

export default function PatientListScreen() {
  const { user } = useAuth();
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedPatientForDetails, setSelectedPatientForDetails] = useState<Patient | null>(null);
  const [showRecordDetailsModal, setShowRecordDetailsModal] = useState(false); // We'll remove usage but keep for safety if needed
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [showVitalsModal, setShowVitalsModal] = useState(false);
  const [selectedPatientForVitals, setSelectedPatientForVitals] = useState<Patient | null>(null);
  const [submittingVitals, setSubmittingVitals] = useState(false);
  const [staffVitalsView, setStaffVitalsView] = useState<StaffVitalsViewState>({ visible: false, patient: null });

  const accountRole = user?.role === 'STAFF' ? 'staff' : 'doctor';
  const {
    patients,
    loading,
    loadingMore,
    hasMore,
    getFilteredPatients,
    loadMore,
    onRefresh: refreshPatients,
  } = usePatients({ mode: accountRole });
  const {
    medicalRecords,
    loading: recordsLoading,
    loadingMore: recordsLoadingMore,
    refreshing,
    submitting,
    hasMore: recordsHasMore,
    initialFetchComplete,
    fetchRecords,
    loadMore: loadMoreRecords,
    onRefresh,
    saveRecord,
  } = useMedicalRecords(selectedPatient?.id);

  const filteredPatients = useMemo(() => getFilteredPatients(searchQuery), [patients, searchQuery, getFilteredPatients]);
  
  const filteredRecords = useMemo(() => {
    if (!searchQuery.trim()) return medicalRecords;
    const query = searchQuery.toLowerCase();
    return medicalRecords.filter(record => {
      const icdMatches = record.diagnosis_icd_codes?.some(icd => 
        (icd.code || '').toLowerCase().includes(query) || 
        (icd.description || '').toLowerCase().includes(query)
      );

      const matchesText =
        (record.chief_complaint || '').toLowerCase().includes(query) ||
        (record.diagnosis || '').toLowerCase().includes(query) ||
        (record.assessment || '').toLowerCase().includes(query) ||
        (record.treatment_prescription || '').toLowerCase().includes(query) ||
        (record.notes || '').toLowerCase().includes(query) ||
        icdMatches;

      if (record.visit_date) {
        try {
          const formattedDate = formatDate(record.visit_date).toLowerCase();
          const rawDate = record.visit_date.toLowerCase();
          return matchesText || formattedDate.includes(query) || rawDate.includes(query);
        } catch (error) {
          return matchesText;
        }
      }
      return matchesText;
    });
  }, [medicalRecords, searchQuery]);

  // Group records by Case (Threading)
  // This collapses multiple visit entries into a single visual Card
  const groupedRecords = useMemo(() => {
    const groups: Record<string, MedicalRecord[]> = {};
    
    // Process filtered records to preserve search functionality
    filteredRecords.forEach(record => {
      // The Root ID is the first record in the thread
      const caseId = record.parent_record_id || record.record_id;
      if (!groups[caseId]) groups[caseId] = [];
      groups[caseId].push(record);
    });
    
    // Sort groups by the date of the LATEST entry in each group
    return Object.values(groups).sort((a,b) => {
      const dateA = new Date(a[0].visit_date).getTime();
      const dateB = new Date(b[0].visit_date).getTime();
      return dateB - dateA;
    });
  }, [filteredRecords]);

  const openStaffVitals = useCallback((patient: Patient) => {
    setStaffVitalsView({ visible: true, patient });
  }, []);

  const closeStaffVitals = useCallback(() => {
    setStaffVitalsView({ visible: false, patient: null });
  }, []);

  const handleVitalsPress = useCallback((patient: Patient) => {
    if (user?.role === 'STAFF') {
      openStaffVitals(patient);
    } else {
      setSelectedPatientForVitals(patient);
      setShowVitalsModal(true);
    }
  }, [openStaffVitals, user]);

  const handlePatientSelect = useCallback((patient: Patient) => {
    if (user?.role === 'DOCTOR') {
      setSelectedPatient(patient);
      setSearchQuery('');
    }
  }, [user?.role]);

  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);
  }, []);

  const handleAddRecord = async (recordData: any, file: any) => {
    if (!selectedPatient) {
      Alert.alert('Error', 'No patient selected');
      return;
    }

    // Threading logic: If we're continuing a card, link this new record to it
    const submissionData = {
      ...recordData,
      parent_record_id: selectedRecord ? (selectedRecord.parent_record_id || selectedRecord.record_id) : null
    };

    const success = await saveRecord(selectedPatient.id, user?.id || '', submissionData, file);
    if (success) {
      setShowAddModal(false);
      setSelectedRecord(null);
    }
  };

  const openDocument = (documentUrl: string) => {
    Alert.alert('Document', `Would open: ${documentUrl}`);
  };

  const handleDetailsPress = (patient: Patient) => {
    setSelectedPatientForDetails(patient);
    setShowDetailsModal(true);
  };

  const handleMedicalRecordsPress = (patient: Patient) => {
    // Navigate to medical records for this patient
    handlePatientSelect(patient);
  };

  const handleRecordPress = useCallback((record: MedicalRecord) => {
    setSelectedRecord(record);
    if (user?.role === 'DOCTOR') {
      setShowAddModal(true);
    } else {
      setShowRecordDetailsModal(true);
    }
  }, [user?.role]);


  const renderPatientCard = useCallback(({ item: patient }: { item: Patient }) => (
    <PatientCard
      patient={patient}
      onPress={handlePatientSelect}
      onDetailsPress={handleDetailsPress}
      onMedicalRecordsPress={user?.role === 'DOCTOR' ? handleMedicalRecordsPress : undefined}
      onVitalsPress={user?.role === 'STAFF' ? handleVitalsPress : undefined}
    />
  ), [handlePatientSelect, handleDetailsPress, handleMedicalRecordsPress, handleVitalsPress, user]);

  const RootView = Platform.OS === 'web' ? View : SafeAreaView;

  return (
    <RootView
      style={styles.safeArea}
      {...(Platform.OS === 'web' ? {
        className: 'patient-list-root'
      } as any : { edges: ['top'] })}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .patient-list-root {
            max-width: 1165px !important;
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
            display: flex !important;
            flex-direction: column !important;
            background-color: #f1f5f9 !important;
          }
        ` }} />
      )}
      <View style={Platform.OS === 'web' ? styles.webOuter : styles.nativeOuter}>
        <View style={Platform.OS === 'web' ? styles.webInner : styles.nativeInner}>
          <View style={styles.container}>
            {/* Patient List View - Keep mounted but hidden when viewing records */}
            <View style={[
              styles.viewContainer,
              selectedPatient && { opacity: 0, pointerEvents: 'none' as const, position: 'absolute' as const, zIndex: -1, display: 'none' as const }
            ]}>
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <View style={styles.headerIconContainer}>
                    <MaterialIcons name="people" size={24} color="#3b82f6" />
                  </View>
                  <View style={styles.headerContent}>
                    <Text style={styles.headerTitle}>Patients</Text>
                    <Text style={styles.headerSubtitle}>
                      {user?.role === 'DOCTOR' ? 'Select a patient to view their medical records' : 'Select a patient to view their vitals'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.searchContainer}>
                <View style={styles.searchInputContainer}>
                  <MaterialIcons name="search" size={20} color="#64748b" style={styles.searchIcon} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search patients by name, email, or phone..."
                    value={searchQuery}
                    onChangeText={handleSearchChange}
                    placeholderTextColor="#94a3b8"
                  />
                </View>
              </View>

              {loading && patients.length === 0 ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#3b82f6" />
                  <Text style={styles.loadingText}>Loading patients...</Text>
                </View>
              ) : filteredPatients.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateIcon}>👥</Text>
                  <Text style={styles.emptyStateTitle}>No Patients Found</Text>
                  <Text style={styles.emptyStateText}>
                    {searchQuery ? 'No patients match your search.' : 'No patients available.'}
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={filteredPatients}
                  renderItem={renderPatientCard}
                  keyExtractor={(item: Patient) => item.id}
                  style={styles.patientsList}
                  contentContainerStyle={[styles.patientsListContent, accountRole === 'staff' ? { paddingTop: 6, paddingBottom: 8 } : { paddingTop: 8, paddingBottom: 10 }]}
                  showsVerticalScrollIndicator={false}
                  initialNumToRender={10}
                  maxToRenderPerBatch={5}
                  windowSize={5}
                  removeClippedSubviews={true}
                  updateCellsBatchingPeriod={50}
                  onEndReached={loadMore}
                  onEndReachedThreshold={0.5}
                  ListFooterComponent={
                    loadingMore ? (
                      <View style={styles.loadMoreContainer}>
                        <ActivityIndicator size="small" color="#3b82f6" />
                        <Text style={styles.loadMoreText}>Loading more patients...</Text>
                      </View>
                    ) : null
                  }
                  refreshControl={
                    <RefreshControl
                      refreshing={loading && patients.length > 0}
                      onRefresh={refreshPatients}
                      colors={['#3b82f6']}
                    />
                  }
                />
              )}
            </View>

            {/* Medical Records View (Doctor ONLY) - Keep mounted but hidden when viewing patients */}
            {user?.role === 'DOCTOR' && (
              <View style={[
                styles.viewContainer,
                !selectedPatient && { opacity: 0, pointerEvents: 'none' as const, position: 'absolute' as const, zIndex: -1, display: 'none' as const }
              ]}>
                <View style={styles.header}>
                  <View style={styles.headerLeft}>
                    <TouchableOpacity
                      style={styles.backButton}
                      onPress={() => {
                        // Direct synchronous state update for instant UI response
                        setSelectedPatient(null);
                        setSearchQuery('');
                      }}
                      activeOpacity={0.7}
                    >
                      <MaterialIcons name="arrow-back" size={22} color="#3b82f6" />
                    </TouchableOpacity>
                    <View style={styles.headerIconContainer}>
                      <MaterialIcons name="medical-services" size={22} color="#3b82f6" />
                    </View>
                    <View style={styles.patientHeader}>
                      <Text style={styles.headerTitle} numberOfLines={1}>
                        {selectedPatient?.firstName} {selectedPatient?.lastName}
                      </Text>
                      <Text style={styles.headerSubtitle}>Medical Records</Text>
                    </View>
                  </View>
                  {user?.role === 'DOCTOR' && (
                    <TouchableOpacity
                      style={styles.addButton}
                      onPress={() => {
                        setSelectedRecord(null);
                        setShowAddModal(true);
                      }}
                      activeOpacity={0.8}
                    >
                      <MaterialIcons name="add" size={18} color="#ffffff" />
                      <Text style={styles.addButtonText}>Add</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.searchContainer}>
                  <View style={styles.searchInputContainer}>
                    <MaterialIcons name="search" size={20} color="#64748b" style={styles.searchIcon} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search medical records..."
                      value={searchQuery}
                      onChangeText={handleSearchChange}
                      placeholderTextColor="#94a3b8"
                    />
                  </View>
                </View>

                {recordsLoading && filteredRecords.length === 0 ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#3b82f6" />
                    <Text style={styles.loadingText}>Loading medical records...</Text>
                  </View>
                ) : (
                  <FlatList
                    data={groupedRecords}
                    renderItem={({ item: group }: { item: MedicalRecord[] }) => {
                      // We represent the group using the LATEST visit
                      const latest = group[0];
                      return (
                        <MedicalRecordCard
                          record={latest}
                          patient={selectedPatient ? {
                            firstName: selectedPatient.firstName || '',
                            lastName: selectedPatient.lastName || '',
                            dateOfBirth: selectedPatient.dateOfBirth || '',
                            address: selectedPatient.address || '',
                          } : undefined}
                          onPress={() => handleRecordPress(latest)}
                          onDocumentPress={openDocument}
                        />
                      );
                    }}
                    keyExtractor={(group: MedicalRecord[]) => group[0].record_id}
                    style={styles.recordsList}
                    contentContainerStyle={styles.recordsListContent}
                    showsVerticalScrollIndicator={false}
                    initialNumToRender={3}
                    maxToRenderPerBatch={5}
                    windowSize={10}
                    removeClippedSubviews={false}
                    updateCellsBatchingPeriod={50}
                    onEndReached={loadMoreRecords}
                    onEndReachedThreshold={0.3}
                    maintainVisibleContentPosition={{
                      minIndexForVisible: 0,
                    }}
                    ListEmptyComponent={
                      // Only show empty state after initial fetch is complete
                      initialFetchComplete ? (
                        <View style={styles.emptyState}>
                          <Text style={styles.emptyStateIcon}>📋</Text>
                          <Text style={styles.emptyStateTitle}>No Medical Records</Text>
                          <Text style={styles.emptyStateText}>
                            {searchQuery ? 'No records match your search.' : 'No medical records found for this patient.'}
                          </Text>
                          {!searchQuery && user?.role === 'DOCTOR' && (
                          <TouchableOpacity
                               style={styles.emptyStateButton}
                               onPress={() => {
                                 setSelectedRecord(null);
                                 setShowAddModal(true);
                               }}
                             >
                               <Text style={styles.emptyStateButtonText}>Add First Record</Text>
                             </TouchableOpacity>
                          )}
                        </View>
                      ) : null
                    }
                    ListFooterComponent={
                      // Only show loading indicator when actually loading MORE pages (page 2+), not initial load
                      recordsLoadingMore && medicalRecords.length > 0 ? (
                        <View style={styles.loadMoreContainer}>
                          <ActivityIndicator size="small" color="#3b82f6" />
                          <Text style={styles.loadMoreText}>Loading more records...</Text>
                        </View>
                      ) : null
                    }
                    refreshControl={
                      <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => selectedPatient && onRefresh(selectedPatient.id || '')}
                        colors={['#3b82f6']}
                      />
                    }
                  />
                )}

                {user?.role === 'DOCTOR' && (
                  <MedicalRecordModal
                    visible={showAddModal}
                    onClose={() => {
                      setShowAddModal(false);
                      setSelectedRecord(null);
                    }}
                    onSubmit={handleAddRecord}
                    submitting={submitting}
                    patient={selectedPatient}
                    initialData={selectedRecord || undefined}
                    recordHistory={selectedRecord ? groupedRecords.find(g => g.some(r => r.record_id === selectedRecord.record_id)) : []}
                  />
                )}

                {user?.role === 'DOCTOR' && (
                  <MedicalRecordDetailsModal
                    visible={showRecordDetailsModal}
                    record={selectedRecord}
                    patient={selectedPatient ? {
                      firstName: selectedPatient.firstName || '',
                      lastName: selectedPatient.lastName || '',
                      dateOfBirth: selectedPatient.dateOfBirth || '',
                      address: selectedPatient.address || '',
                    } : undefined}
                    onClose={() => {
                      setShowRecordDetailsModal(false);
                      setSelectedRecord(null);
                    }}
                    onDocumentPress={openDocument}
                  />
                )}
              </View>

            )}

            <PatientDetailsModal
              visible={showDetailsModal}
              patient={selectedPatientForDetails}
              onClose={() => {
                setShowDetailsModal(false);
                setSelectedPatientForDetails(null);
              }}
            />


            {/* Vitals Modal (Staff) */}
            <VitalsModal
              visible={showVitalsModal && user?.role !== 'STAFF'}
              onClose={() => { setShowVitalsModal(false); setSelectedPatientForVitals(null); }}
              submitting={submittingVitals}
              patient={selectedPatientForVitals}
              onSubmit={async (payload) => {
                if (!selectedPatientForVitals) return;
                try {
                  setSubmittingVitals(true);
                  await createPatientVitals(selectedPatientForVitals.id, payload);
                  Alert.alert('Success', 'Vitals recorded');
                  setShowVitalsModal(false);
                  setSelectedPatientForVitals(null);
                } catch (e: any) {
                  console.error('Vitals save error:', e);
                  console.error('Response data:', e?.response?.data);
                  console.error('Response status:', e?.response?.status);
                  Alert.alert('Error', e?.response?.data?.message || e?.message || 'Failed to record vitals');
                } finally {
                  setSubmittingVitals(false);
                }
              }}
            />
            {staffVitalsView.visible && staffVitalsView.patient ? (
              <View style={styles.staffVitalsOverlay}>
                <View style={styles.staffVitalsContainer}>
                  <View style={styles.staffVitalsHeader}>
                    <TouchableOpacity onPress={closeStaffVitals} style={styles.staffVitalsCloseButton}>
                      <Text style={styles.staffVitalsCloseText}>Back</Text>
                    </TouchableOpacity>
                    <Text style={styles.staffVitalsTitle}>Patient Vitals</Text>
                    <View style={styles.staffVitalsHeaderSpacer} />
                  </View>
                  <StaffPatientVitalsContent patient={staffVitalsView.patient} onBack={closeStaffVitals} />
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </RootView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#f8fafc',
  },
  webInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
    alignSelf: 'center',
  },
  nativeOuter: {
    flex: 1,
    width: '100%',
  },
  nativeInner: {
    flex: 1,
    width: '100%',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  viewContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    boxShadow: '0 3px 6px rgba(15, 23, 42, 0.08)',
    marginHorizontal: 16,
    marginTop: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  headerIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    lineHeight: 18,
  },
  patientHeader: {
    flex: 1,
    marginLeft: 4,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  addButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#cbd5f5',
    borderRadius: 20,
    marginHorizontal: 16,
    marginTop: 8,
    boxShadow: '0 10px 24px rgba(37, 99, 235, 0.12)',
    borderBottomColor: '#cbd5f5',
    borderBottomWidth: 1.5,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)',
  },
  // ... (rest of the styles remain the same)

  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#0f172a',
    fontWeight: '500',
    padding: 0,
    lineHeight: 20,
  },
  searchLoader: {
    marginLeft: 10,
  },
  patientsList: {
    flex: 1,
  },
  patientsListContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  recordsList: {
    flex: 1,
  },
  recordsListContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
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
    color: '#64748b',
    fontWeight: '500',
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
    color: '#1e293b',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  emptyStateButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyStateButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  loadMoreContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreText: {
    marginTop: 8,
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  staffVitalsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#f1f5f9',
    padding: 16,
    zIndex: 20,
  },
  staffVitalsContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  staffVitalsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  staffVitalsCloseButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(148, 163, 184, 0.18)',
  },
  staffVitalsCloseText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e293b',
    letterSpacing: 0.4,
  },
  staffVitalsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  staffVitalsHeaderSpacer: {
    width: 44,
  },
});
