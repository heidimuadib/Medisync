import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Doctor = { id: string; name: string; specialization: string };

type Props = {
  selectedDoctor: Doctor | null;
  date: string;
  time: string;
  reason: string;
};

export default function ConfirmStep({ selectedDoctor, date, time, reason }: Props) {
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Step 3: Confirm Your Appointment</Text>
      <Text style={styles.stepSubtitle}>Please review the details below</Text>
      
      <View style={styles.confirmationCard}>
        <View style={styles.confirmationDoctor}>
          <View style={styles.confirmationAvatar}>
            <Text style={styles.confirmationInitials}>
              {selectedDoctor?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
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
          {!!reason && (
            <View style={styles.confirmationRow}>
              <Text style={styles.confirmationLabel}>📝 Reason:</Text>
              <Text style={styles.confirmationValue}>{reason}</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 28,
    textAlign: 'center',
    lineHeight: 22,
  },
  confirmationCard: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  confirmationDoctor: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  confirmationAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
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
    alignItems: 'flex-start',
  },
  confirmationLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7f8c8d',
    flex: 1,
  },
  confirmationValue: {
    fontSize: 16,
    color: '#2c3e50',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
});
