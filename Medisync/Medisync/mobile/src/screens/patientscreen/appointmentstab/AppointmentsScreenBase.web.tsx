import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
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
  AppointmentTabs
} from '../../shared_appointments';
import { FloatingAppointmentAction } from '../../shared_appointments';
import { BookingFlow, DoctorDetails } from '../../shared_appointments';
import AppointmentDetailsModal from '../../shared_appointments/ui/patient/AppointmentDetailsModal';
import { appointmentService } from '../../shared_appointments/services/appointment.service';
import { prefetchDoctors } from '../../shared_appointments/hooks/useDoctorsQuery';
import DoctorProfile from '../../shared_appointments/ui/patient/DoctorProfile';
import { useDoctorDetails } from '../../shared_appointments/hooks/useDoctorDetails';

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

  // Use shared logic hook
  const {
    filters,
    refreshing,
    activeTab,
    isInitialized,
    setRefreshing,
    setIsInitialized,
    handleTabChange,
    handleFiltersChange,
    getTabsData,
    filterAppointments,
    checkAndSetDefaultTab,
  } = useAppointmentScreenLogic();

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

  const handleBookNewAppointment = useCallback(() => {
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
            handleCloseBooking();
            refreshAppointments();
          }}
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
          <Text style={styles.sectionTitle}>Appointments</Text>
          <PatientAppointmentStats
            stats={stats}
            loading={loading}
            variant="compact"
            userRole={UserRole.PATIENT}
          />
        </View>
        <AppointmentTabs
          tabs={tabsData}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          onAdd={handleBookNewAppointment}
        />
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