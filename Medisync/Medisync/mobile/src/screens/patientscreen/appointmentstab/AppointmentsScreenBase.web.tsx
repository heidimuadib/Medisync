import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { useLocation } from 'react-router-dom';
import {
  PatientAppointment,
  BaseAppointment,
  UserRole,
  useAppointmentScreenLogic,
  useAppointmentHandlers,
  useAppointmentSocket
} from '../../shared_appointments';
import { useAppointmentsQuery } from '../../shared_appointments/hooks/useAppointmentsQuery';
import {
  AppointmentList,
  AppointmentStatsComponent as PatientAppointmentStats,
  AppointmentCalendar,
  AppointmentTabs
} from '../../shared_appointments';
import { useWindowDimensions } from 'react-native';
import { FloatingAppointmentAction } from '../../shared_appointments';
import { BookingFlow, DoctorDetails } from '../../shared_appointments';
import AppointmentDetailsModal from '../../shared_appointments/ui/patient/AppointmentDetailsModal';
import { appointmentService } from '../../shared_appointments/services/appointment.service';
import { prefetchDoctors } from '../../shared_appointments/hooks/useDoctorsQuery';
import DoctorProfile from '../../shared_appointments/ui/patient/DoctorProfile';
import { useDoctorDetails } from '../../shared_appointments/hooks/useDoctorDetails';
import { usePatient } from '../../../context/PatientContext';
import { useAuth } from '../../../context/AuthContext';
import PatientSelectorModal from '../../sharedprofile/PatientSelectorModal';

export default function AppointmentsScreenBaseWeb() {
  // Prefetch doctors data when screen mounts (lightweight, instant categories & cards)
  useEffect(() => {
    prefetchDoctors();
  }, []);

  const [showBooking, setShowBooking] = useState(false);
  const [viewDoctor, setViewDoctor] = useState<any | null>(null);

  // Modal state
  const [selectedAppointment, setSelectedAppointment] = useState<PatientAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);

  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const location = useLocation();
  const { user } = useAuth();
  const { patients, hasMultiplePatients } = usePatient();
  const [showPatientSelector, setShowPatientSelector] = useState(false);
  const [selectedPatientForBooking, setSelectedPatientForBooking] = useState<any>(null);

  useEffect(() => {
    if (location?.state?.screen === 'PatientBooking') {
      setShowBooking(true);
    }
  }, [location]);

  // Modern unified state for filters and views
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [viewMode, setViewMode] = useState<'card' | 'calendar'>('calendar');
  const [activeStat, setActiveStat] = useState<string>('all');

  // Use shared logic hook 
  const {
    refreshing,
    activeTab,
    isInitialized,
    setRefreshing,
    setIsInitialized,
    handleTabChange,
    getTabsData,
    filterAppointments,
    checkAndSetDefaultTab,
  } = useAppointmentScreenLogic();

  const [filters, setFilters] = useState<any>({ 
    status: undefined,
    showUpcoming: false,
    showPast: false,
    dateFrom: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`,
    dateTo: new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]
  });

  const handleFiltersChange = useCallback((newFilters: any) => {
    setFilters(newFilters);
  }, []);

  // Use shared handlers hook
  const { handleAppointmentPress, handleAppointmentAction } = useAppointmentHandlers();

  // Enable real-time socket updates
  useAppointmentSocket();

  // Use React Query-based hook with per-tab caching (pending, approved, today, past)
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

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAppointments();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAppointments, setRefreshing]);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading) {
      loadMoreAppointments();
    }
  }, [hasMore, loading, loadMoreAppointments]);

   const handleStatPress = useCallback((key: any) => {
    setActiveStat(key);
    // Map stats keys back to tab IDs used in useAppointmentScreenLogic
    if (key === 'pending') handleTabChange('pending');
    else if (key === 'approved') handleTabChange('approved');
    else if (key === 'completed') handleTabChange('past');
    else if (key === 'cancelled') handleTabChange('past');
    else if (key === 'today') handleTabChange('today');
  }, [handleTabChange]);

  const handleMonthYearChange = useCallback((month: number, year: number) => {
    setSelectedMonth(month);
    setSelectedYear(year);
    
    if (month === -1) {
      // All Time
      handleFiltersChange({
        ...filters,
        dateFrom: undefined,
        dateTo: undefined
      });
      return;
    }

    // Update filters to match the selected month/year
    const monthStr = String(month + 1).padStart(2, '0');
    const firstDay = `${year}-${monthStr}-01`;
    const lastDay = new Date(year, month + 1, 0).toISOString().split('T')[0];
    
    handleFiltersChange({
      ...filters,
      dateFrom: firstDay,
      dateTo: lastDay
    });
  }, [filters, handleFiltersChange]);

  const handleBookNewAppointment = useCallback(() => {
    if (hasMultiplePatients()) {
      setShowPatientSelector(true);
    } else {
      setShowBooking(true);
    }
  }, [hasMultiplePatients]);

  const handlePatientSelect = useCallback((patient: any) => {
    setSelectedPatientForBooking(patient);
    setShowPatientSelector(false);
    setShowBooking(true);
  }, []);

  const handleCloseBooking = useCallback(() => {
    setShowBooking(false);
  }, []);

  const handleViewDoctor = useCallback((doctor: any) => {
    setViewDoctor(doctor);
  }, []);

  const handleReschedule = useCallback((appointment: PatientAppointment) => {
    // Switch to booking view with pre-filled doctor and patient
    setShowBooking(true);
  }, []);

  const handleCloseDoctorDetails = useCallback(() => {
    setViewDoctor(null);
  }, []);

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
        await appointmentService.cancelPatientAppointment(appointmentId, reason);
        await refreshAppointments();
        handleCloseModal();
      }
    } catch (error) {
      console.error('Error updating appointment status:', error);
    } finally {
      setIsUpdatingStatus(null);
    }
  }, [refreshAppointments, handleCloseModal]);

  // Tabs configuration
  const tabsData = useMemo(() => getTabsData(stats), [stats, getTabsData]);

  // Filter appointments based on active tab
  const filteredAppointments = useMemo(() => {
    return filterAppointments(appointments || []);
  }, [appointments, filterAppointments]);

  // Check if there are appointments today and set default tab
  useEffect(() => {
    checkAndSetDefaultTab(appointments || [], loading);
  }, [appointments, loading, checkAndSetDefaultTab]);

  const { doctor: docDetail, loading: docLoading, scheduleBlocks } = useDoctorDetails(viewDoctor?.id, viewDoctor);

  const content = useMemo(() => {
    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error loading appointments: {error.message}</Text>
        </View>
      );
    }

    if (showBooking) {
      return (
        <BookingFlow
          onBack={handleCloseBooking}
          onViewDoctor={handleViewDoctor}
          onSuccess={() => {
            refreshAppointments(false);
            setShowBooking(false);
          }}
          selectedPatient={selectedPatientForBooking}
        />
      );
    }

    if (viewDoctor) {
      return (
        <View style={{ flex: 1 }}>
          {docLoading ? (
            <ActivityIndicator size="large" color="#1976d2" />
          ) : (
            <DoctorProfile
              doctor={{ ...viewDoctor, ...docDetail }}
              scheduleBlocks={scheduleBlocks}
              onBook={() => { }}
            />
          )}
        </View>
      );
    }

    return (
      <>
        <View style={styles.headerArea}>
           <PatientAppointmentStats
            stats={stats}
            loading={loading}
            variant="compact"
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
                  handleTabChange('all');
                  const monthStr = String(selectedMonth + 1).padStart(2, '0');
                  const firstDay = `${selectedYear}-${monthStr}-01`;
                  const lastDay = new Date(selectedYear, selectedMonth + 1, 0).toISOString().split('T')[0];
                  handleFiltersChange({
                    ...filters,
                    status: undefined as any,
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
              appointments={filteredAppointments}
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
          onReschedule={handleReschedule}
        />
      </>
    );
  }, [error, showBooking, viewDoctor, docLoading, docDetail, scheduleBlocks, stats, loading, tabsData, activeTab, handleTabChange, handleBookNewAppointment, filteredAppointments, handleAppointmentModalPress, handleAppointmentAction, filters, handleFiltersChange, refreshing, handleRefresh, handleLoadMore, selectedAppointment, modalVisible, handleCloseModal, handleStatusUpdate, isUpdatingStatus, handleReschedule, handleCloseBooking, handleViewDoctor, refreshAppointments]);

  return (
    <View
      style={styles.container}
      {...(Platform.OS === 'web' ? { className: 'patient-appointments-root' } as any : {})}
    >
      <PatientSelectorModal
        visible={showPatientSelector}
        onClose={() => setShowPatientSelector(false)}
        onSelectPatient={handlePatientSelect}
      />
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .patient-appointments-root {
            max-width: 1165px !important;
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
            display: flex !important;
            flex-direction: column !important;
            background-color: #f1f5f9 !important;
          }
        ` }} />
      )}
      <View style={styles.webOuter}>
        <View style={styles.webInner}>
          {content}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#F9FAFB',
  },
  webInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
    alignSelf: 'center',
  },
  headerArea: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
   sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  filterContainer: {
    backgroundColor: '#FAFBFC',
    borderRadius: 16,
    marginHorizontal: 16,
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
    paddingHorizontal: 16,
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
});