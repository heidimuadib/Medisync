import React, { useMemo, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, useWindowDimensions, Modal, TouchableOpacity, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { useDoctorQueue } from '../../hooks/useQueue';
import { UserRole } from '../../permissions';
import { QueueType, QueueStatus, getQueueTypeLabel } from '../../types/queue.types';
import NowServingCard from '../shared/NowServingCard';
import PatientQueueCard from './PatientQueueCard';
import PatientDetailsModal from './PatientDetailsModal';
import axios from 'axios';
import { getApiUrl } from '../../../../utils/networkConfig';
import { secureStorage } from '../../../../utils/secureStorage';
import { GSYPharmaColors } from '../../theme';

type StatusTab = 'ALL' | 'ACTIVE' | 'SERVING' | 'DONE';

export default function DoctorQueueContainer() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { width } = useWindowDimensions();
  const doctorId = user?.id || '';

  const [socketQueue, setSocketQueue] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [finishModalVisible, setFinishModalVisible] = useState(false);
  const [finishSuccess, setFinishSuccess] = useState(false);
  const [patientToFinish, setPatientToFinish] = useState<any | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);

  const isExtraSmall = width < 480;
  const isSmall = width >= 480 && width < 640;
  const isMedium = width >= 640 && width < 768;
  const isLarge = width >= 768 && width < 1024;
  const isExtraLarge = width >= 1024 && width < 1280;
  const is2XL = width >= 1280 && width < 1536;

  const layoutConfig = useMemo(() => {
    if (isExtraSmall) return { layout: 'single-column', containerMaxWidth: '100%', paddingHorizontal: 16, gap: 12, titleSize: 18 };
    if (isSmall) return { layout: 'single-column', containerMaxWidth: '100%', paddingHorizontal: 20, gap: 16, titleSize: 20 };
    if (isMedium) return { layout: 'single-column', containerMaxWidth: '100%', paddingHorizontal: 24, gap: 20, titleSize: 22 };
    if (isLarge) return { layout: 'single-column', containerMaxWidth: 900, paddingHorizontal: 32, gap: 24, titleSize: 24 };
    if (isExtraLarge) return { layout: 'single-column', containerMaxWidth: 1100, paddingHorizontal: 40, gap: 28, titleSize: 26 };
    if (is2XL) return { layout: 'single-column', containerMaxWidth: 1200, paddingHorizontal: 48, gap: 32, titleSize: 28 };
    return { layout: 'single-column', containerMaxWidth: 1400, paddingHorizontal: 56, gap: 36, titleSize: 30 };
  }, [isExtraSmall, isSmall, isMedium, isLarge, isExtraLarge, is2XL]);

  const handlePatientPress = (patient: any) => { setSelectedPatient(patient); setModalVisible(true); };
  const handleCloseModal = () => { setModalVisible(false); setSelectedPatient(null); };

  const handleStartConsultation = async (patient: any) => {
    if (!patient.id) return false;
    try {
      const token = Platform.OS === 'web' ? localStorage.getItem('access_token') : await secureStorage.getItem('access_token');
      if (!token) { alert('Authentication required'); return false; }
      await axios.post(getApiUrl(`/queue/staff/queue/${patient.id}/start-consultation`), {}, { headers: { Authorization: `Bearer ${token}` } });
      setModalVisible(false);
      await refreshQueue(true);
      return true;
    } catch (error: any) { 
      const apiUrl = getApiUrl(`/queue/staff/queue/${patient.id}/start-consultation`);
      alert(`Error starting consultation:\n${error.message}\n\nTarget URL: ${apiUrl}\n\nPlease check if your backend is accessible at this address.`); 
      return false;
    }
  };

  const handleFinishConsultationClick = (patient: any) => { setPatientToFinish(patient); setFinishModalVisible(true); };
  const handleFinishConsultationConfirm = async () => {
    if (!patientToFinish?.id) return;
    setIsFinishing(true);
    try {
      const token = Platform.OS === 'web' ? localStorage.getItem('access_token') : await secureStorage.getItem('access_token');
      if (!token) { alert('Authentication required'); return; }
      const url = getApiUrl(`/queue/staff/queue/${patientToFinish.id}/finish`);
      await axios.post(url, {}, { headers: { Authorization: `Bearer ${token}` } });
      
      setFinishSuccess(true);
      setTimeout(() => {
        setFinishModalVisible(false);
        setFinishSuccess(false);
        setPatientToFinish(null);
      }, 1500);
      
      await refreshQueue(true);
    } catch (error: any) { 
      const apiUrl = getApiUrl(`/queue/staff/queue/${patientToFinish?.id}/finish`);
      alert(`Error finishing consultation:\n${error.message}\n\nTarget URL: ${apiUrl}\n\nPlease check if your backend is accessible at this address.`); 
    } finally {
      setIsFinishing(false);
    }
  };
  const handleFinishConsultationCancel = () => { 
    setFinishModalVisible(false); 
    setPatientToFinish(null); 
    setFinishSuccess(false);
  };

  const { queue, loading, refreshing, error, refreshQueue, setFilters } = useDoctorQueue({}, { autoRefresh: false });

  useEffect(() => { if (queue && queue.length > 0 && socketQueue.length === 0) setSocketQueue(queue); }, [queue]);

  useEffect(() => {
    if (!socket || !doctorId) return;
    socket.emit('queue:join', { doctorId });
    const handleUpdated = (updatedQueue: any[]) => setSocketQueue(Array.isArray(updatedQueue) ? updatedQueue : []);
    const handleStatusUpdate = () => refreshQueue?.(true);
    socket.on('queue:updated', handleUpdated);
    socket.on('queue:patient_arrived', handleStatusUpdate);
    socket.on('queue:status_update', handleStatusUpdate);
    socket.on('queue:status:changed', handleStatusUpdate);
    return () => {
      socket.emit('queue:leave', { doctorId });
      socket.off('queue:updated', handleUpdated);
      socket.off('queue:patient_arrived', handleStatusUpdate);
      socket.off('queue:status_update', handleStatusUpdate);
      socket.off('queue:status:changed', handleStatusUpdate);
    };
  }, [socket, doctorId, refreshQueue]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<QueueType | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<QueueStatus | undefined>(undefined);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [statusTab, setStatusTab] = useState<StatusTab>('ACTIVE');

  useEffect(() => {
    setFilters?.({ searchQuery: searchQuery || undefined, status: selectedStatus, type: selectedType });
  }, [searchQuery, selectedStatus, selectedType, setFilters]);

  const currentQueue = socketQueue.length > 0 ? socketQueue : queue;
  const displayPatients = useMemo(() => {
    const normalized = Array.isArray(currentQueue) ? currentQueue : [];
    return normalized
      .filter((q: any) => {
        if (statusTab !== 'ALL') {
          if (q.status === QueueStatus.CANCELLED || q.status === QueueStatus.SKIPPED) return false;
          if (statusTab === 'ACTIVE' && ![QueueStatus.ARRIVED, QueueStatus.CALLING, QueueStatus.SERVING].includes(q.status)) return false;
          if (statusTab === 'SERVING' && q.status !== QueueStatus.SERVING) return false;
          if (statusTab === 'DONE' && q.status !== QueueStatus.DONE) return false;
        }
        if (q.status === QueueStatus.WAITING) return false;
        if (selectedStatus && q.status !== selectedStatus) return false;
        if (selectedType && q.type !== selectedType) return false;
        if (searchQuery) {
          const fullName = `${q.patient?.firstName || ''} ${q.patient?.lastName || ''}`.toLowerCase();
          const qNum = String(q.queueNumber || q.queue_number || '').toLowerCase();
          const query = searchQuery.toLowerCase();
          if (!fullName.includes(query) && !qNum.includes(query)) return false;
        }
        return true;
      })
      .sort((a: any, b: any) => (a.queueNumber || a.queue_number) - (b.queueNumber || b.queue_number));
  }, [currentQueue, selectedStatus, selectedType, searchQuery, statusTab]);

  const nowServing = useMemo(() => currentQueue.find((q: any) => q.status === 'SERVING'), [currentQueue]);

  const dynamicStyles = useMemo(() => ({
    container: {
      flex: 1,
      backgroundColor: '#f8fafc',
      width: '100%' as any,
      maxWidth: layoutConfig.containerMaxWidth as any,
      alignSelf: 'center' as any,
      paddingHorizontal: 12,
      paddingTop: 12,
    },
    leftColumn: { width: '100%' as any },
    rightColumn: { width: '100%' as any },
  }), [layoutConfig]);

  const RootView = Platform.OS === 'web' ? View : SafeAreaView;

  return (
    <RootView
      style={{ flex: 1 }}
      {...(Platform.OS === 'web' ? {
        className: 'doctor-queue-root'
      } as any : { edges: ['top', 'bottom'] })}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
            .doctor-queue-root {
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
          {!doctorId ? (
            <View style={styles.loadingWrap}><Text style={styles.error}>Missing doctor ID</Text></View>
          ) : error ? (
            <View style={styles.loadingWrap}><Text style={styles.error}>{error.message}</Text></View>
          ) : loading && !refreshing ? (
            <View style={styles.loadingWrap}><ActivityIndicator size="large" color={GSYPharmaColors.primary.main} /><Text style={styles.loadingText}>Loading queue...</Text></View>
          ) : (
            <View style={{ flex: 1 }}>
              {/* Static top section */}
              <View style={styles.topSectionWrapper}>
                <View style={styles.topSection}>
                  <View style={dynamicStyles.leftColumn}>
                    <NowServingCard
                      nowServing={nowServing?.queueNumber || nowServing?.queue_number}
                      showMockup={false}
                      onPress={nowServing ? () => handleFinishConsultationClick(nowServing) : undefined}
                      consultationStartTime={nowServing?.consultation_start_time || nowServing?.consultationStartTime || nowServing?.started_at || nowServing?.startedAt}
                      containerStyle={{ marginHorizontal: 14, marginTop: 4, width: undefined }}
                      compact={true}
                    />
                  </View>

                  <View style={styles.filtersCard}>
                    <View style={styles.filtersRow}>
                      <View style={styles.searchWrap}>
                        <View style={styles.searchInputContainer}>
                          <MaterialIcons name="search" size={20} color="#64748b" style={styles.searchIcon} />
                          <TextInput placeholder="Search patients..." value={searchQuery} onChangeText={setSearchQuery} style={styles.searchInput} />
                        </View>
                      </View>
                    </View>
                    <View style={styles.filtersRowNoWrap}>
                      <View style={styles.filterGroupHalf}>
                        <Text style={styles.filterLabel}>Type</Text>
                        <TouchableOpacity style={styles.dropdownSelected} onPress={() => setShowTypeDropdown(true)}>
                          <Text style={styles.dropdownSelectedText}>{selectedType ? getQueueTypeLabel(selectedType) : 'All'}</Text>
                          <Text style={styles.dropdownChevron}>▾</Text>
                        </TouchableOpacity>
                      </View>
                      <View style={styles.filterGroupHalf}>
                        <Text style={styles.filterLabel}>Status</Text>
                        <TouchableOpacity style={styles.dropdownSelected} onPress={() => setShowStatusDropdown(prev => !prev)}>
                          <Text style={styles.dropdownSelectedText}>{statusTab === 'ALL' ? 'All' : statusTab === 'ACTIVE' ? 'Active' : statusTab === 'SERVING' ? 'Serving' : 'Done'}</Text>
                          <Text style={styles.dropdownChevron}>▾</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              </View>

              {/* Scrollable patient list only */}
              <ScrollView
                contentContainerStyle={{ paddingTop: 2, paddingBottom: 20, paddingHorizontal: 14, marginTop: 2 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.patientsMainContainer}>
                  {displayPatients.length === 0 ? (
                    <View style={styles.emptyState}>
                      <View style={styles.emptyStateIconWrapper}>
                        <MaterialIcons name="groups" size={48} color="#94a3b8" />
                      </View>
                      <Text style={styles.emptyStateText}>No patients in queue</Text>
                      <Text style={styles.emptyStateSubtext}>When patients join, they will appear here.</Text>
                    </View>
                  ) : (
                    displayPatients.map((patient: any) => <PatientQueueCard key={patient.id} patient={patient} onPress={handlePatientPress} />)
                  )}
                </View>
              </ScrollView>
            </View>
          )}
        </View>
      </View>

      <PatientDetailsModal visible={modalVisible} patient={selectedPatient} onClose={handleCloseModal} onStartConsultation={handleStartConsultation} onMarkCompleted={handleFinishConsultationClick} onMarkArrived={() => { }} />

      <Modal visible={showTypeDropdown} transparent animationType="fade" onRequestClose={() => setShowTypeDropdown(false)}>
        <TouchableOpacity style={styles.statusModalOverlay} activeOpacity={1} onPress={() => setShowTypeDropdown(false)}>
          <View style={styles.statusModalCard}>
            <Text style={styles.statusModalTitle}>Select Type</Text>
            {[undefined, QueueType.WALK_IN, QueueType.SCHEDULED].map((opt) => (
              <TouchableOpacity key={String(opt ?? 'all')} style={styles.statusModalOption} onPress={() => {
                setSelectedType(opt as any);
                setShowTypeDropdown(false);
              }}>
               <Text style={styles.statusModalOptionText}>{opt ? getQueueTypeLabel(opt) : 'All'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showStatusDropdown} transparent animationType="fade" onRequestClose={() => setShowStatusDropdown(false)}>
        <TouchableOpacity style={styles.statusModalOverlay} activeOpacity={1} onPress={() => setShowStatusDropdown(false)}>
          <View style={styles.statusModalCard}>
            <Text style={styles.statusModalTitle}>Select Status</Text>
            {['ALL', 'ACTIVE', 'SERVING', 'DONE'].map((id) => (
              <TouchableOpacity key={id} style={styles.statusModalOption} onPress={() => {
                setStatusTab(id as any);
                if (id === 'SERVING') setSelectedStatus(QueueStatus.SERVING);
                else if (id === 'DONE') setSelectedStatus(QueueStatus.DONE);
                else setSelectedStatus(undefined);
                setShowStatusDropdown(false);
              }}>
                <Text style={styles.statusModalOptionText}>{id}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={finishModalVisible} transparent animationType="fade" onRequestClose={handleFinishConsultationCancel}>
        <View style={styles.modalOverlay}>
          <View style={styles.premiumModalContainer}>
            {finishSuccess ? (
              <View style={[styles.premiumModalHeader, { paddingVertical: 48 }]}>
                <View style={[styles.premiumModalIconContainer, { backgroundColor: '#f0fdf4' }]}>
                  <MaterialIcons name="check-circle" size={48} color="#22c55e" />
                </View>
                <Text style={[styles.premiumModalTitle, { marginTop: 16 }]}>Consultation Finished</Text>
                <Text style={styles.premiumModalSubtitle}>Patient has been cleared from your queue</Text>
              </View>
            ) : (
              <>
                <View style={styles.premiumModalHeader}>
                  <View style={styles.premiumModalIconContainer}>
                    <MaterialIcons name="fact-check" size={28} color="#059669" />
                  </View>
                  <Text style={styles.premiumModalTitle}>Finish Consultation</Text>
                  <Text style={styles.premiumModalSubtitle}>Finalize patient visit and clear from queue</Text>
                </View>

                <View style={styles.premiumModalContent}>
                  {patientToFinish && (
                    <View style={styles.patientSummaryCard}>
                      <View style={styles.patientSummaryProfile}>
                        <Text style={styles.patientSummaryInitial}>
                          {patientToFinish.patient?.firstName?.[0] || 'P'}
                        </Text>
                      </View>
                      <View style={styles.patientSummaryInfo}>
                        <Text style={styles.patientSummaryName}>
                          {patientToFinish.patient?.firstName} {patientToFinish.patient?.lastName}
                        </Text>
                        <Text style={styles.patientSummaryQueue}>
                          Queue No. {String(patientToFinish.queueNumber || patientToFinish.queue_number).startsWith('MS-') 
                            ? (patientToFinish.queueNumber || patientToFinish.queue_number) 
                            : `MS-${patientToFinish.queueNumber || patientToFinish.queue_number}`}
                        </Text>
                      </View>
                    </View>
                  )}
                  
                  <View style={styles.confirmationAlert}>
                    <MaterialIcons name="info" size={18} color="#0ea5e9" />
                    <Text style={styles.confirmationAlertText}>
                      This will mark the session as completed and notify the patient.
                    </Text>
                  </View>
                </View>

                <View style={styles.premiumModalActions}>
                  <TouchableOpacity 
                    style={[styles.premiumModalButton, styles.premiumCancelButton]} 
                    onPress={handleFinishConsultationCancel}
                    disabled={isFinishing}
                  >
                    <Text style={styles.premiumCancelButtonText}>Go Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.premiumModalButton, styles.premiumConfirmButton, isFinishing && { opacity: 0.7 }]} 
                    onPress={handleFinishConsultationConfirm}
                    disabled={isFinishing}
                  >
                    {isFinishing ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.premiumConfirmButtonText}>Finish & Done</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </RootView>
  );
}

const styles = StyleSheet.create({
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
  loadingText: { marginTop: 12, fontSize: 14, color: '#64748b' },
  error: { color: '#ef4444', textAlign: 'center' },
  pageHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  headerTextContainer: { marginLeft: 12 },
  pageTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  pageSubtitle: { fontSize: 12, color: '#64748b' },
  topSection: { paddingBottom: 4 },
  topSectionWrapper: { paddingHorizontal: 0, paddingBottom: 2 },
  filtersCard: { 
    backgroundColor: '#ffffff', 
    borderRadius: 16, 
    padding: 12, 
    marginHorizontal: 14, 
    marginTop: 4,
    marginBottom: 2,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1, 
    borderColor: '#f1f5f9' 
  },
  filtersRow: { marginBottom: 16 },
  filtersRowNoWrap: { flexDirection: 'row', gap: 16 },
  searchWrap: { width: '100%' },
  searchInputContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#f8fafc', 
    paddingHorizontal: 16, 
    borderRadius: 14, 
    borderWidth: 1, 
    borderColor: '#e2e8f0',
    height: 48
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, height: '100%', fontSize: 15, color: '#334155' },
  filterGroupHalf: { flex: 1 },
  filterLabel: { fontSize: 13, fontWeight: '700', color: '#475569', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  dropdownSelected: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    backgroundColor: '#f8fafc', 
    paddingHorizontal: 16, 
    paddingVertical: 12,
    borderRadius: 12, 
    borderWidth: 1, 
    borderColor: '#e2e8f0',
    height: 48
  },
  dropdownSelectedText: { fontSize: 14, color: '#0f172a', fontWeight: '500' },
  dropdownChevron: { fontSize: 12, color: '#64748b', fontWeight: '800' },
  dropdownOptions: { 
    position: 'absolute', 
    top: '100%', 
    left: 0, 
    right: 0, 
    backgroundColor: '#ffffff', 
    borderRadius: 12, 
    borderWidth: 1, 
    borderColor: '#e2e8f0', 
    zIndex: 10, 
    marginTop: 6,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4
  },
  dropdownOption: { padding: 14, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownOptionText: { fontSize: 14, color: '#334155', fontWeight: '500' },
  patientsMainContainer: { paddingHorizontal: 0, paddingBottom: 24, minHeight: 400 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80, paddingHorizontal: 20 },
  emptyStateIconWrapper: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyStateText: { fontSize: 18, fontWeight: '800', color: '#334155', letterSpacing: -0.3, marginBottom: 8 },
  emptyStateSubtext: { fontSize: 14, color: '#64748b', textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center' },
  modalContainer: { backgroundColor: '#fff', borderRadius: 20, width: '90%', maxWidth: 400 },
  modalHeader: { padding: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  modalTitle: { fontSize: 20, fontWeight: '800', textAlign: 'center', color: '#0f172a' },
  modalContent: { padding: 24 },
  modalMessage: { fontSize: 15, color: '#475569', textAlign: 'center', marginBottom: 16, lineHeight: 22 },
  patientInfo: { backgroundColor: '#f8fafc', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  patientName: { fontWeight: '700', fontSize: 16, color: '#0f172a', marginBottom: 4 },
  queueInfo: { color: '#64748b', fontSize: 13, fontWeight: '500' },
  modalActions: { flexDirection: 'row', gap: 12, padding: 20, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  modalButton: { flex: 1, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  cancelButton: { backgroundColor: '#f1f5f9' },
  confirmButton: { backgroundColor: '#ef4444' },
  cancelButtonText: { color: '#475569', fontWeight: '700', fontSize: 15 },
  confirmButtonText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  statusModalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)', justifyContent: 'center', alignItems: 'center' },
  statusModalCard: { backgroundColor: '#ffffff', borderRadius: 20, padding: 20, width: 280, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  statusModalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 16, textAlign: 'center', color: '#0f172a' },
  statusModalOption: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  statusModalOptionText: { textAlign: 'center', fontSize: 15, fontWeight: '500', color: '#334155' },

  // Premium Modal Styles
  premiumModalContainer: {
    backgroundColor: '#fff',
    borderRadius: 24,
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
  premiumModalHeader: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 20,
    paddingHorizontal: 24,
  },
  premiumModalIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  premiumModalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 8,
  },
  premiumModalSubtitle: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
  },
  premiumModalContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  patientSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  patientSummaryProfile: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  patientSummaryInitial: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  patientSummaryInfo: {
    flex: 1,
  },
  patientSummaryName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  patientSummaryQueue: {
    fontSize: 12,
    color: '#6366f1',
    fontWeight: '800',
  },
  confirmationAlert: {
    flexDirection: 'row',
    backgroundColor: '#f0f9ff',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    gap: 10,
  },
  confirmationAlertText: {
    flex: 1,
    fontSize: 12,
    color: '#0369a1',
    fontWeight: '500',
    lineHeight: 16,
  },
  premiumModalActions: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 12,
  },
  premiumModalButton: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumCancelButton: {
    backgroundColor: '#f1f5f9',
  },
  premiumConfirmButton: {
    backgroundColor: '#059669',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  premiumCancelButtonText: {
    color: '#64748b',
    fontSize: 15,
    fontWeight: '700',
  },
  premiumConfirmButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});
