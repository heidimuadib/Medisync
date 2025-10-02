import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, ActivityIndicator } from 'react-native';
import { AppointmentListProps, DoctorAppointment, AppointmentStatus, isWeb } from '../../sharedLogic/appointments';
import AppointmentCard from './AppointmentCard';
import AppointmentFilters from '../../sharedUI/appointments/AppointmentFilters';

const AppointmentList: React.FC<AppointmentListProps & {
  refreshing?: boolean;
  onRefresh?: () => void;
  onEndReached?: () => void;
  headerComponent?: React.ReactElement | null;
}> = ({
  appointments,
  loading = false,
  onAppointmentPress,
  onAppointmentAction,
  showFilters = true,
  filters,
  onFiltersChange,
  variant = 'list',
  refreshing = false,
  onRefresh,
  onEndReached,
  headerComponent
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

      // Then by date and time (normalize HH:mm to HH:mm:ss)
      const aTime = /\d{2}:\d{2}:\d{2}/.test(a.appointmentTime) ? a.appointmentTime : `${a.appointmentTime}:00`;
      const bTime = /\d{2}:\d{2}:\d{2}/.test(b.appointmentTime) ? b.appointmentTime : `${b.appointmentTime}:00`;
      const aDateTime = new Date(`${a.appointmentDate}T${aTime}`);
      const bDateTime = new Date(`${b.appointmentDate}T${bTime}`);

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
      onAction={undefined}
      variant={variant === 'grid' ? 'compact' : 'default'}
      showActions={false}
    />
  );

  // Render date group
  const renderDateGroup = ({ item }: { item: { date: string; appointments: DoctorAppointment[]; displayDate: string } }) => (
    <View style={styles.dateGroup}>
      {item.appointments.map((appointment, index) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          onPress={onAppointmentPress}
          onAction={undefined}
          variant={variant === 'grid' ? 'compact' : 'default'}
          showActions={false}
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
                onAction={undefined}
                variant="compact"
                showActions={false}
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
          ListHeaderComponent={headerComponent || null}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.2}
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
