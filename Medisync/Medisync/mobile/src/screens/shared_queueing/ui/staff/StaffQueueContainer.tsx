import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, useWindowDimensions, TouchableOpacity, RefreshControl, TextInput, Modal, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { 
  Clock, 
  Megaphone, 
  SkipForward, 
  CheckCircle2, 
  XCircle 
} from 'lucide-react-native';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { useStaffQueue, useQueueActions } from '../../hooks/useQueue';
import { UserRole } from '../../permissions';
import { QueueStatus, QueueType } from '../../types/queue.types';
import { queueService } from '../../services/queue.service';
import StaffQueueuingDetails from './staffQueueuingDetails';
import { PatientInfoStepper } from '../../../sharedqueueingandappointment';
import PatientQueueContainer from '../patient/PatientQueueContainer';
import { MediSyncColors, commonStyles, getRoleBackgroundColor } from '../../theme';
import ProfileImage from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { appointmentTheme } from '../../../shared_appointments/theme';

const getRelationshipLabel = (relationship: string): string => {
  switch (relationship?.toUpperCase()) {
    case 'SELF': return 'Self';
    case 'SON': return 'Son';
    case 'DAUGHTER': return 'Daughter';
    case 'SPOUSE': return 'Spouse';
    case 'PARENT': return 'Parent';
    case 'SIBLING': return 'Sibling';
    case 'OTHER': return 'Other';
    default: return relationship || 'Self';
  }
};

export default function StaffQueueContainer() {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const staffId = user?.id || '';

  // Responsive breakpoints
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;

  // State for real-time updates
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [refreshing, setRefreshing] = useState(false);
  
  // Advanced UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'active' | 'history' | 'consultation'>('active');
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [showAddQueueModal, setShowAddQueueModal] = useState(false);
  const [showPatientQueue, setShowPatientQueue] = useState(false);
  const [selectedDoctorForQueue, setSelectedDoctorForQueue] = useState<any>(null);
  const [patientInfoForQueue, setPatientInfoForQueue] = useState<any>(null);

  const {
    queue,
    stats,
    loading,
    error,
    filters,
    setFilters,
    refreshQueue,
  } = useStaffQueue({}, { autoRefresh: false, refreshInterval: 30000 });

  // Removed verbose debug logs

  const {
    loading: actionLoading,
  } = useQueueActions(UserRole.STAFF);

  // Categorized queue entries
  const waiting = useMemo(() => {
    return queue.filter((q: any) => q.status === QueueStatus.WAITING);
  }, [queue]);
  
  const called = useMemo(() => {
    return queue.filter((q: any) => q.status === QueueStatus.CALLING);
  }, [queue]);
  
  const skipped = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.SKIPPED), [queue]);
  const inConsultation = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.SERVING), [queue]);
  const arrived = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.ARRIVED), [queue]);
  const finished = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.DONE), [queue]);
  const cancelled = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.CANCELLED), [queue]);

  // Tab-based filtering with search
  const filteredQueue = useMemo(() => {
    let filtered = [...queue];
    
    // Filter by active tab
    if (activeTab === 'active') {
      filtered = filtered.filter((entry: any) => 
        entry.status === QueueStatus.WAITING ||
        entry.status === QueueStatus.ARRIVED ||
        entry.status === QueueStatus.CALLING ||
        entry.status === QueueStatus.SERVING ||
        entry.status === QueueStatus.SKIPPED
      );
    } else if (activeTab === 'history') {
      filtered = filtered.filter((entry: any) =>
        entry.status === QueueStatus.DONE ||
        entry.status === QueueStatus.CANCELLED
      );
    } else if (activeTab === 'consultation') {
      filtered = filtered.filter((entry: any) =>
        entry.status === QueueStatus.SERVING ||
        entry.status === QueueStatus.DONE
      );
    }
    
    // Apply search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((entry: any) =>
        `${entry.patient.firstName} ${entry.patient.lastName}`.toLowerCase().includes(query) ||
        entry.patient.email?.toLowerCase().includes(query) ||
        entry.queueNumber.toString().includes(query) ||
        entry.reasonForVisit?.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [queue, activeTab, searchQuery]);

  // Real-time socket listeners with debouncing
  useEffect(() => {
    if (!socket || !isConnected) return;

    let refreshTimeout: ReturnType<typeof setTimeout>;

    const debouncedRefresh = () => {
      clearTimeout(refreshTimeout);
      refreshTimeout = setTimeout(() => {
        setLastUpdate(new Date());
        refreshQueue();
      }, 500); // 500ms debounce
    };

    const handleQueueUpdate = (data: any) => {
      debouncedRefresh();
    };

    const handlePatientJoined = (data: any) => {
      debouncedRefresh();
    };

    const handlePatientLeft = (data: any) => {
      debouncedRefresh();
    };

    const handleStatusChange = (data: any) => {
      debouncedRefresh();
    };

    // Listen for queue events
    socket.on('queue:update', handleQueueUpdate);
    socket.on('queue:patient_joined', handlePatientJoined);
    socket.on('queue:patient_left', handlePatientLeft);
    socket.on('queue:status:changed', handleStatusChange);

    return () => {
      clearTimeout(refreshTimeout);
      socket.off('queue:update', handleQueueUpdate);
      socket.off('queue:patient_joined', handlePatientJoined);
      socket.off('queue:patient_left', handlePatientLeft);
      socket.off('queue:status:changed', handleStatusChange);
    };
  }, [socket, isConnected, refreshQueue]);


  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshQueue();
    setLastUpdate(new Date());
    setRefreshing(false);
  }, [refreshQueue]);

  // Helper functions
  const handleEntryPress = useCallback((entry: any) => {
    setSelectedEntry(entry);
    setShowEntryModal(true);
  }, []);

  const handleAddQueue = useCallback(() => {
    setShowAddQueueModal(true);
  }, []);

  // Queue Management Actions
  const handleCallPatient = useCallback(async (queueEntryId: string) => {
    try {
      const result = await queueService.callPatient(queueEntryId);
      await refreshQueue();
    } catch (error: unknown) {
      console.error('Error calling patient:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('Error', `Failed to call patient: ${errorMessage}`);
    }
  }, [refreshQueue]);

  const handleRecallPatient = useCallback(async (queueEntryId: string) => {
    try {
      const result = await queueService.recallPatient(queueEntryId);
      await refreshQueue();
    } catch (error: unknown) {
      console.error('Error recalling patient:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('Error', `Failed to recall patient: ${errorMessage}`);
    }
  }, [refreshQueue]);

  const handleMarkAsDone = useCallback(async (queueEntryId: string) => {
    try {
      await queueService.markPatientAsDone(queueEntryId);
      await refreshQueue();
    } catch (error: unknown) {
      console.error('Error marking patient as done:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('Error', `Failed to mark patient as done: ${errorMessage}`);
    }
  }, [refreshQueue]);

  const handleMarkAsNoShow = useCallback(async (queueEntryId: string) => {
    try {
      await queueService.markPatientAsNoShow(queueEntryId);
      await refreshQueue();
    } catch (error: unknown) {
      console.error('Error marking patient as no show:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('Error', `Failed to mark patient as no show: ${errorMessage}`);
    }
  }, [refreshQueue]);

  const handleMarkAsArrived = useCallback(async (queueEntryId: string) => {
    try {
      await queueService.markPatientAsArrived(queueEntryId);
      await refreshQueue();
    } catch (error: unknown) {
      console.error('Error marking patient as arrived:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('Error', `Failed to mark patient as arrived: ${errorMessage}`);
    }
  }, [refreshQueue]);

  const handleSkipPatient = useCallback(async (queueEntryId: string) => {
    try {
      await queueService.skipPatient(queueEntryId);
      await refreshQueue();
    } catch (error: unknown) {
      console.error('Error skipping patient:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('Error', `Failed to skip patient: ${errorMessage}`);
    }
  }, [refreshQueue]);

  const handleFinishConsultation = useCallback(async (queueEntryId: string) => {
    try {
      await queueService.finishConsultation(queueEntryId);
      await refreshQueue();
    } catch (error: unknown) {
      console.error('Error finishing consultation:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('Error', `Failed to finish consultation: ${errorMessage}`);
    }
  }, [refreshQueue]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case QueueStatus.WAITING: return '#f59e0b';
      case QueueStatus.CALLING: return '#8b5cf6';
      case QueueStatus.SERVING: return '#10b981';
      case QueueStatus.DONE: return '#6b7280';
      case QueueStatus.CANCELLED: return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case QueueStatus.WAITING: return 'Waiting';
      case QueueStatus.ARRIVED: return 'Arrived';
      case QueueStatus.CALLING: return 'Called';
      case QueueStatus.SERVING: return 'In Consultation';
      case QueueStatus.SKIPPED: return 'Skipped';
      case QueueStatus.DONE: return 'Finished';
      case QueueStatus.CANCELLED: return 'Cancelled';
      default: return status;
    }
  };


  return (
    <View style={[
      styles.container,
      Platform.OS !== 'web' && {
        paddingTop: Math.max(insets.top, 8),
        paddingBottom: Math.max(insets.bottom, 8),
      }
    ]}>
      <View style={[Platform.OS === 'web' && styles.contentWebOuter, Platform.OS !== 'web' && styles.contentNative]}>
        <View style={Platform.OS === 'web' ? styles.contentWebInner : styles.contentNativeInner}>
      {/* Statistics Dashboard */}
        <View style={[styles.statsGrid, isMobile ? styles.statsGridMobile : styles.statsGridWeb]}>
          {/* Waiting */}
          <View style={[
            styles.statCard, 
            isMobile ? styles.statCardMobile : styles.statCardWeb, 
            { backgroundColor: '#ffffff', shadowColor: '#000' }
          ]}>
            <View style={styles.statCardHeader}>
              <View style={[styles.statIconBox, { backgroundColor: '#FEF3C7' }]}>
                <Clock size={14} {...({ color: '#f59e0b', strokeWidth: 2.5 } as any)} />
              </View>
              <Text style={[styles.statNumber, isMobile && styles.statNumberMobile, { color: '#f59e0b' }]}>{waiting.length}</Text>
            </View>
            <Text style={[styles.statLabel, isMobile && styles.statLabelMobile, { color: '#f59e0b' }]}>Waiting</Text>
          </View>

          {/* Called */}
          <View style={[
            styles.statCard, 
            isMobile ? styles.statCardMobile : styles.statCardWeb, 
            { backgroundColor: '#ffffff', shadowColor: '#000' }
          ]}>
            <View style={styles.statCardHeader}>
              <View style={[styles.statIconBox, { backgroundColor: '#F3E8FF' }]}>
                <Megaphone size={14} {...({ color: '#8b5cf6', strokeWidth: 2.5 } as any)} />
              </View>
              <Text style={[styles.statNumber, isMobile && styles.statNumberMobile, { color: '#8b5cf6' }]}>{called.length}</Text>
            </View>
            <Text style={[styles.statLabel, isMobile && styles.statLabelMobile, { color: '#8b5cf6' }]}>Called</Text>
          </View>

          {/* Skipped */}
          <View style={[
            styles.statCard, 
            isMobile ? styles.statCardMobile : styles.statCardWeb, 
            { backgroundColor: '#ffffff', shadowColor: '#000' }
          ]}>
            <View style={styles.statCardHeader}>
              <View style={[styles.statIconBox, { backgroundColor: '#FFF7ED' }]}>
                <SkipForward size={14} {...({ color: '#f59e0b', strokeWidth: 2.5 } as any)} />
              </View>
              <Text style={[styles.statNumber, isMobile && styles.statNumberMobile, { color: '#f59e0b' }]}>{skipped.length}</Text>
            </View>
            <Text style={[styles.statLabel, isMobile && styles.statLabelMobile, { color: '#f59e0b' }]}>Skipped</Text>
          </View>

          {/* Finished */}
          <View style={[
            styles.statCard, 
            isMobile ? styles.statCardMobile : styles.statCardWeb, 
            { backgroundColor: '#ffffff', shadowColor: '#000' }
          ]}>
            <View style={styles.statCardHeader}>
              <View style={[styles.statIconBox, { backgroundColor: '#DCFCE7' }]}>
                <CheckCircle2 size={14} {...({ color: '#10b981', strokeWidth: 2.5 } as any)} />
              </View>
              <Text style={[styles.statNumber, isMobile && styles.statNumberMobile, { color: '#10b981' }]}>{finished.length}</Text>
            </View>
            <Text style={[styles.statLabel, isMobile && styles.statLabelMobile, { color: '#10b981' }]}>Finished</Text>
          </View>

          {/* Cancelled */}
          <View style={[
            styles.statCard, 
            isMobile ? styles.statCardMobile : styles.statCardWeb, 
            { backgroundColor: '#ffffff', shadowColor: '#000' }
          ]}>
            <View style={styles.statCardHeader}>
              <View style={[styles.statIconBox, { backgroundColor: '#FEE2E2' }]}>
                <XCircle size={14} {...({ color: '#ef4444', strokeWidth: 2.5 } as any)} />
              </View>
              <Text style={[styles.statNumber, isMobile && styles.statNumberMobile, { color: '#ef4444' }]}>{stats.cancelled || 0}</Text>
            </View>
            <Text style={[styles.statLabel, isMobile && styles.statLabelMobile, { color: '#ef4444' }]}>Cancelled</Text>
          </View>
        </View>

      {/* Search and Action Bar */}
      <View style={styles.searchFilterBar}>
        {/* Now Serving Card */}
        <View style={styles.nowServingCard}>
          <View style={styles.nowServingContent}>
            <View style={styles.nowServingIcon}>
              <Text style={styles.nowServingIconText}>🎯</Text>
            </View>
            <View style={styles.nowServingInfo}>
              <Text style={styles.nowServingLabel}>Now Serving</Text>
              <Text style={styles.nowServingNumber}>
                {inConsultation.length > 0 ? `MS-${inConsultation[0]?.queueNumber || 'N/A'}` : 'None'}
              </Text>
            </View>
          </View>
          <View style={styles.queueStatusInfo}>
            <Text style={styles.queueStatusText}>
              {waiting.length} waiting • {finished.length} completed
            </Text>
          </View>
        </View>

        <View style={styles.searchRow}>
          <TouchableOpacity
            style={styles.filterDropdownTrigger}
            onPress={() => setFilterDropdownOpen(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.filterDropdownText}>
              {activeTab === 'active' ? 'Active' : activeTab === 'history' ? 'History' : 'Consultation'}
            </Text>
            <MaterialIcons name="keyboard-arrow-down" size={20} color="#64748b" />
          </TouchableOpacity>
        
        <TouchableOpacity 
            style={styles.addQueueButton} 
            onPress={handleAddQueue}
        >
            <Text style={styles.addQueueButtonText}>Add Queue</Text>
            <Text style={styles.addQueueIcon}>➕</Text>
        </TouchableOpacity>
            </View>
          </View>
          

      {/* Error States */}
      {!staffId && <Text style={styles.error}>Missing staff ID (user context not loaded)</Text>}
      {error && <Text style={styles.error}>{error.message}</Text>}

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3b82f6']}
            tintColor="#3b82f6"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3b82f6" />
            <Text style={styles.loadingText}>Loading queue data...</Text>
          </View>
        ) : (
          <>
            {/* Queue Entries */}
            <View style={styles.queueContainer}>
                {searchQuery && (
                <View style={styles.queueHeader}>
                  <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearFiltersSmall}>
                    <Text style={styles.clearFiltersSmallText}>Clear Search</Text>
                  </TouchableOpacity>
              </View>
              )}
              
              {filteredQueue.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyIcon}>📋</Text>
                  <Text style={styles.emptyTitle}>
                    {queue.length === 0 ? 'No Queue Entries' : 'No Matching Entries'}
                  </Text>
                  <Text style={styles.emptyDescription}>
                    {queue.length === 0 
                      ? 'No patients are currently in the queue'
                      : 'Try adjusting your search or filter criteria'
                    }
                  </Text>
                </View>
              ) : (
                <View style={styles.queueList}>
                  {(() => {
                    const QueueStatus = {
                      SKIPPED: 'SKIPPED',
                    };
                    const notSkipped = [...filteredQueue].filter(e => e.status !== QueueStatus.SKIPPED).sort((a, b) => Number(a.queueNumber) - Number(b.queueNumber));
                    const skipped = [...filteredQueue].filter(e => e.status === QueueStatus.SKIPPED).sort((a, b) => Number(a.queueNumber) - Number(b.queueNumber));
                    const allEntries = notSkipped.concat(skipped);
                    return (
                      <>
                        {allEntries.map((entry, index) => (
                          <TouchableOpacity 
                            key={entry.id} 
                            style={[styles.queueCard, index < allEntries.length - 1 && styles.queueCardSpacing]}
                            onPress={() => handleEntryPress(entry)}
                            activeOpacity={0.7}
                          >
                        <View style={styles.cardHeader}>
                          <View style={styles.queueNumberContainer}>
                            <Text style={styles.queueNumberLabel}>#</Text>
                            <Text style={styles.queueNumber}>MS-{entry.queueNumber}</Text>
                          </View>
                          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(entry.status) }]}>
                            <Text style={styles.statusText}>{getStatusText(entry.status)}</Text>
                          </View>
                        </View>
                        <View style={styles.cardContent}>
                          {/* Patient Information Section */}
                          <View style={styles.patientInfoRow}>
                            <ProfileImage 
                              user={entry.patient} 
                              size={48} 
                              backgroundColor={appointmentTheme.colors.primary}
                              textColor={appointmentTheme.colors.white}
                              showBorder={true}
                              borderColor={appointmentTheme.colors.primary}
                            />
                            <View style={styles.patientTextInfo}>
                          <View style={styles.patientNameRow}>
                          <Text style={styles.patientName}>
                            {entry.patient.firstName} {entry.patient.lastName}
                          </Text>
                            {/* Show "Partial Email" badge if created by staff or patient has no user_id */}
                            {((entry as any).createdByStaffId || !entry.patient.userId) && entry.patient.email && (
                              <View style={styles.partialEmailBadge}>
                                <MaterialIcons name="info" size={10} color="#F59E0B" />
                                <Text style={styles.partialEmailBadgeText}>Partial</Text>
                              </View>
                            )}
                          </View>
                              <View style={styles.patientMetaRow}>
                                <MaterialIcons name="email" size={12} color="#059669" />
                                <Text style={styles.patientEmail} numberOfLines={1}>
                                  {entry.patient.email || 'No email'}
                            </Text>
                              </View>
                              {/* Show relationship and primary link for dependents */}
                              {entry.patient.relationshipToUser && entry.patient.relationshipToUser !== 'SELF' && (
                                <View style={styles.dependentInfoRow}>
                                  <MaterialIcons name="family-restroom" size={12} color="#8B5CF6" />
                                  <View style={{ flex: 1 }}>
                                    <Text style={styles.dependentInfoText}>
                                      {getRelationshipLabel(entry.patient.relationshipToUser)}
                                    </Text>
                                    {entry.patient.primaryUserFirstName && entry.patient.primaryUserLastName && (
                                      <View style={styles.linkedToContainer}>
                                        <MaterialIcons name="link" size={12} color="#8B5CF6" />
                                        <Text style={styles.linkedToText}>
                                          Linked to: {entry.patient.primaryUserFirstName} {entry.patient.primaryUserLastName}
                                        </Text>
                                      </View>
                                    )}
                                  </View>
                                </View>
                              )}
                            </View>
                          </View>
                          <View style={styles.cardDivider} />

                          {/* Details Grid */}
                          <View style={styles.detailsGrid}>
                            <View style={styles.detailGridItem}>
                              <View style={[styles.detailIconContainer, styles.detailIconType]}>
                                <MaterialIcons name="event-note" size={14} color="#8B5CF6" />
                              </View>
                              <View style={styles.detailTextContainer}>
                                <Text style={styles.detailLabel}>Type</Text>
                                <Text style={styles.detailValue}>
                                  {entry.type === QueueType.WALK_IN ? 'Walk-in' : 'Scheduled'}
                                </Text>
                              </View>
                            </View>
                            <View style={styles.detailGridItem}>
                              <View style={[styles.detailIconContainer, styles.detailIconTime]}>
                                <MaterialIcons name="schedule" size={14} color="#06B6D4" />
                              </View>
                              <View style={styles.detailTextContainer}>
                                <Text style={styles.detailLabel}>Joined</Text>
                                <Text style={styles.detailValue}>
                                  {new Date(entry.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                                </Text>
                              </View>
                            </View>
                          </View>

                          {/* Reason for Visit */}
                          {entry.reasonForVisit && (
                            <View style={styles.reasonContainer}>
                              <MaterialIcons name="note" size={14} color="#6366F1" />
                              <Text style={styles.reasonText} numberOfLines={2}>
                                {entry.reasonForVisit}
                              </Text>
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                    ))}
                      </>
                    );
                  })()}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      {/* Filter Dropdown Modal */}
      <Modal 
        visible={filterDropdownOpen} 
        transparent 
        animationType="fade" 
        onRequestClose={() => setFilterDropdownOpen(false)}
      >
        <TouchableOpacity 
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={() => setFilterDropdownOpen(false)}
        >
          <View style={styles.dropdownMenu} onStartShouldSetResponder={() => true}>
            <Text style={styles.dropdownTitle}>Filter by</Text>
            {[
              { value: 'active', label: 'Active' },
              { value: 'history', label: 'History' },
              { value: 'consultation', label: 'Consultation' },
            ].map((option) => {
              const isSelected = activeTab === option.value;
              return (
              <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.dropdownItem,
                    isSelected && styles.dropdownItemSelected
                  ]}
                onPress={() => {
                    setActiveTab(option.value as 'active' | 'history' | 'consultation');
                    setFilterDropdownOpen(false);
                }}
                  activeOpacity={0.7}
              >
                  <Text style={[
                    styles.dropdownItemText,
                    isSelected && styles.dropdownItemTextSelected
                  ]}>
                    {option.label}
                  </Text>
                  {isSelected && (
                    <MaterialIcons name="check" size={20} color="#3b82f6" />
                  )}
              </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Entry Detail Modal */}
      <StaffQueueuingDetails
        visible={showEntryModal}
        onClose={() => setShowEntryModal(false)}
        selectedEntry={selectedEntry}
        onMarkAsArrived={handleMarkAsArrived}
        onSkipPatient={handleSkipPatient}
        onCallPatient={handleCallPatient}
        onRecallPatient={handleRecallPatient}
        onFinishConsultation={handleFinishConsultation}
        onMarkAsDone={handleMarkAsDone}
        onMarkAsNoShow={handleMarkAsNoShow}
      />

      {/* Patient Queue Container - reused from patient side */}
      {showPatientQueue && selectedDoctorForQueue && patientInfoForQueue && (
        <View style={{ flex: 1, position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, backgroundColor: '#fff' }}>
          <PatientQueueContainer 
            preselectedDoctor={selectedDoctorForQueue}
            patientInfo={patientInfoForQueue}
            isStaffMode={true}
            onClose={() => {
              setShowPatientQueue(false);
              setSelectedDoctorForQueue(null);
              setPatientInfoForQueue(null);
              refreshQueue();
            }}
          />
        </View>
      )}

      {/* Enhanced Queue Creation Modal with Email-First Approach */}
      {!showPatientQueue && (() => {
        return (
    <PatientInfoStepper 
      mode="queue"
      visible={showAddQueueModal}
      onSuccess={() => {
        refreshQueue();
        setShowAddQueueModal(false);
              setShowPatientQueue(false);
      }}
            onClose={() => {
              setShowAddQueueModal(false);
              setShowPatientQueue(false);
            }}
            onNavigateToQueue={(doctor, patientInfo) => {
              // Store selected doctor and patient info, then show patient queue screen
              setSelectedDoctorForQueue(doctor);
              setPatientInfoForQueue(patientInfo);
              setShowAddQueueModal(false);
              setShowPatientQueue(true);
            }}
    />
        );
      })()}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  contentWebOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
  },
  contentWebInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
  },
  contentNative: {
    flex: 1,
    width: '100%',
  },
  contentNativeInner: {
    flex: 1,
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  leftTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 2,
  },
  rightTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3b82f6',
  },
  connectionStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  connectionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  lastUpdateText: {
    fontSize: 11,
    color: '#64748b',
  },
  error: {
    color: '#ef4444',
    marginHorizontal: 20,
    marginTop: 8,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingTop: appointmentTheme.spacing.xs,
    paddingBottom: appointmentTheme.spacing.xs,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
    fontWeight: '500',
  },
  statsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 0,
    borderRadius: 12,
    marginHorizontal: 20,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  statCard: {
    flex: 0,
    flexBasis: '31%',
    maxWidth: '31%',
    minWidth: 0,
    marginHorizontal: 2,
    marginBottom: 8,
    padding: 10,
    borderRadius: 14,
    borderWidth: 0,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
    minHeight: 72,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 0,
    lineHeight: 28,
    letterSpacing: -0.5,
    zIndex: 2,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    textAlign: 'left',
    lineHeight: 12,
    textTransform: 'uppercase',
    marginBottom: 0,
    marginTop: 8,
    zIndex: 2,
  },
  statCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 0,
  },
  statIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginVertical: 8,
  },
  // Mobile-specific styles for stats (2-column wrapped layout)
  statsGridMobile: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCardMobile: {
    flex: 1,
    minWidth: 0,
    maxWidth: '48%',
    marginHorizontal: 1,
    marginBottom: 6,
    padding: 6,
    borderRadius: 6,
  },
  statNumberMobile: {
    fontSize: 16,
  },
  statLabelMobile: {
    fontSize: 9,
    lineHeight: 11,
  },
  // Web-specific styles for stats (5 items horizontal in single row)
  statsGridWeb: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  statCardWeb: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: 0,
    marginBottom: 0,
    padding: 12,
    borderRadius: 14,
  },
  queueContainer: {
    marginBottom: 0,
  },
  queueList: {
    gap: appointmentTheme.spacing.sm,
    // Fallback for older RN versions - gap might not be supported
  },
  queueCard: {
    backgroundColor: '#ffffff',
    borderRadius: appointmentTheme.borderRadius.md,
    padding: appointmentTheme.spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 0,
    // Margin fallback for when gap is not supported
  },
  queueCardSpacing: {
    marginBottom: appointmentTheme.spacing.xs,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.sm,
  },
  queueNumberContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  queueNumberLabel: {
    fontSize: appointmentTheme.typography.sizes.md,
    fontWeight: appointmentTheme.typography.weights.semibold,
    color: appointmentTheme.colors.text.secondary,
    marginRight: 4,
  },
  queueNumber: {
    fontSize: appointmentTheme.typography.sizes.lg,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: appointmentTheme.colors.primary,
  },
  statusBadge: {
    paddingHorizontal: appointmentTheme.spacing.sm,
    paddingVertical: 4,
    borderRadius: appointmentTheme.borderRadius.md,
  },
  statusText: {
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardContent: {
    marginBottom: 0,
  },
  patientInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: appointmentTheme.spacing.sm,
  },
  patientTextInfo: {
    flex: 1,
    marginLeft: appointmentTheme.spacing.sm,
  },
  patientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  patientName: {
    fontSize: appointmentTheme.typography.sizes.md,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: appointmentTheme.colors.text.primary,
    lineHeight: 20,
    flexShrink: 1,
  },
  partialEmailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  partialEmailBadgeText: {
    fontSize: 9,
    fontWeight: appointmentTheme.typography.weights.semibold,
    color: '#F59E0B',
    letterSpacing: 0.2,
  },
  dependentInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
    marginBottom: 2,
  },
  linkedToContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
    marginBottom: 2,
  },
  dependentInfoText: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
    flex: 1,
  },
  linkedToText: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.primary,
    fontWeight: appointmentTheme.typography.weights.semibold,
  },
  patientMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  patientEmail: {
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.secondary,
    flex: 1,
  },
  doctorMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: appointmentTheme.colors.border,
  },
  doctorName: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.semibold,
    color: appointmentTheme.colors.primary,
  },
  doctorSpecialization: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
    fontStyle: 'italic',
  },
  cardDivider: {
    height: 1,
    backgroundColor: appointmentTheme.colors.border,
    marginVertical: appointmentTheme.spacing.sm,
    marginHorizontal: -appointmentTheme.spacing.sm,
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: appointmentTheme.spacing.sm,
    marginBottom: appointmentTheme.spacing.xs,
  },
  detailGridItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: appointmentTheme.spacing.xs,
  },
  detailIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: appointmentTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  detailIconType: {
    backgroundColor: '#8B5CF615',
  },
  detailIconTime: {
    backgroundColor: '#06B6D415',
  },
  detailTextContainer: {
    flex: 1,
  },
  detailLabel: {
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.semibold,
    color: appointmentTheme.colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 1,
  },
  detailValue: {
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.semibold,
    color: appointmentTheme.colors.text.primary,
    lineHeight: 16,
  },
  reasonContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: appointmentTheme.spacing.xs,
    marginTop: appointmentTheme.spacing.xs,
    paddingTop: appointmentTheme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: appointmentTheme.colors.border,
    backgroundColor: appointmentTheme.colors.background.secondary,
    padding: appointmentTheme.spacing.xs,
    borderRadius: appointmentTheme.borderRadius.sm,
    marginHorizontal: -appointmentTheme.spacing.xs,
  },
  reasonText: {
    flex: 1,
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.secondary,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  
  // Now Serving Card Styles
  nowServingCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  nowServingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  nowServingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  nowServingIconText: {
    fontSize: 18,
  },
  nowServingInfo: {
    flex: 1,
  },
  nowServingLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nowServingNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#3b82f6',
  },
  queueStatusInfo: {
    alignItems: 'flex-end',
  },
  queueStatusText: {
    fontSize: 11,
    color: '#9ca3af',
    fontWeight: '500',
  },
  
  // Search Row Styles
  searchRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  filterDropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    flex: 1,
    maxWidth: 150,
  },
  filterDropdownText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  
  // Search and Filter Styles
  searchFilterBar: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    borderRadius: 12,
    marginHorizontal: 20,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    gap: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginLeft: 8,
    gap: 6,
  },
  dropdownTriggerText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
  },
  dropdownCaret: {
    fontSize: 12,
    color: '#6b7280',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dropdownOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  dropdownMenu: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    ...appointmentTheme.shadows.lg,
    zIndex: 1000,
  },
  dropdownTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  dropdownItemSelected: {
    backgroundColor: '#f3f4f6',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  dropdownItemTextSelected: {
    fontWeight: '700',
    color: '#3b82f6',
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: '#374151',
  },
  clearButton: {
    padding: 4,
  },
  clearButtonText: {
    fontSize: 16,
    color: '#9ca3af',
  },
  addQueueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#10b981',
    borderRadius: 10,
    gap: 6,
    flex: 1,
  },
  addQueueButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  addQueueIcon: {
    fontSize: 14,
  },
  
  // Queue Header Styles
  queueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  clearFiltersSmall: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f3f4f6',
    borderRadius: 6,
  },
  clearFiltersSmallText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalCloseButton: {
    fontSize: 24,
    color: '#6b7280',
    fontWeight: '600',
  },
  modalBody: {
    padding: 20,
  },
  detailSection: {
    marginBottom: 24,
  },
  detailSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalFooter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtn: {
    backgroundColor: '#f3f4f6',
  },
  modalApproveBtn: {
    backgroundColor: '#10b981',
  },
  modalRejectBtn: {
    backgroundColor: '#ef4444',
  },
  modalButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },

  // Queue Management Action Button Styles
  callButton: {
    backgroundColor: '#3b82f6',
  },
  arrivedButton: {
    backgroundColor: '#8b5cf6',
  },
  recallButton: {
    backgroundColor: '#f59e0b',
  },
  doneButton: {
    backgroundColor: '#10b981',
  },
  noShowButton: {
    backgroundColor: '#ef4444',
  },
  skipButton: {
    backgroundColor: '#f59e0b',
  },
  finishButton: {
    backgroundColor: '#059669',
  },

  // Add Queue Modal Styles
  addQueueForm: {
    paddingVertical: 16,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#374151',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
});

