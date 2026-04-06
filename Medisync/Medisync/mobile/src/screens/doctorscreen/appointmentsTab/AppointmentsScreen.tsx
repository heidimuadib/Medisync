import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, Platform, useWindowDimensions, InteractionManager } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDoctorAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentManagement } from '../../shared_appointments/hooks/useAppointmentActions';
import { useAppointmentSocket } from '../../shared_appointments/hooks/useAppointmentSocket';
import {
  DoctorAppointment,
  BaseAppointment,
  UserRole,
  AppointmentFilters as AppointmentFiltersHook,
  DoctorAppointmentFilters as AppointmentFiltersType
} from '../../shared_appointments/types/appointment.types';
import { isMobile } from '../../shared_appointments/theme';
import AppointmentList from '../../shared_appointments/ui/shared/AppointmentList';
import AppointmentStats from '../../shared_appointments/ui/shared/AppointmentStats';
import AppointmentFiltersComponent from '../../shared_appointments/ui/shared/AppointmentFilters';
import AppointmentCalendar from '../../shared_appointments/ui/shared/AppointmentCalendar';
import { Calendar } from 'lucide-react-native';
import { AppointmentDetailsModal } from '../../shared_appointments/ui/doctor';
import MultipleAppointmentsModal from '../../shared_appointments/ui/shared/MultipleAppointmentsModal';
import { useAuth } from '../../../context/AuthContext';
import { appointmentService } from '../../shared_appointments/services/appointment.service';

export default function AppointmentsScreen() {
  const { user } = useAuth();
  const { height: screenHeight } = useWindowDimensions();
  const doctorDisplayName = React.useMemo(() => {
    const first = (user as any)?.first_name?.trim() || '';
    const last = (user as any)?.last_name?.trim() || '';
    const full = `${first} ${last}`.trim();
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
  const [viewMode, setViewMode] = useState<'card' | 'calendar'>('calendar');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [selectedAppointment, setSelectedAppointment] = useState<DoctorAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [multipleAppointmentsModal, setMultipleAppointmentsModal] = useState<DoctorAppointment[] | null>(null);
  const [multipleAppointmentsDate, setMultipleAppointmentsDate] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);
  // Track if we came from calendar modal to restore it when closing details
  const [calendarModalState, setCalendarModalState] = useState<{ appointments: DoctorAppointment[]; date: string } | null>(null);
  const insets = useSafeAreaInsets();

  // Calculate modal height for native
  const modalHeight = Platform.OS === 'web'
    ? '85%'
    : Math.min(screenHeight * 0.85, screenHeight - 100);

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
    cancelWithReason,
    getAvailableActions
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
    // Check if this was a calendar day click (using special flags from AppointmentCalendar)
    const anyApt = appointment as any;
    if (anyApt._isMultipleAppointments && anyApt._allAppointments) {
      setMultipleAppointmentsModal(anyApt._allAppointments);
      setMultipleAppointmentsDate(appointment.appointmentDate);
      return;
    }

    // Normal single appointment press from list or solo calendar entry
    setSelectedAppointment(appointment as DoctorAppointment);
    setModalVisible(true);
  }, []);

  const handleAppointmentAction = useCallback((action: string, appointment: BaseAppointment) => {
    const doctorAppointment = appointment as DoctorAppointment;
    switch (action) {
      case 'start':
        updateStatusWithConfirmation(doctorAppointment, 'IN_PROGRESS' as any);
        break;
      case 'complete':
        updateStatusWithConfirmation(doctorAppointment, 'COMPLETED' as any);
        break;
      case 'cancel':
        cancelWithReason(doctorAppointment);
        break;
      case 'notes':
        addNotesWithInput(doctorAppointment);
        break;
      default:
        console.log('Unknown action:', action);
    }
  }, [updateStatusWithConfirmation, cancelWithReason, addNotesWithInput]);

  const handleStatusUpdate = useCallback(async (appointmentId: string, newStatus: string, reason?: string) => {
    setIsUpdatingStatus(appointmentId);
    try {
      await updateStatusWithConfirmation(
        appointments.find(a => a.id === appointmentId) as DoctorAppointment,
        newStatus as any
      );
      if (newStatus === 'CANCELLED' || newStatus === 'COMPLETED') {
        setModalVisible(false);
        setSelectedAppointment(null);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update appointment status');
    } finally {
      setIsUpdatingStatus(null);
    }
  }, [updateStatusWithConfirmation, appointments]);

  const handleAddNotes = useCallback(async (appointmentId: string, notes: string) => {
    setIsUpdatingStatus(appointmentId);
    try {
      await appointmentService.addDoctorNotes(appointmentId, notes);
      // Refresh appointments to show updated notes
      await refreshAppointments();
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to add notes');
    } finally {
      setIsUpdatingStatus(null);
    }
  }, [refreshAppointments]);

  const handleFiltersChange = useCallback((newFilters: AppointmentFiltersType) => {
    setFilters(newFilters);
  }, []);

  const handleStatPress = useCallback((statusKey: string) => {
    let strictStatus: string | undefined = undefined;
    switch (statusKey.toLowerCase()) {
      case 'upcoming': 
      case 'sched': 
        strictStatus = 'SCHEDULED,APPROVED'; break; 
      case 'completed':
      case 'done': 
        strictStatus = 'COMPLETED'; break;
      case 'noshow': 
        strictStatus = 'NO_SHOW'; break;
      case 'rejected': 
        strictStatus = 'REJECTED'; break;
      case 'cancelled': 
        strictStatus = 'CANCELLED'; break;
      case 'total':
      case 'all':
      default:
        strictStatus = undefined;
    }

    setFilters(prev => ({ ...prev, status: strictStatus }));

    // Auto-switch to card view to see the filtered list instantly
    if (viewMode !== 'card') {
      setViewMode('card');
    }
  }, [viewMode]);

  const handleViewModeChange = useCallback((mode: 'card' | 'calendar') => {
    // Instant view mode change - no delay
    setViewMode(mode);
    if (mode === 'calendar') {
      setFilters(prev => ({ 
        ...prev, 
        status: '', // Use empty string for "All" instead of long CSV
        showPast: true 
      }));
    }
  }, []);

  const handleMonthYearChange = useCallback((month: number, year: number) => {
    setCurrentMonth(month);
    setCurrentYear(year);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading) {
      loadMoreAppointments();
    }
  }, [hasMore, loading, loadMoreAppointments]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error.message}</Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { paddingTop: Platform.OS !== 'web' ? (insets?.top ? Math.max(insets.top, 8) : 8) : 0 }
      ]}
      {...(Platform.OS === 'web' ? { className: 'doctor-appointments-root' } as any : {})}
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
          {/* ── Stats Wrapper ── */}
          <View style={styles.headerStatsContainer}>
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
              variant="compact"
              userRole={UserRole.DOCTOR}
              doctorName={doctorDisplayName}
              onStatPress={viewMode === 'card' ? handleStatPress : undefined}
              activeTab={
                loading ? 'total' :
                  filters.status === 'SCHEDULED' ? 'upcoming' :
                    filters.status === 'SCHEDULED,APPROVED' ? 'upcoming' :
                      filters.status === 'COMPLETED' ? 'completed' :
                        filters.status === 'NO_SHOW' ? 'noshow' :
                          filters.status === 'REJECTED' ? 'rejected' :
                            filters.status === 'CANCELLED' ? 'cancelled' :
                              (!filters.status || filters.status === '' || filters.status === 'total') ? 'total' :
                                'other'
              }
            />
          </View>

          {/* Fixed Filters Section */}
          <View style={styles.fixedFilters}>
            <AppointmentFiltersComponent
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onReset={() => setFilters({})}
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
                refreshing={refreshing}
                onRefresh={handleRefresh}
                onEndReached={handleLoadMore}
                userRole={UserRole.DOCTOR}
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
            modalHeight={typeof modalHeight === 'number' ? modalHeight : undefined}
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
            onStatusUpdate={handleStatusUpdate}
            onAddNotes={handleAddNotes}
            isUpdatingStatus={isUpdatingStatus}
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
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
    paddingTop: 10,
    paddingBottom: 8,
    zIndex: 999, // Ensure absolute top for interaction
  },

  /* Header */
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 0,
    marginBottom: 8,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1e293b',
    letterSpacing: -0.5,
    marginBottom: 0,
  },
  pageSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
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
    // Fully remove from layout tree to prevent touch interception on Android/iOS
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Platform.OS === 'web' ? 24 : 16,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: Platform.OS === 'web' ? 28 : 20,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 800 : '95%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 32,
    elevation: 16,
    ...(Platform.OS === 'web' ? { display: 'flex' } : {}),
    flexDirection: 'column',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 2,
    borderBottomColor: '#F1F5F9',
    flexShrink: 0,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerIcon: {
    fontSize: 24,
  },
  headerTextContainer: {
    flex: 1,
  },
  modalTitle: {
    fontSize: Platform.OS === 'web' ? 28 : 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  modalSubtitle: {
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '500',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  closeButtonText: {
    fontSize: 20,
    color: '#6B7280',
    fontWeight: '600',
    lineHeight: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    flexShrink: 0,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  appointmentList: {
    flex: 1,
    minHeight: 200,
  },
  appointmentListContent: {
    paddingBottom: 20,
    paddingTop: 4,
    flexGrow: 1,
  },
  timelineContainer: {
    paddingRight: 8,
    paddingTop: 4,
  },
  timelineCard: {
    flexDirection: 'row',
    marginBottom: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    minHeight: 100,
  },
  timelineLeft: {
    width: 70,
    alignItems: 'center',
    marginRight: 16,
    position: 'relative',
    paddingTop: 4,
  },
  timeBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
  },
  timeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  timelineDotInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E5E7EB',
    marginTop: 8,
    minHeight: 60,
  },
  timelineContent: {
    flex: 1,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  timelinePatientName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    marginRight: 12,
  },
  timelineStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  timelineStatusText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timelineReason: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
    marginBottom: 8,
  },
  timelineFooter: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  timelineAction: {
    fontSize: 12,
    color: '#3B82F6',
    fontWeight: '600',
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 15,
    color: '#9CA3AF',
    fontWeight: '500',
  },
});

