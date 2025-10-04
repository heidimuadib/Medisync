import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, ActivityIndicator } from 'react-native';
import { StaffAppointment, AppointmentStatus, UserRole } from '../../types/appointment.types';
import { appointmentTheme } from '../../theme';
import StaffAppointmentCard from './StaffAppointmentCard';
import ApprovalCard from './ApprovalCard';
import AppointmentFilters from '../shared/AppointmentFilters';

interface StaffAppointmentListProps {
  appointments: StaffAppointment[];
  loading?: boolean;
  onAppointmentPress?: (appointment: StaffAppointment) => void;
  onAppointmentAction?: (action: string, appointment: StaffAppointment) => void;
  showFilters?: boolean;
  filters?: any;
  onFiltersChange?: (filters: any) => void;
  variant?: 'list' | 'approval' | 'grid';
  refreshing?: boolean;
  onRefresh?: () => void;
  onEndReached?: () => void;
  headerComponent?: React.ReactElement | null;
}

const StaffAppointmentList: React.FC<StaffAppointmentListProps> = ({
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
      // First by status priority (pending appointments first)
      const statusPriority: Record<AppointmentStatus, number> = {
        [AppointmentStatus.PENDING]: 1,
        [AppointmentStatus.SCHEDULED]: 2,
        [AppointmentStatus.APPROVED]: 3,
        [AppointmentStatus.IN_PROGRESS]: 4,
        [AppointmentStatus.COMPLETED]: 5,
        [AppointmentStatus.CANCELLED]: 6,
        [AppointmentStatus.REJECTED]: 7,
        [AppointmentStatus.NO_SHOW]: 8,
        [AppointmentStatus.RESCHEDULED]: 9,
      };

      const aPriority = statusPriority[a.status] || 9;
      const bPriority = statusPriority[b.status] || 9;

      if (aPriority !== bPriority) {
        return aPriority - bPriority;
      }

      // Then by date only (no time for date-only bookings)
      const aDate = new Date(a.appointmentDate);
      const bDate = new Date(b.appointmentDate);

      return aDate.getTime() - bDate.getTime();
    });
  }, [appointments]);

  const renderAppointment = ({ item }: { item: StaffAppointment }) => {
    if (variant === 'approval') {
      return (
        <ApprovalCard
          appointment={item}
          onApprove={(appointment) => onAppointmentAction?.('approve', appointment)}
          onReject={(appointment) => onAppointmentAction?.('reject', appointment)}
          onViewDetails={onAppointmentPress}
          loading={loading}
        />
      );
    }

    return (
      <StaffAppointmentCard
        appointment={item}
        onPress={onAppointmentPress}
        onAction={onAppointmentAction}
        showActions={true}
        variant="default"
      />
    );
  };

  const renderHeader = () => (
    <>
      {headerComponent}
      {showFilters && filters && onFiltersChange && (
        <AppointmentFilters
          filters={filters}
          onFiltersChange={onFiltersChange}
          onReset={() => onFiltersChange({})}
          loading={loading}
          userRole={UserRole.STAFF}
        />
      )}
    </>
  );

  const renderFooter = () => {
    if (loading && appointments.length > 0) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="small" color={appointmentTheme.colors.primary} />
          <Text style={styles.footerText}>Loading more appointments...</Text>
        </View>
      );
    }
    return null;
  };

  const renderEmptyState = () => {
    if (loading && appointments.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={appointmentTheme.colors.primary} />
          <Text style={styles.loadingText}>Loading appointments...</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        {renderHeader()}
        <View style={styles.emptyContent}>
          <Text style={styles.emptyTitle}>No appointments found</Text>
          <Text style={styles.emptySubtitle}>
            {filters && Object.keys(filters).length > 0
              ? 'Try adjusting your filters to see more appointments'
              : 'There are no appointments to display'}
          </Text>
        </View>
      </View>
    );
  };

  if (appointments.length === 0) {
    return renderEmptyState();
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={sortedAppointments}
        renderItem={renderAppointment}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          ) : undefined
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.1}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContainer: {
    padding: appointmentTheme.spacing.sm,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: appointmentTheme.spacing.lg,
  },
  loadingText: {
    marginTop: appointmentTheme.spacing.md,
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
  },
  emptyContainer: {
    flex: 1,
  },
  emptyContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: appointmentTheme.spacing.xl,
  },
  emptyTitle: {
    fontSize: appointmentTheme.typography.h3.fontSize,
    fontWeight: appointmentTheme.typography.h3.fontWeight,
    color: appointmentTheme.colors.text.primary,
    marginBottom: appointmentTheme.spacing.sm,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    textAlign: 'center',
    lineHeight: appointmentTheme.typography.body.lineHeight * 1.2,
  },
  separator: {
    height: appointmentTheme.spacing.xs,
  },
  footerLoader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: appointmentTheme.spacing.md,
  },
  footerText: {
    marginLeft: appointmentTheme.spacing.sm,
    fontSize: appointmentTheme.typography.caption.fontSize,
    color: appointmentTheme.colors.text.muted,
  },
});

export default StaffAppointmentList;
