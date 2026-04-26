import React, { useState, useMemo, useLayoutEffect, useCallback, useRef } from 'react';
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
  InteractionManager,
  Platform,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { getBackendUrl } from '../../../utils/networkConfig';
const API_URL = getBackendUrl();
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

export default function PatientListScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const navigation = Platform.OS !== 'web' ? (useNavigation() as any) : null;
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedPatientForDetails, setSelectedPatientForDetails] = useState<Patient | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [showRecordDetailsModal, setShowRecordDetailsModal] = useState(false);

  // Local state for immediate input feedback
  const [searchInput, setSearchInput] = useState('');
  // Debounced search query for heavy filtering logic
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const accountRole = user?.role === 'STAFF' ? 'staff' : 'doctor';
  const {
    patients,
    loading,
    loadingMore,
    hasMore,
    isSearching,
    loadMore,
    searchPatients,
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

  // Effect to trigger server-side search when debounced query changes
  useEffect(() => {
    if (selectedPatient) return; // Don't search patients if viewing a specific patient's records
    searchPatients(debouncedQuery);
  }, [debouncedQuery, searchPatients, !!selectedPatient]);

  // Use the patients returned by the hook (either all or searched)
  const filteredPatients = patients;

  const handleVitalsPress = useCallback((patient: Patient) => {
    if (user?.role === 'STAFF') {
      (navigation as any).navigate('StaffPatientVitals', { patient });
    }
  }, [navigation, user]);

  const handleSearchChange = (text: string) => {
    setSearchInput(text);

    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for debouncing (300ms)
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedQuery(text);
    }, 300);
  };

  // Sync searchQuery with debouncedQuery for useMemo filters
  const searchQueryForFilters = debouncedQuery;

  const handleAddRecord = async (recordData: any, files: any[]) => {
    if (!selectedPatient) {
      Alert.alert('Error', 'No patient selected');
      return;
    }

    // Threading logic: If continuing a case, link new record to root parent
    const submissionData = {
      ...recordData,
      parent_record_id: selectedRecord ? (selectedRecord.parent_record_id || selectedRecord.record_id) : null
    };

    const success = await saveRecord(selectedPatient.id, user?.id || '', submissionData, files);
    if (success) {
      setShowAddModal(false);
      setSelectedRecord(null);
    }
  };

  const openDocument = (documentUrl: string) => {
    const fullUrl = documentUrl.startsWith('http') ? documentUrl : `${API_URL}/${documentUrl}`;
    Linking.openURL(fullUrl).catch(err => {
      console.error('Failed to open document URL:', err);
      Alert.alert('Error', 'Could not open the document.');
    });
  };

  const handleDetailsPress = (patient: Patient) => {
    setSelectedPatientForDetails(patient);
    setShowDetailsModal(true);
  };

  const handlePatientSelect = useCallback((patient: Patient) => {
    // Only doctors navigate to the history list
    if (user?.role === 'DOCTOR') {
      setSelectedPatient(patient);
      setSearchInput('');
      setDebouncedQuery('');
    }
  }, [user?.role]);

  const filteredRecords = useMemo(() => {
    if (!searchQueryForFilters.trim()) return medicalRecords;
    const query = searchQueryForFilters.toLowerCase();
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
  const groupedRecords = useMemo(() => {
    const groups: Record<string, MedicalRecord[]> = {};

    // Process filtered records to preserve search functionality
    filteredRecords.forEach(record => {
      // Find the 'Root' ID of the case
      const caseId = record.parent_record_id || record.record_id;
      if (!groups[caseId]) groups[caseId] = [];
      groups[caseId].push(record);
    });

    // Sort groups by the date of the LATEST entry in each group
    return Object.values(groups).sort((a, b) => {
      const dateA = new Date(a[0].visit_date).getTime();
      const dateB = new Date(b[0].visit_date).getTime();
      return dateB - dateA;
    });
  }, [filteredRecords]);

  const handleRecordPress = useCallback((record: MedicalRecord) => {
    setSelectedRecord(record);
    if (user?.role === 'DOCTOR') {
      setShowAddModal(true);
    } else {
      setShowRecordDetailsModal(true);
    }
  }, [user?.role]);


  const renderPatientCard = useCallback(({ item }: { item: Patient }) => (
    <PatientCard
      patient={item}
      onPress={handlePatientSelect}
      onDetailsPress={handleDetailsPress}
      onMedicalRecordsPress={user?.role === 'DOCTOR' ? handlePatientSelect : undefined}
      onVitalsPress={user?.role === 'STAFF' ? handleVitalsPress : undefined}
    />
  ), [handlePatientSelect, handleDetailsPress, handleVitalsPress, user]);

  const listContentPadding = accountRole === 'staff'
    ? { paddingTop: 4, paddingBottom: 6 }
    : { paddingTop: 6, paddingBottom: 8 };

  return (
    <View
      style={[
        styles.safeArea,
        Platform.OS !== 'web' && { paddingTop: Math.max(insets.top, 0) },
      ]}
      {...(Platform.OS === 'web' ? { className: 'patient-screen-root' } as any : {})}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .patient-screen-root {
            max-width: 1165px !important;
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
            display: flex !important;
            flex-direction: column !important;
          }
        ` }} />
      )}
      <View style={Platform.OS === 'web' ? styles.webOuter : styles.nativeOuter}>
        <View style={Platform.OS === 'web' ? styles.webInner : styles.nativeInner}>
          {/* Patient List View - Keep mounted but hidden when viewing records */}
          <View style={[
            styles.viewContainer,
            selectedPatient && { opacity: 0, pointerEvents: 'none' as const, position: 'absolute' as const, zIndex: -1 }
          ]}>
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIconContainer}>
                  <MaterialIcons name="people" size={24} color="#3b82f6" />
                </View>
                <View style={styles.headerContent}>
                  <Text style={styles.headerTitle}>Patients</Text>
                  <Text style={styles.headerSubtitle}>
                    {user?.role === 'DOCTOR' ? 'Search patient to view their medical records' : 'Search patient to view their vitals'}
                  </Text>
                </View>
              </View>
              {isSearching && (
                <View style={styles.searchLoader}>
                  <ActivityIndicator size="small" color="#3b82f6" />
                </View>
              )}
            </View>

            <View style={styles.searchContainer}>
              <View style={styles.searchInputContainer}>
                <MaterialIcons name="search" size={20} color="#64748b" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search patients by name, email, or phone..."
                  value={searchInput}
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
                  {searchInput ? 'No patients match your search.' : 'No patients available.'}
                </Text>
              </View>
            ) : (
              <FlatList
                data={filteredPatients}
                renderItem={renderPatientCard}
                keyExtractor={(item) => item.id}
                style={styles.patientsList}
                contentContainerStyle={[styles.patientsListContent, listContentPadding]}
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

          {/* Medical Records View (Doctor & Staff) - Keep mounted but hidden when viewing patients */}
          {(user?.role === 'DOCTOR' || user?.role === 'STAFF') && (
            <View style={[
              styles.viewContainer,
              !selectedPatient && { opacity: 0, pointerEvents: 'none' as const, position: 'absolute' as const, zIndex: -1 }
            ]}>
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => {
                      // Direct synchronous state update for instant UI response
                      setSelectedPatient(null);
                      setSearchInput('');
                      setDebouncedQuery('');
                    }}
                    activeOpacity={0.7}
                  >
                    <MaterialIcons name="arrow-back" size={22} color="#3b82f6" />
                  </TouchableOpacity>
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
                    value={searchInput}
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
                  renderItem={({ item: group }) => {
                    const latestRecord = group[0];
                    return (
                      <MedicalRecordCard
                        record={latestRecord}
                        patient={selectedPatient ? {
                          firstName: selectedPatient.firstName || '',
                          lastName: selectedPatient.lastName || '',
                          dateOfBirth: selectedPatient.dateOfBirth || '',
                          address: selectedPatient.address || '',
                        } : undefined}
                        onPress={() => handleRecordPress(latestRecord)}
                        onDocumentPress={openDocument}
                      />
                    );
                  }}
                  keyExtractor={(group) => group[0].record_id}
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
                          {searchInput ? 'No records match your search.' : 'No medical records found for this patient.'}
                        </Text>
                        {!searchInput && user?.role === 'DOCTOR' && (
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


        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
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
  viewContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 6,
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
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#cbd5f5',
    borderRadius: 20,
    marginHorizontal: 18,
    marginTop: 6,
    marginBottom: 4,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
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
    paddingTop: 10,
    paddingBottom: 6,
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
});

function useEffect(arg0: () => void, arg1: (string | boolean | ((query: string) => Promise<void>))[]) {
  throw new Error('Function not implemented.');
}

