import React from 'react';
import { View, Text, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { AppointmentStats as AppointmentStatsType, UserRole } from '../../types/appointment.types';
import { appointmentTheme, getRoleTheme } from '../../theme';

interface AppointmentStatsProps {
  stats: AppointmentStatsType;
  loading?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
  userRole?: UserRole;
}

const AppointmentStats: React.FC<AppointmentStatsProps> = ({
  stats,
  loading = false,
  variant = 'default',
  userRole = UserRole.PATIENT,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const isLargeScreen = screenWidth >= 1024;
  const isWeb = Platform.OS === 'web';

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
      // For doctors: show all stats
      return [
        {
          label: 'Total',
          value: stats.total,
          color: '#6B7280',
          bgColor: '#F9FAFB',
        },
        {
          label: 'Scheduled',
          value: stats.scheduled,
          color: '#3B82F6',
          bgColor: '#EFF6FF',
        },
        {
          label: 'In Progress',
          value: stats.inProgress,
          color: '#F59E0B',
          bgColor: '#FFFBEB',
        },
        {
          label: 'Completed',
          value: stats.completed,
          color: '#10B981',
          bgColor: '#ECFDF5',
        },
        {
          label: 'Cancelled',
          value: stats.cancelled,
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
    }
  };

  const statItems = getStatItems();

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
        // Slightly reduce margins on small screens to widen container
        marginHorizontal: isLargeScreen ? 0 : 8,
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
        marginHorizontal: isLargeScreen ? 0 : 8,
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
        marginHorizontal: isLargeScreen ? 0 : 8,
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
      {/* Header with loading indicator */}
      <View style={styles.header}>
        <Text style={styles.title}>Appointment Overview</Text>
        <Text style={styles.subtitle}>
          Today's appointment statistics
          {loading && <Text style={styles.loadingIndicator}> • Updating...</Text>}
        </Text>
      </View>

      {/* Responsive Stats Grid (6 items) */}
      <View style={[
        styles.statsGrid,
        loading && styles.loadingStats,
        { 
          flexDirection: 'row' as const,
          flexWrap: 'wrap' as const,
          justifyContent: 'flex-start' as const,
          alignContent: 'flex-start' as const
        }
      ]}>
        {statItems.map((item, index) => (
          <View
            key={index}
            style={[
              styles.statItem,
              { 
                // Adjust width based on number of stats
                width: statItems.length === 3 
                  ? (isLargeScreen ? '33.3333%' : '33.3333%')  // 3 stats: 3 columns
                  : (isLargeScreen ? '16.6667%' : '33.3333%'), // 6 stats: 6 columns on large, 3 on small
                marginBottom: 6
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
                  fontSize: variant === 'compact' ? 14 : variant === 'detailed' ? 18 : 16
                }
              ]}>
                {item.value}
              </Text>
              <Text style={[
                styles.statLabel,
                { 
                  color: item.color,
                  fontSize: variant === 'compact' ? 9 : 10,
                  textAlign: 'center' as const
                }
              ]}>
                {item.label}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Summary removed as requested */}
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
    padding: 16,
  },
  compactContainer: {
    padding: 12,
    borderRadius: 8,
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
  loadingIndicator: {
    color: '#3B82F6',
    fontWeight: '500',
  },
  loadingStats: {
    opacity: 0.7,
  },
  statsGrid: {
    paddingHorizontal: 4
  },
  statItem: {
    paddingHorizontal: 3
  },
  statCard: {
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
    minHeight: 50
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
});

export default AppointmentStats;
