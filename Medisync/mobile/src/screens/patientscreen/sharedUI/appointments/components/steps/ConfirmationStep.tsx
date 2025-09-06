import React from 'react';
import { View, Text, TextInput, StyleSheet, Platform, Dimensions } from 'react-native';

type Doctor = { id: string; name: string; specialization: string };

type Props = {
  selectedDoctor: Doctor;
  selectedDate: Date;
  selectedTime: Date;
  reason: string;
  onReasonChange: (reason: string) => void;
};

export default function ConfirmationStep({ 
  selectedDoctor, 
  selectedDate, 
  selectedTime, 
  reason, 
  onReasonChange 
}: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (time: Date) => {
    return time.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <View style={[styles.container, isDesktop && styles.desktopContainer]}>
      <Text style={[styles.title, isDesktop && styles.desktopTitle]}>
        Confirm Your Appointment
      </Text>
      <Text style={[styles.subtitle, isDesktop && styles.desktopSubtitle]}>
        Please review the details below and add any additional notes
      </Text>
      
      {/* Doctor Information */}
      <View style={[styles.confirmationCard, isDesktop && styles.desktopConfirmationCard]}>
        <View style={[styles.confirmationDoctor, isDesktop && styles.desktopConfirmationDoctor]}>
          <View style={[styles.confirmationAvatar, isDesktop && styles.desktopConfirmationAvatar]}>
            <Text style={styles.confirmationInitials}>
              {selectedDoctor.name.split(' ').map(n => n[0]).join('').toUpperCase()}
            </Text>
          </View>
          <View style={styles.confirmationDoctorInfo}>
            <Text style={[styles.confirmationDoctorName, isDesktop && styles.desktopConfirmationDoctorName]}>
              {selectedDoctor.name}
            </Text>
            <Text style={[styles.confirmationDoctorSpecialty, isDesktop && styles.desktopConfirmationDoctorSpecialty]}>
              {selectedDoctor.specialization}
            </Text>
          </View>
        </View>
        
        <View style={[styles.confirmationDivider, isDesktop && styles.desktopConfirmationDivider]} />
        
        {/* Appointment Details */}
        <View style={styles.confirmationDetails}>
          <View style={[styles.confirmationRow, isDesktop && styles.desktopConfirmationRow]}>
            <Text style={[styles.confirmationLabel, isDesktop && styles.desktopConfirmationLabel]}>📅 Date:</Text>
            <Text style={[styles.confirmationValue, isDesktop && styles.desktopConfirmationValue]}>
              {formatDate(selectedDate)}
            </Text>
          </View>
          <View style={[styles.confirmationRow, isDesktop && styles.desktopConfirmationRow]}>
            <Text style={[styles.confirmationLabel, isDesktop && styles.desktopConfirmationLabel]}>🕐 Time:</Text>
            <Text style={[styles.confirmationValue, isDesktop && styles.desktopConfirmationValue]}>
              {formatTime(selectedTime)}
            </Text>
          </View>
        </View>
      </View>

      {/* Reason Input */}
      <View style={[styles.reasonContainer, isDesktop && styles.desktopReasonContainer]}>
        <Text style={[styles.reasonLabel, isDesktop && styles.desktopReasonLabel]}>
          Reason for Visit (Optional)
        </Text>
        <TextInput
          value={reason}
          onChangeText={onReasonChange}
          placeholder="Describe your symptoms or reason for the appointment"
          style={[styles.reasonInput, isDesktop && styles.desktopReasonInput]}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
        <Text style={[styles.reasonHelperText, isDesktop && styles.desktopReasonHelperText]}>
          This information helps your doctor prepare for your visit
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
  container: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 22,
  },
  confirmationCard: {
    backgroundColor: '#f8f9fa',
    padding: 24,
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e1e8ed',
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
  reasonContainer: {
    marginBottom: 24,
  },
  reasonLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  reasonInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e1e8ed',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#2c3e50',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  reasonHelperText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 8,
    lineHeight: 16,
  },

  // Desktop styles
  desktopContainer: {
    padding: 0,
  },
  desktopTitle: {
    fontSize: 28,
    textAlign: 'left',
  },
  desktopSubtitle: {
    fontSize: 18,
    textAlign: 'left',
    marginBottom: 40,
  },
  desktopConfirmationCard: {
    padding: 32,
    borderRadius: 20,
    marginBottom: 32,
  },
  desktopConfirmationDoctor: {
    marginBottom: 24,
  },
  desktopConfirmationAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 20,
  },
  desktopConfirmationDoctorName: {
    fontSize: 20,
  },
  desktopConfirmationDoctorSpecialty: {
    fontSize: 16,
  },
  desktopConfirmationDivider: {
    marginVertical: 24,
  },
  desktopConfirmationRow: {
    justifyContent: 'space-between',
  },
  desktopConfirmationLabel: {
    fontSize: 18,
  },
  desktopConfirmationValue: {
    fontSize: 18,
  },
  desktopReasonContainer: {
    marginBottom: 32,
  },
  desktopReasonLabel: {
    fontSize: 18,
    marginBottom: 12,
  },
  desktopReasonInput: {
    padding: 20,
    fontSize: 18,
    minHeight: 120,
    borderRadius: 16,
  },
  desktopReasonHelperText: {
    fontSize: 14,
    marginTop: 12,
    lineHeight: 20,
  },
});
