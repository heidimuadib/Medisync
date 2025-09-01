import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Alert, useWindowDimensions } from 'react-native';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { advanceDoctorQueue, fetchDoctorQueue } from '../../../../services/doctorService';
import NowServingCard from './NowServingCard';
import UpcomingList from './UpcomingList';
import QueueStats from './QueueStats';
import ActionBar from './ActionBar';

export type QueueEntry = {
  id: string;
  queue_type: 'scheduled' | 'walk_in';
  appointment_id?: string;
  patient_id?: string;
  patient_name: string;
  doctor_id: string;
  queue_number: number;
  status: 'WAITING' | 'IN_CONSULTATION' | 'FINISHED' | string;
  reason_for_visit?: string;
  check_in_time: Date;
  consultation_start_time?: Date;
  consultation_end_time?: Date;
};

export default function Container() {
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

  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);

  const load = useCallback(async () => {
    if (!doctorId) return;
    try {
      setError(null);
      const data = await fetchDoctorQueue(doctorId);
      setQueue(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load queue');
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket || !doctorId) return;
    socket.emit('queue:join', { doctorId });
    const handleUpdated = (updatedQueue: QueueEntry[]) => {
      setQueue(Array.isArray(updatedQueue) ? updatedQueue : []);
    };
    socket.on('queue:updated', handleUpdated);
    return () => {
      socket.emit('queue:leave', { doctorId });
      socket.off('queue:updated', handleUpdated);
    };
  }, [socket, doctorId]);

  const nowServing = useMemo(() => queue.find(q => q.status === 'IN_CONSULTATION'), [queue]);
  const waiting = useMemo(() => queue.filter(q => q.status === 'WAITING'), [queue]);
  const finished = useMemo(() => queue.filter(q => q.status === 'FINISHED'), [queue]);

  // Debug logging
  console.log('Container - Queue data:', { 
    total: queue.length, 
    waiting: waiting.length, 
    nowServing: nowServing?.patient_name, 
    finished: finished.length 
  });

  const queueStats = useMemo(() => ({
    total: queue.length,
    waiting: waiting.length,
    inConsultation: nowServing ? 1 : 0,
    finished: finished.length,
    walkInCount: queue.filter(q => q.queue_type === 'walk_in').length,
    scheduledCount: queue.filter(q => q.queue_type === 'scheduled').length
  }), [queue, waiting, nowServing, finished]);

  const handleNext = useCallback(async () => {
    if (!doctorId) return;
    if (!waiting.length) {
      Alert.alert('No Patients Waiting', 'There are no patients waiting in the queue.');
      return;
    }
    Alert.alert(
      'Call Next Patient',
      `Call patient #${waiting[0].queue_number} - ${waiting[0].patient_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call Next',
          onPress: async () => {
            setAdvancing(true);
            try {
              await advanceDoctorQueue(doctorId);
              await load();
            } catch (e) {} finally {
              setAdvancing(false);
            }
          },
        },
      ]
    );
  }, [doctorId, load, waiting]);

  const handleMarkAsFinished = useCallback(async () => {
    if (!nowServing) {
      Alert.alert('No Patient in Consultation', 'There is no patient currently in consultation.');
      return;
    }
    Alert.alert(
      'Mark as Finished',
      `Mark consultation with ${nowServing.patient_name} as finished?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Finished',
          onPress: async () => {
            setAdvancing(true);
            try {
              await advanceDoctorQueue(doctorId);
              await load();
            } catch (e) {} finally {
              setAdvancing(false);
            }
          },
        },
      ]
    );
  }, [nowServing, doctorId, load]);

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
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size={Platform.OS === 'web' ? 'large' : 'small'} />
          </View>
        ) : (
          <View style={dynamicStyles.layout}>
            <View style={dynamicStyles.leftColumn}>
              <QueueStats 
                {...queueStats} 
                isMobile={isMobile} 
                isTablet={isTablet} 
                isDesktop={isDesktop} 
              />
              <NowServingCard 
                entry={nowServing} 
                isMobile={isMobile} 
                isTablet={isTablet} 
                isDesktop={isDesktop} 
              />
            </View>
            <View style={dynamicStyles.rightColumn}>
              <UpcomingList 
                items={waiting} 
                allQueueData={{
                  waiting,
                  inConsultation: nowServing ? [nowServing] : [],
                  finished
                }}
                isMobile={isMobile} 
                isTablet={isTablet} 
                isDesktop={isDesktop} 
              />
            </View>
          </View>
        )}
        <ActionBar 
          onNext={handleNext} 
          onMarkFinished={handleMarkAsFinished}
          loading={advancing} 
          hasWaitingPatients={waiting.length > 0}
          hasPatientInConsultation={!!nowServing}
          hasFinishedPatients={finished.length > 0}
          isMobile={isMobile}
          isTablet={isTablet}
          isDesktop={isDesktop}
        />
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
});
