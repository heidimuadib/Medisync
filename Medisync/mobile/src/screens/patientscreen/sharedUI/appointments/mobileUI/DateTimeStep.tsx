import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';

type Doctor = { id: string; name: string; specialization: string };

type Props = {
  selectedDoctor: Doctor | null;
  date: string;
  time: string;
  reason: string;
  setDate: (v: string) => void;
  setTime: (v: string) => void;
  setReason: (v: string) => void;
};

export default function DateTimeStep({ selectedDoctor, date, time, reason, setDate, setTime, setReason }: Props) {
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Step 2: Select Date & Time</Text>
      <Text style={styles.stepSubtitle}>Choose when you'd like to see {selectedDoctor?.name}</Text>
      
      <View style={styles.selectedDoctorInfo}>
        <View style={styles.selectedDoctorAvatar}>
          <Text style={styles.selectedDoctorInitials}>
            {selectedDoctor?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
          </Text>
        </View>
        <View style={styles.selectedDoctorDetails}>
          <Text style={styles.selectedDoctorName}>{selectedDoctor?.name}</Text>
          <Text style={styles.selectedDoctorSpecialty}>{selectedDoctor?.specialization}</Text>
        </View>
      </View>
      
      <View style={styles.formSection}>
        <View style={styles.formRow}>
          <View style={styles.formField}>
            <Text style={styles.formLabel}>Date</Text>
            <TextInput 
              value={date} 
              onChangeText={setDate} 
              placeholder="YYYY-MM-DD" 
              style={styles.formInput}
              keyboardType="default"
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.formLabel}>Time</Text>
            <TextInput 
              value={time} 
              onChangeText={setTime} 
              placeholder="HH:MM" 
              style={styles.formInput}
              keyboardType="default"
            />
          </View>
        </View>
        
        <View style={styles.formField}>
          <Text style={styles.formLabel}>Reason for Visit (Optional)</Text>
          <TextInput 
            value={reason} 
            onChangeText={setReason} 
            placeholder="Describe your symptoms or reason for the appointment" 
            style={[styles.formInput, styles.textArea]} 
            multiline 
            numberOfLines={4}
            textAlignVertical="top"
          />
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
  selectedDoctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 16,
    marginBottom: 28,
  },
  selectedDoctorAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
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
  },
  formSection: {
    gap: 24,
  },
  formRow: {
    flexDirection: 'row',
    gap: 16,
  },
  formField: {
    flex: 1,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 10,
  },
  formInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e1e8ed',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    minHeight: 50,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
});
