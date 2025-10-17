import React from 'react';
import { View, Text, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { AppointmentStats as AppointmentStatsType, UserRole } from '../../types/appointment.types';
import { appointmentTheme, getRoleTheme } from '../../theme';

interface AppointmentStatsProps {
  stats: AppointmentStatsType;
  loading?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
  userRole?: UserRole;
  doctorName?: string;
}

const AppointmentStats: React.FC<AppointmentStatsProps> = ({
  stats,
  loading = false,
  variant = 'default',
  userRole = UserRole.PATIENT,
  doctorName = 'Dr. Smith',
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const isLargeScreen = screenWidth >= 1024;
  const isWeb = Platform.OS === 'web';

  // Get motivational greeting based on time and appointments
  const getMotivationalGreeting = () => {
    const now = new Date();
    const hour = now.getHours();
    
    // Determine time of day
    let timeGreeting = '';
    if (hour < 12) {
      timeGreeting = 'Good morning';
    } else if (hour < 17) {
      timeGreeting = 'Good afternoon';
    } else {
      timeGreeting = 'Good evening';
    }
    
    // Determine appointment message
    let appointmentMessage = '';
    if (stats.todayCount > 0) {
      appointmentMessage = `Ready for today's appointments?`;
    } else {
      appointmentMessage = 'You have no appointments today.';
    }
    
    return {
      greeting: `${timeGreeting}, ${doctorName}`,
      message: appointmentMessage
    };
  };

  // Get current date and time for display
  const getCurrentDateTime = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return { date: dateStr, time: timeStr };
  };

  // Show different stats based on user role
  const getStatItems = () => {
    if (userRole === UserRole.PATIENT) {
      // For patients: show only essential stats
      return [
        {
          label: 'Upcoming',
          value: stats.scheduled,
          color: '#3B82F6',
          bgColor: '#EFF6FF',
        },
        {
          label: 'Today',
          value: stats.todayCount,
          color: '#1D4ED8',
          bgColor: '#DBEAFE',
        },
        {
          label: 'Completed',
          value: stats.completed,
          color: '#10B981',
          bgColor: '#ECFDF5',
        },
      ];
    } else if (userRole === UserRole.STAFF) {
      // For staff: show staff-specific stats with modern design
      return [
        {
          label: 'Total',
          value: stats.total,
          color: '#6B7280',
          bgColor: '#F8FAFC',
        },
        {
          label: 'Pending',
          value: stats.pending,
          color: '#F59E0B',
          bgColor: '#FFFBEB',
        },
        {
          label: 'Approved',
          value: stats.approved,
          color: '#10B981',
          bgColor: '#ECFDF5',
        },
        {
          label: 'Completed',
          value: stats.completed,
          color: '#3B82F6',
          bgColor: '#EFF6FF',
        },
        {
          label: 'Rejected',
          value: stats.rejected,
          color: '#EF4444',
          bgColor: '#FEF2F2',
        },
        {
          label: 'Today',
          value: stats.todayCount,
          color: '#1D4ED8',
          bgColor: '#DBEAFE',
        },
      ];
    } else {
      // For doctors: show only 3 essential stats
      return [
        {
          label: 'Total',
          value: stats.total,
          color: '#6B7280',
          bgColor: '#F8FAFC',
        },
        {
          label: 'Today',
          value: stats.todayCount,
          color: '#3B82F6',
          bgColor: '#EFF6FF',
        },
        {
          label: 'Upcoming',
          value: stats.scheduled,
          color: '#F59E0B',
          bgColor: '#FFFBEB',
        },
      ];
    }
  };

  const statItems = getStatItems();
  const greeting = getMotivationalGreeting();
  const currentDateTime = getCurrentDateTime();

  // Always render the UI, but show loading indicator when refreshing
  const containerStyle = variant === 'compact' ? styles.compactContainer : 
                        variant === 'detailed' ? styles.detailedContainer : 
                        styles.defaultContainer;

  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: isWeb ? 20 : 16,
        // Small margins for better appearance
        marginHorizontal: isLargeScreen ? 0 : 6,
        marginVertical: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        width: '100%'
      },
      compactContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: isWeb ? 16 : 12,
        // Small margins for better appearance
        marginHorizontal: isLargeScreen ? 0 : 6,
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
        padding: isWeb ? 24 : 20,
        // Small margins for better appearance
        marginHorizontal: isLargeScreen ? 0 : 6,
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
  const finalContainerStyle = variant === 'compact' ? platformStyles.compactContainer : 
                             variant === 'detailed' ? platformStyles.detailedContainer : 
                             platformStyles.container;

  return (
    <View style={[styles.container, finalContainerStyle]}>
      {/* Motivational Greeting for Doctors */}
      {userRole === UserRole.DOCTOR && (
        <View style={styles.greetingSection}>
          {/* First Row: Greeting + Date/Time */}
          <View style={styles.greetingRow}>
            <Text style={styles.greetingText}>{greeting.greeting}</Text>
            <View style={styles.greetingRight}>
              <Text style={styles.dateText}>{currentDateTime.date}</Text>
              <Text style={styles.timeText}>{currentDateTime.time}</Text>
            </View>
          </View>
          {/* Second Row: Message */}
          <Text style={styles.motivationalText}>{greeting.message}</Text>
        </View>
      )}

      {/* Header with loading indicator - only for non-doctors */}
      {userRole !== UserRole.DOCTOR && (
        <View style={styles.header}>
          <Text style={styles.subtitle}>
            Today's appointment statistics
          </Text>
        </View>
      )}

      {/* Modern Stats Grid */}
      <View style={[
        styles.statsGrid,
        loading && styles.loadingStats
      ]}>
        {statItems.map((item, index) => (
          <View
            key={index}
            style={[
              styles.statItem,
              { 
                // Denser layout for compact; keep balance for default
                width: variant === 'compact' ? (statItems.length === 3 ? '31%' : '31%') : (statItems.length === 3 ? '32%' : '48%'),
                marginBottom: variant === 'compact' ? 6 : 8
              }
            ]}
          >
            <View style={[
              styles.statCard,
              { backgroundColor: item.bgColor }
            ]}>
              <Text style={[
                styles.statValue,
                { 
                  color: item.color,
                fontSize: variant === 'compact' ? 18 : variant === 'detailed' ? 28 : 24,
                lineHeight: variant === 'compact' ? 22 : 28,
                }
              ]}>
                {item.value}
              </Text>
              <Text style={[
                styles.statLabel,
                { 
                  color: item.color,
                fontSize: variant === 'compact' ? 10 : 12,
                textAlign: 'center' as const,
                }
              ]}>
                {item.label}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  defaultContainer: {
    padding: 12,
  },
  compactContainer: {
    padding: 8,
    borderRadius: 10,
  },
  detailedContainer: {
    padding: 20,
    borderRadius: 16,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  greetingSection: {
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  greetingRight: {
    alignItems: 'flex-end',
  },
  greetingText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  motivationalText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    lineHeight: 18,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 1,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B82F6',
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  loadingStats: {
    opacity: 0.7,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
  },
  statItem: {
    paddingHorizontal: 0,
  },
  statCard: {
    padding: 8,
    borderRadius: 10,
    alignItems: 'center',
    minHeight: 42,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 3,
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});

export default AppointmentStats;
