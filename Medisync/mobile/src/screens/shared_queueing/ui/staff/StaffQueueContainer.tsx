import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, useWindowDimensions, TouchableOpacity, RefreshControl, TextInput, Modal } from 'react-native';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { useStaffQueue, useQueueActions } from '../../hooks/useQueue';
import { UserRole } from '../../permissions';
import { QueueStatus, QueueType } from '../../types/queue.types';
import { queueService } from '../../services/queue.service';

export default function StaffQueueContainer() {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const { width } = useWindowDimensions();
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
  const [statusPickerOpen, setStatusPickerOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [showAddQueueModal, setShowAddQueueModal] = useState(false);

  const {
    queue,
    stats,
    loading,
    error,
    filters,
    setFilters,
    refreshQueue,
  } = useStaffQueue({}, { autoRefresh: true, refreshInterval: 10000 });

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
  
  const finished = useMemo(() => {
    return queue.filter((q: any) => q.status === QueueStatus.DONE);
  }, [queue]);
  const cancelled = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.CANCELLED), [queue]);

  // Simple search filtering
  const filteredQueue = useMemo(() => {
    if (!searchQuery.trim()) return queue;
    
      const query = searchQuery.toLowerCase();
    return queue.filter((entry: any) =>
        `${entry.patient.firstName} ${entry.patient.lastName}`.toLowerCase().includes(query) ||
        entry.patient.email?.toLowerCase().includes(query) ||
        entry.queueNumber.toString().includes(query) ||
        entry.reasonForVisit?.toLowerCase().includes(query)
      );
  }, [queue, searchQuery]);

  // Real-time socket listeners
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleQueueUpdate = (data: any) => {
      setLastUpdate(new Date());
      refreshQueue();
    };

    const handlePatientJoined = (data: any) => {
      setLastUpdate(new Date());
      refreshQueue();
    };

    const handlePatientLeft = (data: any) => {
      setLastUpdate(new Date());
      refreshQueue();
    };

    const handleStatusChange = (data: any) => {
      setLastUpdate(new Date());
      refreshQueue();
    };

    // Listen for queue events
    socket.on('queue:update', handleQueueUpdate);
    socket.on('queue:patient:joined', handlePatientJoined);
    socket.on('queue:patient:left', handlePatientLeft);
    socket.on('queue:status:changed', handleStatusChange);

    return () => {
      socket.off('queue:update', handleQueueUpdate);
      socket.off('queue:patient:joined', handlePatientJoined);
      socket.off('queue:patient:left', handlePatientLeft);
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
      case QueueStatus.CALLING: return 'Called';
      case QueueStatus.SERVING: return 'In Consultation';
      case QueueStatus.DONE: return 'Finished';
      case QueueStatus.CANCELLED: return 'Cancelled';
      default: return status;
    }
  };

  // Helper function to determine if patient has been called
  const hasBeenCalled = (entry: any) => {
    return entry.consultationStartTime || entry.status === QueueStatus.SERVING;
  };

  // Helper function to determine if patient should show "No Show" option
  const shouldShowNoShow = (entry: any) => {
    if (entry.status !== QueueStatus.SERVING) return false;
    
    // If consultation started more than 15 minutes ago, show no show option
    if (entry.consultationStartTime) {
      const startTime = new Date(entry.consultationStartTime);
      const now = new Date();
      const diffMinutes = (now.getTime() - startTime.getTime()) / (1000 * 60);
      return diffMinutes > 15; // 15 minutes timeout
    }
    
    return false;
  };

  return (
    <View style={styles.container}>
      {/* Statistics Dashboard */}
      <View style={styles.statsContainer}>
        <View style={[styles.statsGrid, isMobile && styles.statsGridMobile]}>
          <View style={[styles.statCard, isMobile && styles.statCardMobile, { backgroundColor: '#fef3c7', borderColor: '#f59e0b' }]}>
            <Text style={[styles.statNumber, isMobile && styles.statNumberMobile]}>{waiting.length}</Text>
            <Text style={[styles.statLabel, isMobile && styles.statLabelMobile]}>Waiting</Text>
        </View>
          <View style={[styles.statCard, isMobile && styles.statCardMobile, { backgroundColor: '#f3e8ff', borderColor: '#8b5cf6' }]}>
            <Text style={[styles.statNumber, isMobile && styles.statNumberMobile]}>{called.length}</Text>
            <Text style={[styles.statLabel, isMobile && styles.statLabelMobile]}>Called</Text>
          </View>
          <View style={[styles.statCard, isMobile && styles.statCardMobile, { backgroundColor: '#fff7ed', borderColor: '#f59e0b' }]}>
            <Text style={[styles.statNumber, isMobile && styles.statNumberMobile]}>{skipped.length}</Text>
            <Text style={[styles.statLabel, isMobile && styles.statLabelMobile]}>Skipped</Text>
          </View>
          <View style={[styles.statCard, isMobile && styles.statCardMobile, { backgroundColor: '#dcfce7', borderColor: '#10b981' }]}>
            <Text style={[styles.statNumber, isMobile && styles.statNumberMobile]}>{finished.length}</Text>
            <Text style={[styles.statLabel, isMobile && styles.statLabelMobile]}>Finished</Text>
          </View>
          <View style={[styles.statCard, isMobile && styles.statCardMobile, { backgroundColor: '#fee2e2', borderColor: '#ef4444' }]}>
            <Text style={[styles.statNumber, isMobile && styles.statNumberMobile]}>{stats.cancelled || 0}</Text>
            <Text style={[styles.statLabel, isMobile && styles.statLabelMobile]}>Cancelled</Text>
          </View>
        </View>
      </View>

      {/* Search and Filter Bar */}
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
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⚙️</Text>
          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => setStatusPickerOpen(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.dropdownTriggerText}>
              {(filters as any)?.status ? String((filters as any).status) : 'All Statuses'}
            </Text>
            <Text style={styles.dropdownCaret}>▾</Text>
          </TouchableOpacity>
          {(filters as any)?.status && (
            <TouchableOpacity onPress={() => setFilters({ ...(filters || {}), status: undefined })} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>

        <Modal visible={statusPickerOpen} transparent animationType="fade" onRequestClose={() => setStatusPickerOpen(false)}>
          <View style={styles.dropdownOverlay}>
            <View style={styles.dropdownMenu}>
              <Text style={styles.dropdownTitle}>Select Status</Text>
              {[
                undefined,
                QueueStatus.WAITING,
                QueueStatus.ARRIVED,
                QueueStatus.CALLING,
                QueueStatus.SERVING,
                QueueStatus.SKIPPED,
                QueueStatus.DONE,
                QueueStatus.CANCELLED,
              ].map((s, idx) => (
                <TouchableOpacity
                  key={String(s) + idx}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setFilters({ ...(filters || {}), status: s as any });
                    setStatusPickerOpen(false);
                  }}
                >
                  <Text style={styles.dropdownItemText}>{s ? String(s) : 'All Statuses'}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={[styles.modalButton, styles.modalCloseBtn]} onPress={() => setStatusPickerOpen(false)}>
                <Text style={styles.modalButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
        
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
              <View style={styles.queueHeader}>
                <Text style={styles.sectionTitle}>
                  Queue Entries ({filteredQueue.length} of {queue.length})
                </Text>
                {searchQuery && (
                  <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearFiltersSmall}>
                    <Text style={styles.clearFiltersSmallText}>Clear Search</Text>
                  </TouchableOpacity>
                )}
              </View>
              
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
                  {filteredQueue.map((entry: any) => (
                    <TouchableOpacity 
                      key={entry.id} 
                      style={styles.queueCard}
                      onPress={() => handleEntryPress(entry)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.cardHeader}>
                        <View style={styles.queueNumberContainer}>
                          <Text style={styles.queueNumberLabel}>#</Text>
                          <Text style={styles.queueNumber}>{entry.queueNumber}</Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(entry.status) }]}>
                          <Text style={styles.statusText}>{getStatusText(entry.status)}</Text>
                        </View>
                      </View>
                      
                      <View style={styles.cardContent}>
                        <Text style={styles.patientName}>
                          {entry.patient.firstName} {entry.patient.lastName}
                        </Text>
                        <Text style={styles.patientEmail}>{entry.patient.email}</Text>
                        
                        <View style={styles.cardDetails}>
                          <Text style={styles.detailText}>
                            Type: {entry.type === QueueType.WALK_IN ? 'Walk-in' : 'Scheduled'}
                        </Text>
                          <Text style={styles.detailText}>
                            Joined: {new Date(entry.createdAt).toLocaleTimeString()}
                        </Text>
                        {entry.reasonForVisit && (
                            <Text style={styles.reasonText}>
                              Reason: {entry.reasonForVisit}
                            </Text>
                        )}
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      {/* Entry Detail Modal */}
      <Modal
        visible={showEntryModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowEntryModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Queue Entry Details</Text>
              <TouchableOpacity onPress={() => setShowEntryModal(false)}>
                <Text style={styles.modalCloseButton}>✕</Text>
                        </TouchableOpacity>
                      </View>
            
            {selectedEntry && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Patient Information</Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Name:</Text>
                    <Text style={styles.detailValue}>
                      {selectedEntry.patient.firstName} {selectedEntry.patient.lastName}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Email:</Text>
                    <Text style={styles.detailValue}>{selectedEntry.patient.email}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Phone:</Text>
                    <Text style={styles.detailValue}>{selectedEntry.patient.phone || 'N/A'}</Text>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Queue Information</Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Queue Number:</Text>
                    <Text style={styles.detailValue}>#{selectedEntry.queueNumber}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Status:</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedEntry.status) }]}>
                      <Text style={styles.statusText}>{getStatusText(selectedEntry.status)}</Text>
                    </View>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Type:</Text>
                    <Text style={styles.detailValue}>
                      {selectedEntry.type === QueueType.WALK_IN ? 'Walk-in' : 'Scheduled'}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Joined:</Text>
                    <Text style={styles.detailValue}>
                      {new Date(selectedEntry.createdAt).toLocaleString()}
                    </Text>
                  </View>
                  {selectedEntry.reasonForVisit && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Reason:</Text>
                      <Text style={styles.detailValue}>{selectedEntry.reasonForVisit}</Text>
                    </View>
                )}
              </View>
              </ScrollView>
            )}

            <View style={styles.modalFooter}>
              {/* WAITING -> allow Mark as Arrived; no Skip; no Close (header X exists) */}
              {selectedEntry?.status === QueueStatus.WAITING && (
                <>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.arrivedButton]}
                    onPress={() => {
                      handleMarkAsArrived(selectedEntry.id);
                      setShowEntryModal(false);
                    }}
                  >
                    <Text style={styles.modalButtonText}>✅ Mark as Arrived</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.skipButton]}
                    onPress={() => {
                      handleSkipPatient(selectedEntry.id);
                      setShowEntryModal(false);
                    }}
                  >
                    <Text style={styles.modalButtonText}>⏭️ Skip</Text>
                  </TouchableOpacity>
                </>
              )}

              {/* SKIPPED -> if previously ARRIVED then show Call, else Mark as Arrived */}
              {selectedEntry?.status === QueueStatus.SKIPPED && (
                selectedEntry?.wasArrivedBeforeSkip ? (
                  <TouchableOpacity
                    style={[styles.modalButton, styles.callButton]}
                    onPress={() => {
                      handleCallPatient(selectedEntry.id);
                      setShowEntryModal(false);
                    }}
                  >
                    <Text style={styles.modalButtonText}>📞 Call</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.modalButton, styles.arrivedButton]}
                    onPress={() => {
                      handleMarkAsArrived(selectedEntry.id);
                      setShowEntryModal(false);
                    }}
                  >
                    <Text style={styles.modalButtonText}>✅ Mark as Arrived</Text>
                  </TouchableOpacity>
                )
              )}

              {/* ARRIVED -> allow Call later */}
              {selectedEntry?.status === QueueStatus.ARRIVED && (
                <>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.callButton]}
                    onPress={() => {
                      handleCallPatient(selectedEntry.id);
                      setShowEntryModal(false);
                    }}
                  >
                    <Text style={styles.modalButtonText}>📞 Call</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.skipButton]}
                    onPress={() => {
                      handleSkipPatient(selectedEntry.id);
                      setShowEntryModal(false);
                    }}
                  >
                    <Text style={styles.modalButtonText}>⏭️ Skip</Text>
                  </TouchableOpacity>
                </>
              )}

              {/* CALLING -> Recall or Skip */}
              {selectedEntry?.status === QueueStatus.CALLING && (
                <>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.callButton]}
                    onPress={() => {
                      handleRecallPatient(selectedEntry.id);
                      setShowEntryModal(false);
                    }}
                  >
                    <Text style={styles.modalButtonText}>🔄 Recall</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.modalButton, styles.skipButton]}
                    onPress={() => {
                      handleSkipPatient(selectedEntry.id);
                      setShowEntryModal(false);
                    }}
                  >
                    <Text style={styles.modalButtonText}>⏭️ Skip</Text>
                  </TouchableOpacity>
                </>
              )}

              {/* SERVING -> Finish or Done */}
              {selectedEntry?.status === QueueStatus.SERVING && (
                <TouchableOpacity
                  style={[styles.modalButton, styles.finishButton]}
                  onPress={() => {
                    handleFinishConsultation(selectedEntry.id);
                    setShowEntryModal(false);
                  }}
                >
                  <Text style={styles.modalButtonText}>✅ Finish Consultation</Text>
                </TouchableOpacity>
              )}
              
              {selectedEntry?.status === QueueStatus.SERVING && (
                <TouchableOpacity
                  style={[styles.modalButton, styles.doneButton]}
                  onPress={() => {
                    handleMarkAsDone(selectedEntry.id);
                    setShowEntryModal(false);
                  }}
                >
                  <Text style={styles.modalButtonText}>✅ Mark as Done</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Queue Modal */}
      <Modal
        visible={showAddQueueModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddQueueModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Patient to Queue</Text>
              <TouchableOpacity
                onPress={() => setShowAddQueueModal(false)}
              >
                <Text style={styles.modalCloseButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.addQueueForm}>
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Patient Name *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter patient name"
                    placeholderTextColor="#9ca3af"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Patient Email *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter patient email"
                    placeholderTextColor="#9ca3af"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Phone Number</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter phone number"
                    placeholderTextColor="#9ca3af"
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Reason for Visit *</Text>
                  <TextInput
                    style={[styles.formInput, styles.textArea]}
                    placeholder="Enter reason for visit"
                    placeholderTextColor="#9ca3af"
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Doctor</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Select doctor"
                    placeholderTextColor="#9ca3af"
                    editable={false}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCloseBtn]}
                onPress={() => setShowAddQueueModal(false)}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalApproveBtn]}
                onPress={() => {
                  setShowAddQueueModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>Add to Queue</Text>
              </TouchableOpacity>
            </View>
          </View>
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
    paddingBottom: 40,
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
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    minWidth: 0,
    maxWidth: '24%',
    marginHorizontal: 2,
    marginBottom: 8,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 12,
  },
  
  // Mobile-specific styles for stats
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
  queueContainer: {
    marginBottom: 20,
  },
  queueList: {
    gap: 12,
  },
  queueCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  queueNumberContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  queueNumberLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
    marginRight: 4,
  },
  queueNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: '#3b82f6',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  cardContent: {
    marginBottom: 16,
  },
  patientName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  patientEmail: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 12,
  },
  cardDetails: {
    gap: 4,
  },
  detailText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  reasonText: {
    fontSize: 14,
    color: '#64748b',
    fontStyle: 'italic',
    marginTop: 4,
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
    borderWidth: 1,
    borderColor: '#e2e8f0',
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
    borderWidth: 1,
    borderColor: '#e2e8f0',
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
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  dropdownMenu: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  dropdownTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  dropdownItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
    color: '#64748b',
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
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    color: '#374151',
    flex: 2,
    textAlign: 'right',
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

