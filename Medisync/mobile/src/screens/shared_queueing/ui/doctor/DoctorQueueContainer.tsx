import React, { useMemo, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, useWindowDimensions, Modal, TouchableOpacity, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { useDoctorQueue } from '../../hooks/useQueue';
import { UserRole } from '../../permissions';
import { QueueType, QueueStatus, getQueueStatusLabel, getQueueTypeLabel } from '../../types/queue.types';
import NowServingCard from '../shared/NowServingCard';
import PatientQueueCard from './PatientQueueCard';
import PatientDetailsModal from './PatientDetailsModal';
import axios from 'axios';
import { getApiUrl } from '../../../../utils/networkConfig';
import { secureStorage } from '../../../../utils/secureStorage';
import { MediSyncColors, commonStyles, getRoleBackgroundColor } from '../../theme';

type StatusTab = 'ALL' | 'ACTIVE' | 'SERVING' | 'DONE';

export default function DoctorQueueContainer() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { width, height } = useWindowDimensions();
  const doctorId = user?.id || '';
  
  // State for socket-based queue updates
  const [socketQueue, setSocketQueue] = useState<any[]>([]);
  
  // State for patient details modal
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  
  // State for finish consultation modal
  const [finishModalVisible, setFinishModalVisible] = useState(false);
  const [patientToFinish, setPatientToFinish] = useState<any | null>(null);

  // Enhanced responsive breakpoints with more granular control
  const isExtraSmall = width < 480;  // Small phones
  const isSmall = width >= 480 && width < 640;  // Large phones
  const isMedium = width >= 640 && width < 768;  // Small tablets
  const isLarge = width >= 768 && width < 1024;  // Tablets
  const isExtraLarge = width >= 1024 && width < 1280;  // Small desktops
  const is2XL = width >= 1280 && width < 1536;  // Large desktops
  const is3XL = width >= 1536;  // Extra large screens

  // Simplified breakpoint helpers
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;

  // Responsive layout configuration
  const layoutConfig = useMemo(() => {
    if (isExtraSmall) {
      return {
        layout: 'single-column',
        containerMaxWidth: '100%',
        paddingHorizontal: 16,
        gap: 12,
        titleSize: 18,
        actionBarHeight: 80,
      };
    } else if (isSmall) {
      return {
        layout: 'single-column',
        containerMaxWidth: '100%',
        paddingHorizontal: 20,
        gap: 16,
        titleSize: 20,
        actionBarHeight: 85,
      };
    } else if (isMedium) {
      return {
        layout: 'single-column',
        containerMaxWidth: '100%',
        paddingHorizontal: 24,
        gap: 20,
        titleSize: 22,
        actionBarHeight: 90,
      };
    } else if (isLarge) {
      return {
        layout: 'single-column',
        containerMaxWidth: 900,
        paddingHorizontal: 32,
        gap: 24,
        titleSize: 24,
        actionBarHeight: 95,
      };
    } else if (isExtraLarge) {
      return {
        layout: 'single-column',
        containerMaxWidth: 1100,
        paddingHorizontal: 40,
        gap: 28,
        titleSize: 26,
        actionBarHeight: 100,
      };
    } else if (is2XL) {
      return {
        layout: 'single-column',
        containerMaxWidth: 1200,
        paddingHorizontal: 48,
        gap: 32,
        titleSize: 28,
        actionBarHeight: 105,
      };
    } else {
      return {
        layout: 'single-column',
        containerMaxWidth: 1400,
        paddingHorizontal: 56,
        gap: 36,
        titleSize: 30,
        actionBarHeight: 110,
      };
    }
  }, [isExtraSmall, isSmall, isMedium, isLarge, isExtraLarge, is2XL, is3XL]);

  // Handler functions for patient actions
  const handlePatientPress = (patient: any) => {
    setSelectedPatient(patient);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedPatient(null);
  };

  const handleStartConsultation = async (patient: any) => {
    if (!patient.id) return;
    try {
      // Get authentication token
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('access_token')
        : await secureStorage.getItem('access_token');
      
      if (!token) {
        alert('Authentication required. Please log in again.');
        return;
      }

      await axios.post(
        getApiUrl(`/queue/staff/queue/${patient.id}/start-consultation`),
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setModalVisible(false);
      await refreshQueue();
    } catch (error: any) {
      if (error?.response) {
        alert('Failed to start consultation: ' + (error.response.data.message || JSON.stringify(error.response.data)));
      } else {
        alert('Failed to start consultation (network): ' + (error?.message || 'Unknown error'));
      }
    }
  };

  const handleFinishConsultationClick = (patient: any) => {
    setPatientToFinish(patient);
    setFinishModalVisible(true);
  };

  const handleFinishConsultationConfirm = async () => {
    if (!patientToFinish?.id) return;
    
    try {
      // Get authentication token
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('access_token')
        : await secureStorage.getItem('access_token');
      
      if (!token) {
        alert('Authentication required. Please log in again.');
        return;
      }

      await axios.post(
        getApiUrl(`/queue/staff/queue/${patientToFinish.id}/finish`),
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      setFinishModalVisible(false);
      setPatientToFinish(null);
      await refreshQueue();
    } catch (error: any) {
      if (error?.response) {
        alert('Failed to finish consultation: ' + (error.response.data.message || JSON.stringify(error.response.data)));
      } else {
        alert('Failed to finish consultation (network): ' + (error?.message || 'Unknown error'));
      }
    }
  };

  const handleFinishConsultationCancel = () => {
    setFinishModalVisible(false);
    setPatientToFinish(null);
  };

  const handleMarkArrived = (patient: any) => {
    // TODO: Implement mark arrived API call
    // This should update patient status to ARRIVED
  };

  const {
    queue,
    stats,
    loading,
    error,
    refreshQueue,
    setFilters,
  } = useDoctorQueue({}, { autoRefresh: false });

  // Initialize socketQueue from HTTP queue when it loads (for smooth real-time updates)
  useEffect(() => {
    if (queue && queue.length > 0 && socketQueue.length === 0) {
      setSocketQueue(queue);
    }
  }, [queue]);

  // Socket connection for real-time updates
  useEffect(() => {
    if (!socket || !doctorId || !refreshQueue) {
      return;
    }
    
    socket.emit('queue:join', { doctorId });
    
    const handleUpdated = (updatedQueue: any[]) => {
      setSocketQueue(Array.isArray(updatedQueue) ? updatedQueue : []);
    };
    
    const handlePatientArrived = (data: { queueEntry?: any; message?: string }) => {
      // When staff marks patient as arrived, update the queue entry directly without full refresh
      if (data?.queueEntry) {
        setSocketQueue(prev => {
          // If we have existing socket queue, update the entry in place
          if (prev.length > 0) {
            const exists = prev.some(q => q.id === data.queueEntry.id);
            if (exists) {
              return prev.map(q => q.id === data.queueEntry.id ? { ...q, ...data.queueEntry } : q);
            } else {
              // Add new entry if not exists
              return [...prev, data.queueEntry];
            }
          }
          // If no socket queue yet, trigger a silent refresh to populate it
          refreshQueue?.();
          return prev;
        });
      }
    };
    
    const handleStatusUpdate = (data?: { queueEntry?: any }) => {
      // When queue status changes, update the entry directly if data provided
      if (data?.queueEntry) {
        setSocketQueue(prev => {
          if (prev.length > 0) {
            const exists = prev.some(q => q.id === data.queueEntry.id);
            if (exists) {
              return prev.map(q => q.id === data.queueEntry.id ? { ...q, ...data.queueEntry } : q);
            } else {
              return [...prev, data.queueEntry];
            }
          }
          refreshQueue?.();
          return prev;
        });
      } else {
        // Fallback to refresh if no data provided
        refreshQueue?.();
      }
    };
    
    socket.on('queue:updated', handleUpdated);
    socket.on('queue:patient_arrived', handlePatientArrived);
    socket.on('queue:status_update', handleStatusUpdate);
    socket.on('queue:status:changed', handleStatusUpdate);
    
    return () => {
      socket.emit('queue:leave', { doctorId });
      socket.off('queue:updated', handleUpdated);
      socket.off('queue:patient_arrived', handlePatientArrived);
      socket.off('queue:status_update', handleStatusUpdate);
      socket.off('queue:status:changed', handleStatusUpdate);
    };
  }, [socket, doctorId, refreshQueue]);

  // Header filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<QueueType | undefined>(undefined);
  // "Approved" default maps to ARRIVED status in queue system
  const [selectedStatus, setSelectedStatus] = useState<QueueStatus | undefined>(undefined);
  const [currentMonth, setCurrentMonth] = useState<number>(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState<number>(new Date().getFullYear());
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [statusTab, setStatusTab] = useState<StatusTab>('ACTIVE');

  // Sync filters to data source
  useEffect(() => {
    // Compute month range
    const from = new Date(currentYear, currentMonth, 1);
    const to = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59, 999);
    setFilters?.({
      searchQuery: searchQuery || undefined,
      status: selectedStatus,
      type: selectedType,
      dateFrom: from.toISOString(),
      dateTo: to.toISOString(),
    });
  }, [searchQuery, selectedStatus, selectedType, currentMonth, currentYear, setFilters]);

  // Use socket queue if available, otherwise fall back to HTTP queue
  const currentQueue = socketQueue.length > 0 ? socketQueue : queue;
  // Apply UI filters and sort
  const displayPatients = useMemo(() => {
    const normalized = Array.isArray(currentQueue) ? currentQueue : [];
    const filtered = normalized
      .filter((q: any) => {
        // High-level status segment filter
        if (statusTab !== 'ALL') {
          // Never show cancelled or skipped outside of the "All" segment
          if (q.status === QueueStatus.CANCELLED || q.status === QueueStatus.SKIPPED) {
            return false;
          }

          if (statusTab === 'ACTIVE') {
            if (
              q.status !== QueueStatus.ARRIVED &&
              q.status !== QueueStatus.CALLING &&
              q.status !== QueueStatus.SERVING
            ) {
              return false;
            }
          } else if (statusTab === 'SERVING') {
            if (q.status !== QueueStatus.SERVING) return false;
          } else if (statusTab === 'DONE') {
            if (q.status !== QueueStatus.DONE) return false;
          }
        }

        // Always hide WAITING status from doctor queue view (including ALL tab)
        if (q.status === QueueStatus.WAITING) {
          return false;
        }

        // Status filter from dropdown
        if (selectedStatus && q.status !== selectedStatus) return false;
        // Type filter (walk-in or scheduled)
        if (selectedType && (q.type !== selectedType)) return false;
        // Search filter by patient name or queue number
        if (searchQuery) {
          const fullName = `${q.patient?.firstName || ''} ${q.patient?.lastName || ''}`.toLowerCase();
          const qNum = String(q.queueNumber || q.queue_number || '').toLowerCase();
          const query = searchQuery.toLowerCase();
          if (!fullName.includes(query) && !qNum.includes(query)) return false;
        }
        return true;
      })
      .sort((a: any, b: any) => (a.queueNumber || a.queue_number) - (b.queueNumber || b.queue_number));
    return filtered;
  }, [currentQueue, selectedStatus, selectedType, searchQuery, statusTab]);
  
  const nowServing = useMemo(() => currentQueue.find((q: any) => q.status === 'SERVING'), [currentQueue]);

  // Dynamic styles based on layout configuration
  const dynamicStyles = useMemo(() => ({
    container: {
      flex: 1,
      backgroundColor: '#f8fafc',
      width: '100%' as const,
      maxWidth: (Platform.OS === 'web' ? '100%' : (layoutConfig.containerMaxWidth as any)),
      alignSelf: 'center' as const,
      paddingHorizontal: Platform.OS === 'web' ? 12 : 12,
    },
    scrollContent: {
      paddingTop: 20,
      paddingBottom: 20,
      paddingHorizontal: 0,
    },
    title: {
      fontSize: layoutConfig.titleSize,
      fontWeight: '800' as const,
      color: '#0f172a',
      marginTop: 12,
      marginBottom: 16,
      marginHorizontal: 16,
    },
    layout: {
      flexDirection: layoutConfig.layout === 'two-column' ? 'row' : 'column',
      alignItems: layoutConfig.layout === 'two-column' ? 'flex-start' : 'stretch',
      justifyContent: layoutConfig.layout === 'two-column' ? 'center' : 'flex-start',
      gap: layoutConfig.gap,
    },
    leftColumn: {
      flex: layoutConfig.layout === 'two-column' ? 1 : undefined,
      width: layoutConfig.layout === 'two-column' ? '55%' : '100%',
      maxWidth: layoutConfig.layout === 'two-column' ? 700 : '100%',
      minWidth: layoutConfig.layout === 'two-column' ? 400 : '100%',
    },
    rightColumn: {
      flex: layoutConfig.layout === 'two-column' ? 1 : undefined,
      width: layoutConfig.layout === 'two-column' ? '50%' : '100%',
      maxWidth: layoutConfig.layout === 'two-column' ? 500 : '100%',
      minWidth: layoutConfig.layout === 'two-column' ? 300 : '100%',
    },
  } as const), [layoutConfig]);

  return (
    <SafeAreaView style={{flex:1}} edges={['top','bottom']}>
    <View style={dynamicStyles.container}>
      {/* Header intentionally omitted – focus on Now Serving and queue list */}
      {!doctorId ? <Text style={styles.error}>Missing doctor ID (user context not loaded)</Text> : null}
      {error ? <Text style={styles.error}>{error.message}</Text> : null}
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size={Platform.OS === 'web' ? 'large' : 'small'} />
        </View>
      ) : (
        <View style={{flex: 1}}>
          {/* Fixed Header: Now Serving + Filters */}
          <View style={dynamicStyles.leftColumn}>
            <NowServingCard 
              nowServing={nowServing?.queueNumber || nowServing?.queue_number}
              showMockup={false}
              onPress={nowServing ? () => handleFinishConsultationClick(nowServing) : undefined}
              consultationStartTime={
                nowServing?.consultation_start_time || 
                nowServing?.consultationStartTime || 
                nowServing?.started_at || 
                nowServing?.startedAt
              }
              containerStyle={Platform.OS !== 'web' ? { marginHorizontal: 4, marginTop: 8 } : { marginTop: 8 }}
              compact={true}
            />
          </View>
          {/* Filters card below Now Serving */}
          <View style={styles.filtersCard}>
            <View style={styles.filtersRow}>
              <View style={styles.searchWrap}>
                <View style={styles.searchInputContainer}>
                  <MaterialIcons name="search" size={20} color="#64748b" style={styles.searchIcon} />
                  <TextInput
                    placeholder="Search patients by name or queue number..."
                    placeholderTextColor="#94a3b8"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    style={styles.searchInput}
                  />
                </View>
              </View>
            </View>
            <View style={styles.filtersRowNoWrap}>
              <View style={styles.filterGroupHalf}>
                <Text style={styles.filterLabel}>Type</Text>
                <View style={styles.dropdownContainer}>
                  <TouchableOpacity
                    style={styles.dropdownSelected}
                    onPress={() => setShowTypeDropdown(prev => !prev)}
                  >
                    <Text style={styles.dropdownSelectedText}>
                      {selectedType ? getQueueTypeLabel(selectedType) : 'All'}
                    </Text>
                    <Text style={styles.dropdownChevron}>▾</Text>
                  </TouchableOpacity>
                  {showTypeDropdown && (
                    <View style={styles.dropdownOptions}>
                      {[undefined, QueueType.WALK_IN, QueueType.SCHEDULED].map((opt, idx) => (
                        <TouchableOpacity
                          key={String(opt ?? 'all')}
                          style={styles.dropdownOption}
                          onPress={() => { setSelectedType(opt as any); setShowTypeDropdown(false); }}
                        >
                          <Text style={styles.dropdownOptionText}>
                            {opt ? getQueueTypeLabel(opt) : 'All'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </View>
              <View style={styles.filterGroupHalf}>
                <Text style={styles.filterLabel}>Status</Text>
                <View style={styles.dropdownContainer}>
                  <TouchableOpacity
                    style={styles.dropdownSelected}
                    onPress={() => setShowStatusDropdown(prev => !prev)}
                  >
                    <Text style={styles.dropdownSelectedText}>
                      {statusTab === 'ALL'
                        ? 'All'
                        : statusTab === 'ACTIVE'
                        ? 'Active'
                        : statusTab === 'SERVING'
                        ? 'Serving'
                        : 'Done'}
                    </Text>
                    <Text style={styles.dropdownChevron}>▾</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
          
          {/* Scrollable Queue Cards */}
          <ScrollView 
            contentContainerStyle={dynamicStyles.scrollContent}
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            style={{flex: 1}}
          >
            <View style={dynamicStyles.rightColumn}>
              {/* Main Patient Container */}
              <View style={styles.patientsMainContainer}>
                {displayPatients.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateIcon}>👥</Text>
                    <Text style={styles.emptyStateText}>No patients yet</Text>
                    <Text style={styles.emptyStateSubtext}>Patients marked as arrived or called by staff will appear here</Text>
                  </View>
                ) : (
                  displayPatients.map((patient: any) => (
                    <PatientQueueCard
                      key={patient.id}
                      patient={patient}
                      onPress={handlePatientPress}
                    />
                  ))
                )}
              </View>
            </View>
          </ScrollView>
        </View>
      )}
      
      {/* Patient Details Modal */}
      <PatientDetailsModal
        visible={modalVisible}
        patient={selectedPatient}
        onClose={handleCloseModal}
        onStartConsultation={handleStartConsultation}
        onMarkCompleted={handleFinishConsultationClick}
        onMarkArrived={handleMarkArrived}
      />
      
      {/* Status filter modal */}
      <Modal
        visible={showStatusDropdown}
        transparent
        animationType="fade"
        onRequestClose={() => setShowStatusDropdown(false)}
      >
        <TouchableOpacity
          style={styles.statusModalOverlay}
          activeOpacity={1}
          onPress={() => setShowStatusDropdown(false)}
        >
          <View style={styles.statusModalCard} onStartShouldSetResponder={() => true}>
            <Text style={styles.statusModalTitle}>Status</Text>
            {[ 
              { id: 'ALL', label: 'All' },
              { id: 'ACTIVE', label: 'Active' },
              { id: 'SERVING', label: 'Serving' },
              { id: 'DONE', label: 'Done' },
            ].map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={styles.statusModalOption}
                onPress={() => {
                  if (opt.id === 'ALL') {
                    setStatusTab('ALL');
                    setSelectedStatus(undefined);
                  } else if (opt.id === 'ACTIVE') {
                    setStatusTab('ACTIVE');
                    setSelectedStatus(undefined);
                  } else if (opt.id === 'SERVING') {
                    setStatusTab('SERVING');
                    setSelectedStatus(QueueStatus.SERVING);
                  } else if (opt.id === 'DONE') {
                    setStatusTab('DONE');
                    setSelectedStatus(QueueStatus.DONE);
                  }
                  setShowStatusDropdown(false);
                }}
              >
                <Text style={styles.statusModalOptionText}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Finish Consultation Confirmation Modal */}
      <Modal
        visible={finishModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleFinishConsultationCancel}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Finish Consultation</Text>
            </View>
            
            <View style={styles.modalContent}>
              <Text style={styles.modalMessage}>
                Are you sure you want to mark this consultation as finished?
              </Text>
              {patientToFinish && (
                <View style={styles.patientInfo}>
                  <Text style={styles.patientName}>
                    Patient: {patientToFinish.patient?.firstName || patientToFinish.patient_name} {patientToFinish.patient?.lastName || ''}
                  </Text>
                  <Text style={styles.queueInfo}>
                    Queue #{patientToFinish.queueNumber || patientToFinish.queue_number}
                  </Text>
                </View>
              )}
            </View>
            
            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]} 
                onPress={handleFinishConsultationCancel}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.confirmButton]} 
                onPress={handleFinishConsultationConfirm}
              >
                <Text style={styles.confirmButtonText}>Finish Consultation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  navButtonText: {
    fontSize: 16,
    color: '#334155',
    fontWeight: '700',
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginHorizontal: 8,
  },
  quickStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filtersCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    width: '100%',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  filtersCardExpanded: {
    paddingBottom: 140,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f8fafc',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statPillLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  statPillValue: {
    fontSize: 14,
    color: '#0f172a',
    fontWeight: '800',
  },
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  filtersRowNoWrap: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  searchWrap: {
    flexGrow: 1,
    minWidth: 240,
    width: '100%',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  filterGroup: {
    minWidth: 180,
    flexShrink: 0,
  },
  filterGroupHalf: {
    width: '49%',
    flexGrow: 0,
    flexShrink: 0,
  },
  filterLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '700',
    marginBottom: 6,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  segmentButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  segmentActive: {
    backgroundColor: '#ffffff',
  },
  segmentText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#0f172a',
  },
  dropdownContainer: {
    position: 'relative',
  },
  dropdownSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  dropdownSelectedText: {
    fontSize: 13,
    color: '#0f172a',
    fontWeight: '600',
  },
  dropdownChevron: {
    fontSize: 12,
    color: '#64748b',
    marginLeft: 8,
  },
  dropdownOptions: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    marginTop: 6,
    overflow: 'hidden',
    zIndex: 20,
    elevation: 3,
  },
  dropdownOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dropdownOptionText: {
    fontSize: 12,
    color: '#0f172a',
    fontWeight: '600',
  },
  loadingWrap: {
    marginTop: 40,
    alignItems: 'center',
  },
  error: {
    color: MediSyncColors.status.error,
    marginTop: 8,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: MediSyncColors.neutral.gray800,
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  calledSection: {
    backgroundColor: MediSyncColors.background.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: MediSyncColors.shadow.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
  },
  calledPatientCard: {
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#fbbf24',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  calledStatusBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fbbf24',
  },
  calledStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400e',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: MediSyncColors.neutral.gray500,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: MediSyncColors.neutral.gray400,
    textAlign: 'center',
    lineHeight: 20,
  },
  patientCard: {
    backgroundColor: MediSyncColors.background.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
    shadowColor: MediSyncColors.shadow.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  patientsMainContainer: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    padding: 0,
    marginBottom: 20,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    borderWidth: 0,
    borderColor: 'transparent',
  },
  // Finish Consultation Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
  },
  modalContent: {
    padding: 20,
  },
  modalMessage: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 16,
  },
  patientInfo: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  queueInfo: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  modalActions: {
    flexDirection: 'row',
    padding: 20,
    paddingTop: 0,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  confirmButton: {
    backgroundColor: '#ef4444',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  // Status filter modal styles
  statusModalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  statusModalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    maxWidth: 320,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  statusModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
    textAlign: 'center',
  },
  statusModalOption: {
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 8,
  },
  statusModalOptionText: {
    fontSize: 14,
    color: '#0f172a',
    textAlign: 'center',
    fontWeight: '500',
  },
});

