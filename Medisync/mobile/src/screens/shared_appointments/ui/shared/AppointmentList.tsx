import React, { useMemo } from 'react';
import { View, FlatList, Text, StyleSheet, RefreshControl, ActivityIndicator, Platform } from 'react-native';
import { BaseAppointment, UserRole, AppointmentFilters, AppointmentStatus } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';
import AppointmentCard from './AppointmentCard';
import AppointmentFiltersComponent from './AppointmentFilters';

// Type for grouped appointments
interface GroupedAppointment {
  date: string;
  appointments: BaseAppointment[];
  displayDate: string;
}

interface AppointmentListProps {
  appointments: BaseAppointment[];
  loading?: boolean;
  onAppointmentPress?: (appointment: BaseAppointment) => void;
  onAppointmentAction?: (action: string, appointment: BaseAppointment) => void;
  showFilters?: boolean;
  filters?: AppointmentFilters;
  onFiltersChange?: (filters: AppointmentFilters) => void;
  variant?: 'list' | 'grid' | 'calendar';
  refreshing?: boolean;
  onRefresh?: () => void;
  onEndReached?: () => void;
  headerComponent?: React.ReactElement | null;
  userRole?: UserRole;
  emptyMessage?: string;
  doctors?: Array<{ id: string; firstName: string; lastName: string; specialization?: string }>;
  patients?: Array<{ id: string; firstName: string; lastName: string }>;
  onCreateAppointment?: () => void;
}

const AppointmentList: React.FC<AppointmentListProps> = ({
  appointments,
  loading = false,
  onAppointmentPress,
  onAppointmentAction,
  showFilters = false,
  filters,
  onFiltersChange,
  variant = 'list',
  refreshing = false,
  onRefresh,
  onEndReached,
  headerComponent,
  userRole = UserRole.PATIENT,
  emptyMessage = 'No appointments found',
  doctors = [],
  patients = [],
  onCreateAppointment,
}) => {
  
  // Handle filter reset
  const handleFilterReset = () => {
    if (onFiltersChange) {
      onFiltersChange({
        status: undefined,
        dateFrom: undefined,
        dateTo: undefined,
        searchQuery: undefined,
        sortField: undefined,
        sortOrder: undefined,
        doctorId: undefined,
        patientId: undefined,
        approvalStatus: undefined,
      });
    }
  };

  // Sort appointments by priority and time like the original
  const sortedAppointments = useMemo(() => {
    return [...appointments].sort((a, b) => {
      // First by status priority
      const statusPriority = {
        [AppointmentStatus.IN_PROGRESS]: 1,
        [AppointmentStatus.SCHEDULED]: 2,
        [AppointmentStatus.COMPLETED]: 3,
        [AppointmentStatus.CANCELLED]: 4,
        [AppointmentStatus.NO_SHOW]: 5,
        [AppointmentStatus.PENDING]: 6,
        [AppointmentStatus.APPROVED]: 7,
        [AppointmentStatus.REJECTED]: 8,
        [AppointmentStatus.RESCHEDULED]: 9,
      } as any;

      const aPriority = statusPriority[a.status] || 6;
      const bPriority = statusPriority[b.status] || 6;

      if (aPriority !== bPriority) {
        return aPriority - bPriority;
      }

      // Then by date and time (normalize HH:mm to HH:mm:ss)
      const aTime = /\d{2}:\d{2}:\d{2}/.test(a.appointmentTime as any) ? (a as any).appointmentTime : `${(a as any).appointmentTime || '00:00'}:00`;
      const bTime = /\d{2}:\d{2}:\d{2}/.test(b.appointmentTime as any) ? (b as any).appointmentTime : `${(b as any).appointmentTime || '00:00'}:00`;
      const aDateTime = new Date(`${a.appointmentDate}T${aTime}`);
      const bDateTime = new Date(`${b.appointmentDate}T${bTime}`);

      return aDateTime.getTime() - bDateTime.getTime();
    });
  }, [appointments]);

  // Apply local date range filter (defensive) so UI month/year always respected
  const dateFilteredAppointments = useMemo(() => {
    if (!filters?.dateFrom || !filters?.dateTo) return sortedAppointments;
    const from = filters.dateFrom;
    const to = filters.dateTo;
    return sortedAppointments.filter(a => a.appointmentDate >= from && a.appointmentDate <= to);
  }, [sortedAppointments, filters]);

  // Group appointments by date for doctor view
  const groupedAppointments = useMemo((): GroupedAppointment[] | null => {
    if (userRole !== UserRole.DOCTOR) return null;
    const groups: { [key: string]: BaseAppointment[] } = {};
    dateFilteredAppointments.forEach(appointment => {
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
  }, [dateFilteredAppointments, userRole]);

  // Render appointment item
  const renderAppointmentItem = ({ item }: { item: BaseAppointment }) => (
    <AppointmentCard
      appointment={item}
      onPress={onAppointmentPress}
      onAction={onAppointmentAction}
      variant={variant === 'grid' ? 'compact' : 'default'}
      showActions={false}
      userRole={userRole}
    />
  );

  // Render date group for doctor view
  const renderDateGroup = ({ item }: { item: { date: string; appointments: BaseAppointment[]; displayDate: string } }) => (
    <View style={styles.dateGroup}>
      {item.appointments.map((appointment) => {
        if (userRole === UserRole.DOCTOR && typeof window !== 'undefined' && window && window.console) {
          console.log('[ALIST/GROUP/DOCTOR] appointment:', appointment);
        }
        return (
          <AppointmentCard
            key={appointment.id}
            appointment={appointment}
            onPress={onAppointmentPress}
            onAction={onAppointmentAction}
            variant={variant === 'grid' ? 'compact' : 'default'}
            showActions={false}
            userRole={userRole}
          />
        );
      })}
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
        paddingHorizontal: Platform.OS === 'web' ? 24 : 0,
      },
      listContainer: {
        paddingBottom: 20,
      },
      gridContainer: {
        flexDirection: 'row' as const,
        flexWrap: 'wrap' as const,
        justifyContent: 'space-between' as const,
        paddingHorizontal: Platform.OS === 'web' ? 16 : 8,
      },
      gridItem: {
        width: Platform.OS === 'web' ? '48%' as const : '100%' as const,
        marginBottom: 16,
      }
    };

    return baseStyles;
  };

  const platformStyles = getPlatformStyles();

  const keyExtractor = (item: BaseAppointment) => item.id;

  if (loading && appointments.length === 0) {
    return renderLoadingState();
  }

  return (
    <View style={[styles.container, platformStyles.container]}>
      {/* Render filters if enabled */}
      {showFilters && filters && onFiltersChange && (
        <AppointmentFiltersComponent
          filters={filters}
          onFiltersChange={onFiltersChange}
          onReset={handleFilterReset}
          loading={loading}
          userRole={userRole}
          doctors={doctors}
          patients={patients}
          onCreateAppointment={onCreateAppointment}
        />
      )}
      
      {variant === 'grid' ? (
        <View style={platformStyles.gridContainer}>
          {dateFilteredAppointments.map((appointment) => (
            <View key={appointment.id} style={platformStyles.gridItem}>
              <AppointmentCard
                appointment={appointment}
                onPress={onAppointmentPress}
                onAction={onAppointmentAction}
                variant="compact"
                showActions={false}
                userRole={userRole}
              />
            </View>
          ))}
        </View>
      ) : userRole === UserRole.DOCTOR && groupedAppointments ? (
        <FlatList<GroupedAppointment>
          data={groupedAppointments}
          keyExtractor={(item) => item.date}
          renderItem={({ item }) => (
            <View style={styles.dateGroup}>
              {item.appointments.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  onPress={onAppointmentPress}
                  onAction={onAppointmentAction}
                  variant={userRole === UserRole.DOCTOR ? 'detailed' : 'default'}
                  showActions={false}
                  userRole={userRole}
                />
              ))}
            </View>
          )}
          contentContainerStyle={[styles.listContainer, platformStyles.listContainer]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={headerComponent}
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
      ) : (
        <FlatList<BaseAppointment>
          data={dateFilteredAppointments}
          keyExtractor={keyExtractor}
          renderItem={renderAppointmentItem}
          contentContainerStyle={[styles.listContainer, platformStyles.listContainer]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={headerComponent}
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
