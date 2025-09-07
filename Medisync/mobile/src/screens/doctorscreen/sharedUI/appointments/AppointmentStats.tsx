import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { AppointmentStats as Stats, isWeb, isMobile } from '../../sharedLogic/appointments';

interface AppointmentStatsProps {
  stats: Stats;
  loading?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
}

const AppointmentStats: React.FC<AppointmentStatsProps> = ({
  stats,
  loading = false,
  variant = 'default'
}) => {
  // 3x3 grid layout with 9 stat items
  const statItems = [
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
      label: 'Walk In',
      value: stats.total - stats.scheduled, // Assuming walk-ins are total minus scheduled
      color: '#8B5CF6',
      bgColor: '#F3E8FF',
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
      label: 'No Show',
      value: stats.noShow,
      color: '#6B7280',
      bgColor: '#F9FAFB',
    },
    {
      label: 'Today',
      value: stats.todayCount,
      color: '#1D4ED8',
      bgColor: '#DBEAFE',
    },
    {
      label: 'This Week',
      value: stats.thisWeekCount,
      color: '#059669',
      bgColor: '#D1FAE5',
    },
  ];

  if (loading) {
    return (
      <View style={[styles.container, variant === 'compact' ? styles.compactContainer : styles.defaultContainer]}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading statistics...</Text>
        </View>
      </View>
    );
  }

  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: isWeb ? 20 : 16,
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
        padding: isWeb ? 16 : 12,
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
        padding: isWeb ? 24 : 20,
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

  return (
    <View style={[styles.container, containerStyle]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[
          styles.title,
          { fontSize: variant === 'compact' ? 16 : variant === 'detailed' ? 20 : 18 }
        ]}>
          Appointment Statistics
        </Text>
        {variant === 'detailed' && (
          <Text style={styles.subtitle}>
            Overview of your appointment management
          </Text>
        )}
      </View>

      {/* 3x3 Stats Grid */}
      <View style={[
        styles.statsGrid,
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
                width: '33.3333%',
                marginBottom: 8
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
                  fontSize: variant === 'compact' ? 16 : variant === 'detailed' ? 20 : 18
                }
              ]}>
                {item.value}
              </Text>
              <Text style={[
                styles.statLabel,
                { 
                  color: item.color,
                  fontSize: variant === 'compact' ? 10 : 12,
                  textAlign: 'center' as const
                }
              ]}>
                {item.label}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Summary */}
      {variant === 'detailed' && (
        <View style={styles.summarySection}>
          <Text style={styles.summaryTitle}>Summary</Text>
          <View style={styles.summaryContent}>
            <Text style={styles.summaryText}>
              You have {stats.scheduled} scheduled appointments, {stats.inProgress} currently in progress, 
              and {stats.completed} completed this period.
            </Text>
            {stats.todayCount > 0 && (
              <Text style={styles.summaryHighlight}>
                {stats.todayCount} appointment{stats.todayCount !== 1 ? 's' : ''} scheduled for today.
              </Text>
            )}
          </View>
        </View>
      )}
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
  statsGrid: {
    paddingHorizontal: 8
  },
  statItem: {
    paddingHorizontal: 4
  },
  statCard: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    minHeight: 60
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  summarySection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  summaryContent: {
    gap: 8,
  },
  summaryText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  summaryHighlight: {
    fontSize: 14,
    color: '#1D4ED8',
    fontWeight: '600',
    lineHeight: 20,
  },
});

export default AppointmentStats;
