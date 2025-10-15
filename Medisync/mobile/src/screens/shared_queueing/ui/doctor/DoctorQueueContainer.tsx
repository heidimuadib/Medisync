import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, useWindowDimensions } from 'react-native';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { useDoctorQueue } from '../../hooks/useQueue';
import { UserRole } from '../../permissions';
import { QueueType } from '../../types/queue.types';
import NowServingCard from '../shared/NowServingCard';

export default function DoctorQueueContainer() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { width, height } = useWindowDimensions();
  const doctorId = user?.id || '';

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
        layout: 'two-column',
        containerMaxWidth: 900,
        paddingHorizontal: 32,
        gap: 24,
        titleSize: 24,
        actionBarHeight: 95,
      };
    } else if (isExtraLarge) {
      return {
        layout: 'two-column',
        containerMaxWidth: 1100,
        paddingHorizontal: 40,
        gap: 28,
        titleSize: 26,
        actionBarHeight: 100,
      };
    } else if (is2XL) {
      return {
        layout: 'two-column',
        containerMaxWidth: 1200,
        paddingHorizontal: 48,
        gap: 32,
        titleSize: 28,
        actionBarHeight: 105,
      };
    } else {
      return {
        layout: 'two-column',
        containerMaxWidth: 1400,
        paddingHorizontal: 56,
        gap: 36,
        titleSize: 30,
        actionBarHeight: 110,
      };
    }
  }, [isExtraSmall, isSmall, isMedium, isLarge, isExtraLarge, is2XL, is3XL]);

  const {
    queue,
    stats,
    loading,
    error,
    refreshQueue,
  } = useDoctorQueue({}, { autoRefresh: true, refreshInterval: 10000 });

  const nowServing = useMemo(() => queue.find(q => q.status === 'SERVING'), [queue]);
  const arrivedPatients = useMemo(() => queue.filter(q => q.status === 'ARRIVED'), [queue]);
  const finished = useMemo(() => queue.filter(q => q.status === 'DONE'), [queue]);

  // Debug logging
  console.log('DoctorQueueContainer - Queue data:', { 
    total: queue.length, 
    arrivedPatients: arrivedPatients.length, 
    nowServing: nowServing?.patient?.firstName || nowServing?.patient_name, 
    finished: finished.length,
    loading,
    error: error?.message,
    queueEntries: queue.map(q => ({ 
      id: q.id, 
      status: q.status, 
      patientName: q.patient?.firstName || q.patient_name,
      queueNumber: q.queueNumber || q.queue_number,
      queueType: q.queue_type || q.type
    }))
  });

  // Dynamic styles based on layout configuration
  const dynamicStyles = useMemo(() => ({
    container: {
      flex: 1,
      backgroundColor: '#f8fafc',
      width: '100%' as const,
      maxWidth: layoutConfig.containerMaxWidth as any,
      alignSelf: 'center' as const,
      paddingHorizontal: layoutConfig.paddingHorizontal,
    },
    scrollContent: {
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
      width: layoutConfig.layout === 'two-column' ? '50%' : '100%',
      maxWidth: layoutConfig.layout === 'two-column' ? 500 : '100%',
      minWidth: layoutConfig.layout === 'two-column' ? 300 : '100%',
    },
    rightColumn: {
      flex: layoutConfig.layout === 'two-column' ? 1 : undefined,
      width: layoutConfig.layout === 'two-column' ? '50%' : '100%',
      maxWidth: layoutConfig.layout === 'two-column' ? 500 : '100%',
      minWidth: layoutConfig.layout === 'two-column' ? 300 : '100%',
    },
  } as const), [layoutConfig]);

  return (
    <View style={dynamicStyles.container}> 
      <ScrollView 
        contentContainerStyle={dynamicStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      >
        <Text style={dynamicStyles.title}>Queue Management</Text>
        {!doctorId ? <Text style={styles.error}>Missing doctor ID (user context not loaded)</Text> : null}
        {error ? <Text style={styles.error}>{error.message}</Text> : null}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size={Platform.OS === 'web' ? 'large' : 'small'} />
          </View>
        ) : (
          <View style={dynamicStyles.layout}>
            <View style={dynamicStyles.leftColumn}>
              <NowServingCard 
                entry={nowServing} 
                userRole={UserRole.DOCTOR}
                isMobile={isMobile} 
                isTablet={isTablet} 
                isDesktop={isDesktop} 
              />
            </View>
            <View style={dynamicStyles.rightColumn}>
              {/* Arrived Patients Card */}
              <View style={styles.arrivedSection}>
                <Text style={styles.sectionTitle}>Arrived Patients ({arrivedPatients.length})</Text>
                {arrivedPatients.length > 0 ? (
                  arrivedPatients.map((patient, index) => (
                    <View key={patient.id} style={styles.arrivedPatientCard}>
                      <View style={styles.cardHeader}>
                        <Text style={styles.queueNumber}>#{patient.queueNumber || patient.queue_number}</Text>
                        <View style={styles.statusBadge}>
                          <Text style={styles.statusText}>✅ ARRIVED</Text>
                        </View>
                      </View>
                      <View style={styles.patientInfo}>
                        <Text style={styles.patientName}>
                          {patient.patient?.firstName && patient.patient?.lastName 
                            ? `${patient.patient.firstName} ${patient.patient.lastName}`
                            : patient.patient_name || 'Unknown Patient'
                          }
                        </Text>
                        <Text style={styles.patientType}>
                          {patient.type === QueueType.WALK_IN || patient.queue_type === 'walk-in' ? 'Walk-in' : 'Scheduled'}
                        </Text>
                      </View>
                      {(patient.reasonForVisit || patient.reason_for_visit) && (
                        <Text style={styles.reasonText}>
                          Reason: {patient.reasonForVisit || patient.reason_for_visit}
                        </Text>
                      )}
                      <Text style={styles.arrivedTime}>
                        Arrived: {new Date(patient.checkInTime || patient.check_in_time).toLocaleTimeString()}
                      </Text>
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateIcon}>👥</Text>
                    <Text style={styles.emptyStateText}>No patients arrived yet</Text>
                    <Text style={styles.emptyStateSubtext}>Patients marked as arrived by staff will appear here</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    marginTop: 40,
    alignItems: 'center',
  },
  error: {
    color: '#ef4444',
    marginTop: 8,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  arrivedSection: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  arrivedPatientCard: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  queueNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#059669',
  },
  statusBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
  },
  patientInfo: {
    marginBottom: 8,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  patientType: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  reasonText: {
    fontSize: 14,
    color: '#64748b',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  arrivedTime: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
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
    color: '#64748b',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
});

