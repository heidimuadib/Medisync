import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, InteractionManager, Platform } from 'react-native';
import { useDoctorAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentManagement } from '../../shared_appointments/hooks/useAppointmentActions';
import { useAppointmentSocket } from '../../shared_appointments/hooks/useAppointmentSocket';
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
import AppointmentCalendar from '../../shared_appointments/ui/shared/AppointmentCalendar';
import { AppointmentDetailsModal } from '../../shared_appointments/ui/doctor';
import MultipleAppointmentsModal from '../../shared_appointments/ui/shared/MultipleAppointmentsModal';
import { appointmentService } from '../../shared_appointments/services/appointment.service';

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
  const now = new Date();
  const initialYear = now.getFullYear();
  const initialMonth = now.getMonth();
  const [filters, setFilters] = useState<AppointmentFiltersType>({
    dateFrom: `${initialYear}-${String(initialMonth + 1).padStart(2, '0')}-01`,
    dateTo: new Date(initialYear, initialMonth + 1, 0).toISOString().split('T')[0],
  });
  const [refreshing, setRefreshing] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<DoctorAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [multipleAppointmentsModal, setMultipleAppointmentsModal] = useState<DoctorAppointment[] | null>(null);
  const [multipleAppointmentsDate, setMultipleAppointmentsDate] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'card' | 'calendar'>('calendar');
  const [currentMonth, setCurrentMonth] = useState(initialMonth);
  const [currentYear, setCurrentYear] = useState(initialYear);
  // Track if we came from calendar modal to restore it when closing details
  const [calendarModalState, setCalendarModalState] = useState<{ appointments: DoctorAppointment[]; date: string } | null>(null);

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments,
    loadMoreAppointments,
    hasMore
  } = useDoctorAppointments(filters, {
    autoRefresh: false
  });

  const {
    updateStatusWithConfirmation,
    addNotesWithInput,
    cancelWithReason
  } = useAppointmentManagement(UserRole.DOCTOR);

  // Enable real-time socket updates
  useAppointmentSocket();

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

    // Check if this is multiple appointments from calendar
    if ((appointment as any)._isMultipleAppointments && (appointment as any)._allAppointments) {
      const allAppointments = (appointment as any)._allAppointments as DoctorAppointment[];
      const appointmentCount = allAppointments.length;

      if (appointmentCount === 1) {
        // Single appointment - show details modal
        setSelectedAppointment(allAppointments[0]);
        setModalVisible(true);
      } else {
        // Multiple appointments - show enhanced modal (same as native)
        setMultipleAppointmentsModal(allAppointments);
        setMultipleAppointmentsDate(docAppt.appointmentDate);
      }
    } else {
      // Single appointment from list - show modal
      setSelectedAppointment(docAppt);
      setModalVisible(true);
    }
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
    // Instant view mode change - no delay
    setViewMode(mode);

    if (mode === 'card') {
      // Card view: Clear date filters immediately to show all months
      // This ensures card view always shows all months, not just current calendar month
      setFilters(prev => {
        const newFilters = { ...prev };
        delete newFilters.dateFrom;
        delete newFilters.dateTo;
        return newFilters;
      });
    } else {
      // Calendar view: Set to current month
      InteractionManager.runAfterInteractions(() => {
        const y = new Date().getFullYear();
        const m = new Date().getMonth();
        setCurrentMonth(m);
        setCurrentYear(y);
        // Set date filters for calendar view (but don't block UI)
        setFilters(prev => ({
          ...prev,
          dateFrom: `${y}-${String(m + 1).padStart(2, '0')}-01`,
          dateTo: new Date(y, m + 1, 0).toISOString().split('T')[0],
        }));
      });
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
    <View
      style={styles.container}
      {...({ className: 'doctor-appointments-root' } as any)}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .doctor-appointments-root {
            max-width: 1165px !important;
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
            display: flex !important;
            flex-direction: column !important;
          }
        ` }} />
      )}
      <View style={Platform.OS === 'web' ? styles.webOuter : styles.nativeOuter}>
        <View style={Platform.OS === 'web' ? styles.webInner : styles.nativeInner}>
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
              viewMode={viewMode}
            />
          </View>

          {/* Scrollable Content - Keep both views mounted for instant switching */}
          <View style={styles.scrollableContent}>
            {/* Card View - Hidden when not active, but stays mounted */}
            <View style={[
              styles.viewContainer,
              viewMode !== 'card' && styles.hiddenView
            ]}>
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
            </View>

            {/* Calendar View - Hidden when not active, but stays mounted */}
            <View style={[
              styles.viewContainer,
              viewMode !== 'calendar' && styles.hiddenView
            ]}>
              <AppointmentCalendar
                appointments={appointments}
                onAppointmentPress={handleAppointmentPress}
                userRole={UserRole.DOCTOR}
                loading={loading}
                currentMonth={currentMonth}
                currentYear={currentYear}
              />
            </View>
          </View>

          {/* Multiple Appointments Modal */}
          <MultipleAppointmentsModal
            visible={multipleAppointmentsModal !== null}
            appointments={multipleAppointmentsModal}
            date={multipleAppointmentsDate}
            onClose={() => {
              setMultipleAppointmentsModal(null);
              setMultipleAppointmentsDate(null);
              setCalendarModalState(null);
            }}
            onAppointmentPress={(apt) => {
              // Save calendar modal state before opening details
              if (multipleAppointmentsModal && multipleAppointmentsDate) {
                setCalendarModalState({
                  appointments: multipleAppointmentsModal,
                  date: multipleAppointmentsDate
                });
              }
              // Hide calendar modal temporarily
              setMultipleAppointmentsModal(null);
              setMultipleAppointmentsDate(null);
              // Show appointment details
              setSelectedAppointment(apt);
              setModalVisible(true);
            }}
          />

          {/* Appointment Details Modal */}
          <AppointmentDetailsModal
            appointment={selectedAppointment}
            visible={modalVisible}
            onClose={() => {
              setModalVisible(false);
              setSelectedAppointment(null);
              // If we came from calendar modal, restore it
              if (calendarModalState) {
                setMultipleAppointmentsModal(calendarModalState.appointments);
                setMultipleAppointmentsDate(calendarModalState.date);
                setCalendarModalState(null);
              }
            }}
            onStatusUpdate={async (appointmentId: string, newStatus: string, reason?: string) => {
              const apt = appointments.find(a => a.id === appointmentId) as DoctorAppointment;
              if (apt) {
                await updateStatusWithConfirmation(apt, newStatus as any);
                if (newStatus === 'CANCELLED' || newStatus === 'COMPLETED') {
                  setModalVisible(false);
                  setSelectedAppointment(null);
                  // Restore calendar modal if we came from it
                  if (calendarModalState) {
                    setMultipleAppointmentsModal(calendarModalState.appointments);
                    setMultipleAppointmentsDate(calendarModalState.date);
                    setCalendarModalState(null);
                  }
                }
              }
            }}
            onAddNotes={async (appointmentId: string, notes: string) => {
              await appointmentService.addDoctorNotes(appointmentId, notes);
              await refreshAppointments();
            }}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#F8FAFC',
  },
  webInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
    alignSelf: 'center',
  },
  nativeOuter: { flex: 1 },
  nativeInner: { flex: 1 },
  fixedHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    zIndex: 10,
  },
  fixedFilters: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    zIndex: 10,
  },
  scrollableContent: {
    flex: 1,
    position: 'relative',
  },
  viewContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flex: 1,
    width: '100%',
    height: '100%',
  },
  hiddenView: {
    opacity: 0,
    pointerEvents: 'none',
    zIndex: -1,
    // Prevent layout calculations when hidden (performance optimization)
    display: 'none',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    fontWeight: '500',
  },
});

