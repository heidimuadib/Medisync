import React, { useCallback, useMemo, useEffect, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { usePatient } from '../../../context/PatientContext';
import ProfileCompletionModal from '../sharedUI/dashboard/mobileUI/ProfileCompletionModal';
import PatientSelectorModal from '../../sharedprofile/PatientSelectorModal';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import { secureStorage } from '../../../utils/secureStorage';
import {
  PatientAppointment,
  BaseAppointment,
  UserRole,
  AppointmentStatus,
  useAppointmentHandlers,
  useAppointmentSocket
} from '../../shared_appointments';
import { useAppointmentContext } from '../../shared_appointments/context/AppointmentContext';
import { useAppointmentsQuery } from '../../shared_appointments/hooks/useAppointmentsQuery';
import { useToast } from '../../../context/ToastContext';
import {
  AppointmentList,
  AppointmentStatsComponent as PatientAppointmentStats,
  RescheduleModal,
} from '../../shared_appointments';
import AppointmentCalendar from '../../shared_appointments/ui/shared/AppointmentCalendar';
// Replace AppointmentTabs with custom View Toggle below
import { FloatingAppointmentAction } from '../../shared_appointments';
import AppointmentDetailsModal from '../../shared_appointments/ui/patient/AppointmentDetailsModal';
import { appointmentService } from '../../shared_appointments/services/appointment.service';
import { prefetchDoctors } from '../../shared_appointments/hooks/useDoctorsQuery';

export default function AppointmentsScreenBase() {
  // Prefetch doctors data when screen mounts (lightweight, instant categories & cards)
  useEffect(() => {
    prefetchDoctors();
  }, []);
  
  const navigation = useNavigation();
  const { user, setUserState } = useAuth();
  const { showToast } = useToast();
  const { patients, hasMultiplePatients } = usePatient();
  const selfPatientId = useMemo(() => patients.find(p => p.relationship_to_user === 'SELF')?.id, [patients]);
  const { updateAppointment } = useAppointmentContext();
  
  // Modal state
  const [selectedAppointment, setSelectedAppointment] = useState<PatientAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPatientSelector, setShowPatientSelector] = useState(false);
  const [selectedPatientForBooking, setSelectedPatientForBooking] = useState<any>(null);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [rescheduleData, setRescheduleData] = useState<PatientAppointment | null>(null);
  const [isRescheduling, setIsRescheduling] = useState(false);
  
  // Modern unified state for filters and views
  const [viewMode, setViewMode] = useState<'card' | 'calendar'>('calendar');
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [filters, setFilters] = useState<any>({ 
    status: undefined,
    showUpcoming: false,
    showPast: false,
    dateFrom: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`,
    dateTo: new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]
  });
  const [refreshing, setRefreshing] = useState(false);

  // Default to pending but allow tracking of active visually
  const [activeStat, setActiveStat] = useState<string>('all');
  const { handleAppointmentPress, handleAppointmentAction: baseHandleAppointmentAction } = useAppointmentHandlers();

  const handleAppointmentAction = useCallback((action: string, appointment: BaseAppointment) => {
    if (action === 'reschedule') {
      setRescheduleData(appointment as PatientAppointment);
      setShowRescheduleModal(true);
    } else {
      baseHandleAppointmentAction(action, appointment);
    }
  }, [baseHandleAppointmentAction]);

  // Enable real-time socket updates
  useAppointmentSocket();

  // Use React Query-based hook with interactive filter state
  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments,
    loadMoreAppointments,
    hasMore,
    isRefreshing
  } = useAppointmentsQuery(filters);

  const handleRefresh = useCallback(() => {
    refreshAppointments();
  }, [refreshAppointments]);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading) {
      loadMoreAppointments();
    }
  }, [hasMore, loading, loadMoreAppointments]);

  const ensureProfileComplete = useCallback(async (): Promise<boolean> => {
    try {
      const token = await secureStorage.getItem('access_token');
      const { data } = await axios.get(getApiUrl('/auth/me'), { headers: { Authorization: `Bearer ${token}` } });
      if (data?.profile_completed) {
        setUserState?.(data);
        return true;
      }
    } catch (error) {
      console.warn('[Appointments] profile check failed, defaulting to incomplete');
    }
    setShowProfileModal(true);
    return false;
  }, [setUserState]);

  const handleBookNewAppointment = useCallback(async () => {
    const isComplete = await ensureProfileComplete();
    if (!isComplete) return;

    if (hasMultiplePatients()) {
      setShowPatientSelector(true);
    } else {
      navigation.navigate('PatientBooking' as never, { onBookingSuccess: () => refreshAppointments(false) });
    }
  }, [ensureProfileComplete, hasMultiplePatients, navigation, refreshAppointments]);

  const handlePatientSelect = useCallback((patient: any) => {
    setSelectedPatientForBooking(patient);
    setShowPatientSelector(false);
    navigation.navigate('PatientBooking' as never, { 
      onBookingSuccess: () => refreshAppointments(false),
      selectedPatient: patient 
    });
  }, [navigation, refreshAppointments]);

  // Modal handlers
  const handleAppointmentModalPress = useCallback((appointment: BaseAppointment) => {
    setSelectedAppointment(appointment as PatientAppointment);
    setModalVisible(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    setSelectedAppointment(null);
  }, []);

  const handleStatusUpdate = useCallback(async (appointmentId: string, newStatus: string, reason?: string) => {
    setIsUpdatingStatus(appointmentId);
    try {
      if (newStatus === 'CANCELLED') {
        if (!reason || !reason.trim()) {
          setIsUpdatingStatus(null);
          return;
        }
        // OPTIMISTIC UPDATE: Update local status immediately so the user doesn't see it linger
        updateAppointment(appointmentId, { status: AppointmentStatus.CANCELLED });
        handleCloseModal();
        
        await appointmentService.cancelPatientAppointment(appointmentId, reason);
        showToast('Appointment cancelled successfully.', 'success');
        // Silent refresh in background
        refreshAppointments();
      }
    } catch (error: any) {
      console.error('Error updating appointment status:', error);
      showToast(error.message || 'Failed to cancel appointment.', 'error');
    } finally {
      setIsUpdatingStatus(null);
    }
  }, [refreshAppointments, handleCloseModal, showToast]);

  const handleReschedulePatient = useCallback(async (newDate: string) => {
    if (!rescheduleData) return;
    
    setIsRescheduling(true);
    try {
      await appointmentService.rescheduleAppointment(rescheduleData.id, newDate, '');
      updateAppointment(rescheduleData.id, { 
        status: AppointmentStatus.PENDING,
        appointmentDate: newDate 
      });
      showToast('Appointment rescheduled successfully. Pending approval.', 'success');
      await refreshAppointments();
      setShowRescheduleModal(false);
    } catch (error: any) {
      showToast(error.message || 'Failed to reschedule appointment.', 'error');
    } finally {
      setIsRescheduling(false);
    }
  }, [rescheduleData, updateAppointment, refreshAppointments, showToast]);

  const handleStatPress = useCallback((key: any) => {
    setActiveStat(key);
    let newStatus = '';
    let showPast = false;
    
    if (key === 'pending') {
      newStatus = AppointmentStatus.PENDING;
    } else if (key === 'approved') {
      newStatus = AppointmentStatus.APPROVED;
    } else if (key === 'completed') {
      newStatus = AppointmentStatus.COMPLETED;
      showPast = true;
    } else if (key === 'cancelled') {
      newStatus = 'CANCELLED,REJECTED,NO_SHOW';
      showPast = true;
    } else if (key === 'missed') { 
      newStatus = 'NO_SHOW'; 
      showPast = true;
    }
    
    setFilters((prev: any) => ({ ...prev, status: newStatus, showPast }));
  }, []);

  const handleMonthYearChange = useCallback((month: number, year: number) => {
    setSelectedMonth(month);
    setSelectedYear(year);
    
    if (month === -1) {
      // All Time
      setFilters((prev: any) => ({
        ...prev,
        dateFrom: undefined,
        dateTo: undefined
      }));
      return;
    }

    const monthStr = String(month + 1).padStart(2, '0');
    const firstDay = `${year}-${monthStr}-01`;
    const lastDay = new Date(year, month + 1, 0).toISOString().split('T')[0];
    
    setFilters((prev: any) => ({
      ...prev,
      dateFrom: firstDay,
      dateTo: lastDay
    }));
  }, []);

  const handleFiltersChange = useCallback((newFilters: any) => {
    setFilters(newFilters);
  }, []);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error loading appointments: {error.message}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerArea}>
        <PatientAppointmentStats
          stats={stats}
          loading={loading}
          variant="detailed"
          userRole={UserRole.PATIENT}
          onStatPress={viewMode === 'card' ? handleStatPress : undefined}
          month={selectedMonth}
          year={selectedYear}
          onMonthYearChange={handleMonthYearChange}
          activeTab={activeStat}
        />
      </View>
      
      {/* Filter and View Toggle Container */}
      <View style={styles.filterContainer}>
        <View style={styles.viewHeaderRow}>
          <View style={styles.viewToggleTrack}>
            <TouchableOpacity 
              style={[styles.viewToggleButton, viewMode === 'card' && styles.viewToggleActive]} 
              onPress={() => setViewMode('card')}
              activeOpacity={0.8}
            >
              <Text style={[styles.viewToggleText, viewMode === 'card' && styles.viewToggleTextActive]}>Card View</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.viewToggleButton, viewMode === 'calendar' && styles.viewToggleActive]} 
              onPress={() => {
                setViewMode('calendar');
                setActiveStat('all');
                const monthStr = String(selectedMonth + 1).padStart(2, '0');
                const firstDay = `${selectedYear}-${monthStr}-01`;
                const lastDay = new Date(selectedYear, selectedMonth + 1, 0).toISOString().split('T')[0];
                handleFiltersChange({
                  ...filters,
                  status: undefined,
                  showUpcoming: false,
                  showPast: false,
                  dateFrom: firstDay,
                  dateTo: lastDay
                });
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.viewToggleText, viewMode === 'calendar' && styles.viewToggleTextActive]}>Calendar View</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.addButtonInline}
            onPress={handleBookNewAppointment}
            activeOpacity={0.85}
          >
            <Text style={styles.addButtonInlineText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.contentArea}>
        {viewMode === 'card' ? (
          <AppointmentList
            appointments={appointments || []}
            loading={loading}
            onAppointmentPress={handleAppointmentModalPress}
            onAppointmentAction={handleAppointmentAction}
            showFilters={false}
            filters={filters as any}
            onFiltersChange={handleFiltersChange}
            variant="list"
            refreshing={refreshing}
            onRefresh={handleRefresh}
            onEndReached={handleLoadMore}
            activeTab={activeStat}
          />
        ) : (
          <View style={styles.calendarWrapper}>
             <AppointmentCalendar
                appointments={appointments || []}
                onAppointmentPress={(apt: any) => handleAppointmentModalPress(apt as PatientAppointment)}
                userRole={UserRole.PATIENT}
                loading={loading}
                currentMonth={selectedMonth}
                currentYear={selectedYear}
              />
          </View>
        )}
      </View>


      
      <AppointmentDetailsModal
        appointment={selectedAppointment}
        visible={modalVisible}
        onClose={handleCloseModal}
        onStatusUpdate={handleStatusUpdate}
        isUpdatingStatus={isUpdatingStatus}
        onReschedule={(appt) => {
          handleCloseModal();
          setRescheduleData(appt as PatientAppointment);
          setShowRescheduleModal(true);
        }}
      />
      
      {/* Profile Completion Modal */}
      <ProfileCompletionModal
        visible={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        actionType="booking"
        onCompleteProfile={() => {
          setShowProfileModal(false);
          navigation.navigate('PatientProfileSettingsScreen' as never, selfPatientId ? { patientId: selfPatientId } as never : undefined as never);
        }}
      />

      {/* Patient Selector Modal */}
      <PatientSelectorModal
        visible={showPatientSelector}
        onClose={() => setShowPatientSelector(false)}
        onSelectPatient={handlePatientSelect}
        title="Book Appointment"
        subtitle="Choose which patient to book the appointment for"
      />

      <RescheduleModal
        visible={showRescheduleModal}
        onClose={() => setShowRescheduleModal(false)}
        appointment={rescheduleData}
        onReschedule={handleReschedulePatient}
        loading={isRescheduling}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8',
  },
  headerArea: {
    paddingHorizontal: 8,
    paddingBottom: 4,
    paddingTop: Platform.OS === 'ios' ? 20 : 35,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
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
    marginBottom: 16,
  },
  filterContainer: {
    backgroundColor: '#FAFBFC',
    borderRadius: 16,
    marginHorizontal: 10,
    marginBottom: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  viewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  viewToggleTrack: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#EFF1F3',
    borderRadius: 10,
    padding: 3,
    marginRight: 10,
  },
  viewToggleButton: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  viewToggleActive: {
    backgroundColor: '#ffffff',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  viewToggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  viewToggleTextActive: {
    color: '#3b82f6',
    fontWeight: '800',
  },
  addButtonInline: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonInlineText: {
    fontSize: 20,
    color: '#ffffff',
    fontWeight: '600',
    marginTop: -2,
  },
  contentArea: {
    flex: 1,
  },
  calendarWrapper: {
    flex: 1,
  },
});