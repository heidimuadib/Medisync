import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useDoctorAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentManagement } from '../../shared_appointments/hooks/useAppointmentActions';
import {
  DoctorAppointment,
  UserRole,
  DoctorAppointmentFilters as AppointmentFiltersType,
  BaseAppointment
} from '../../shared_appointments/types/appointment.types';
import AppointmentList from '../../shared_appointments/ui/shared/AppointmentList';
import AppointmentStats from '../../shared_appointments/ui/shared/AppointmentStats';
import AppointmentFiltersComponent from '../../shared_appointments/ui/shared/AppointmentFilters';
import { useAuth } from '../../../context/AuthContext.web';
import Modal from '../../shared_chat_messages/ui/shared/Modal';
import AppointmentCard from '../../shared_appointments/ui/shared/AppointmentCard';
import AppointmentCalendar from '../../shared_appointments/ui/shared/AppointmentCalendar';

export default function AppointmentsScreen() {
  const { user } = useAuth();
  const doctorDisplayName = React.useMemo(() => {
    const first = user?.first_name?.trim() || '';
    const last = user?.last_name?.trim() || '';
    const full = `${first} ${last}`.trim();
    // Avoid duplicating Dr. if already present
    const alreadyHasPrefix = /^dr\.?\s/i.test(full);
    return full ? (alreadyHasPrefix ? full : `Dr. ${full}`) : 'Doctor';
  }, [user]);
  const [filters, setFilters] = useState<AppointmentFiltersType>({});
  const [refreshing, setRefreshing] = useState(false);
  const [viewing, setViewing] = useState<DoctorAppointment | null>(null);
  const [viewMode, setViewMode] = useState<'card' | 'calendar'>('card');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments,
    loadMoreAppointments,
    hasMore
  } = useDoctorAppointments(filters, {
    autoRefresh: true,
    refreshInterval: 30000
  });

  const {
    updateStatusWithConfirmation,
    addNotesWithInput,
    cancelWithReason
  } = useAppointmentManagement(UserRole.DOCTOR);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAppointments();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAppointments]);

  const handleAppointmentPress = useCallback((appointment: BaseAppointment) => {
    const docAppt = appointment as DoctorAppointment;
    setViewing(docAppt);
  }, []);

  const handleAppointmentAction = useCallback((action: string, appointment: BaseAppointment) => {
    const docAppt = appointment as DoctorAppointment;
    switch (action) {
      case 'start':
        updateStatusWithConfirmation(docAppt, 'IN_PROGRESS' as any);
        break;
      case 'complete':
        updateStatusWithConfirmation(docAppt, 'COMPLETED' as any);
        break;
      case 'cancel':
        cancelWithReason(docAppt);
        break;
      case 'notes':
        addNotesWithInput(docAppt);
        break;
      default:
        break;
    }
  }, [updateStatusWithConfirmation, cancelWithReason, addNotesWithInput]);

  const handleFiltersChange = useCallback((newFilters: AppointmentFiltersType) => {
    setFilters(newFilters);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({});
  }, []);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading) {
      loadMoreAppointments();
    }
  }, [hasMore, loading, loadMoreAppointments]);

  const handleViewModeChange = useCallback((mode: 'card' | 'calendar') => {
    setViewMode(mode);
    if (mode === 'calendar') {
      // Default to current month range
      const y = new Date().getFullYear();
      const m = new Date().getMonth(); // 0-based
      const firstDay = `${y}-${String(m + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(y, m + 1, 0).toISOString().split('T')[0];
      setCurrentMonth(m);
      setCurrentYear(y);
      setFilters((prev) => ({
        ...prev,
        dateFrom: firstDay,
        dateTo: lastDay,
      }));
    } else {
      // Card view → All Months (clear month range)
      setFilters((prev) => ({
        ...prev,
        dateFrom: undefined,
        dateTo: undefined,
      }));
    }
  }, []);

  const handleMonthYearChange = useCallback((month: number, year: number) => {
    setCurrentMonth(month);
    setCurrentYear(year);
  }, []);

  

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error.message}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Fixed Stats Section */}
      <View style={styles.fixedHeader}>
        <AppointmentStats 
          stats={stats} 
          loading={loading}
          variant="compact"
          userRole={UserRole.DOCTOR}
          doctorName={doctorDisplayName}
        />
      </View>

      {/* Fixed Filters Section */}
      <View style={styles.fixedFilters}>
        <AppointmentFiltersComponent
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onReset={handleResetFilters}
          loading={loading}
          userRole={UserRole.DOCTOR}
          onViewModeChange={handleViewModeChange}
          onMonthYearChange={handleMonthYearChange}
        />
      </View>

      {/* Scrollable Content - only the list/calendar should scroll */}
      <View style={styles.scrollableContent}>
        {viewMode === 'card' ? (
          <AppointmentList
            appointments={appointments}
            loading={loading}
            onAppointmentPress={handleAppointmentPress}
            onAppointmentAction={handleAppointmentAction}
            showFilters={false}
            filters={filters}
            onFiltersChange={handleFiltersChange}
            variant="list"
            userRole={UserRole.DOCTOR}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            onEndReached={handleLoadMore}
          />
        ) : (
          AppointmentCalendar ? (
            <AppointmentCalendar
              appointments={appointments}
              onAppointmentPress={handleAppointmentPress}
              userRole={UserRole.DOCTOR}
              loading={loading}
              currentMonth={currentMonth}
              currentYear={currentYear}
            />
          ) : (
            <AppointmentList
              appointments={appointments}
              loading={loading}
              onAppointmentPress={handleAppointmentPress}
              onAppointmentAction={handleAppointmentAction}
              showFilters={false}
              filters={filters}
              onFiltersChange={handleFiltersChange}
              variant="list"
              userRole={UserRole.DOCTOR}
              refreshing={refreshing}
              onRefresh={handleRefresh}
              onEndReached={handleLoadMore}
            />
          )
        )}
      </View>

      {/* Modal for rich appointment details */}
      <Modal visible={!!viewing} onClose={() => setViewing(null)}>
        {viewing && (
          <AppointmentCard
            appointment={viewing}
            userRole={UserRole.DOCTOR}
            showActions={false}
            variant="detailed"
          />
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  fixedHeader: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 2,
    paddingTop: 1,
    paddingBottom: 2,
    zIndex: 10,
  },
  fixedFilters: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 2,
    paddingBottom: 2,
    zIndex: 10,
  },
  scrollableContent: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
  },
});

