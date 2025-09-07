import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, Dimensions } from 'react-native';
import BookingScreen from './BookingScreen';
import AppointmentHistoryScreen from './AppointmentHistoryScreen';

type Doctor = { id: string; name: string; specialization: string };
type Appointment = { 
  id: string; 
  appointmentTime: string; 
  appointmentReason?: string; 
  doctorName?: string; 
};

type Props = {
  appointments: Appointment[];
  pastAppointments: Appointment[];
  doctorList: Doctor[];
  loading: boolean;
  showHistory: boolean;
  showBookingModal: boolean;
  bookingStep: 'doctor' | 'datetime' | 'confirm';
  selectedDoctor: Doctor | null;
  date: string;
  time: string;
  reason: string;
  setShowBookingModal: (value: boolean) => void;
  setBookingStep: (step: 'doctor' | 'datetime' | 'confirm') => void;
  setSelectedDoctor: (doctor: Doctor | null) => void;
  setDate: (value: string) => void;
  setTime: (value: string) => void;
  setReason: (value: string) => void;
  onCreateAppointment: () => void;
  onEditAppointment: (appointment: Appointment) => void;
  onCancelAppointment: (appointment: Appointment) => void;
  onShowHistory: () => void;
  onHideHistory: () => void;
  onConfirmBooking: () => void;
  resetBooking: () => void;
  formatAppointmentTime: (time: string) => string;
  formatAppointmentDate: (time: string) => string;
};

export default function AppointmentsLayout({
  appointments, pastAppointments, doctorList, loading, showHistory,
  showBookingModal, bookingStep, selectedDoctor, date, time, reason,
  setShowBookingModal, setBookingStep, setSelectedDoctor, setDate, setTime, setReason,
  onCreateAppointment, onEditAppointment, onCancelAppointment,
  onShowHistory, onHideHistory, onConfirmBooking, resetBooking,
  formatAppointmentTime, formatAppointmentDate
}: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;
  const isMobile = Platform.OS !== 'web' || width <= 600;
  const isSmallScreen = width <= 480; // Very small screens (phones)

  // Remove local showBookingScreen state

  const handleBackFromBooking = () => {
    setShowBookingModal(false);
    resetBooking();
  };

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
              <Text style={[styles.doctorSpecialty, isDesktop && styles.desktopDoctorSpecialty]}>
                General Medicine
              </Text>
            </View>
            <View style={[styles.statusBadge, isDesktop && styles.desktopStatusBadge]}>
              <Text style={[styles.statusText, isDesktop && styles.desktopStatusText]}>
                Scheduled
              </Text>
            </View>
          </View>
          
          <View style={[styles.appointmentDetails, isDesktop && styles.desktopAppointmentDetails]}>
            <View style={[styles.detailRow, isDesktop && styles.desktopDetailRow]}>
              <Text style={[styles.detailLabel, isDesktop && styles.desktopDetailLabel]}>📅 Date:</Text>
              <Text style={[styles.detailValue, isDesktop && styles.desktopDetailValue]}>
                {appointmentDate.toDateString()}
              </Text>
            </View>
            <View style={[styles.detailRow, isDesktop && styles.desktopDetailRow]}>
              <Text style={[styles.detailLabel, isDesktop && styles.desktopDetailLabel]}>🕐 Time:</Text>
              <Text style={[styles.detailValue, isDesktop && styles.desktopDetailValue]}>
                {appointmentDate.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                })}
              </Text>
            </View>
            {appointment.appointmentReason && (
              <View style={[styles.detailRow, isDesktop && styles.desktopDetailRow]}>
                <Text style={[styles.detailLabel, isDesktop && styles.desktopDetailLabel]}>📝 Reason:</Text>
                <Text style={[styles.detailValue, isDesktop && styles.desktopDetailValue]}>
                  {appointment.appointmentReason}
                </Text>
              </View>
            )}
          </View>
          
          <View style={[styles.appointmentActions, isDesktop && styles.desktopAppointmentActions]}>
            <TouchableOpacity 
              style={[styles.actionButton, styles.editButton, isDesktop && styles.desktopActionButton]}
              onPress={() => onEditAppointment(appointment)}
            >
              <Text style={[styles.actionButtonText, isDesktop && styles.desktopActionButtonText]}>
                Edit
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionButton, styles.cancelButton, isDesktop && styles.desktopActionButton]}
              onPress={() => onCancelAppointment(appointment)}
            >
              <Text style={[styles.actionButtonText, isDesktop && styles.desktopActionButtonText]}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    } catch (error) {
      console.error('Error rendering appointment card:', error);
      return null;
    }
  };

  // Show history screen if active
  if (loading) {
    return (
      <View style={[styles.container, isDesktop && styles.desktopContainer]}>
        <Text style={[styles.loadingText, isDesktop && styles.desktopLoadingText]}>
          Loading appointments...
        </Text>
      </View>
    );
  }

  if (showHistory) {
    return (
      <AppointmentHistoryScreen
        appointments={pastAppointments}
        onBack={onHideHistory}
        formatAppointmentTime={formatAppointmentTime}
        formatAppointmentDate={formatAppointmentDate}
      />
    );
  }

  // Show booking screen if active
  if (showBookingModal) {
    return (
      <BookingScreen
        doctors={doctorList}
        onBack={() => {
          setShowBookingModal(false);
          resetBooking();
        }}
        onConfirm={() => {
          onConfirmBooking();
        }}
      />
    );
  }

  return (
    <View style={[styles.container, isDesktop && styles.desktopContainer]}>
      <View style={[styles.header, isDesktop && styles.desktopHeader]}>
        <Text style={[styles.title, isDesktop && styles.desktopTitle]}>
          My Appointments
        </Text>
        <View style={[styles.headerButtons, isDesktop && styles.desktopHeaderButtons]}>
          <TouchableOpacity 
            style={[styles.historyButton, isDesktop && styles.desktopHistoryButton]}
            onPress={onShowHistory}
            accessibilityLabel="View Appointment History"
            accessibilityHint="Tap to view your past appointments"
          >
            <Text style={[styles.historyButtonText, isDesktop && styles.desktopHistoryButtonText]}>
              📅 History
            </Text>
          </TouchableOpacity>
          {!isSmallScreen && (
            <TouchableOpacity 
              style={[styles.createButton, isDesktop && styles.desktopCreateButton]}
              onPress={() => setShowBookingModal(true)}
              accessibilityLabel="Book New Appointment"
              accessibilityHint="Tap to create a new appointment"
            >
              <Text style={[styles.createButtonText, isDesktop && styles.desktopCreateButtonText]}>
                {isDesktop ? '+ Book New Appointment' : '+ Book'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView 
        style={[styles.appointmentsList, isDesktop && styles.desktopAppointmentsList]}
        showsVerticalScrollIndicator={false}
      >
        {appointments.length === 0 ? (
          <View style={[styles.emptyState, isDesktop && styles.desktopEmptyState]}>
            <Text style={[styles.emptyStateText, isDesktop && styles.desktopEmptyStateText]}>
              No appointments scheduled
            </Text>
            <Text style={[styles.emptyStateSubtext, isDesktop && styles.desktopEmptyStateSubtext]}>
              Book your first appointment to get started
            </Text>
          </View>
        ) : (
          appointments.map(renderAppointmentCard).filter(Boolean)
        )}
      </ScrollView>

      {/* Floating Action Button for Small Screens Only */}
      {isSmallScreen && (
        <TouchableOpacity 
          style={styles.fab}
          onPress={() => setShowBookingModal(true)}
          accessibilityLabel="Book New Appointment"
          accessibilityHint="Tap to create a new appointment"
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 20,
    minWidth: 80,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  historyButtonText: {
    color: '#2c3e50',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
  },
  createButton: {
    backgroundColor: '#3498db',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 20,
    minWidth: 80,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  // Floating Action Button styles
  fab: {
    position: 'absolute',
    bottom: 20,
    left: '50%',
    marginLeft: -28, // Half of button width (56/2) to center it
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
    zIndex: 1000,
  },
  fabText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  appointmentsList: {
    flex: 1,
    padding: 16,
    paddingBottom: 90, // Extra space for FAB
  },
  appointmentCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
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
    marginBottom: 12,
  },
  doctorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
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
    marginBottom: 2,
  },
  doctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  statusBadge: {
    backgroundColor: '#e8f5e8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#2d5a2d',
    fontWeight: '600',
  },
  appointmentDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  detailLabel: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  detailValue: {
    fontSize: 14,
    color: '#2c3e50',
    fontWeight: '500',
  },
  appointmentActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  editButton: {
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#3498db',
  },
  cancelButton: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#7f8c8d',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    marginTop: 40,
  },

  // Desktop styles
  desktopContainer: {
    padding: 24,
  },
  desktopHeader: {
    padding: 24,
    marginBottom: 24,
  },
  desktopHeaderButtons: {
    gap: 16,
  },
  desktopHistoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    minWidth: 100,
    minHeight: 44,
  },
  desktopHistoryButtonText: {
    fontSize: 14,
  },
  desktopTitle: {
    fontSize: 28,
  },
  desktopCreateButton: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 10,
  },
  desktopCreateButtonText: {
    fontSize: 16,
  },
  desktopAppointmentsList: {
    padding: 0,
    paddingBottom: 0, // No extra padding needed for desktop
  },
  desktopAppointmentCard: {
    padding: 24,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  desktopAppointmentHeader: {
    marginBottom: 16,
  },
  desktopDoctorAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 16,
  },
  desktopDoctorInitials: {
    fontSize: 18,
  },
  desktopDoctorName: {
    fontSize: 18,
  },
  desktopDoctorSpecialty: {
    fontSize: 14,
  },
  desktopStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  desktopStatusText: {
    fontSize: 13,
  },
  desktopAppointmentDetails: {
    marginBottom: 16,
  },
  desktopDetailRow: {
    marginBottom: 6,
  },
  desktopDetailLabel: {
    fontSize: 15,
  },
  desktopDetailValue: {
    fontSize: 15,
  },
  desktopAppointmentActions: {
    gap: 12,
  },
  desktopActionButton: {
    paddingVertical: 10,
    borderRadius: 8,
  },
  desktopActionButtonText: {
    fontSize: 14,
  },
  desktopEmptyState: {
    paddingVertical: 80,
  },
  desktopEmptyStateText: {
    fontSize: 20,
  },
  desktopEmptyStateSubtext: {
    fontSize: 16,
  },
  desktopLoadingText: {
    fontSize: 18,
    marginTop: 60,
  },
});
