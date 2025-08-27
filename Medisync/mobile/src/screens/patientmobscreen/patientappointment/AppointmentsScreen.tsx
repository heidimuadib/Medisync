import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  Alert, 
  Animated,
  StatusBar,
  SafeAreaView
} from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { fetchPatientAppointments, bookAppointment, cancelAppointment, fetchDoctors as fetchDoctorsService } from '../../../services/patientService';
import { BookingModal, BookingPayload, appointmentStyles } from './AppointmentsDesign';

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
    <SafeAreaView style={appointmentStyles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Beautiful Header */}
      <View style={appointmentStyles.header}>
        <View style={appointmentStyles.headerContent}>
          <Text style={appointmentStyles.headerTitle}>My Appointments</Text>
          <Text style={appointmentStyles.headerSubtitle}>Manage your healthcare schedule</Text>
        </View>
        <View style={appointmentStyles.headerIcon}>
          <Text style={appointmentStyles.headerIconText}>📅</Text>
        </View>
      </View>
      
      {/* Enhanced Tab Navigation */}
      <View style={appointmentStyles.tabContainer}>
        <TouchableOpacity 
          style={[appointmentStyles.tab, activeTab === 'upcoming' && appointmentStyles.activeTab]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text style={[appointmentStyles.tabText, activeTab === 'upcoming' ? appointmentStyles.activeTabText : appointmentStyles.inactiveTabText]}>
            Upcoming
          </Text>
          {activeTab === 'upcoming' && <View style={appointmentStyles.activeTabIndicator} />}
        </TouchableOpacity>
        <TouchableOpacity 
          style={[appointmentStyles.tab, activeTab === 'past' && appointmentStyles.activeTab]}
          onPress={() => setActiveTab('past')}
        >
          <Text style={[appointmentStyles.tabText, activeTab === 'past' ? appointmentStyles.activeTabText : appointmentStyles.inactiveTabText]}>
            Past
          </Text>
          {activeTab === 'past' && <View style={appointmentStyles.activeTabIndicator} />}
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <Animated.View 
        style={[
          appointmentStyles.contentContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <ScrollView 
          style={appointmentStyles.scrollView} 
          contentContainerStyle={[appointmentStyles.scrollContent, { paddingBottom: 140 }]}
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <View style={appointmentStyles.loadingContainer}>
              <View style={appointmentStyles.loadingSpinner}>
                <Text style={appointmentStyles.loadingIcon}>⏳</Text>
              </View>
              <Text style={appointmentStyles.loadingText}>Loading your appointments...</Text>
            </View>
          ) : (
            <View style={appointmentStyles.appointmentsContainer}>
              {filterByTab(appointments, activeTab).length === 0 ? (
                <View style={appointmentStyles.emptyState}>
                  <View style={appointmentStyles.emptyIconContainer}>
                    <Text style={appointmentStyles.emptyIcon}>📅</Text>
                  </View>
                  <Text style={appointmentStyles.emptyTitle}>No {activeTab} appointments</Text>
                  <Text style={appointmentStyles.emptySubtitle}>
                    {activeTab === 'upcoming' 
                      ? 'Book your first appointment to get started on your health journey'
                      : 'Your past appointments will appear here for reference'
                    }
                  </Text>
                  {activeTab === 'upcoming' && (
                    <TouchableOpacity 
                      style={appointmentStyles.emptyActionButton}
                      onPress={() => setShowBookingModal(true)}
                    >
                      <Text style={appointmentStyles.emptyActionButtonText}>Book Appointment</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                filterByTab(appointments, activeTab).map((appointment, index) => (
                  <Animated.View 
                    key={appointment.id} 
                    style={[
                      appointmentStyles.appointmentCard,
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
                    <View style={appointmentStyles.appointmentHeader}>
                      <View style={appointmentStyles.appointmentTimeContainer}>
                        <Text style={appointmentStyles.appointmentTime}>
                          {formatAppointmentTime(appointment.appointmentTime)}
                        </Text>
                        <Text style={appointmentStyles.appointmentDate}>
                          {formatAppointmentDate(appointment.appointmentTime)}
                        </Text>
                      </View>
                      <View style={appointmentStyles.appointmentStatus}>
                        <View style={[appointmentStyles.statusBadge, { backgroundColor: getStatusColor(appointment.status) }]}>
                          <Text style={appointmentStyles.statusText}>
                            {appointment.status || 'Scheduled'}
                          </Text>
                        </View>
                      </View>
                    </View>
                    
                    <View style={appointmentStyles.appointmentDetails}>
                      <View style={appointmentStyles.doctorInfoRow}>
                        <View style={appointmentStyles.doctorAvatar}>
                          <Text style={appointmentStyles.doctorInitials}>
                            {appointment.doctorName ? 
                              appointment.doctorName.split(' ').slice(1).map((n: string) => n[0]).join('') || 'DR' :
                              'DR'
                            }
                          </Text>
                        </View>
                        <View style={appointmentStyles.doctorTextInfo}>
                          <Text style={appointmentStyles.doctorDisplayName}>
                            {appointment.doctorName || 'Dr. Unknown'}
                          </Text>
                          <Text style={appointmentStyles.appointmentReason}>
                            {appointment.appointmentReason || 'General consultation'}
                          </Text>
                        </View>
                      </View>
                      
                      <View style={appointmentStyles.appointmentLocation}>
                        <Text style={appointmentStyles.locationIcon}>📍</Text>
                        <Text style={appointmentStyles.locationText}>Clinic Consultation</Text>
                      </View>
                    </View>
                    
                    {activeTab === 'upcoming' && (
                      <View style={appointmentStyles.appointmentActions}>
                        <TouchableOpacity style={appointmentStyles.actionButton}>
                          <Text style={appointmentStyles.actionButtonText}>📅 Calendar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={appointmentStyles.actionButton}>
                          <Text style={appointmentStyles.actionButtonText}>🔄 Reschedule</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                          style={[appointmentStyles.actionButton, appointmentStyles.cancelButton]} 
                          onPress={() => handleCancel(appointment.id)}
                        >
                          <Text style={appointmentStyles.cancelButtonText}>❌ Cancel</Text>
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
        style={[appointmentStyles.fab, { bottom: 24 }]}
        onPress={() => setShowBookingModal(true)}
        activeOpacity={0.8}
      >
        <View style={appointmentStyles.fabContent}>
          <Text style={appointmentStyles.fabIcon}>+</Text>
          <Text style={appointmentStyles.fabText}>Book</Text>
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

