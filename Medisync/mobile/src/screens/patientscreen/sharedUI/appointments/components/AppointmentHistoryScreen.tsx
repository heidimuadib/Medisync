import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, Dimensions } from 'react-native';

type Doctor = { id: string; name: string; specialization: string };
type Appointment = { 
  id: string; 
  appointmentTime: string; 
  appointmentReason?: string;
  doctorName?: string;
};

type Props = {
  appointments: Appointment[];
  onBack: () => void;
  formatAppointmentTime: (time: string) => string;
  formatAppointmentDate: (time: string) => string;
};

export default function AppointmentHistoryScreen({ 
  appointments, 
  onBack, 
  formatAppointmentTime, 
  formatAppointmentDate 
}: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;

  const renderAppointmentCard = (appointment: Appointment) => {
    try {
      const appointmentDate = new Date(appointment.appointmentTime);
      
      // Validate the date
      if (isNaN(appointmentDate.getTime())) {
        console.warn('Invalid appointment date:', appointment.appointmentTime);
        return null;
      }
      
      const doctorName = appointment.doctorName || 'Unknown Doctor';
      const doctorInitials = doctorName.split(' ').map(n => n[0]).join('').toUpperCase();

      return (
        <View key={appointment.id} style={[styles.appointmentCard, isDesktop && styles.desktopAppointmentCard]}>
          <View style={[styles.appointmentHeader, isDesktop && styles.desktopAppointmentHeader]}>
            <View style={[styles.doctorAvatar, isDesktop && styles.desktopDoctorAvatar]}>
              <Text style={[styles.doctorInitials, isDesktop && styles.desktopDoctorInitials]}>
                {doctorInitials}
              </Text>
            </View>
            <View style={styles.appointmentInfo}>
              <Text style={[styles.doctorName, isDesktop && styles.desktopDoctorName]}>
                {doctorName}
              </Text>
              <Text style={[styles.appointmentDate, isDesktop && styles.desktopAppointmentDate]}>
                {formatAppointmentDate(appointment.appointmentTime)}
              </Text>
              <Text style={[styles.appointmentTime, isDesktop && styles.desktopAppointmentTime]}>
                {formatAppointmentTime(appointment.appointmentTime)}
              </Text>
            </View>
            <View style={[styles.statusBadge, isDesktop && styles.desktopStatusBadge]}>
              <Text style={[styles.statusText, isDesktop && styles.desktopStatusText]}>
                Completed
              </Text>
            </View>
          </View>
          
          {appointment.appointmentReason && (
            <View style={[styles.reasonContainer, isDesktop && styles.desktopReasonContainer]}>
              <Text style={[styles.reasonLabel, isDesktop && styles.desktopReasonLabel]}>
                Reason:
              </Text>
              <Text style={[styles.reasonText, isDesktop && styles.desktopReasonText]}>
                {appointment.appointmentReason}
              </Text>
            </View>
          )}
        </View>
      );
    } catch (error) {
      console.error('Error rendering appointment card:', error);
      return null;
    }
  };

  return (
    <View style={[styles.container, isDesktop && styles.desktopContainer]}>
      {/* Header */}
      <View style={[styles.header, isDesktop && styles.desktopHeader]}>
        <TouchableOpacity 
          style={[styles.backButton, isDesktop && styles.desktopBackButton]}
          onPress={onBack}
        >
          <Text style={[styles.backButtonText, isDesktop && styles.desktopBackButtonText]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.title, isDesktop && styles.desktopTitle]}>
          Appointment History
        </Text>
        <View style={styles.placeholder} />
      </View>

      {/* Content */}
      <ScrollView 
        style={[styles.content, isDesktop && styles.desktopContent]}
        showsVerticalScrollIndicator={false}
      >
        {appointments.length === 0 ? (
          <View style={[styles.emptyState, isDesktop && styles.desktopEmptyState]}>
            <Text style={[styles.emptyStateIcon, isDesktop && styles.desktopEmptyStateIcon]}>
              📅
            </Text>
            <Text style={[styles.emptyStateText, isDesktop && styles.desktopEmptyStateText]}>
              No Past Appointments
            </Text>
            <Text style={[styles.emptyStateSubtext, isDesktop && styles.desktopEmptyStateSubtext]}>
              Your completed appointments will appear here
            </Text>
          </View>
        ) : (
          <View style={[styles.appointmentsList, isDesktop && styles.desktopAppointmentsList]}>
            {appointments.map(renderAppointmentCard).filter(Boolean)}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  backButtonText: {
    fontSize: 20,
    color: '#2c3e50',
    fontWeight: '600',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    flex: 1,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  appointmentsList: {
    gap: 16,
  },
  appointmentCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  appointmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  doctorAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#95a5a6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  doctorInitials: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  appointmentInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  appointmentDate: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
    marginBottom: 2,
  },
  appointmentTime: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  statusBadge: {
    backgroundColor: '#27ae60',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  reasonContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  reasonLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7f8c8d',
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 14,
    color: '#2c3e50',
    lineHeight: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: 20,
  },

  // Desktop styles
  desktopContainer: {
    padding: 0,
  },
  desktopHeader: {
    padding: 24,
  },
  desktopBackButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 20,
  },
  desktopBackButtonText: {
    fontSize: 22,
  },
  desktopTitle: {
    fontSize: 24,
  },
  desktopContent: {
    padding: 24,
  },
  desktopAppointmentsList: {
    gap: 20,
  },
  desktopAppointmentCard: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  desktopAppointmentHeader: {
    marginBottom: 20,
  },
  desktopDoctorAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 20,
  },
  desktopDoctorInitials: {
    fontSize: 18,
  },
  desktopDoctorName: {
    fontSize: 18,
  },
  desktopAppointmentDate: {
    fontSize: 16,
  },
  desktopAppointmentTime: {
    fontSize: 16,
  },
  desktopStatusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  desktopStatusText: {
    fontSize: 14,
  },
  desktopReasonContainer: {
    marginTop: 16,
    paddingTop: 16,
  },
  desktopReasonLabel: {
    fontSize: 14,
  },
  desktopReasonText: {
    fontSize: 16,
    lineHeight: 24,
  },
  desktopEmptyState: {
    paddingVertical: 80,
  },
  desktopEmptyStateIcon: {
    fontSize: 64,
    marginBottom: 24,
  },
  desktopEmptyStateText: {
    fontSize: 24,
    marginBottom: 12,
  },
  desktopEmptyStateSubtext: {
    fontSize: 16,
    lineHeight: 24,
  },
});
