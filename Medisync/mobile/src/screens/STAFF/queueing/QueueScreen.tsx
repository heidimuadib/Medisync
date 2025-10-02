import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useStaffQueue, StaffQueueItem } from '../sharedLogic/useStaffQueue';
import { 
  StaffTheme, 
  StaffCard, 
  StatsCard, 
  StatusBadge, 
  SectionHeader, 
  EmptyState, 
  LoadingState 
} from '../shared';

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
    // TODO: Replace with modern modal instead of Alert
    console.log('Queue item pressed:', item);
  }, []);

  const getStatusVariant = (status: string): 'success' | 'warning' | 'error' | 'info' => {
    switch (status.toUpperCase()) {
      case 'WAITING': return 'warning';
      case 'IN_CONSULTATION': return 'info';
      case 'FINISHED': return 'success';
      default: return 'warning';
    }
  };

  const getQueueTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'appointment': return '📅';
      case 'walk-in': return '🚶';
      case 'emergency': return '🚨';
      default: return '👤';
    }
  };

  const formatWaitTime = (checkInTime: string) => {
    const now = new Date();
    const checkIn = new Date(checkInTime);
    const diffMs = now.getTime() - checkIn.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 60) {
      return `${diffMins}m`;
    } else {
      const hours = Math.floor(diffMins / 60);
      const mins = diffMins % 60;
      return `${hours}h ${mins}m`;
    }
  };

  // Calculate stats
  const waitingCount = queue.filter(item => item.status === 'WAITING').length;
  const inConsultationCount = queue.filter(item => item.status === 'IN_CONSULTATION').length;
  const finishedCount = queue.filter(item => item.status === 'FINISHED').length;
  const totalCount = queue.length;

  return (
    <View style={styles.container}>
      {/* Stats Overview */}
      <View style={styles.statsContainer}>
        <SectionHeader 
          title="Queue Overview" 
          subtitle="Real-time queue statistics"
        />
        <View style={styles.statsGrid}>
          <StatsCard
            icon="👥"
            title="Total"
            value={totalCount}
            subtitle="In queue today"
            color={StaffTheme.colors.primary}
          />
          <StatsCard
            icon="⏳"
            title="Waiting"
            value={waitingCount}
            subtitle="Currently waiting"
            color={StaffTheme.colors.warning}
          />
          <StatsCard
            icon="👨‍⚕️"
            title="In Progress"
            value={inConsultationCount}
            subtitle="Being consulted"
            color={StaffTheme.colors.info}
          />
          <StatsCard
            icon="✅"
            title="Finished"
            value={finishedCount}
            subtitle="Completed today"
            color={StaffTheme.colors.success}
          />
        </View>
      </View>

      {/* Queue List */}
      <ScrollView 
        style={styles.listContainer}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[StaffTheme.colors.primary]}
            tintColor={StaffTheme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <SectionHeader 
          title="Current Queue" 
          subtitle={`${queue.length} patients in queue`}
          action={{
            label: 'Refresh',
            onPress: handleRefresh
          }}
        />

        {loading ? (
          <LoadingState message="Loading queue..." />
        ) : queue.length === 0 ? (
          <EmptyState
            icon="🎫"
            title="Queue is Empty"
            subtitle="No patients are currently in the queue"
            action={{
              label: 'Refresh',
              onPress: handleRefresh
            }}
          />
        ) : (
          queue.map((item, index) => (
            <StaffCard
              key={item.id}
              onPress={() => handleQueueItemPress(item)}
              style={styles.queueCard}
            >
              <View style={styles.queueHeader}>
                <View style={styles.queueInfo}>
                  <View style={styles.queueNumber}>
                    <Text style={styles.queueNumberText}>#{item.queueNumber}</Text>
                  </View>
                  <View style={styles.patientInfo}>
                    <Text style={styles.patientName}>{item.patientName}</Text>
                    <Text style={styles.doctorName}>Dr. {item.doctorName}</Text>
                  </View>
                </View>
                <StatusBadge 
                  status={item.status.replace('_', ' ')} 
                  variant={getStatusVariant(item.status)}
                />
              </View>

              <View style={styles.queueDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailIcon}>{getQueueTypeIcon(item.queueType)}</Text>
                  <Text style={styles.detailText}>{item.queueType}</Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={styles.detailIcon}>🕐</Text>
                  <Text style={styles.detailText}>
                    Check-in: {new Date(item.checkInTime).toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailIcon}>⏱️</Text>
                  <Text style={styles.detailText}>
                    Wait time: {formatWaitTime(item.checkInTime)}
                  </Text>
                </View>
              </View>

              {/* Priority indicator for urgent cases */}
              {item.queueType.toLowerCase() === 'emergency' && (
                <View style={styles.priorityBanner}>
                  <Text style={styles.priorityText}>🚨 EMERGENCY - HIGH PRIORITY</Text>
                </View>
              )}
            </StaffCard>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: StaffTheme.colors.background,
  },
  
  statsContainer: {
    paddingTop: StaffTheme.spacing.lg,
  },
  
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: StaffTheme.spacing.lg,
    gap: StaffTheme.spacing.md,
  },
  
  listContainer: {
    flex: 1,
  },
  
  listContent: {
    paddingBottom: StaffTheme.spacing.xl,
  },
  
  queueCard: {
    marginHorizontal: StaffTheme.spacing.lg,
    position: 'relative',
  },
  
  queueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: StaffTheme.spacing.md,
  },
  
  queueInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  
  queueNumber: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: StaffTheme.colors.accent1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: StaffTheme.spacing.md,
  },
  
  queueNumberText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  
  patientInfo: {
    flex: 1,
  },
  
  patientName: {
    ...StaffTheme.typography.h4,
    fontSize: 16,
    marginBottom: 2,
  },
  
  doctorName: {
    ...StaffTheme.typography.bodySmall,
    color: StaffTheme.colors.textSecondary,
  },
  
  queueDetails: {
    gap: StaffTheme.spacing.sm,
  },
  
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  detailIcon: {
    fontSize: 16,
    marginRight: StaffTheme.spacing.sm,
    width: 20,
  },
  
  detailText: {
    ...StaffTheme.typography.bodySmall,
    flex: 1,
    color: StaffTheme.colors.textPrimary,
  },
  
  priorityBanner: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: StaffTheme.colors.error,
    paddingHorizontal: StaffTheme.spacing.sm,
    paddingVertical: 4,
    borderRadius: StaffTheme.borderRadius.md,
    transform: [{ rotate: '12deg' }],
  },
  
  priorityText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
});