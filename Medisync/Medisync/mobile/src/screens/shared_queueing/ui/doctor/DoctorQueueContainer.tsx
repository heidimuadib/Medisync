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
  const [patientToFinish, setPatientToFinish] = useState<any | null>(null);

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
    if (!patient.id) return;
    try {
      const token = Platform.OS === 'web' ? localStorage.getItem('access_token') : await secureStorage.getItem('access_token');
      if (!token) return alert('Authentication required');
      await axios.post(getApiUrl(`/queue/staff/queue/${patient.id}/start-consultation`), {}, { headers: { Authorization: `Bearer ${token}` } });
      setModalVisible(false);
      await refreshQueue();
    } catch (error: any) { alert('Error: ' + error.message); }
  };

  const handleFinishConsultationClick = (patient: any) => { setPatientToFinish(patient); setFinishModalVisible(true); };
  const handleFinishConsultationConfirm = async () => {
    if (!patientToFinish?.id) return;
    try {
      const token = Platform.OS === 'web' ? localStorage.getItem('access_token') : await secureStorage.getItem('access_token');
      if (!token) return alert('Authentication required');
      await axios.post(getApiUrl(`/queue/staff/queue/${patientToFinish.id}/finish`), {}, { headers: { Authorization: `Bearer ${token}` } });
      setFinishModalVisible(false);
      setPatientToFinish(null);
      await refreshQueue();
    } catch (error: any) { alert('Error: ' + error.message); }
  };
  const handleFinishConsultationCancel = () => { setFinishModalVisible(false); setPatientToFinish(null); };

  const { queue, loading, error, refreshQueue, setFilters } = useDoctorQueue({}, { autoRefresh: false });

  useEffect(() => { if (queue && queue.length > 0 && socketQueue.length === 0) setSocketQueue(queue); }, [queue]);

  useEffect(() => {
    if (!socket || !doctorId) return;
    socket.emit('queue:join', { doctorId });
    const handleUpdated = (updatedQueue: any[]) => setSocketQueue(Array.isArray(updatedQueue) ? updatedQueue : []);
    const handleStatusUpdate = () => refreshQueue?.();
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
          ) : loading ? (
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
                      containerStyle={{ marginHorizontal: 4, marginTop: 8 }}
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
                        <TouchableOpacity style={styles.dropdownSelected} onPress={() => setShowTypeDropdown(prev => !prev)}>
                          <Text style={styles.dropdownSelectedText}>{selectedType ? getQueueTypeLabel(selectedType) : 'All'}</Text>
                          <Text style={styles.dropdownChevron}>▾</Text>
                        </TouchableOpacity>
                        {showTypeDropdown && (
                          <View style={styles.dropdownOptions}>
                            {[undefined, QueueType.WALK_IN, QueueType.SCHEDULED].map((opt) => (
                              <TouchableOpacity key={String(opt ?? 'all')} style={styles.dropdownOption} onPress={() => { setSelectedType(opt as any); setShowTypeDropdown(false); }}>
                                <Text style={styles.dropdownOptionText}>{opt ? getQueueTypeLabel(opt) : 'All'}</Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        )}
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
                contentContainerStyle={{ paddingTop: 8, paddingBottom: 20, paddingHorizontal: 16, marginTop: 8 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.patientsMainContainer}>
                  {displayPatients.length === 0 ? (
                    <View style={styles.emptyState}><Text style={styles.emptyStateIcon}>👥</Text><Text style={styles.emptyStateText}>No patients yet</Text></View>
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
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}><Text style={styles.modalTitle}>Finish Consultation</Text></View>
            <View style={styles.modalContent}>
              <Text style={styles.modalMessage}>Are you sure you want to finish this consultation?</Text>
              {patientToFinish && (
                <View style={styles.patientInfo}>
                  <Text style={styles.patientName}>Patient: {patientToFinish.patient?.firstName || patientToFinish.patient_name}</Text>
                  <Text style={styles.queueInfo}>Queue #{patientToFinish.queueNumber || patientToFinish.queue_number}</Text>
                </View>
              )}
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={handleFinishConsultationCancel}><Text style={styles.cancelButtonText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.confirmButton]} onPress={handleFinishConsultationConfirm}><Text style={styles.confirmButtonText}>Finish</Text></TouchableOpacity>
            </View>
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
  topSection: { padding: 8 },
  topSectionWrapper: { paddingHorizontal: 4, paddingBottom: 4 },
  filtersCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, margin: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  filtersRow: { marginBottom: 12 },
  filtersRowNoWrap: { flexDirection: 'row', gap: 12 },
  searchWrap: { width: '100%' },
  searchInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: 44, fontSize: 14 },
  filterGroupHalf: { flex: 1 },
  filterLabel: { fontSize: 12, fontWeight: '700', color: '#64748b', marginBottom: 4 },
  dropdownSelected: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  dropdownSelectedText: { fontSize: 13, color: '#0f172a' },
  dropdownChevron: { fontSize: 10, color: '#64748b' },
  dropdownOptions: { position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', zIndex: 10, marginTop: 4 },
  dropdownOption: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownOptionText: { fontSize: 13 },
  patientsMainContainer: { paddingHorizontal: 16 },
  emptyState: { alignItems: 'center', padding: 40 },
  emptyStateIcon: { fontSize: 40, marginBottom: 12 },
  emptyStateText: { fontSize: 16, fontWeight: '600', color: '#64748b' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContainer: { backgroundColor: '#fff', borderRadius: 16, width: '90%', maxWidth: 400 },
  modalHeader: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  modalTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  modalContent: { padding: 20 },
  modalMessage: { fontSize: 14, color: '#64748b', textAlign: 'center', marginBottom: 12 },
  patientInfo: { backgroundColor: '#f8fafc', padding: 12, borderRadius: 8 },
  patientName: { fontWeight: '600' },
  queueInfo: { color: '#64748b', fontSize: 12 },
  modalActions: { flexDirection: 'row', gap: 12, padding: 16 },
  modalButton: { flex: 1, height: 44, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  cancelButton: { backgroundColor: '#f1f5f9' },
  confirmButton: { backgroundColor: '#ef4444' },
  cancelButtonText: { color: '#64748b', fontWeight: '600' },
  confirmButtonText: { color: '#fff', fontWeight: '600' },
  statusModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
  statusModalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, width: 260 },
  statusModalTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  statusModalOption: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  statusModalOptionText: { textAlign: 'center', fontSize: 14 },
});
