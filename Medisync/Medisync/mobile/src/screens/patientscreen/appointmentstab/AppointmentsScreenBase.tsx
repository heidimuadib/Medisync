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
  useAppointmentScreenLogic,
  useAppointmentHandlers,
  useAppointmentSocket
} from '../../shared_appointments';
import { useAppointmentsQuery } from '../../shared_appointments/hooks/useAppointmentsQuery';
import {
  AppointmentList,
  AppointmentStatsComponent as PatientAppointmentStats,
} from '../../shared_appointments';
import { FloatingAppointmentAction } from '../../shared_appointments';
import { AppointmentTabs } from '../../shared_appointments';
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
  const { patients, hasMultiplePatients } = usePatient();
  const selfPatientId = useMemo(() => patients.find(p => p.relationship_to_user === 'SELF')?.id, [patients]);
  
  // Modal state
  const [selectedAppointment, setSelectedAppointment] = useState<PatientAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPatientSelector, setShowPatientSelector] = useState(false);
  const [selectedPatientForBooking, setSelectedPatientForBooking] = useState<any>(null);
  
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

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    refreshAppointments();
    // Reset refreshing state after a delay
    setTimeout(() => setRefreshing(false), 500);
  }, [refreshAppointments, setRefreshing]);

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
      navigation.navigate('PatientBooking' as never, { onBookingSuccess: refreshAppointments });
    }
  }, [ensureProfileComplete, hasMultiplePatients, navigation, refreshAppointments]);

  const handlePatientSelect = useCallback((patient: any) => {
    setSelectedPatientForBooking(patient);
    setShowPatientSelector(false);
    navigation.navigate('PatientBooking' as never, { 
      onBookingSuccess: refreshAppointments,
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
        {/* <Text style={styles.sectionTitle}>Appointments</Text> */}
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
        activeTab={activeTab}
      />
      
      <AppointmentDetailsModal
        appointment={selectedAppointment}
        visible={modalVisible}
        onClose={handleCloseModal}
        onStatusUpdate={handleStatusUpdate}
        isUpdatingStatus={isUpdatingStatus}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  headerArea: {
    paddingHorizontal: 8,
    paddingBottom: 8,
    // Add safe area handling
    paddingTop: Platform.OS === 'ios' ? 20 : 35, // Account for status bar/notch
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