import React, { memo } from 'react';
import { View, Text, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { AppointmentStats as AppointmentStatsType, UserRole } from '../../types/appointment.types';
import { appointmentTheme, getRoleTheme } from '../../theme';

interface StaffAppointmentStatsProps {
  stats: AppointmentStatsType;
  loading?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
}

const StaffAppointmentStats: React.FC<StaffAppointmentStatsProps> = memo(({
  stats,
  loading = false,
  variant = 'default',
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const isLargeScreen = screenWidth >= 1024;
  const isWeb = Platform.OS === 'web';

  // Staff-specific stats configuration
  const getStatItems = () => {
    return [
      {
        label: 'Total',
        value: stats.total,
        color: '#3b82f6', // Soft blue
        bgColor: '#eff6ff',
        icon: '📅',
      },
      {
        label: 'Pending',
        value: stats.pending,
        color: '#f59e0b', // Amber for pending
        bgColor: '#fffbeb',
        icon: '⏳',
      },
      {
        label: 'Approved',
        value: stats.approved,
        color: '#10b981', // Green for approved
        bgColor: '#ecfdf5',
        icon: '✅',
      },
      {
        label: 'Completed',
        value: stats.completed,
        color: '#06b6d4', // Cyan for completed
        bgColor: '#ecfeff',
        icon: '🏁',
      },
    ];
  };

  const statItems = getStatItems();

  // Don't show loading state - keep UI stable with skeleton
  // if (loading) {
  //   return (
  //     <View style={[styles.container, variant === 'compact' ? styles.compactContainer : styles.defaultContainer]}>
  //       <View style={styles.loadingContainer}>
  //         <Text style={styles.loadingText}>Loading statistics...</Text>
  //       </View>
  //     </View>
  //   );
  // }

  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: isWeb ? 20 : 16,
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
  const containerStyle = variant === 'compact' ? platformStyles.compactContainer : 
                        variant === 'detailed' ? platformStyles.detailedContainer : 
                        platformStyles.container;

  return (
    <View style={[styles.container, containerStyle]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Appointment Overview</Text>
        <Text style={styles.subtitle}>
          Today's appointment statistics
          {loading && <Text style={styles.loadingIndicator}> • Updating...</Text>}
        </Text>
      </View>

      {/* Stats Grid */}
      <View style={[styles.statsGrid, loading && styles.loadingStats]}>
        {statItems.map((item, index) => (
          <View
            key={index}
            style={[
              styles.statItem,
              { 
                width: '25%', // 4 stats in a row
                marginBottom: 8
              }
            ]}
          >
            <View style={[
              styles.statCard,
              { backgroundColor: item.bgColor }
            ]}>
              <Text style={styles.statIcon}>{item.icon}</Text>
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
    </View>
  );
});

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
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  statItem: {
    paddingHorizontal: 3,
  },
  statCard: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    minHeight: 70,
    justifyContent: 'center',
  },
  statIcon: {
    fontSize: 16,
    marginBottom: 4,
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

export default StaffAppointmentStats;
