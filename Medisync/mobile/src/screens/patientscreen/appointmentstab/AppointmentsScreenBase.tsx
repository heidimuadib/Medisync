import React, { useCallback, useMemo, useEffect, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import ProfileCompletionModal from '../sharedUI/dashboard/mobileUI/ProfileCompletionModal';
import {
  usePatientAppointments,
  PatientAppointment,
  UserRole,
  useAppointmentScreenLogic,
  useAppointmentHandlers,
  useAppointmentSocket
} from '../../shared_appointments';
import {
  AppointmentList,
  AppointmentStatsComponent as PatientAppointmentStats,
} from '../../shared_appointments';
import { FloatingAppointmentAction } from '../../shared_appointments';
import { AppointmentTabs } from '../../shared_appointments';
import AppointmentDetailsModal from '../../shared_appointments/ui/patient/AppointmentDetailsModal';
import { appointmentService } from '../../shared_appointments/services/appointment.service';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import { secureStorage } from '../../../utils/secureStorage';

export default function AppointmentsScreenBase() {
  const navigation = useNavigation();
  const { user } = useAuth();
  
  // Modal state
  const [selectedAppointment, setSelectedAppointment] = useState<PatientAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  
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

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments,
    loadMoreAppointments,
    hasMore
  } = usePatientAppointments(filters, {
    autoRefresh: true,
    refreshInterval: 10000
  });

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

  const handleBookNewAppointment = useCallback(async () => {
    try {
      const token = await secureStorage.getItem('access_token');
      const { data } = await axios.get(getApiUrl('/auth/me'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!data?.profile_completed) {
        setShowProfileModal(true);
        return;
      }
      navigation.navigate('PatientBooking' as never, { onBookingSuccess: refreshAppointments });
    } catch (err) {
      setShowProfileModal(true);
    }
  }, [navigation, refreshAppointments]);

  // Modal handlers
  const handleAppointmentModalPress = useCallback((appointment: PatientAppointment) => {
    setSelectedAppointment(appointment);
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
    <View style={styles.container}>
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
      />
      
      <AppointmentList
        appointments={filteredAppointments}
        loading={loading}
        onAppointmentPress={handleAppointmentModalPress}
        onAppointmentAction={handleAppointmentAction}
        showFilters={false}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        variant="list"
        refreshing={refreshing}
        onRefresh={handleRefresh}
        onEndReached={handleLoadMore}
      />
      <FloatingAppointmentAction onPress={handleBookNewAppointment} />
      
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
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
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