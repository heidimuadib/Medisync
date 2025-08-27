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
  Modal, 
  Dimensions,
  Animated,
  StatusBar,
  SafeAreaView
} from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { fetchPatientAppointments, bookAppointment, cancelAppointment, fetchDoctors as fetchDoctorsService } from '../../../services/patientService';
import axios from 'axios';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function AppointmentsScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [doctorList, setDoctorList] = useState<{ id: string; name: string; specialization: string }[]>([]);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<{ id: string; name: string; specialization: string } | null>(null);
  const [date, setDate] = useState(''); // YYYY-MM-DD
  const [time, setTime] = useState(''); // HH:mm
  const [reason, setReason] = useState('');
  const [bookingStep, setBookingStep] = useState<'doctor' | 'datetime' | 'confirm'>('doctor');
  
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

  const handleBook = async () => {
    try {
      if (!selectedDoctor?.id || !date || !time) {
        Alert.alert('Missing Information', 'Please select a doctor, date, and time');
        return;
      }
      const created = await bookAppointment({
        doctorUserId: selectedDoctor.id,
        appointmentDate: date,
        appointmentTime: time,
        reasonForVisit: reason || undefined,
      });
      Alert.alert('Success! 🎉', 'Your appointment has been booked successfully');
      // refresh list
      const apps = await fetchPatientAppointments();
      setAppointments(Array.isArray(apps) ? apps : []);
      setSelectedDoctor(null); setDate(''); setTime(''); setReason('');
      setShowBookingModal(false);
      setBookingStep('doctor');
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
    setSelectedDoctor(null);
    setDate('');
    setTime('');
    setReason('');
    setBookingStep('doctor');
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'confirmed': return '#27ae60';
      case 'pending': return '#f39c12';
      case 'cancelled': return '#e74c3c';
      default: return '#3498db';
    }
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
          contentContainerStyle={styles.scrollContent}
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
              {appointments.length === 0 ? (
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
                appointments.map((appointment, index) => (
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
        style={styles.fab} 
        onPress={() => setShowBookingModal(true)}
        activeOpacity={0.8}
      >
        <View style={styles.fabContent}>
          <Text style={styles.fabIcon}>+</Text>
          <Text style={styles.fabText}>Book</Text>
        </View>
      </TouchableOpacity>

      {/* Enhanced Booking Modal */}
      <Modal 
        visible={showBookingModal} 
        animationType="slide" 
        presentationStyle="pageSheet"
        onRequestClose={resetBooking}
      >
        <SafeAreaView style={styles.modalContainer}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderContent}>
              <Text style={styles.modalTitle}>Book New Appointment</Text>
              <Text style={styles.modalSubtitle}>Schedule your healthcare visit</Text>
            </View>
            <TouchableOpacity onPress={resetBooking} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Step Indicator */}
          <View style={styles.stepIndicator}>
            <View style={[styles.stepDot, bookingStep === 'doctor' && styles.activeStepDot]} />
            <View style={styles.stepLine} />
            <View style={[styles.stepDot, bookingStep === 'datetime' && styles.activeStepDot]} />
            <View style={styles.stepLine} />
            <View style={[styles.stepDot, bookingStep === 'confirm' && styles.activeStepDot]} />
          </View>

          {/* Step 1: Choose Doctor */}
          {bookingStep === 'doctor' && (
            <View style={styles.modalContent}>
              <View style={styles.stepHeader}>
                <Text style={styles.stepTitle}>Choose Your Doctor</Text>
                <Text style={styles.stepSubtitle}>Select a healthcare provider based on your needs</Text>
              </View>
              
              <ScrollView style={styles.doctorsList} showsVerticalScrollIndicator={false}>
                {doctorList.map(doctor => (
                  <TouchableOpacity 
                    key={doctor.id} 
                    style={styles.doctorCard}
                    onPress={() => {
                      setSelectedDoctor(doctor);
                      setBookingStep('datetime');
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.doctorCardHeader}>
                      <View style={styles.doctorAvatar}>
                        <Text style={styles.doctorInitials}>
                          {doctor.name ? 
                            doctor.name.split(' ').slice(1).map((n: string) => n[0]).join('') || 'DR' :
                            'DR'
                          }
                        </Text>
                      </View>
                      <View style={styles.doctorCardInfo}>
                        <Text style={styles.doctorCardName}>{doctor.name}</Text>
                        <Text style={styles.doctorSpecialty}>{doctor.specialization}</Text>
                      </View>
                      <View style={styles.selectIndicator}>
                        <Text style={styles.selectIndicatorText}>→</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Step 2: Select Date & Time */}
          {bookingStep === 'datetime' && (
            <View style={styles.modalContent}>
              <View style={styles.stepHeader}>
                <Text style={styles.stepTitle}>Select Date & Time</Text>
                <Text style={styles.stepSubtitle}>Choose when you'd like to see {selectedDoctor?.name}</Text>
              </View>
              
              <View style={styles.selectedDoctorInfo}>
                <View style={styles.selectedDoctorAvatar}>
                                          <Text style={styles.selectedDoctorInitials}>
                          {selectedDoctor?.name ? 
                            selectedDoctor.name.split(' ').slice(1).map((n: string) => n[0]).join('') || 'DR' :
                            'DR'
                          }
                        </Text>
                </View>
                <View style={styles.selectedDoctorDetails}>
                  <Text style={styles.selectedDoctorName}>{selectedDoctor?.name}</Text>
                  <Text style={styles.selectedDoctorSpecialty}>{selectedDoctor?.specialization}</Text>
                </View>
              </View>
              
              <View style={styles.formContainer}>
                <View style={styles.formRow}>
                  <Text style={styles.formLabel}>📅 Date</Text>
                  <TextInput 
                    value={date} 
                    onChangeText={setDate} 
                    placeholder="YYYY-MM-DD (e.g., 2025-09-01)" 
                    style={styles.formInput}
                    placeholderTextColor="#bdc3c7"
                  />
                </View>
                
                <View style={styles.formRow}>
                  <Text style={styles.formLabel}>🕐 Time</Text>
                  <TextInput 
                    value={time} 
                    onChangeText={setTime} 
                    placeholder="HH:MM (e.g., 10:00)" 
                    style={styles.formInput}
                    placeholderTextColor="#bdc3c7"
                  />
                </View>
                
                <View style={styles.formRow}>
                  <Text style={styles.formLabel}>📝 Reason for Visit (Optional)</Text>
                  <TextInput 
                    value={reason} 
                    onChangeText={setReason} 
                    placeholder="Describe your symptoms or reason for the appointment" 
                    style={[styles.formInput, styles.textArea]}
                    multiline
                    numberOfLines={3}
                    placeholderTextColor="#bdc3c7"
                  />
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.secondaryButton]} 
                  onPress={() => setBookingStep('doctor')}
                >
                  <Text style={styles.secondaryButtonText}>← Back</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.primaryButton]} 
                  onPress={() => setBookingStep('confirm')}
                >
                  <Text style={styles.primaryButtonText}>Continue →</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Step 3: Confirm Appointment */}
          {bookingStep === 'confirm' && (
            <View style={styles.modalContent}>
              <View style={styles.stepHeader}>
                <Text style={styles.stepTitle}>Confirm Your Appointment</Text>
                <Text style={styles.stepSubtitle}>Please review the details below</Text>
              </View>
              
              <View style={styles.confirmationCard}>
                <View style={styles.confirmationDoctor}>
                  <View style={styles.confirmationAvatar}>
                                            <Text style={styles.confirmationInitials}>
                          {selectedDoctor?.name ? 
                            selectedDoctor.name.split(' ').slice(1).map((n: string) => n[0]).join('') || 'DR' :
                            'DR'
                          }
                        </Text>
                  </View>
                  <View style={styles.confirmationDoctorInfo}>
                    <Text style={styles.confirmationDoctorName}>{selectedDoctor?.name}</Text>
                    <Text style={styles.confirmationDoctorSpecialty}>{selectedDoctor?.specialization}</Text>
                  </View>
                </View>
                
                <View style={styles.confirmationDivider} />
                
                <View style={styles.confirmationDetails}>
                  <View style={styles.confirmationRow}>
                    <Text style={styles.confirmationLabel}>📅 Date:</Text>
                    <Text style={styles.confirmationValue}>{date}</Text>
                  </View>
                  <View style={styles.confirmationRow}>
                    <Text style={styles.confirmationLabel}>🕐 Time:</Text>
                    <Text style={styles.confirmationValue}>{time}</Text>
                  </View>
                  {reason && (
                    <View style={styles.confirmationRow}>
                      <Text style={styles.confirmationLabel}>📝 Reason:</Text>
                      <Text style={styles.confirmationValue}>{reason}</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.secondaryButton]} 
                  onPress={() => setBookingStep('datetime')}
                >
                  <Text style={styles.secondaryButtonText}>← Back</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.primaryButton]} 
                  onPress={handleBook}
                >
                  <Text style={styles.primaryButtonText}>✅ Confirm Booking</Text>
                </TouchableOpacity>
              </View>
    </View>
          )}
        </SafeAreaView>
      </Modal>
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
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  modalHeaderContent: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  closeButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
  },
  closeButtonText: {
    fontSize: 20,
    color: '#7f8c8d',
    fontWeight: '600',
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    backgroundColor: '#ffffff',
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#e1e8ed',
  },
  activeStepDot: {
    backgroundColor: '#3498db',
  },
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: '#e1e8ed',
    marginHorizontal: 8,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  stepHeader: {
    marginBottom: 32,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: 24,
  },
  selectedDoctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 16,
    marginBottom: 32,
  },
  selectedDoctorAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  selectedDoctorInitials: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  selectedDoctorDetails: {
    flex: 1,
  },
  selectedDoctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  selectedDoctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  formContainer: {
    gap: 20,
    marginBottom: 32,
  },
  formRow: {
    gap: 8,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#e1e8ed',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#2c3e50',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  doctorsList: {
    flex: 1,
  },
  doctorCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#e1e8ed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  doctorCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorCardAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  doctorCardInitials: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  doctorCardInfo: {
    flex: 1,
  },
  doctorCardName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  doctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  selectIndicator: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectIndicatorText: {
    fontSize: 16,
    color: '#3498db',
    fontWeight: 'bold',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#3498db',
  },
  secondaryButton: {
    backgroundColor: '#95a5a6',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmationCard: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 16,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  confirmationDoctor: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  confirmationAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  confirmationInitials: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  confirmationDoctorInfo: {
    flex: 1,
  },
  confirmationDoctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  confirmationDoctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  confirmationDivider: {
    height: 1,
    backgroundColor: '#e1e8ed',
    marginVertical: 20,
  },
  confirmationDetails: {
    gap: 16,
  },
  confirmationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  confirmationLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7f8c8d',
  },
  confirmationValue: {
    fontSize: 16,
    color: '#2c3e50',
    fontWeight: '500',
  },
});

