import React, { useMemo, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, useWindowDimensions } from 'react-native';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { useDoctorQueue } from '../../hooks/useQueue';
import { UserRole } from '../../permissions';
import { QueueType } from '../../types/queue.types';
import NowServingCard from '../shared/NowServingCard';
import PatientQueueCard from './PatientQueueCard';
import PatientDetailsModal from './PatientDetailsModal';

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

  // Socket connection for real-time updates
  useEffect(() => {
    console.log('🔍 Doctor Queue Container - useEffect triggered');
    console.log('🔍 Socket available:', !!socket);
    console.log('🔍 DoctorId available:', !!doctorId, doctorId);
    console.log('🔍 Socket connected:', socket?.connected);
    
    if (!socket || !doctorId) {
      console.log('❌ Socket or doctorId not available - socket:', !!socket, 'doctorId:', doctorId);
      return;
    }
    
    console.log('✅ Joining queue room for doctorId:', doctorId);
    socket.emit('queue:join', { doctorId });
    
    const handleUpdated = (updatedQueue: any[]) => {
      console.log('🔔 Doctor Queue Socket Update Received:', {
        isArray: Array.isArray(updatedQueue),
        length: updatedQueue?.length,
        data: updatedQueue?.map(q => ({ id: q.id, name: q.patient_name, status: q.status, queueNumber: q.queue_number }))
      });
      setSocketQueue(Array.isArray(updatedQueue) ? updatedQueue : []);
    };
    
    socket.on('queue:updated', handleUpdated);
    
    return () => {
      console.log('Leaving queue room for doctorId:', doctorId);
      socket.emit('queue:leave', { doctorId });
      socket.off('queue:updated', handleUpdated);
    };
  }, [socket, doctorId]);

  // Handler functions for patient actions
  const handlePatientPress = (patient: any) => {
    setSelectedPatient(patient);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedPatient(null);
  };

  const handleStartConsultation = (patient: any) => {
    console.log('Starting consultation for patient:', patient);
    // TODO: Implement start consultation API call
    // This should update patient status to SERVING
  };

  const handleMarkCompleted = (patient: any) => {
    console.log('Marking patient as completed:', patient);
    // TODO: Implement mark completed API call
    // This should update patient status to DONE
  };

  const handleMarkArrived = (patient: any) => {
    console.log('Marking patient as arrived:', patient);
    // TODO: Implement mark arrived API call
    // This should update patient status to ARRIVED
  };

  const {
    queue,
    stats,
    loading,
    error,
    refreshQueue,
  } = useDoctorQueue({}, { autoRefresh: true, refreshInterval: 10000 });

  // Use socket queue if available, otherwise fall back to HTTP queue
  const currentQueue = socketQueue.length > 0 ? socketQueue : queue;
  // Only arrived or calling, sorted by queue number
  const displayPatients = useMemo(() =>
    currentQueue
      .filter((q: any) => q.status === 'ARRIVED' || q.status === 'CALLING')
      .sort((a: any, b: any) => (a.queueNumber || a.queue_number) - (b.queueNumber || b.queue_number)),
    [currentQueue]);
  
  const nowServing = useMemo(() => currentQueue.find((q: any) => q.status === 'SERVING'), [currentQueue]);
  const arrivedPatients = useMemo(() => currentQueue.filter((q: any) => q.status === 'ARRIVED'), [currentQueue]);
  const calledPatients = useMemo(() => currentQueue.filter((q: any) => q.status === 'CALLING'), [currentQueue]);
  const finished = useMemo(() => currentQueue.filter((q: any) => q.status === 'DONE'), [currentQueue]);

  // Debug logging
  console.log('DoctorQueueContainer - Queue data:', { 
    total: currentQueue.length, 
    arrivedPatients: arrivedPatients.length,
    calledPatients: calledPatients.length,
    nowServing: nowServing?.patient?.firstName || nowServing?.patient_name, 
    finished: finished.length,
    loading,
    error: error?.message,
    usingSocketQueue: socketQueue.length > 0,
    queueEntries: currentQueue.map((q: any) => ({ 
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
                nowServing={nowServing?.queueNumber || nowServing?.queue_number}
                showMockup={false}
              />
            </View>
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
          </View>
        )}
      </ScrollView>
      
      {/* Patient Details Modal */}
      <PatientDetailsModal
        visible={modalVisible}
        patient={selectedPatient}
        onClose={handleCloseModal}
        onStartConsultation={handleStartConsultation}
        onMarkCompleted={handleMarkCompleted}
        onMarkArrived={handleMarkArrived}
      />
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
  calledSection: {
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
    color: '#64748b',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
  patientCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  patientsMainContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
});

