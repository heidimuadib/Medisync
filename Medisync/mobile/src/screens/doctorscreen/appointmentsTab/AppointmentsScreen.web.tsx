import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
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
import Modal from '../../shared_chat_messages/ui/shared/Modal';
import AppointmentCard from '../../shared_appointments/ui/shared/AppointmentCard';
import AppointmentCalendar from '../../shared_appointments/ui/shared/AppointmentCalendar';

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
  const [filters, setFilters] = useState<AppointmentFiltersType>({});
  const [refreshing, setRefreshing] = useState(false);
  const [viewing, setViewing] = useState<DoctorAppointment | null>(null);
  const [viewMode, setViewMode] = useState<'card' | 'calendar'>('card');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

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
        // Single appointment - show details
        setViewing(allAppointments[0]);
      } else {
        // Multiple appointments - show first one but indicate there are more
        setViewing({
          ...allAppointments[0],
          _isMultipleAppointments: true,
          _allAppointments: allAppointments
        } as any);
      }
    } else {
      // Single appointment from list
      setViewing(docAppt);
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
    setViewMode(mode);
    if (mode === 'calendar') {
      // Default to current month range
      const y = new Date().getFullYear();
      const m = new Date().getMonth(); // 0-based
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
      // Card view → All Months (clear month range)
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

  

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error.message}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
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
        />
      </View>

      {/* Scrollable Content - only the list/calendar should scroll */}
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
            userRole={UserRole.DOCTOR}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            onEndReached={handleLoadMore}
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
              userRole={UserRole.DOCTOR}
              refreshing={refreshing}
              onRefresh={handleRefresh}
              onEndReached={handleLoadMore}
            />
          )
        )}
      </View>

      {/* Modal for rich appointment details */}
      <Modal visible={!!viewing} onClose={() => setViewing(null)}>
        {viewing && (
          <View style={styles.modalContent}>
            {(viewing as any)._isMultipleAppointments && (viewing as any)._allAppointments ? (
              <View>
                <Text style={styles.modalTitle}>
                  Appointments for {(viewing as any).appointmentDate}
                </Text>
                <Text style={styles.modalSubtitle}>
                  Found {(viewing as any)._allAppointments.length} appointment(s)
                </Text>
                <ScrollView style={styles.appointmentList}>
                  {(viewing as any)._allAppointments.map((apt: DoctorAppointment, index: number) => (
                    <TouchableOpacity
                      key={apt.id}
                      style={styles.appointmentItem}
                      onPress={() => setViewing(apt)}
                    >
                      <Text style={styles.appointmentNumber}>{index + 1}.</Text>
                      <View style={styles.appointmentDetails}>
                        <Text style={styles.patientName}>
                          {apt.patient.firstName} {apt.patient.lastName}
                        </Text>
                        <Text style={styles.appointmentTime}>
                          {apt.appointmentDate || 'No date'} - {apt.status}
                        </Text>
                        <Text style={styles.reasonText}>
                          {apt.reasonForVisit || 'No reason specified'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <TouchableOpacity
                  style={styles.viewAllButton}
                  onPress={() => {
                    setViewing(null);
                    setViewMode('card');
                  }}
                >
                  <Text style={styles.viewAllButtonText}>View All in List</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <AppointmentCard
                  appointment={viewing}
                  userRole={UserRole.DOCTOR}
                  showActions={false}
                  variant="detailed"
                />
                {/* Cancellation Reason */}
                {viewing.status === 'CANCELLED' && (
                  <View style={{ marginTop: 16, padding: 12, backgroundColor: '#FEF2F2', borderColor: '#F87171', borderWidth: 1, borderRadius: 8 }}>
                    <Text style={{ color: '#B91C1C', fontSize: 16, fontWeight: 'bold', marginBottom: 4 }}>Cancellation Reason</Text>
                    <Text style={{ color: '#B91C1C', fontSize: 14 }}>
                      {viewing.notes || 'No reason specified'}
                      {viewing.notes && (viewing.notes.match(/by staff/i) ? ' (by STAFF)' : viewing.notes.match(/by patient/i) ? ' (by PATIENT)' : '')}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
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
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    maxWidth: 600,
    maxHeight: '80vh',
    width: '90%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  appointmentList: {
    maxHeight: 300,
    marginBottom: 16,
  },
  appointmentItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    marginBottom: 8,
    borderRadius: 8,
  },
  appointmentNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3B82F6',
    marginRight: 12,
    minWidth: 24,
  },
  appointmentDetails: {
    flex: 1,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  appointmentTime: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  reasonText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  viewAllButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewAllButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

