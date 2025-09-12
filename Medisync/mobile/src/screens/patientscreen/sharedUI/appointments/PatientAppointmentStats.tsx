import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { PatientAppointmentStatsProps, PatientAppointmentStats as StatsType, isWeb, isMobile } from '../../sharedlogic/appointments';

const PatientAppointmentStats: React.FC<PatientAppointmentStatsProps> = ({
  stats,
  loading = false,
  variant = 'default'
}) => {
  // Show loading state even when stats is not yet available
  if (loading) {
    return (
      <View style={[variant === 'compact' ? styles.loadingCompactContainer : styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Loading statistics...</Text>
      </View>
    );
  }
  if (!stats) return null;
  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginHorizontal: isWeb ? 0 : 16,
        marginVertical: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      },
      compactContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 12,
        marginHorizontal: isWeb ? 0 : 8,
        marginVertical: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      },
      detailedContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        marginHorizontal: isWeb ? 0 : 20,
        marginVertical: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 5,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      }
    };

    return baseStyles;
  };

  const platformStyles = getPlatformStyles();
  const containerStyle = variant === 'compact' ? platformStyles.compactContainer : 
                        variant === 'detailed' ? platformStyles.detailedContainer : 
                        platformStyles.container;

  // Get stat item styles based on variant
  const getStatItemStyles = () => {
    const baseStyles = {
      item: {
        flex: 1,
        alignItems: 'center' as const,
        paddingVertical: variant === 'compact' ? 6 : 10,
        paddingHorizontal: variant === 'compact' ? 6 : 10,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 8,
        marginHorizontal: 4,
      },
      value: {
        fontSize: variant === 'compact' ? 16 : 20,
        fontWeight: '700' as const,
        color: '#1F2937',
        marginBottom: 2,
      },
      label: {
        fontSize: variant === 'compact' ? 10 : 12,
        color: '#6B7280',
        textAlign: 'center' as const,
        fontWeight: '500' as const,
      },
      compactValue: {
        fontSize: 14,
        fontWeight: '600' as const,
        color: '#1F2937',
        marginBottom: 1,
      },
      compactLabel: {
        fontSize: 9,
        color: '#6B7280',
        textAlign: 'center' as const,
        fontWeight: '500' as const,
      }
    };

    return baseStyles;
  };

  const statItemStyles = getStatItemStyles();

  // Render stat item
  const renderStatItem = (value: number, label: string, color: string = '#3B82F6') => {
    const valueStyle = variant === 'compact' ? statItemStyles.compactValue : statItemStyles.value;
    const labelStyle = variant === 'compact' ? statItemStyles.compactLabel : statItemStyles.label;

    return (
      <View style={statItemStyles.item}>
        <Text style={[valueStyle, { color }]}>{value}</Text>
        <Text style={labelStyle}>{label}</Text>
      </View>
    );
  };

  // Render next appointment section
  const renderNextAppointment = () => {
    if (!stats.nextAppointment || variant === 'compact') return null;

    const { nextAppointment } = stats;
    const appointmentDate = new Date(`${nextAppointment.appointmentDate}T${nextAppointment.appointmentTime}`);
    const dateStr = appointmentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    });
    const timeStr = appointmentDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    return (
      <View style={styles.nextAppointmentContainer}>
        <Text style={styles.nextAppointmentTitle}>Next Appointment</Text>
        <View style={styles.nextAppointmentContent}>
          <View style={styles.nextAppointmentInfo}>
            <Text style={styles.nextAppointmentDoctor}>
              Dr. {nextAppointment.doctor.firstName} {nextAppointment.doctor.lastName}
            </Text>
            <Text style={styles.nextAppointmentDate}>{dateStr}</Text>
            <Text style={styles.nextAppointmentTime}>{timeStr}</Text>
            {nextAppointment.reasonForVisit && (
              <Text style={styles.nextAppointmentReason}>{nextAppointment.reasonForVisit}</Text>
            )}
          </View>
          <View style={styles.nextAppointmentStatus}>
            <View style={[styles.statusBadge, { backgroundColor: '#EFF6FF' }]}>
              <Text style={[styles.statusText, { color: '#3B82F6' }]}>Scheduled</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  // Render loading state (kept for completeness but handled earlier)

  return (
    <View style={containerStyle}>
      {/* Main stats grid */}
      <View style={styles.statsGrid}>
        {renderStatItem(stats.total, 'Total', '#1F2937')}
        {renderStatItem(stats.upcoming, 'Upcoming', '#3B82F6')}
        {renderStatItem(stats.completed, 'Completed', '#10B981')}
        {renderStatItem(stats.inProgress, 'Pending', '#F59E0B')}
        {renderStatItem(stats.cancelled, 'Cancelled', '#EF4444')}
      </View>

      {/* Today and this week stats */}
      {variant !== 'compact' && (
        <View style={styles.additionalStats}>
          <View style={styles.additionalStatItem}>
            <Text style={styles.additionalStatValue}>{stats.todayCount}</Text>
            <Text style={styles.additionalStatLabel}>Today</Text>
          </View>
          <View style={styles.additionalStatItem}>
            <Text style={styles.additionalStatValue}>{stats.thisWeekCount}</Text>
            <Text style={styles.additionalStatLabel}>This Week</Text>
          </View>
        </View>
      )}

      {/* Next appointment section */}
      {renderNextAppointment()}
    </View>
  );
};

const styles = StyleSheet.create({
  loadingCompactContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  additionalStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  additionalStatItem: {
    alignItems: 'center',
  },
  additionalStatValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  additionalStatLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  nextAppointmentContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  nextAppointmentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  nextAppointmentContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  nextAppointmentInfo: {
    flex: 1,
  },
  nextAppointmentDoctor: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  nextAppointmentDate: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  nextAppointmentTime: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  nextAppointmentReason: {
    fontSize: 14,
    color: '#374151',
    fontStyle: 'italic',
  },
  nextAppointmentStatus: {
    marginLeft: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
  },
});

export default PatientAppointmentStats;

