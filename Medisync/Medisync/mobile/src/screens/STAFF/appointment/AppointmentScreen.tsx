import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Alert, Platform, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStaffAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentManagement } from '../../shared_appointments/hooks/useAppointmentActions';
import { useAppointmentSocket } from '../../shared_appointments/hooks/useAppointmentSocket';
import { useAppointmentContext } from '../../shared_appointments/context';
import { StaffAppointment, UserRole, AppointmentFilters, AppointmentStatus } from '../../shared_appointments/types/appointment.types';
import { AppointmentList, AppointmentStats, AppointmentFilters as AppointmentFiltersComponent } from '../../shared_appointments/ui/shared';
import { Calendar } from 'lucide-react-native';
import { AppointmentDetailsModal } from '../../shared_appointments/ui/staff';
import { StaffTheme } from '../shared';
import { useSocket } from '../../../context/SocketContext';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { appointmentService } from '../../shared_appointments/services/appointment.service';
import ReasonPromptModal from '../../shared_appointments/ui/shared/ReasonPromptModal';
import { PatientInfoStepper } from '../../sharedqueueingandappointment';
import AppointmentCalendar from '../../shared_appointments/ui/shared/AppointmentCalendar';
import MultipleAppointmentsModal from '../../shared_appointments/ui/shared/MultipleAppointmentsModal';
import { InteractionManager } from 'react-native';


export default function StaffAppointmentScreen() {
  const insets = useSafeAreaInsets();
  const { connectSocket, isConnected, socket } = useSocket();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { updateAppointment } = useAppointmentContext();
  // Ensure socket connection
  React.useEffect(() => {
    if (user?.id) {
      connectSocket(user.id);
    }
  }, [connectSocket, user?.id]);

  const currentYearValue = new Date().getFullYear();
  const currentMonthValue = new Date().getMonth() + 1;
  const monthStart = `${currentYearValue}-${String(currentMonthValue).padStart(2, '0')}-01`;
  const monthEnd = new Date(currentYearValue, currentMonthValue, 0).toISOString().split('T')[0];

  const [filters, setFilters] = useState<AppointmentFilters>({
    dateFrom: monthStart,
    dateTo: monthEnd,
  });

  // Modal and UI state
  const [selectedAppointment, setSelectedAppointment] = useState<StaffAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [pendingRejectId, setPendingRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectLoading, setRejectLoading] = useState(false);
  const [multipleAppointmentsModal, setMultipleAppointmentsModal] = useState<StaffAppointment[] | null>(null);
  const [multipleAppointmentsDate, setMultipleAppointmentsDate] = useState<string | null>(null);
  // Track if we came from calendar modal to restore it when closing details
  const [calendarModalState, setCalendarModalState] = useState<{ appointments: StaffAppointment[]; date: string } | null>(null);
  const [rescheduleData, setRescheduleData] = useState<StaffAppointment | null>(null);

  const [viewMode, setViewMode] = useState<'card' | 'calendar'>('calendar');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  // The "Master Time Scope" (set by the Month/Year dropdown)
  const [monthRange, setMonthRange] = useState({
    dateFrom: monthStart,
    dateTo: monthEnd
  });

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments,
    setFilters: setStaffFilters
  } = useStaffAppointments(filters, { statsScope: monthRange });

  // Real-time socket updates are handled by useAppointmentSocket hook (below)

  const {
    updateStatus,
    approveAppointment,
    rejectAppointment,
    cancelAppointment,
    updateStatusWithConfirmation,
    cancelWithReason,
    rejectWithReason,
    addNotesWithInput
  } = useAppointmentManagement(UserRole.STAFF);

  // Enable real-time socket updates for staff appointments
  useAppointmentSocket(refreshAppointments);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAppointments(); // Force refresh list and stats
    } finally {
      setRefreshing(false);
    }
  }, [refreshAppointments]);

  const getStatusVariant = (status: string): 'success' | 'warning' | 'error' | 'info' | 'pending' | 'approved' | 'completed' | 'cancelled' => {
    switch (status.toUpperCase()) {
      case 'APPROVED': return 'approved';
      case 'PENDING': return 'pending';
      case 'COMPLETED': return 'completed';
      case 'CANCELLED': return 'cancelled';
      case 'REJECTED': return 'cancelled';
      default: return 'info';
    }
  };

  const formatDate = (dateString: string): string => {
    const [year, month, day] = dateString.split('-');
    const appointmentDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return appointmentDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    setSelectedAppointment(null);
  }, []);

  const handleAppointmentPress = useCallback((appointment: any) => {
    // In Card View, always open the individual appointment directly
    if (viewMode === 'card') {
      setSelectedAppointment(appointment);
      setModalVisible(true);
      return;
    }

    // Calendar View: group by day and show modal if multiple on same day
    if (appointment.appointmentDate) {
      const aptDate = appointment.appointmentDate;
      const appointmentsOnDay = appointments.filter(a => a.appointmentDate === aptDate);
      
      if (appointmentsOnDay.length > 1) {
        setMultipleAppointmentsModal(appointmentsOnDay);
        setMultipleAppointmentsDate(aptDate);
      } else if (appointmentsOnDay.length === 1) {
        setSelectedAppointment(appointmentsOnDay[0]);
        setModalVisible(true);
      }
    } else {
      setSelectedAppointment(appointment);
      setModalVisible(true);
    }
  }, [appointments, viewMode]);

  const handleAppointmentAction = useCallback(async (action: string, appointment: any) => {
    const staffAppointment = appointment as StaffAppointment;

    switch (action) {
      case 'approve':
        await approveAppointment(staffAppointment.id);
        updateAppointment(staffAppointment.id, { status: AppointmentStatus.APPROVED } as any);
        refreshAppointments();
        break;
      case 'reject':
        await rejectWithReason(staffAppointment);
        updateAppointment(staffAppointment.id, { status: AppointmentStatus.REJECTED } as any);
        refreshAppointments();
        break;
      case 'cancel':
        await cancelWithReason(staffAppointment);
        updateAppointment(staffAppointment.id, { status: AppointmentStatus.CANCELLED } as any);
        refreshAppointments();
        break;
      case 'reschedule':
        Alert.alert(
          'Reschedule Appointment',
          'This will cancel the current appointment and help you book a new one. Proceed?',
          [
            { text: 'No', style: 'cancel' },
            { 
              text: 'Yes, Reschedule', 
              onPress: async () => {
                try {
                  // Cancel the current appointment first
                  await cancelAppointment(staffAppointment.id, 'Rescheduling by staff');
                  updateAppointment(staffAppointment.id, { status: AppointmentStatus.CANCELLED } as any);
                  
                  // Open the stepper with pre-filled data
                  setRescheduleData(staffAppointment);
                  setCreateModalVisible(true);
                  refreshAppointments();
                } catch (err) {
                  showToast('Failed to initiate reschedule', 'error');
                }
              }
            }
          ]
        );
        break;
      case 'details':
        handleAppointmentPress(staffAppointment);
        break;
      case 'notes':
        await addNotesWithInput(staffAppointment);
        refreshAppointments();
        break;
    }
  }, [approveAppointment, rejectWithReason, cancelWithReason, addNotesWithInput, handleAppointmentPress, refreshAppointments, showToast, updateAppointment, updateStatusWithConfirmation]);

  const handleStatusUpdate = useCallback(async (appointmentId: string, newStatus: string, reason?: string) => {
    console.log('🔵 handleStatusUpdate triggered:', { appointmentId, newStatus, reason });
    setIsUpdatingStatus(appointmentId);
    try {
      if (newStatus === 'APPROVED') {
        await approveAppointment(appointmentId);
        updateAppointment(appointmentId, { status: AppointmentStatus.APPROVED } as any);
        showToast('Appointment approved successfully.', 'success');
        await refreshAppointments();
        handleCloseModal();
      } else if (newStatus === 'REJECTED') {
        // rejection with reason is handled via the separate ReasonPromptModal in this file or useAppointmentManagement
        // If we're coming from the details modal, let's use the local state for now to keep it simple
        setModalVisible(false);
        setPendingRejectId(appointmentId);
        setShowRejectModal(true);
      } else if (newStatus === 'CANCELLED') {
        await cancelAppointment(appointmentId, reason);
        updateAppointment(appointmentId, { status: AppointmentStatus.CANCELLED } as any);
        showToast('Appointment cancelled successfully.', 'success');
        await refreshAppointments();
        handleCloseModal();
      } else if (newStatus === 'RESCHEDULED') {
        const apt = selectedAppointment || appointments.find(a => a.id === appointmentId);
        if (!apt) return;
        
        Alert.alert(
          'Reschedule Appointment',
          'This will cancel the current appointment and help you book a new one. Proceed?',
          [
            { text: 'No', style: 'cancel' },
            { 
              text: 'Yes, Reschedule', 
              onPress: async () => {
                try {
                  setModalVisible(false);
                  await cancelAppointment(appointmentId, 'Rescheduling by staff');
                  updateAppointment(appointmentId, { status: AppointmentStatus.CANCELLED } as any);
                  
                  // Open stepper
                  setRescheduleData(apt as StaffAppointment);
                  setCreateModalVisible(true);
                  refreshAppointments();
                } catch (err) {
                  showToast('Failed to initiate reschedule', 'error');
                }
              }
            }
          ]
        );
      } else {
        await updateStatus(appointmentId, newStatus as any);
        updateAppointment(appointmentId, { status: newStatus as AppointmentStatus } as any);
        showToast(`Status updated to ${newStatus.toLowerCase()} successfully.`, 'success');
        await refreshAppointments();
        handleCloseModal();
      }
    } catch (error) {
      // Error handled by hook
    } finally {
      setIsUpdatingStatus(null);
    }
  }, [approveAppointment, cancelAppointment, updateStatus, handleCloseModal, refreshAppointments, showToast, updateAppointment]);

  const handleFiltersChange = useCallback((newFilters: AppointmentFilters) => {
    setFilters(newFilters);
  }, []);

  const handleViewModeChange = useCallback((mode: 'card' | 'calendar') => {
    setViewMode(mode);
    if (mode === 'calendar') {
      // Clear status filter so all statuses show on calendar, 
      // and ensure the current month range is applied
      setFilters(prev => ({ 
        ...prev, 
        status: undefined,
        dateFrom: monthRange.dateFrom,
        dateTo: monthRange.dateTo,
      }));
    }
  }, [monthRange]);

  const handleMonthYearChange = useCallback((month: number, year: number) => {
    setCurrentMonth(month);
    setCurrentYear(year);

    let dateFrom = '';
    let dateTo = '';

    if (month === -1) {
      // All Months - Use broad historical range for overall totals
      dateFrom = '2000-01-01';
      dateTo = '2099-12-31';
    } else {
      const monthStr = String(month + 1).padStart(2, '0');
      dateFrom = `${year}-${monthStr}-01`;
      dateTo = new Date(year, month + 1, 0).toISOString().split('T')[0];
    }

    const newRange = { dateFrom, dateTo };
    setMonthRange(newRange);
    setFilters(prev => ({ ...prev, ...newRange }));
  }, []);

  const handleStatPress = useCallback((key: string) => {
    // Keep current view mode instead of resetting to card view

    switch (key) {
      case 'today':
        const now = new Date();
        const y = now.getFullYear();
        const m = now.getMonth();
        const todayStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        // JUMP CONTEXT: When clicking Today, jump the "Master Scope" to the current month
        // This ensures Stats Header reflects March Totals, not January's or Today-only.
        const monthStartToday = `${y}-${String(m + 1).padStart(2, '0')}-01`;
        const monthEndToday = new Date(y, m + 1, 0).toISOString().split('T')[0];
        const todayMonthRange = { dateFrom: monthStartToday, dateTo: monthEndToday };

        // Sync the dropdown indicators too
        setCurrentMonth(m);
        setCurrentYear(y);
        setMonthRange(todayMonthRange);

        setFilters({
          status: undefined,
          dateFrom: todayStr,
          dateTo: todayStr
        });
        break;
      case 'pending':
        setFilters(prev => ({ ...prev, status: AppointmentStatus.PENDING, ...monthRange }));
        break;
      case 'approved':
        setFilters(prev => ({ ...prev, status: AppointmentStatus.APPROVED, ...monthRange }));
        break;
      case 'completed':
        setFilters(prev => ({ ...prev, status: AppointmentStatus.COMPLETED, ...monthRange }));
        break;
      case 'rejected':
      case 'rejected,cancelled':
        setFilters(prev => ({ ...prev, status: 'REJECTED,CANCELLED', ...monthRange }));
        break;
      case 'noshow':
        setFilters(prev => ({ ...prev, status: AppointmentStatus.NO_SHOW, ...monthRange }));
        break;
      case 'total':
        setFilters(prev => ({ ...prev, status: undefined, ...monthRange }));
        break;
      default:
        break;
    }
  }, [monthRange]);

  const handleCreateAppointment = () => {
    setCreateModalVisible(true);
  };

  return (
    <View
      style={[styles.container, { paddingTop: Platform.OS !== 'web' ? Math.max(insets.top, 0) : 0 }]}
      {...(Platform.OS === 'web' ? { className: 'staff-appointments-root' } as any : {})}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .staff-appointments-root {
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
          {/* ── Header & Stats Wrapper ── */}
          <View style={styles.headerStatsContainer}>
            {/* ── Header ── */}
            <View style={styles.headerTop}>
              <View>
                <Text style={styles.pageTitle}>Appointments</Text>
                <Text style={styles.pageSubtitle}>Manage your appointments</Text>
              </View>
              <View style={styles.dateBadge}>
                <Calendar size={12} {...({ color: '#3B82F6' } as any)} />
                <Text style={styles.dateBadgeText}>
                  {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </Text>
              </View>
            </View>

            {/* Stats Overview */}
            <AppointmentStats
              stats={stats}
              loading={loading}
              userRole={UserRole.STAFF}
              variant="compact"
              onStatPress={viewMode === 'card' ? handleStatPress : undefined}
              activeTab={
                filters.status === AppointmentStatus.PENDING ? 'pending' :
                  filters.status === AppointmentStatus.APPROVED ? 'approved' :
                    filters.status === AppointmentStatus.COMPLETED ? 'completed' :
                      filters.status === AppointmentStatus.NO_SHOW ? 'noshow' :
                        filters.status === 'REJECTED,CANCELLED' ? 'rejected,cancelled' :
                          (filters.status === undefined && filters.dateFrom === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}` && filters.dateTo === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`) ? 'today' :
                            (!filters.status && filters.dateFrom === monthStart && filters.dateTo === monthEnd) ? 'total' :
                              'other'
              }
            />
          </View>

          {/* ── Persistence Filters Section ── */}
          <View style={styles.fixedFilters}>
            <AppointmentFiltersComponent
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onReset={() => setFilters({
                status: AppointmentStatus.PENDING,
                dateFrom: monthStart,
                dateTo: monthEnd,
              })}
              loading={loading}
              userRole={UserRole.STAFF}
              onViewModeChange={handleViewModeChange}
              onMonthYearChange={handleMonthYearChange}
              onCreateAppointment={handleCreateAppointment}
              viewMode={viewMode}
            />
          </View>

          {/* Appointments View Container */}
          <View style={styles.viewContainer}>
            {viewMode === 'card' ? (
              <AppointmentList
                appointments={appointments}
                loading={loading}
                onAppointmentPress={(appointment) => handleAppointmentPress(appointment as StaffAppointment)}
                refreshing={refreshing}
                onRefresh={handleRefresh}
                onAppointmentAction={handleAppointmentAction}
                userRole={UserRole.STAFF}
                variant="list"
                emptyMessage="No appointments found"
                showFilters={false}
                filters={filters}
                onFiltersChange={handleFiltersChange}
                onCreateAppointment={handleCreateAppointment}
                onViewModeChange={handleViewModeChange}
                onMonthYearChange={handleMonthYearChange}
              />
            ) : (
              <AppointmentCalendar
                appointments={appointments}
                onAppointmentPress={(apt) => handleAppointmentPress(apt as StaffAppointment)}
                userRole={UserRole.STAFF}
                loading={loading}
                currentMonth={currentMonth}
                currentYear={currentYear}
              />
            )}
          </View>
        </View>
      </View>

      {/* Multiple Appointments Modal */}
      <MultipleAppointmentsModal
        visible={multipleAppointmentsModal !== null}
        appointments={multipleAppointmentsModal as any}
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
          setSelectedAppointment(apt as StaffAppointment);
          setModalVisible(true);
        }}
      />

      {/* Appointment Details Modal */}
      <AppointmentDetailsModal
        appointment={selectedAppointment}
        visible={modalVisible}
        onClose={() => {
          handleCloseModal();
          // If we came from calendar modal, restore it
          if (calendarModalState) {
            setMultipleAppointmentsModal(calendarModalState.appointments);
            setMultipleAppointmentsDate(calendarModalState.date);
            setCalendarModalState(null);
          }
        }}
        onStatusUpdate={handleStatusUpdate}
        isUpdatingStatus={isUpdatingStatus}
      />

      {/* Create Flow - Full Screen (like patient side, no modal) */}
      <PatientInfoStepper
        mode="appointment"
        visible={createModalVisible}
        rescheduleData={rescheduleData}
        onSuccess={() => {
          handleRefresh();
          setCreateModalVisible(false);
          setRescheduleData(null);
        }}
        onClose={() => {
          setCreateModalVisible(false);
          setRescheduleData(null);
        }}
      />

      <ReasonPromptModal
        visible={showRejectModal}
        title="Reject Appointment"
        description="Are you sure you want to reject this appointment?"
        placeholder="Reason (optional)"
        confirmLabel="Reject"
        loading={rejectLoading}
        onCancel={() => {
          setShowRejectModal(false);
          setRejectReason('');
          setPendingRejectId(null);
        }}
        onSubmit={async (reason: string) => {
          if (!pendingRejectId) return;
          setRejectLoading(true);
          try {
            await rejectAppointment(pendingRejectId, reason || 'Rejected by staff');
            updateAppointment(pendingRejectId, { status: AppointmentStatus.REJECTED } as any);
            showToast('Appointment rejected successfully.', 'success');
            setShowRejectModal(false);
            setRejectReason('');
            setPendingRejectId(null);
            setPendingRejectId(null);
            await refreshAppointments();
            handleCloseModal();
          } catch (err) {
            // Already handled in handleAction
          } finally {
            setRejectLoading(false);
          }
        }}
      />


    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: StaffTheme.colors.background,
  },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
  },
  webInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
    alignSelf: 'center',
  },
  nativeOuter: {
    flex: 1,
    width: '100%',
  },
  nativeInner: {
    flex: 1,
    width: '100%',
  },

  /* Header & Stats Container */
  headerStatsContainer: {
    backgroundColor: StaffTheme.colors.cardBackground,
    borderRadius: 16,
    marginHorizontal: Platform.OS === 'web' ? 16 : 13,
    marginTop: 6,
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
    paddingTop: 8,
    paddingBottom: 4,
  },

  /* Header */
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Platform.OS === 'web' ? 16 : 14,
    marginBottom: 8,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: StaffTheme.colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 0,
  },
  pageSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Platform.OS === 'web' ? 16 : 14,
    marginBottom: 8,
    marginTop: 6,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 6,
  },
  dateBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B82F6',
  },


  fixedFilters: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingBottom: 0,
    marginHorizontal: Platform.OS === 'web' ? 16 : 13,
    zIndex: 1000,
    elevation: 10,
  },

  listContent: {
    paddingBottom: StaffTheme.spacing.xl,
  },
  viewContainer: {
    flex: 1,
    position: 'relative',
    zIndex: 1,
  },
  contentWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flex: 1,
  },
  hiddenView: {
    opacity: 0,
    pointerEvents: 'none',
    zIndex: -1,
    ...(Platform.OS === 'web' ? { display: 'none' } : {}),
  },
});