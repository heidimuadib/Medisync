import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, Platform } from 'react-native';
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
import { useAuth } from '../../../context/AuthContext';

export default function AppointmentsScreen() {
  const { user } = useAuth();
  const doctorDisplayName = React.useMemo(() => {
    const first = (user as any)?.first_name?.trim() || '';
    const last = (user as any)?.last_name?.trim() || '';
    const full = `${first} ${last}`.trim();
    const alreadyHasPrefix = /^dr\.?\s/i.test(full);
    return full ? (alreadyHasPrefix ? full : `Dr. ${full}`) : 'Doctor';
  }, [user]);
  const [filters, setFilters] = useState<AppointmentFiltersType>({});
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<'card' | 'calendar'>('card');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const insets = useSafeAreaInsets();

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
    const doctorAppointment = appointment as DoctorAppointment;
    
    // Check if this is multiple appointments from calendar
    if ((appointment as any)._isMultipleAppointments && (appointment as any)._allAppointments) {
      const allAppointments = (appointment as any)._allAppointments as DoctorAppointment[];
      const appointmentCount = allAppointments.length;
      
      if (appointmentCount === 1) {
        // Single appointment - show details
        showSingleAppointmentDetails(allAppointments[0]);
      } else {
        // Multiple appointments - show list
        const appointmentList = allAppointments.map((apt, index) => {
          const time = apt.appointmentDate || 'No date';
          const status = apt.status;
          const patientName = `${apt.patient.firstName} ${apt.patient.lastName}`;
          return `${index + 1}. ${patientName} - ${time} (${status})`;
        }).join('\n');
        
        Alert.alert(
          `Appointments for ${doctorAppointment.appointmentDate}`,
          `Found ${appointmentCount} appointment(s):\n\n${appointmentList}`,
          [
            { text: 'Close', style: 'cancel' },
            { text: 'View All', onPress: () => {
              // Switch to card view to show all appointments
              setViewMode('card');
            }}
          ]
        );
      }
    } else {
      // Single appointment from list
      showSingleAppointmentDetails(doctorAppointment);
    }
  }, [addNotesWithInput]);

  const showSingleAppointmentDetails = useCallback((doctorAppointment: DoctorAppointment) => {
    const dob = (doctorAppointment.patient as any)?.dateOfBirth;
    const gender = (doctorAppointment.patient as any)?.gender;
    const address = (doctorAppointment.patient as any)?.address;
    const calcAge = (d?: string) => {
      if (!d) return undefined;
      const dt = new Date(d);
      if (isNaN(dt.getTime())) return undefined;
      const now = new Date();
      let age = now.getFullYear() - dt.getFullYear();
      const m = now.getMonth() - dt.getMonth();
      if (m < 0 || (m === 0 && now.getDate() < dt.getDate())) age--;
      return age;
    };
    const age = calcAge(dob);
    const shortAddress = address && address.length > 40 ? `${address.slice(0, 37)}...` : address;
    const metaParts: string[] = [];
    if (typeof age === 'number') metaParts.push(`${age}y`);
    if (gender) metaParts.push(String(gender));
    if (shortAddress) metaParts.push(shortAddress);
    const compactMeta = metaParts.length ? `\n${metaParts.join(' • ')}` : '';

    let detailReason;
    if (doctorAppointment.status === 'CANCELLED') {
      let reasonText = doctorAppointment.notes || 'No reason specified';
      let cancelledBy = '';
      if (reasonText.match(/by staff/i)) cancelledBy = '(Cancelled by STAFF)';
      else if (reasonText.match(/by patient/i)) cancelledBy = '(Cancelled by PATIENT)';
      detailReason = `Cancellation Reason: ${reasonText} ${cancelledBy}`;
    } else {
      detailReason = `Reason: ${doctorAppointment.reasonForVisit || 'Not specified'}`;
    }

    Alert.alert(
      'Appointment Details',
      `Patient: ${doctorAppointment.patient.firstName} ${doctorAppointment.patient.lastName}\n` +
      `Date: ${doctorAppointment.appointmentDate}\n` +
      `Status: ${doctorAppointment.status}\n` +
      `${detailReason}` +
      compactMeta,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'Add Notes', onPress: () => addNotesWithInput(doctorAppointment) }
      ]
    );
  }, [addNotesWithInput]);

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

  const handleFiltersChange = useCallback((newFilters: AppointmentFiltersType) => {
    setFilters(newFilters);
  }, []);

  const handleViewModeChange = useCallback((mode: 'card' | 'calendar') => {
    setViewMode(mode);
    if (mode === 'calendar') {
      // Default to current month
      const y = new Date().getFullYear();
      const m = new Date().getMonth();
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
      // Card view → All months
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
    <View style={[styles.container, { paddingTop: Platform.OS !== 'web' ? Math.max(insets.top, 8) : 0 } ]}>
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
          onReset={() => setFilters({})}
          loading={loading}
          userRole={UserRole.DOCTOR}
          onViewModeChange={handleViewModeChange}
          onMonthYearChange={handleMonthYearChange}
        />
      </View>

      {/* Scrollable Content */}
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
            refreshing={refreshing}
            onRefresh={handleRefresh}
            onEndReached={handleLoadMore}
            userRole={UserRole.DOCTOR}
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
              refreshing={refreshing}
              onRefresh={handleRefresh}
              onEndReached={handleLoadMore}
              userRole={UserRole.DOCTOR}
            />
          )
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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
    backgroundColor: '#F8FAFC',
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    fontWeight: '500',
  },
});

