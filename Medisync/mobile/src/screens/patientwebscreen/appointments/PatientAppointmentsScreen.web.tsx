import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Platform, Dimensions } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { fetchPatientAppointments, bookAppointment, cancelAppointment } from '../../../services/patientService';
import axios from 'axios';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Enhanced responsive detection for web
const isMobileWeb = Platform.OS === 'web' && (
  screenWidth < 768 || 
  screenHeight < 600 ||
  (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent))
);

const isTablet = screenWidth >= 768 && screenWidth < 1024;
const isDesktop = screenWidth >= 1024;
const isMobile = isMobileWeb || screenWidth < 768;

export default function PatientAppointmentsScreen() {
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

  // State for responsive design
  const [responsiveState, setResponsiveState] = useState({
    isMobile: isMobile,
    isTablet: isTablet,
    isDesktop: isDesktop
  });

  // Handle window resize for responsive design
  useEffect(() => {
    const handleResize = () => {
      const { width, height } = Dimensions.get('window');
      const mobileWeb = Platform.OS === 'web' && (
        width < 768 || 
        height < 600 ||
        (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent))
      );
      
      setResponsiveState({
        isMobile: mobileWeb || width < 768,
        isTablet: width >= 768 && width < 1024,
        isDesktop: width >= 1024
      });
    };

    // Add resize listener for web
    if (Platform.OS === 'web') {
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        console.log('Loading appointments and doctors...');
        console.log('Responsive state:', responsiveState);
        
        const [apps, doctors] = await Promise.all([
          fetchPatientAppointments(),
          fetchDoctors()
        ]);
        
        console.log('Appointments loaded:', apps);
        console.log('Doctors loaded:', doctors);
        
        setAppointments(Array.isArray(apps) ? apps : []);
        setDoctorList(Array.isArray(doctors) ? doctors.map(d => ({ ...d, specialization: d.specialization || 'General Medicine' })) : []);
        
        console.log('State updated - Appointments:', appointments.length, 'Doctors:', doctorList.length);
      } catch (e) {
        console.error('Error in load function:', e);
        Alert.alert('Error', 'Failed to load appointments');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [responsiveState]);

  const fetchDoctors = async () => {
    try {
      // Use the authenticated service function from patientService
      const { fetchDoctors: fetchDoctorsService } = await import('../../../services/patientService');
      const doctors = await fetchDoctorsService();
      console.log('Doctors fetched via service:', doctors);
      return doctors;
    } catch (e) {
      console.error('Error fetching doctors via service:', e);
      
      // Fallback: try to get token from secure store
      try {
        let token = null;
        
        if (Platform.OS === 'web') {
          // For web, try to get from sessionStorage or localStorage
          token = sessionStorage.getItem('access_token') || localStorage.getItem('access_token');
        } else {
          // For mobile, use secure store
          const SecureStore = await import('expo-secure-store');
          token = await SecureStore.default.getItemAsync('access_token');
        }
        
        console.log('Token from storage:', token ? 'Found' : 'Not found');
        
        if (!token) {
          console.error('No auth token found in storage');
          return [];
        }
        
        // Make direct API call with auth token
        const base = 'http://localhost:3001/api';
        const resp = await axios.get(`${base}/users/doctors`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        console.log('Direct API doctors response:', resp.data);
        
        if (resp.data && Array.isArray(resp.data)) {
          return resp.data.map(d => ({ 
            id: d.id, 
            name: `Dr. ${d.first_name} ${d.last_name}`,
            specialization: d.specialization || 'General Medicine'
          }));
        } else {
          console.log('Invalid doctors data format:', resp.data);
          return [];
        }
      } catch (fallbackError) {
        console.error('Fallback API call failed:', fallbackError);
        return [];
      }
    }
  };

  const handleBook = async () => {
    try {
      if (!selectedDoctor?.id || !date || !time) {
        Alert.alert('Missing info', 'Please pick doctor, date and time');
        return;
      }
      const created = await bookAppointment({
        doctorUserId: selectedDoctor.id,
        appointmentDate: date,
        appointmentTime: time,
        reasonForVisit: reason || undefined,
      });
      Alert.alert('Booked', 'Appointment booked successfully');
      // refresh list
      const apps = await fetchPatientAppointments();
      setAppointments(Array.isArray(apps) ? apps : []);
      setSelectedDoctor(null); setDate(''); setTime(''); setReason('');
      setShowBookingModal(false);
      setBookingStep('doctor');
    } catch (e: any) {
      Alert.alert('Failed', e?.response?.data?.message || e?.message || 'Booking failed');
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await cancelAppointment(id);
      setAppointments(prev => prev.filter(a => a.id !== id));
    } catch (e: any) {
      Alert.alert('Failed', e?.response?.data?.message || e?.message || 'Cancel failed');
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
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    } catch (e) {
      return appointmentTime;
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, responsiveState.isMobile && styles.headerMobile]}>
        <Text style={[styles.headerTitle, responsiveState.isMobile && styles.headerTitleMobile]}>My Appointments</Text>
        <Text style={[styles.headerSubtitle, responsiveState.isMobile && styles.headerSubtitleMobile]}>Manage your healthcare schedule</Text>
      </View>
      
      {/* Tab Navigation */}
      <View style={[styles.tabContainer, responsiveState.isMobile && styles.tabContainerMobile]}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'upcoming' && styles.activeTab]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' ? styles.activeTabText : styles.inactiveTabText]}>
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'past' && styles.activeTab]}
          onPress={() => setActiveTab('past')}
        >
          <Text style={[styles.tabText, activeTab === 'past' ? styles.activeTabText : styles.inactiveTabText]}>
            Past
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading appointments...</Text>
          </View>
        ) : (
          <View style={styles.appointmentsContainer}>
            {appointments.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>📅</Text>
                <Text style={styles.emptyTitle}>No {activeTab} appointments</Text>
                <Text style={styles.emptySubtitle}>
                  {activeTab === 'upcoming' 
                    ? 'Book your first appointment to get started' 
                    : 'Your past appointments will appear here'
                  }
                </Text>
              </View>
            ) : (
              appointments.map(a => (
                <View key={a.id} style={[styles.appointmentCard, responsiveState.isMobile && styles.appointmentCardMobile]}>
                  <View style={[styles.appointmentHeader, responsiveState.isMobile && styles.appointmentHeaderMobile]}>
                    <View style={styles.appointmentTimeContainer}>
                      <Text style={[styles.appointmentTime, responsiveState.isMobile && styles.appointmentTimeMobile]}>
                        {formatAppointmentTime(a.appointmentTime)}
                      </Text>
                      <Text style={[styles.appointmentDate, responsiveState.isMobile && styles.appointmentDateMobile]}>
                        {formatAppointmentDate(a.appointmentTime)}
                      </Text>
                    </View>
                    <View style={styles.appointmentStatus}>
                      <View style={styles.statusBadge}>
                        <Text style={styles.statusText}>Scheduled</Text>
                      </View>
                    </View>
                  </View>
                  
                  <View style={styles.appointmentDetails}>
                    <Text style={[styles.doctorName, responsiveState.isMobile && styles.doctorNameMobile]}>
                      {a.doctorName || 'Dr. Unknown'}
                    </Text>
                    <Text style={[styles.appointmentReason, responsiveState.isMobile && styles.appointmentReasonMobile]}>
                      {a.appointmentReason || 'General consultation'}
                    </Text>
                    <Text style={styles.appointmentLocation}>📍 Clinic Consultation</Text>
                  </View>
                  
                  {activeTab === 'upcoming' && (
                    <View style={[styles.appointmentActions, responsiveState.isMobile && styles.appointmentActionsMobile]}>
                      <TouchableOpacity style={[styles.actionButton, responsiveState.isMobile && styles.actionButtonMobile]}>
                        <Text style={[styles.actionButtonText, responsiveState.isMobile && styles.actionButtonTextMobile]}>📅 Add to Calendar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.actionButton, responsiveState.isMobile && styles.actionButtonMobile]}>
                        <Text style={[styles.actionButtonText, responsiveState.isMobile && styles.actionButtonTextMobile]}>🔄 Reschedule</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.actionButton, styles.cancelButton, responsiveState.isMobile && styles.actionButtonMobile]} 
                        onPress={() => handleCancel(a.id)}
                      >
                        <Text style={styles.cancelButtonText}>❌ Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity style={[styles.fab, responsiveState.isMobile && styles.fabMobile]} onPress={() => setShowBookingModal(true)}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Booking Modal */}
      {showBookingModal && (
        <View style={styles.modalOverlay}>
                  <View style={[styles.modalContainer, responsiveState.isMobile && styles.modalContainerMobile]}>
          <View style={[styles.modalHeader, responsiveState.isMobile && styles.modalHeaderMobile]}>
            <Text style={[styles.modalTitle, responsiveState.isMobile && styles.modalTitleMobile]}>Book New Appointment</Text>
              <TouchableOpacity onPress={resetBooking} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            {bookingStep === 'doctor' && (
              <View style={[styles.modalContent, responsiveState.isMobile && styles.modalContentMobile]}>
                <Text style={[styles.stepTitle, responsiveState.isMobile && styles.stepTitleMobile]}>Step 1: Choose Your Doctor</Text>
                <Text style={[styles.stepSubtitle, responsiveState.isMobile && styles.stepSubtitleMobile]}>Select a healthcare provider based on your needs</Text>
                
                <ScrollView style={styles.doctorsList} showsVerticalScrollIndicator={false}>
                  {doctorList.map(doctor => (
                    <TouchableOpacity 
                      key={doctor.id} 
                      style={[styles.doctorCard, responsiveState.isMobile && styles.doctorCardMobile]}
                      onPress={() => {
                        setSelectedDoctor(doctor);
                        setBookingStep('datetime');
                      }}
                    >
                      <View style={styles.doctorCardHeader}>
                        <View style={styles.doctorAvatar}>
                          <Text style={styles.doctorInitials}>
                            {doctor.name.split(' ').slice(1).map(n => n[0]).join('')}
                          </Text>
                        </View>
                                                 <View style={styles.doctorInfo}>
                           <Text style={[styles.doctorCardName, responsiveState.isMobile && styles.doctorCardNameMobile]}>{doctor.name}</Text>
                           <Text style={styles.doctorSpecialty}>{doctor.specialization}</Text>
                         </View>
                      </View>
                      <View style={styles.doctorCardFooter}>
                        <Text style={styles.selectText}>Click to select this doctor</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {bookingStep === 'datetime' && (
              <View style={[styles.modalContent, responsiveState.isMobile && styles.modalContentMobile]}>
                <Text style={[styles.stepTitle, responsiveState.isMobile && styles.stepTitleMobile]}>Step 2: Select Date & Time</Text>
                <Text style={[styles.stepSubtitle, responsiveState.isMobile && styles.stepSubtitleMobile]}>Choose when you'd like to see {selectedDoctor?.name}</Text>
                
                <View style={[styles.selectedDoctorInfo, responsiveState.isMobile && styles.selectedDoctorInfoMobile]}>
                  <View style={styles.selectedDoctorAvatar}>
                    <Text style={styles.selectedDoctorInitials}>
                      {selectedDoctor?.name.split(' ').slice(1).map(n => n[0]).join('')}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.selectedDoctorName, responsiveState.isMobile && styles.selectedDoctorNameMobile]}>{selectedDoctor?.name}</Text>
                    <Text style={styles.selectedDoctorSpecialty}>{selectedDoctor?.specialization}</Text>
                  </View>
                </View>
                
                <View style={[styles.formGrid, responsiveState.isMobile && styles.formGridMobile]}>
                  <View style={styles.formColumn}>
                    <Text style={styles.formLabel}>Date</Text>
                    <TextInput 
                      value={date} 
                      onChangeText={setDate} 
                      placeholder="YYYY-MM-DD" 
                      style={[styles.formInput, responsiveState.isMobile && styles.formInputMobile]}
                    />
                  </View>
                  <View style={styles.formColumn}>
                    <Text style={styles.formLabel}>Time</Text>
                    <TextInput 
                      value={time} 
                      onChangeText={setTime} 
                      placeholder="HH:MM" 
                      style={[styles.formInput, responsiveState.isMobile && styles.formInputMobile]}
                    />
                  </View>
                </View>
                
                <View style={styles.formRow}>
                  <Text style={styles.formLabel}>Reason for Visit (Optional)</Text>
                  <TextInput 
                    value={reason} 
                    onChangeText={setReason} 
                    placeholder="Describe your symptoms or reason for the appointment" 
                    style={[styles.formInput, styles.textArea, responsiveState.isMobile && styles.formInputMobile]}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={[styles.modalActions, responsiveState.isMobile && styles.modalActionsMobile]}>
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

            {bookingStep === 'confirm' && (
              <View style={[styles.modalContent, isMobile && styles.modalContentMobile]}>
                <Text style={[styles.stepTitle, isMobile && styles.stepTitleMobile]}>Step 3: Confirm Your Appointment</Text>
                <Text style={[styles.stepSubtitle, isMobile && styles.stepSubtitleMobile]}>Please review the details below</Text>
                
                <View style={[styles.confirmationCard, isMobile && styles.confirmationCardMobile]}>
                  <View style={styles.confirmationDoctor}>
                    <View style={styles.confirmationAvatar}>
                      <Text style={styles.confirmationInitials}>
                        {selectedDoctor?.name.split(' ').slice(1).map(n => n[0]).join('')}
                      </Text>
                    </View>
                    <View style={styles.confirmationDoctorInfo}>
                      <Text style={[styles.confirmationDoctorName, isMobile && styles.confirmationDoctorNameMobile]}>{selectedDoctor?.name}</Text>
                      <Text style={styles.confirmationDoctorSpecialty}>{selectedDoctor?.specialization}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.confirmationDivider} />
                  
                  <View style={styles.confirmationDetails}>
                    <View style={[styles.confirmationRow, isMobile && styles.confirmationRowMobile]}>
                      <Text style={styles.confirmationLabel}>📅 Date:</Text>
                      <Text style={styles.confirmationValue}>{date}</Text>
                    </View>
                    <View style={[styles.confirmationRow, isMobile && styles.confirmationRowMobile]}>
                      <Text style={styles.confirmationLabel}>🕐 Time:</Text>
                      <Text style={styles.confirmationValue}>{time}</Text>
                    </View>
                    {reason && (
                      <View style={[styles.confirmationRow, isMobile && styles.confirmationRowMobile]}>
                        <Text style={styles.confirmationLabel}>📝 Reason:</Text>
                        <Text style={styles.confirmationValue}>{reason}</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={[styles.modalActions, isMobile && styles.modalActionsMobile]}>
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
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    minHeight: '100%',
  } as any,
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
    textAlign: 'center',
  },
  headerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  headerTitleMobile: {
    fontSize: 24,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  headerSubtitleMobile: {
    fontSize: 14,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 24,
    borderRadius: 12,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  tabContainerMobile: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#3498db',
  },
  tabText: {
    fontWeight: '600',
    fontSize: 16,
  },
  activeTabText: {
    color: '#fff',
  },
  inactiveTabText: {
    color: '#7f8c8d',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 18,
    color: '#7f8c8d',
  },
  appointmentsContainer: {
    paddingBottom: 100,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 24,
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
    maxWidth: 400,
  },
  appointmentCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  appointmentCardMobile: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 12,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  appointmentHeaderMobile: {
    marginBottom: 16,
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
  appointmentTimeMobile: {
    fontSize: 20,
  },
  appointmentDate: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  appointmentDateMobile: {
    fontSize: 14,
  },
  appointmentStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    backgroundColor: '#27ae60',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  appointmentDetails: {
    marginBottom: 24,
  },
  doctorName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  doctorNameMobile: {
    fontSize: 18,
  },
  appointmentReason: {
    fontSize: 16,
    color: '#34495e',
    marginBottom: 8,
  },
  appointmentReasonMobile: {
    fontSize: 14,
  },
  appointmentLocation: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  appointmentActions: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  appointmentActionsMobile: {
    gap: 8,
  },
  actionButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  actionButtonMobile: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flex: 1,
    minWidth: '30%',
  },
  actionButtonText: {
    color: '#2c3e50',
    fontSize: 14,
    fontWeight: '500',
  },
  actionButtonTextMobile: {
    fontSize: 12,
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
    bottom: 32,
    left: '50%',
    marginLeft: -28,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabMobile: {
    bottom: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    marginLeft: -24,
  },
  fabText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '90%',
    maxWidth: 600,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 25,
    elevation: 20,
  },
  modalContainerMobile: {
    width: '95%',
    maxWidth: '95%',
    maxHeight: '95%',
    borderRadius: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  modalHeaderMobile: {
    padding: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
  },
  modalTitleMobile: {
    fontSize: 20,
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
  modalContent: {
    padding: 24,
    maxHeight: '70%',
  },
  modalContentMobile: {
    padding: 16,
    maxHeight: '75%',
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepTitleMobile: {
    fontSize: 18,
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 32,
    textAlign: 'center',
  },
  stepSubtitleMobile: {
    fontSize: 14,
    marginBottom: 24,
  },
  selectedDoctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    marginBottom: 32,
  },
  selectedDoctorInfoMobile: {
    padding: 16,
    marginBottom: 24,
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
    color: '#fff',
  },
  selectedDoctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  selectedDoctorNameMobile: {
    fontSize: 16,
  },
  selectedDoctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  formGrid: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 24,
  },
  formGridMobile: {
    flexDirection: 'column',
    gap: 16,
  },
  formColumn: {
    flex: 1,
  },
  formRow: {
    marginBottom: 24,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e1e8ed',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  formInputMobile: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  doctorsList: {
    maxHeight: 400,
  },
  doctorCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#e1e8ed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  doctorCardMobile: {
    padding: 16,
    marginBottom: 12,
  },
  doctorCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  doctorAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  doctorInitials: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  doctorInfo: {
    flex: 1,
  },
  doctorCardName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  doctorCardNameMobile: {
    fontSize: 16,
  },
  doctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  doctorCardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 16,
    alignItems: 'center',
  },
  selectText: {
    fontSize: 12,
    color: '#3498db',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 32,
    gap: 16,
  },
  modalActionsMobile: {
    marginTop: 24,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    transition: 'all 0.2s ease',
  } as any,
  primaryButton: {
    backgroundColor: '#3498db',
  },
  secondaryButton: {
    backgroundColor: '#95a5a6',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmationCard: {
    backgroundColor: '#f8f9fa',
    padding: 24,
    borderRadius: 16,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  confirmationCardMobile: {
    padding: 16,
    marginBottom: 24,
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
    color: '#fff',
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
  confirmationDoctorNameMobile: {
    fontSize: 16,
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
  confirmationRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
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
