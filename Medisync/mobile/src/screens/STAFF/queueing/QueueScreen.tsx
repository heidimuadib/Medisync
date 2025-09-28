import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { useStaffQueue, StaffQueueItem } from '../sharedLogic/useStaffQueue';

export default function StaffQueueScreen() {
  const { queue, loading, error, refresh, updateQueueStatus } = useStaffQueue();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const handleQueueItemPress = useCallback((item: StaffQueueItem) => {
    Alert.alert(
      'Queue Item Details',
      `Patient: ${item.patientName}\n` +
      `Doctor: ${item.doctorName}\n` +
      `Queue #: ${item.queueNumber}\n` +
      `Status: ${item.status}\n` +
      `Type: ${item.queueType}\n` +
      `Check-in: ${new Date(item.checkInTime).toLocaleString()}`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'Update Status', onPress: () => handleStatusUpdate(item) }
      ]
    );
  }, []);

  const handleStatusUpdate = useCallback((item: StaffQueueItem) => {
    Alert.alert(
      'Update Queue Status',
      'Select new status:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'In Consultation', onPress: () => updateQueueStatus(item.id, 'IN_CONSULTATION') },
        { text: 'Finished', onPress: () => updateQueueStatus(item.id, 'FINISHED') },
      ]
    );
  }, [updateQueueStatus]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'WAITING': return '#fbbf24';
      case 'IN_CONSULTATION': return '#3b82f6';
      case 'FINISHED': return '#10b981';
      default: return '#6b7280';
    }
  };

  const waitingCount = queue.filter(item => item.status === 'WAITING').length;
  const inConsultationCount = queue.filter(item => item.status === 'IN_CONSULTATION').length;
  const finishedCount = queue.filter(item => item.status === 'FINISHED').length;

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error.message}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Stats Header */}
      <View style={styles.statsContainer}>
        <Text style={styles.statsTitle}>Queue Overview</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{waitingCount}</Text>
            <Text style={styles.statLabel}>Waiting</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{inConsultationCount}</Text>
            <Text style={styles.statLabel}>In Consultation</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{finishedCount}</Text>
            <Text style={styles.statLabel}>Finished</Text>
          </View>
        </View>
      </View>

      {/* Queue List */}
      <ScrollView 
        style={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3b82f6']}
            tintColor="#3b82f6"
          />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading queue...</Text>
          </View>
        ) : queue.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No patients in queue</Text>
          </View>
        ) : (
          queue.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.queueCard}
              onPress={() => handleQueueItemPress(item)}
            >
              <View style={styles.queueHeader}>
                <Text style={styles.queueNumber}>#{item.queueNumber}</Text>
                <Text style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                  {item.status}
                </Text>
              </View>
              <Text style={styles.patientName}>{item.patientName}</Text>
              <Text style={styles.doctorName}>Dr. {item.doctorName}</Text>
              <Text style={styles.queueType}>
                {item.queueType === 'scheduled' ? '📅 Scheduled' : '🚶 Walk-in'}
              </Text>
              {item.reasonForVisit && (
                <Text style={styles.reasonText}>
                  Reason: {item.reasonForVisit}
                </Text>
              )}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  statsContainer: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  listContainer: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
  },
  queueCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  queueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  queueNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  patientName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  doctorName: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  queueType: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
  },
});
