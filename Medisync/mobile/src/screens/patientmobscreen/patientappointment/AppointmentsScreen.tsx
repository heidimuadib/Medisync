import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Alert, 
  Platform, 
  Dimensions,
  Animated,
  StatusBar,
  SafeAreaView
} from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { fetchPatientAppointments, bookAppointment, cancelAppointment, fetchDoctors as fetchDoctorsService } from '../../../services/patientService';
import axios from 'axios';
import { BookingModal, BookingPayload } from './AppointmentsDesign';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function AppointmentsScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [doctorList, setDoctorList] = useState<{ id: string; name: string; specialization: string }[]>([]);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [showBookingModal, setShowBookingModal] = useState(false);
  // legacy booking state removed in favor of BookingModal
  
  // Animation values
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(50))[0];

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [apps, doctors] = await Promise.all([
          fetchPatientAppointments(),
          fetchDoctors()
        ]);
        setAppointments(Array.isArray(apps) ? apps : []);
        setDoctorList(Array.isArray(doctors) ? doctors.map(d => ({ ...d, specialization: d.specialization || 'General Medicine' })) : []);
      } catch (e) {
        console.error(e);
        Alert.alert('Error', 'Failed to load appointments');
      } finally {
        setLoading(false);
        // Animate in content
        Animated.parallel([
          Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
          Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true })
        ]).start();
      }
    };
    load();
  }, []);

  const fetchDoctors = async () => {
    try {
      // Use the authenticated service function
      const doctors = await fetchDoctorsService();
      console.log('Doctors fetched:', doctors);
      return doctors;
    } catch (e) {
      console.error('Error fetching doctors:', e);
      Alert.alert('Error', 'Failed to load doctors. Please try again.');
      return [];
    }
  };

  const handleDesignSubmit = async (payload: BookingPayload) => {
    try {
      await bookAppointment(payload);
      Alert.alert('Success! 🎉', 'Your appointment has been booked successfully');
      const apps = await fetchPatientAppointments();
      setAppointments(Array.isArray(apps) ? apps : []);
      setShowBookingModal(false);
    } catch (e: any) {
      Alert.alert('Booking Failed', e?.response?.data?.message || e?.message || 'Unable to book appointment. Please try again.');
    }
  };

  const handleCancel = async (id: string) => {
    Alert.alert(
      'Cancel Appointment',
      'Are you sure you want to cancel this appointment?',
      [
        { text: 'Keep It', style: 'cancel' },
        { 
          text: 'Cancel Appointment', 
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelAppointment(id);
              setAppointments(prev => prev.filter(a => a.id !== id));
              Alert.alert('Cancelled', 'Appointment has been cancelled successfully');
            } catch (e: any) {
              Alert.alert('Error', e?.response?.data?.message || e?.message || 'Failed to cancel appointment');
            }
          }
        }
      ]
    );
  };

  const formatAppointmentTime = (appointmentTime: string) => {
    try {
      const date = new Date(appointmentTime);
      return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
    } catch (e) {
      return appointmentTime;
    }
  };

  const formatAppointmentDate = (appointmentTime: string) => {
    try {
      const date = new Date(appointmentTime);
      return date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
      });
    } catch (e) {
      return appointmentTime;
    }
  };

  const resetBooking = () => {
    setShowBookingModal(false);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'confirmed': return '#27ae60';
      case 'pending': return '#f39c12';
      case 'cancelled': return '#e74c3c';
      default: return '#3498db';
    }
  };

  const now = new Date();
  const isAccepted = (a: any) => String(a.status || '').toLowerCase() === 'confirmed';
  const isPast = (a: any) => new Date(a.appointmentTime).getTime() < now.getTime();
  const filterByTab = (list: any[], tab: 'upcoming' | 'past') => {
    if (tab === 'upcoming') {
      // Hide past items unless accepted
      return list.filter(a => !isPast(a) || isAccepted(a));
    }
    // Past tab shows true past (accepted or not)
    return list.filter(a => isPast(a));
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Beautiful Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>My Appointments</Text>
          <Text style={styles.headerSubtitle}>Manage your healthcare schedule</Text>
        </View>
        <View style={styles.headerIcon}>
          <Text style={styles.headerIconText}>📅</Text>
        </View>
      </View>
      
      {/* Enhanced Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'upcoming' && styles.activeTab]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' ? styles.activeTabText : styles.inactiveTabText]}>
            Upcoming
          </Text>
          {activeTab === 'upcoming' && <View style={styles.activeTabIndicator} />}
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'past' && styles.activeTab]}
          onPress={() => setActiveTab('past')}
        >
          <Text style={[styles.tabText, activeTab === 'past' ? styles.activeTabText : styles.inactiveTabText]}>
            Past
          </Text>
          {activeTab === 'past' && <View style={styles.activeTabIndicator} />}
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <Animated.View 
        style={[
          styles.contentContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 140 }]}
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <View style={styles.loadingContainer}>
              <View style={styles.loadingSpinner}>
                <Text style={styles.loadingIcon}>⏳</Text>
              </View>
              <Text style={styles.loadingText}>Loading your appointments...</Text>
            </View>
          ) : (
            <View style={styles.appointmentsContainer}>
              {filterByTab(appointments, activeTab).length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconContainer}>
                    <Text style={styles.emptyIcon}>📅</Text>
                  </View>
                  <Text style={styles.emptyTitle}>No {activeTab} appointments</Text>
                  <Text style={styles.emptySubtitle}>
                    {activeTab === 'upcoming' 
                      ? 'Book your first appointment to get started on your health journey'
                      : 'Your past appointments will appear here for reference'
                    }
                  </Text>
                  {activeTab === 'upcoming' && (
                    <TouchableOpacity 
                      style={styles.emptyActionButton}
                      onPress={() => setShowBookingModal(true)}
                    >
                      <Text style={styles.emptyActionButtonText}>Book Appointment</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                filterByTab(appointments, activeTab).map((appointment, index) => (
                  <Animated.View 
                    key={appointment.id} 
                    style={[
                      styles.appointmentCard,
                      { 
                        transform: [{ 
                          translateY: fadeAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [50, 0]
                          })
                        }],
                        opacity: fadeAnim
                      }
                    ]}
                  >
                    <View style={styles.appointmentHeader}>
                      <View style={styles.appointmentTimeContainer}>
                        <Text style={styles.appointmentTime}>
                          {formatAppointmentTime(appointment.appointmentTime)}
                        </Text>
                        <Text style={styles.appointmentDate}>
                          {formatAppointmentDate(appointment.appointmentTime)}
                        </Text>
                      </View>
                      <View style={styles.appointmentStatus}>
                        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(appointment.status) }]}>
                          <Text style={styles.statusText}>
                            {appointment.status || 'Scheduled'}
                          </Text>
                        </View>
                      </View>
                    </View>
                    
                    <View style={styles.appointmentDetails}>
                      <View style={styles.doctorInfoRow}>
                        <View style={styles.doctorAvatar}>
                          <Text style={styles.doctorInitials}>
                            {appointment.doctorName ? 
                              appointment.doctorName.split(' ').slice(1).map((n: string) => n[0]).join('') || 'DR' :
                              'DR'
                            }
                          </Text>
                        </View>
                        <View style={styles.doctorTextInfo}>
                          <Text style={styles.doctorDisplayName}>
                            {appointment.doctorName || 'Dr. Unknown'}
                          </Text>
                          <Text style={styles.appointmentReason}>
                            {appointment.appointmentReason || 'General consultation'}
                          </Text>
                        </View>
                      </View>
                      
                      <View style={styles.appointmentLocation}>
                        <Text style={styles.locationIcon}>📍</Text>
                        <Text style={styles.locationText}>Clinic Consultation</Text>
                      </View>
                    </View>
                    
                    {activeTab === 'upcoming' && (
                      <View style={styles.appointmentActions}>
                        <TouchableOpacity style={styles.actionButton}>
                          <Text style={styles.actionButtonText}>📅 Calendar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionButton}>
                          <Text style={styles.actionButtonText}>🔄 Reschedule</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                          style={[styles.actionButton, styles.cancelButton]} 
                          onPress={() => handleCancel(appointment.id)}
                        >
                          <Text style={styles.cancelButtonText}>❌ Cancel</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </Animated.View>
                ))
              )}
            </View>
          )}
        </ScrollView>
      </Animated.View>

      {/* Enhanced Floating Action Button */}
      <TouchableOpacity 
        style={[styles.fab, { bottom: 24 }]}
        onPress={() => setShowBookingModal(true)}
        activeOpacity={0.8}
      >
        <View style={styles.fabContent}>
          <Text style={styles.fabIcon}>+</Text>
          <Text style={styles.fabText}>Book</Text>
        </View>
      </TouchableOpacity>

      {/* New Booking Modal */}
      <BookingModal
        visible={showBookingModal}
        doctors={doctorList}
        onClose={resetBooking}
        onSubmit={handleDesignSubmit}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  headerIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerIconText: {
    fontSize: 24,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 12,
    position: 'relative',
  },
  activeTab: {
    backgroundColor: '#3498db',
  },
  tabText: {
    fontWeight: '600',
    fontSize: 16,
  },
  activeTabText: {
    color: '#ffffff',
  },
  inactiveTabText: {
    color: '#7f8c8d',
  },
  activeTabIndicator: {
    position: 'absolute',
    bottom: 4,
    width: 20,
    height: 3,
    backgroundColor: '#ffffff',
    borderRadius: 2,
  },
  contentContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  loadingSpinner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  loadingIcon: {
    fontSize: 24,
  },
  loadingText: {
    fontSize: 18,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  appointmentsContainer: {
    gap: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ecf0f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyIcon: {
    fontSize: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 24,
    marginBottom: 32,
  },
  emptyActionButton: {
    backgroundColor: '#3498db',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  emptyActionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  appointmentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  appointmentTimeContainer: {
    flex: 1,
  },
  appointmentTime: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  appointmentDate: {
    fontSize: 16,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  appointmentStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  appointmentDetails: {
    marginBottom: 24,
  },
  doctorInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  doctorAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  doctorInitials: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  doctorTextInfo: {
    flex: 1,
  },
  doctorDisplayName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  appointmentReason: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  appointmentLocation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  locationText: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  appointmentActions: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  actionButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    flex: 1,
    minWidth: '30%',
  },
  actionButtonText: {
    color: '#2c3e50',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: '#fff5f5',
    borderColor: '#fed7d7',
  },
  cancelButtonText: {
    color: '#e53e3e',
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    left: '50%',
    marginLeft: -40,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  fabContent: {
    alignItems: 'center',
  },
  fabIcon: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  fabText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});

