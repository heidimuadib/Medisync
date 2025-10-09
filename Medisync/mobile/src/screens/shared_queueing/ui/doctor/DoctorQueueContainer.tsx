import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Alert, useWindowDimensions, TouchableOpacity } from 'react-native';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { useDoctorQueue, useQueueActions } from '../../hooks/useQueue';
import { UserRole } from '../../permissions';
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

  const {
    callNextPatient,
    markAsFinished,
    loading: actionLoading,
  } = useQueueActions(UserRole.DOCTOR);

  const nowServing = useMemo(() => queue.find(q => q.status === 'IN_CONSULTATION'), [queue]);
  const waiting = useMemo(() => queue.filter(q => q.status === 'WAITING'), [queue]);
  const finished = useMemo(() => queue.filter(q => q.status === 'FINISHED'), [queue]);

  // Debug logging
  console.log('DoctorQueueContainer - Queue data:', { 
    total: queue.length, 
    waiting: waiting.length, 
    nowServing: nowServing?.patient?.firstName, 
    finished: finished.length 
  });

  const handleNext = useCallback(async () => {
    console.log('handleNext called - doctorId:', doctorId, 'waiting.length:', waiting.length);
    if (!doctorId) {
      console.log('No doctorId available');
      return;
    }
    if (!waiting.length) {
      console.log('No patients waiting in queue');
      if (Platform.OS === 'web') {
        alert('No Patients Waiting: There are no patients waiting in the queue.');
      } else {
        Alert.alert('No Patients Waiting', 'There are no patients waiting in the queue.');
      }
      return;
    }
    
    const nextPatient = waiting[0];
    const queueTypeText = nextPatient.type === 'WALK_IN' ? 'Walk-in Patient' : 'Scheduled Patient';
    const reasonText = nextPatient.reasonForVisit ? `\nReason: ${nextPatient.reasonForVisit}` : '';
    const message = `Call ${queueTypeText} #MS-${nextPatient.queueNumber} - ${nextPatient.patient.firstName} ${nextPatient.patient.lastName}?${reasonText}`;
    
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(message);
      if (confirmed) {
        await callNextPatient();
      }
    } else {
      Alert.alert(
        'Call Next Patient',
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Call Patient',
            onPress: async () => {
              await callNextPatient();
            },
          },
        ]
      );
    }
  }, [doctorId, waiting, callNextPatient]);

  const handleMarkAsFinished = useCallback(async () => {
    if (!nowServing) {
      if (Platform.OS === 'web') {
        alert('No Patient in Consultation: There is no patient currently in consultation.');
      } else {
        Alert.alert('No Patient in Consultation', 'There is no patient currently in consultation.');
      }
      return;
    }
    
    const queueTypeText = nowServing.type === 'WALK_IN' ? 'Walk-in Patient' : 'Scheduled Patient';
    const reasonText = nowServing.reasonForVisit ? `\nReason: ${nowServing.reasonForVisit}` : '';
    const message = `Mark consultation with ${queueTypeText} #MS-${nowServing.queueNumber} - ${nowServing.patient.firstName} ${nowServing.patient.lastName} as finished?${reasonText}`;
    
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(message);
      if (confirmed) {
        await markAsFinished(nowServing.id);
      }
    } else {
      Alert.alert(
        'Mark as Finished',
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Mark Finished',
            onPress: async () => {
              await markAsFinished(nowServing.id);
            },
          },
        ]
      );
    }
  }, [nowServing, markAsFinished]);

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
              {/* Waiting patients list */}
              <View style={styles.waitingSection}>
                <Text style={styles.sectionTitle}>Waiting Patients ({waiting.length})</Text>
                {waiting.length > 0 ? (
                  waiting.map((patient, index) => (
                    <View key={patient.id} style={styles.patientItem}>
                      <Text style={styles.queueNumber}>#{patient.queueNumber}</Text>
                      <Text style={styles.patientName}>
                        {patient.patient.firstName} {patient.patient.lastName}
                      </Text>
                      <Text style={styles.patientType}>
                        {patient.type === 'WALK_IN' ? 'Walk-in' : 'Scheduled'}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.noPatients}>No patients waiting</Text>
                )}
              </View>
            </View>
          </View>
        )}
        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.nextButton,
              (!waiting.length || actionLoading) && styles.buttonDisabled
            ]}
            onPress={handleNext}
            disabled={!waiting.length || actionLoading}
          >
            <Text style={[
              styles.actionButtonText,
              (!waiting.length || actionLoading) && styles.buttonTextDisabled
            ]}>
              {actionLoading ? 'Calling...' : 'Call Next Patient'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.finishButton,
              (!nowServing || actionLoading) && styles.buttonDisabled
            ]}
            onPress={handleMarkAsFinished}
            disabled={!nowServing || actionLoading}
          >
            <Text style={[
              styles.actionButtonText,
              (!nowServing || actionLoading) && styles.buttonTextDisabled
            ]}>
              {actionLoading ? 'Processing...' : 'Mark as Finished'}
            </Text>
          </TouchableOpacity>
        </View>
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
  waitingSection: {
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  patientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  queueNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3b82f6',
    marginRight: 12,
    minWidth: 40,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
  },
  patientType: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  noPatients: {
    fontSize: 16,
    color: '#94a3b8',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  nextButton: {
    backgroundColor: '#10b981',
  },
  finishButton: {
    backgroundColor: '#3b82f6',
  },
  buttonDisabled: {
    backgroundColor: '#e5e7eb',
  },
  buttonTextDisabled: {
    color: '#9ca3af',
  },
});

