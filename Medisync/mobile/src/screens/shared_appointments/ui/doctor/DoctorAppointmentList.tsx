import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, ActivityIndicator } from 'react-native';
import { DoctorAppointment, AppointmentStatus, UserRole } from '../../types/appointment.types';
import { appointmentTheme } from '../../theme';
import DoctorAppointmentCard from './DoctorAppointmentCard';
import AppointmentFilters from '../shared/AppointmentFilters';

interface DoctorAppointmentListProps {
  appointments: DoctorAppointment[];
  loading?: boolean;
  onAppointmentPress?: (appointment: DoctorAppointment) => void;
  onAppointmentAction?: (action: string, appointment: DoctorAppointment) => void;
  showFilters?: boolean;
  filters?: any;
  onFiltersChange?: (filters: any) => void;
  variant?: 'list' | 'grid' | 'calendar';
  refreshing?: boolean;
  onRefresh?: () => void;
  onEndReached?: () => void;
  headerComponent?: React.ReactElement | null;
}

const DoctorAppointmentList: React.FC<DoctorAppointmentListProps> = ({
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
      const statusPriority: Record<AppointmentStatus, number> = {
        [AppointmentStatus.IN_PROGRESS]: 1,
        [AppointmentStatus.SCHEDULED]: 2,
        [AppointmentStatus.PENDING]: 3,
        [AppointmentStatus.APPROVED]: 4,
        [AppointmentStatus.COMPLETED]: 5,
        [AppointmentStatus.CANCELLED]: 6,
        [AppointmentStatus.NO_SHOW]: 7,
        [AppointmentStatus.REJECTED]: 8,
        [AppointmentStatus.RESCHEDULED]: 9,
      };

      const aPriority = statusPriority[a.status] || 10;
      const bPriority = statusPriority[b.status] || 10;

      if (aPriority !== bPriority) {
        return aPriority - bPriority;
      }

      // Then by date only
      const aDate = new Date(a.appointmentDate);
      const bDate = new Date(b.appointmentDate);

      return aDate.getTime() - bDate.getTime();
    });
  }, [appointments]);

  const renderAppointment = ({ item }: { item: DoctorAppointment }) => (
    <DoctorAppointmentCard
      appointment={item}
      onPress={onAppointmentPress}
      onAction={onAppointmentAction}
      showActions={true}
      variant="default"
    />
  );

  const renderHeader = () => (
    <>
      {headerComponent}
      {showFilters && filters && onFiltersChange && (
        <AppointmentFilters
          filters={filters}
          onFiltersChange={onFiltersChange}
          onReset={() => onFiltersChange({})}
          loading={loading}
          userRole={UserRole.DOCTOR}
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

  if (loading && appointments.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={appointmentTheme.colors.primary} />
        <Text style={styles.loadingText}>Loading appointments...</Text>
      </View>
    );
  }

  if (appointments.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        {renderHeader()}
        <View style={styles.emptyContent}>
          <Text style={styles.emptyTitle}>No appointments found</Text>
          <Text style={styles.emptySubtitle}>
            {filters && Object.keys(filters).length > 0
              ? 'Try adjusting your filters to see more appointments'
              : 'You have no appointments scheduled'}
          </Text>
        </View>
      </View>
    );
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

export default DoctorAppointmentList;
