import React, { useMemo, useCallback, memo, useRef, useEffect } from 'react';
import { View, FlatList, Text, StyleSheet, RefreshControl, ActivityIndicator, Platform, ListRenderItem } from 'react-native';
import { BaseAppointment, UserRole, AppointmentFilters, AppointmentStatus } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';
import AppointmentCard from './AppointmentCard';
import AppointmentFiltersComponent from './AppointmentFilters';

// Memoized empty state component with modern design
const EmptyState = memo(({ filters, activeTab }: { filters?: AppointmentFilters; activeTab?: string }) => {
  // Get tab-specific messages
  const getEmptyStateContent = () => {
    switch (activeTab) {
      case 'pending':
        return {
          icon: '⏳',
          title: 'No Pending Appointments',
          message: 'You don\'t have any pending appointment requests at the moment.',
        };
      case 'approved':
        return {
          icon: '✅',
          title: 'No Approved Appointments',
          message: 'You don\'t have any approved appointments scheduled.',
        };
      case 'today':
        return {
          icon: '📅',
          title: 'No Appointments Today',
          message: 'You have no appointments scheduled for today. Enjoy your free time!',
        };
      case 'past':
      case 'history':
        return {
          icon: '📋',
          title: 'No Past Appointments',
          message: 'Your appointment history will appear here once you complete appointments.',
        };
      default:
        return {
          icon: '🗓️',
          title: 'No Appointments',
          message: filters?.status
            ? `No ${filters.status.toLowerCase()} appointments found for the selected criteria.`
            : 'No appointments found for the selected criteria.',
        };
    }
  };

  const content = getEmptyStateContent();

  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyStateIconContainer}>
        <Text style={styles.emptyStateIcon}>{content.icon}</Text>
      </View>
      <Text style={styles.emptyStateTitle}>{content.title}</Text>
      <Text style={styles.emptyStateText}>{content.message}</Text>
    </View>
  );
}, (prevProps, nextProps) => {
  // Re-render if filter status or active tab changes
  return prevProps.filters?.status === nextProps.filters?.status &&
    prevProps.activeTab === nextProps.activeTab;
});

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
  activeTab?: string;
  doctors?: Array<{ id: string; firstName: string; lastName: string; specialization?: string }>;
  patients?: Array<{ id: string; firstName: string; lastName: string }>;
  onCreateAppointment?: () => void;
  onViewModeChange?: (mode: 'card' | 'calendar') => void;
  onMonthYearChange?: (month: number, year: number) => void;
}

const AppointmentListComponent: React.FC<AppointmentListProps> = ({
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
  activeTab,
  doctors = [],
  patients = [],
  onCreateAppointment,
  onViewModeChange,
  onMonthYearChange,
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
      const aTime = (a as any).appointmentTime || (a as any).time || '00:00:00';
      const bTime = (b as any).appointmentTime || (b as any).time || '00:00:00';
      const aTimeNormalized = /\d{2}:\d{2}:\d{2}/.test(aTime) ? aTime : `${aTime.split(':').slice(0, 2).join(':')}:00`;
      const bTimeNormalized = /\d{2}:\d{2}:\d{2}/.test(bTime) ? bTime : `${bTime.split(':').slice(0, 2).join(':')}:00`;
      const aDateTime = new Date(`${a.appointmentDate}T${aTimeNormalized}`);
      const bDateTime = new Date(`${b.appointmentDate}T${bTimeNormalized}`);

      return aDateTime.getTime() - bDateTime.getTime();
    });
  }, [appointments]);

  // Apply local date range filter (defensive) so UI month/year always respected
  // BUT: For doctor card view, always show all months (ignore date filters)
  const dateFilteredAppointments = useMemo(() => {
    // Doctor card view should always show all months - ignore date filters
    if (userRole === UserRole.DOCTOR && variant === 'list') {
      return sortedAppointments; // Always all months for doctor card view
    }

    // For other views, respect date filters if they exist
    if (!filters?.dateFrom || !filters?.dateTo) return sortedAppointments;
    const from = filters.dateFrom;
    const to = filters.dateTo;
    return sortedAppointments.filter(a => a.appointmentDate >= from && a.appointmentDate <= to);
  }, [sortedAppointments, filters, userRole, variant]);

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

  // Render appointment item - memoized for performance
  const renderAppointmentItem = useCallback<ListRenderItem<BaseAppointment>>(({ item }) => (
    <AppointmentCard
      appointment={item}
      onPress={onAppointmentPress}
      onAction={onAppointmentAction}
      variant={variant === 'grid' ? 'compact' : 'default'}
      showActions={false}
      userRole={userRole}
    />
  ), [onAppointmentPress, onAppointmentAction, variant, userRole]);

  // Memoized key extractor
  const keyExtractor = useCallback((item: BaseAppointment) => item.id, []);

  // Render date group for doctor view - memoized for performance
  const renderDateGroup = useCallback(({ item }: { item: GroupedAppointment }) => (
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
  ), [onAppointmentPress, onAppointmentAction, userRole, variant]);

  // Memoized key extractor for grouped appointments
  const keyExtractorGrouped = useCallback((item: GroupedAppointment) => item.date, []);

  // Memoized empty state renderer
  const renderEmptyState = useCallback(() => (
    <EmptyState filters={filters} activeTab={activeTab} />
  ), [filters, activeTab]);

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
        paddingTop: 8,
        paddingBottom: 0,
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

  // Only show loading spinner on initial load (no appointments and no data yet)
  // Don't show loading when switching tabs/filters - show empty state immediately instead
  const shouldShowLoading = loading && appointments.length === 0 && dateFilteredAppointments.length === 0 && !refreshing;

  if (shouldShowLoading) {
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
          onViewModeChange={onViewModeChange}
          onMonthYearChange={onMonthYearChange}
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
          keyExtractor={keyExtractorGrouped}
          renderItem={renderDateGroup}
          contentContainerStyle={[styles.listContainer, platformStyles.listContainer]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={headerComponent}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5} // Trigger earlier (at 50% from bottom) for smoother loading
          ListEmptyComponent={renderEmptyState}
          // Virtualization optimizations for smooth scrolling and tab switching
          initialNumToRender={5} // Render fewer items initially for faster tab switch
          maxToRenderPerBatch={5} // Render in smaller batches
          windowSize={5} // Smaller window size for less memory
          removeClippedSubviews={true} // Remove off-screen views
          updateCellsBatchingPeriod={50} // Batch updates more frequently
          getItemLayout={undefined} // Let FlatList calculate (better for dynamic heights)
          ListFooterComponent={
            loading && appointments.length > 0 && !refreshing ? (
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
          onEndReachedThreshold={0.5} // Trigger earlier (at 50% from bottom) for smoother loading
          ListEmptyComponent={renderEmptyState}
          // Virtualization optimizations for smooth scrolling and tab switching
          initialNumToRender={5} // Render fewer items initially for faster tab switch
          maxToRenderPerBatch={5} // Render in smaller batches
          windowSize={5} // Smaller window size for less memory
          removeClippedSubviews={true} // Remove off-screen views
          updateCellsBatchingPeriod={50} // Batch updates more frequently
          ListFooterComponent={
            loading && appointments.length > 0 && !refreshing ? (
              <View style={styles.loadingMore}>
                <ActivityIndicator size="small" color="#3B82F6" />
                <Text style={styles.loadingMoreText}>Loading more...</Text>
              </View>
            ) : null
          }
          getItemLayout={undefined}
          maintainVisibleContentPosition={null}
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
    paddingTop: -4,
    paddingBottom: 0,
  },
  dateGroup: {
    marginBottom: 0,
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
    paddingVertical: 80,
    paddingHorizontal: 32,
    minHeight: 400,
  },
  emptyStateIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  emptyStateIcon: {
    fontSize: 48,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  emptyStateText: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 16,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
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

// Memoize AppointmentList to prevent unnecessary re-renders when switching tabs
const AppointmentList = memo(AppointmentListComponent, (prevProps: AppointmentListProps, nextProps: AppointmentListProps) => {
  // Only re-render if critical props actually change
  const prevAppsLength = prevProps.appointments?.length || 0;
  const nextAppsLength = nextProps.appointments?.length || 0;

  // Quick length check first (fastest)
  if (prevAppsLength !== nextAppsLength) return false;

  // If lengths match, check first item ID (cheap comparison)
  const prevFirstId = prevProps.appointments?.[0]?.id;
  const nextFirstId = nextProps.appointments?.[0]?.id;
  if (prevFirstId !== nextFirstId) return false;

  // Check other props - more aggressive comparison to prevent re-renders
  const prevLastId = prevProps.appointments?.[prevAppsLength - 1]?.id;
  const nextLastId = nextProps.appointments?.[nextAppsLength - 1]?.id;

  return (
    prevFirstId === nextFirstId &&
    prevLastId === nextLastId &&
    prevProps.loading === nextProps.loading &&
    prevProps.refreshing === nextProps.refreshing &&
    prevProps.filters?.status === nextProps.filters?.status &&
    prevProps.variant === nextProps.variant &&
    prevProps.userRole === nextProps.userRole &&
    prevProps.activeTab === nextProps.activeTab
  );
});

export default AppointmentList;
