import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { fetchDoctorAppointments, updateAppointmentStatus } from '../../services/doctorService';

interface Appointment {
  id: string;
  patientName: string;
  appointmentTime: string;
  reason: string;
  status: string;
  appointmentDate?: string;
}

interface ScheduleDay {
  date: string;
  dayName: string;
  appointments: Appointment[];
}

export default function DoctorScheduleScreen() {
  const { user } = useAuth();
  const [schedule, setSchedule] = useState<ScheduleDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDay, setSelectedDay] = useState(0);

  useEffect(() => {
    fetchScheduleData();
  }, []);

  const fetchScheduleData = async () => {
    try {
      // Generate next 7 days
      const days: ScheduleDay[] = [];
      const today = new Date();
      
      for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        
        days.push({
          date: date.toISOString().split('T')[0],
          dayName: i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' }),
          appointments: [], // Will be populated with real data
        });
      }
      
      // For now, add mock appointments to today
      if (days[0]) {
        days[0].appointments = [
          {
            id: '1',
            patientName: 'John Doe',
            appointmentTime: '09:00 AM',
            reason: 'Regular checkup',
            status: 'SCHEDULED',
          },
          {
            id: '2',
            patientName: 'Jane Smith',
            appointmentTime: '10:30 AM',
            reason: 'Follow-up consultation',
            status: 'SCHEDULED',
          },
        ];
      }
      
      setSchedule(days);
    } catch (error) {
      console.error('Error fetching schedule:', error);
      Alert.alert('Error', 'Failed to load schedule');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchScheduleData();
    setRefreshing(false);
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'SCHEDULED': return '#3498db';
      case 'IN_PROGRESS': return '#f39c12';
      case 'COMPLETED': return '#27ae60';
      case 'CANCELLED': return '#e74c3c';
      default: return '#7f8c8d';
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading schedule...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Schedule</Text>
        <Text style={styles.headerSubtitle}>Dr. {user?.first_name} {user?.last_name}</Text>
      </View>

      {/* Day Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daySelector}>
        {schedule.map((day, index) => (
          <TouchableOpacity
            key={day.date}
            style={[styles.dayTab, selectedDay === index && styles.selectedDayTab]}
            onPress={() => setSelectedDay(index)}
          >
            <Text style={[styles.dayTabText, selectedDay === index && styles.selectedDayTabText]}>
              {day.dayName}
            </Text>
            <Text style={[styles.dayTabDate, selectedDay === index && styles.selectedDayTabDate]}>
              {new Date(day.date).getDate()}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Schedule Content */}
      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {schedule[selectedDay]?.dayName} - {new Date(schedule[selectedDay]?.date).toLocaleDateString()}
          </Text>
          
          {schedule[selectedDay]?.appointments.length > 0 ? (
            schedule[selectedDay].appointments.map((appointment) => (
              <View key={appointment.id} style={styles.appointmentCard}>
                <View style={styles.appointmentHeader}>
                  <Text style={styles.appointmentTime}>{appointment.appointmentTime}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(appointment.status) }]}>
                    <Text style={styles.statusText}>{appointment.status}</Text>
                  </View>
                </View>
                
                <Text style={styles.patientName}>{appointment.patientName}</Text>
                <Text style={styles.appointmentReason}>{appointment.reason}</Text>
                
                <View style={styles.appointmentActions}>
                  <TouchableOpacity style={styles.actionButton}>
                    <Text style={styles.actionButtonText}>View Details</Text>
                  </TouchableOpacity>

                  {appointment.status === 'SCHEDULED' && (
                    <>
                      <TouchableOpacity 
                        style={[styles.actionButton, { backgroundColor: '#f39c12' }]}
                        onPress={async () => {
                          try {
                            await updateAppointmentStatus(appointment.id, 'IN_PROGRESS');
                            setSchedule(prev => prev.map(d => ({...d, appointments: d.appointments.map(ap => ap.id === appointment.id ? { ...ap, status: 'IN_PROGRESS' } : ap)})));
                          } catch {}
                        }}
                      >
                        <Text style={styles.actionButtonText}>Start</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.actionButton, { backgroundColor: '#e74c3c' }]}
                        onPress={async () => {
                          try {
                            await updateAppointmentStatus(appointment.id, 'CANCELLED');
                            setSchedule(prev => prev.map(d => ({...d, appointments: d.appointments.map(ap => ap.id === appointment.id ? { ...ap, status: 'CANCELLED' } : ap)})));
                          } catch {}
                        }}
                      >
                        <Text style={styles.actionButtonText}>Cancel</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {appointment.status === 'IN_PROGRESS' && (
                    <TouchableOpacity 
                      style={[styles.actionButton, { backgroundColor: '#27ae60' }]}
                      onPress={async () => {
                        try {
                          await updateAppointmentStatus(appointment.id, 'COMPLETED');
                          setSchedule(prev => prev.map(d => ({...d, appointments: d.appointments.map(ap => ap.id === appointment.id ? { ...ap, status: 'COMPLETED' } : ap)})));
                        } catch {}
                      }}
                    >
                      <Text style={styles.actionButtonText}>Complete</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>📅</Text>
              <Text style={styles.emptyStateText}>No appointments scheduled</Text>
              <Text style={styles.emptyStateSubtext}>Enjoy your free time!</Text>
            </View>
          )}
        </View>
        
        {/* Schedule Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Week Summary</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryValue}>
                {schedule.reduce((total, day) => total + day.appointments.length, 0)}
              </Text>
              <Text style={styles.summaryLabel}>Total Appointments</Text>
            </View>
            
            <View style={styles.summaryCard}>
              <Text style={styles.summaryValue}>{schedule[0]?.appointments.length || 0}</Text>
              <Text style={styles.summaryLabel}>Today</Text>
            </View>
            
            <View style={styles.summaryCard}>
              <Text style={styles.summaryValue}>
                {schedule.slice(1).reduce((total, day) => total + day.appointments.length, 0)}
              </Text>
              <Text style={styles.summaryLabel}>Upcoming</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#27ae60',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#e8f5e8',
  },
  daySelector: {
    backgroundColor: '#ffffff',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  dayTab: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 70,
  },
  selectedDayTab: {
    backgroundColor: '#27ae60',
  },
  dayTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7f8c8d',
    marginBottom: 4,
  },
  selectedDayTabText: {
    color: '#ffffff',
  },
  dayTabDate: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  selectedDayTabDate: {
    color: '#ffffff',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
  },
  appointmentCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  appointmentTime: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    color: '#ffffff',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  appointmentReason: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 12,
  },
  appointmentActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#3498db',
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    flex: 1,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#27ae60',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#7f8c8d',
  },
});
