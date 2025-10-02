import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useStaffAppointments, StaffAppointment } from '../sharedLogic/useStaffAppointments';
import { 
  StaffTheme, 
  StaffCard, 
  StatsCard, 
  StatusBadge, 
  SectionHeader, 
  EmptyState, 
  LoadingState 
} from '../shared';

export default function StaffAppointmentScreen() {
  const [refreshing, setRefreshing] = useState(false);

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments,
    updateAppointmentStatus
  } = useStaffAppointments();

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAppointments();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAppointments]);

  const handleAppointmentPress = useCallback((appointment: StaffAppointment) => {
    // TODO: Replace with modern modal instead of Alert
    console.log('Appointment pressed:', appointment);
  }, []);

  const getStatusVariant = (status: string): 'success' | 'warning' | 'error' | 'info' => {
    switch (status.toUpperCase()) {
      case 'APPROVED': return 'success';
      case 'PENDING': return 'warning';
      case 'CANCELLED': return 'error';
      case 'COMPLETED': return 'info';
      default: return 'warning';
    }
  };

  const formatDateTime = (date: string, time: string) => {
    const appointmentDate = new Date(date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    let dateStr = '';
    if (appointmentDate.toDateString() === today.toDateString()) {
      dateStr = 'Today';
    } else if (appointmentDate.toDateString() === tomorrow.toDateString()) {
      dateStr = 'Tomorrow';
    } else {
      dateStr = appointmentDate.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
    
    return `${dateStr} at ${time}`;
  };

  return (
    <View style={styles.container}>
      {/* Stats Overview */}
      <View style={styles.statsContainer}>
        <SectionHeader 
          title="Appointment Overview" 
          subtitle="Today's appointment statistics"
        />
        <View style={styles.statsGrid}>
          <StatsCard
            icon="📅"
            title="Total"
            value={stats.total}
            subtitle="All appointments"
            color={StaffTheme.colors.primary}
          />
          <StatsCard
            icon="⏳"
            title="Pending"
            value={stats.pending}
            subtitle="Awaiting approval"
            color={StaffTheme.colors.warning}
          />
          <StatsCard
            icon="✅"
            title="Approved"
            value={stats.approved}
            subtitle="Ready to go"
            color={StaffTheme.colors.success}
          />
          <StatsCard
            icon="🏁"
            title="Completed"
            value={stats.completed}
            subtitle="Finished today"
            color={StaffTheme.colors.info}
          />
        </View>
      </View>

      {/* Appointments List */}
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
          title="Recent Appointments" 
          subtitle={`${appointments.length} appointments found`}
          action={{
            label: 'Filter',
            onPress: () => console.log('Filter pressed')
          }}
        />

        {loading ? (
          <LoadingState message="Loading appointments..." />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon="📅"
            title="No Appointments"
            subtitle="There are no appointments scheduled for today"
            action={{
              label: 'Refresh',
              onPress: handleRefresh
            }}
          />
        ) : (
          appointments.map((appointment) => (
            <StaffCard
              key={appointment.id}
              onPress={() => handleAppointmentPress(appointment)}
              style={styles.appointmentCard}
            >
              <View style={styles.appointmentHeader}>
                <View style={styles.patientInfo}>
                  <View style={styles.patientAvatar}>
                    <Text style={styles.patientAvatarText}>
                      {appointment.patient.firstName[0]}{appointment.patient.lastName[0]}
                    </Text>
                  </View>
                  <View style={styles.patientDetails}>
                    <Text style={styles.patientName}>
                      {appointment.patient.firstName} {appointment.patient.lastName}
                    </Text>
                    <Text style={styles.doctorName}>
                      Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
                    </Text>
                  </View>
                </View>
                <StatusBadge 
                  status={appointment.status} 
                  variant={getStatusVariant(appointment.status)}
                />
              </View>

              <View style={styles.appointmentDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailIcon}>🕐</Text>
                  <Text style={styles.detailText}>
                    {formatDateTime(appointment.appointmentDate, appointment.appointmentTime)}
                  </Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={styles.detailIcon}>🏥</Text>
                  <Text style={styles.detailText}>
                    {appointment.doctor.specialization}
                  </Text>
                </View>

                {appointment.reasonForVisit && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailIcon}>📝</Text>
                    <Text style={styles.detailText} numberOfLines={2}>
                      {appointment.reasonForVisit}
                    </Text>
                  </View>
                )}
              </View>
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
  
  appointmentCard: {
    marginHorizontal: StaffTheme.spacing.lg,
  },
  
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: StaffTheme.spacing.md,
  },
  
  patientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  
  patientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: StaffTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: StaffTheme.spacing.md,
  },
  
  patientAvatarText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  
  patientDetails: {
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
  
  appointmentDetails: {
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
});