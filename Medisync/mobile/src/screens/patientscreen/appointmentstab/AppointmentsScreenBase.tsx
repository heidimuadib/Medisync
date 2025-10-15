import React, { useCallback, useMemo, useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  usePatientAppointments,
  PatientAppointment,
  UserRole,
  useAppointmentScreenLogic,
  useAppointmentHandlers
} from '../../shared_appointments';
import {
  AppointmentList,
  AppointmentStatsComponent as PatientAppointmentStats,
} from '../../shared_appointments';
import { FloatingAppointmentAction } from '../../shared_appointments';
import { AppointmentTabs } from '../../shared_appointments';

export default function AppointmentsScreenBase() {
  const navigation = useNavigation();
  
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

  // Debug logging
  useEffect(() => {
    console.log('🔍 AppointmentsScreenBase: filters changed to:', filters);
  }, [filters]);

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

  const handleBookNewAppointment = useCallback(() => {
    console.log('Book appointment button clicked!');
    navigation.navigate('PatientBooking' as never);
  }, [navigation]);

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
        onAppointmentPress={handleAppointmentPress}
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