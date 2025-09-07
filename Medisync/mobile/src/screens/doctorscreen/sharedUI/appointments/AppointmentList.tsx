import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, ActivityIndicator, Platform } from 'react-native';
import { AppointmentListProps, DoctorAppointment, AppointmentStatus, isWeb, isMobile } from '../../sharedLogic/appointments';
import AppointmentCard from './AppointmentCard';
import AppointmentFilters from '../../sharedUI/appointments/AppointmentFilters';

const AppointmentList: React.FC<AppointmentListProps> = ({
  appointments,
  loading = false,
  onAppointmentPress,
  onAppointmentAction,
  showFilters = true,
  filters,
  onFiltersChange,
  variant = 'list'
}) => {
  // Sort appointments by priority and time
  const sortedAppointments = useMemo(() => {
    return [...appointments].sort((a, b) => {
      // First by status priority
      const statusPriority = {
        [AppointmentStatus.IN_PROGRESS]: 1,
        [AppointmentStatus.SCHEDULED]: 2,
        [AppointmentStatus.COMPLETED]: 3,
        [AppointmentStatus.CANCELLED]: 4,
        [AppointmentStatus.NO_SHOW]: 5,
      };

      const aPriority = statusPriority[a.status] || 6;
      const bPriority = statusPriority[b.status] || 6;

      if (aPriority !== bPriority) {
        return aPriority - bPriority;
      }

      // Then by date and time
      const aDateTime = new Date(`${a.appointmentDate}T${a.appointmentTime}`);
      const bDateTime = new Date(`${b.appointmentDate}T${b.appointmentTime}`);

      return aDateTime.getTime() - bDateTime.getTime();
    });
  }, [appointments]);

  // Group appointments by date
  const groupedAppointments = useMemo(() => {
    const groups: { [key: string]: DoctorAppointment[] } = {};

    sortedAppointments.forEach(appointment => {
      const date = appointment.appointmentDate;
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(appointment);
    });

    return Object.entries(groups).map(([date, appointments]) => ({
      date,
      appointments,
      displayDate: new Date(date).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    }));
  }, [sortedAppointments]);

  // Render appointment item
  const renderAppointmentItem = ({ item }: { item: DoctorAppointment }) => (
    <AppointmentCard
      appointment={item}
      onPress={onAppointmentPress}
      onAction={onAppointmentAction}
      variant={variant === 'grid' ? 'compact' : 'default'}
    />
  );

  // Render date group
  const renderDateGroup = ({ item }: { item: { date: string; appointments: DoctorAppointment[]; displayDate: string } }) => (
    <View style={styles.dateGroup}>
      <Text style={styles.dateHeader}>{item.displayDate}</Text>
      {item.appointments.map((appointment, index) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          onPress={onAppointmentPress}
          onAction={onAppointmentAction}
          variant={variant === 'grid' ? 'compact' : 'default'}
        />
      ))}
    </View>
  );

  // Render empty state
  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateTitle}>No Appointments</Text>
      <Text style={styles.emptyStateText}>
        {filters?.status ? `No ${filters.status.toLowerCase()} appointments found` : 'No appointments found for the selected criteria'}
      </Text>
    </View>
  );

  // Render loading state
  const renderLoadingState = () => (
    <View style={styles.loadingState}>
      <ActivityIndicator size="large" color="#3B82F6" />
      <Text style={styles.loadingText}>Loading appointments...</Text>
    </View>
  );

  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
        paddingHorizontal: isWeb ? 24 : 0,
      },
      listContainer: {
        paddingBottom: 20,
      },
      gridContainer: {
        flexDirection: 'row' as const,
        flexWrap: 'wrap' as const,
        justifyContent: 'space-between' as const,
        paddingHorizontal: isWeb ? 16 : 8,
      },
      gridItem: {
        width: isWeb ? '48%' as const : '100%' as const,
        marginBottom: 16,
      }
    };

    return baseStyles;
  };

  const platformStyles = getPlatformStyles();

  if (loading && appointments.length === 0) {
    return renderLoadingState();
  }

  return (
    <View style={[styles.container, platformStyles.container]}>
      {showFilters && filters && onFiltersChange && (
        <AppointmentFilters
          filters={filters}
          onFiltersChange={onFiltersChange}
          onReset={() => onFiltersChange({})}
          loading={loading}
        />
      )}

      {variant === 'grid' ? (
        <View style={platformStyles.gridContainer}>
          {sortedAppointments.map((appointment) => (
            <View key={appointment.id} style={platformStyles.gridItem}>
              <AppointmentCard
                appointment={appointment}
                onPress={onAppointmentPress}
                onAction={onAppointmentAction}
                variant="compact"
              />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={groupedAppointments}
          keyExtractor={(item) => item.date}
          renderItem={renderDateGroup}
          contentContainerStyle={[styles.listContainer, platformStyles.listContainer]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() => {
                // This would be handled by the parent component
                console.log('Refresh triggered');
              }}
              colors={['#3B82F6']}
              tintColor="#3B82F6"
            />
          }
          ListEmptyComponent={renderEmptyState}
          ListFooterComponent={
            loading && appointments.length > 0 ? (
              <View style={styles.loadingMore}>
                <ActivityIndicator size="small" color="#3B82F6" />
                <Text style={styles.loadingMoreText}>Loading more...</Text>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContainer: {
    paddingBottom: 20,
  },
  dateGroup: {
    marginBottom: 24,
  },
  dateHeader: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
    marginHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
  },
  loadingMore: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
  },
  loadingMoreText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
});

export default AppointmentList;
