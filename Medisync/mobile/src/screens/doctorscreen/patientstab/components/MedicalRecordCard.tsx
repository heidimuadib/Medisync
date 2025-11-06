import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { MedicalRecord } from '../types/patient.types';
import { formatDate } from '../utils/date.utils';

interface PatientInfo {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  address?: string;
  age?: number;
}

interface MedicalRecordCardProps {
  record: MedicalRecord;
  patient?: PatientInfo;
  onPress?: () => void;
  onDocumentPress?: (documentUrl: string) => void;
}

export default function MedicalRecordCard({ record, patient, onPress, onDocumentPress }: MedicalRecordCardProps) {
  // Format date for display
  const displayDate = formatDate(record.visit_date);
  
  // Doctor name - placeholder for now (can be enhanced to fetch from doctor_id)
  const doctorName = 'Dr. Maria Santos'; // TODO: Fetch from doctor_id if needed

  return (
    <TouchableOpacity 
      style={styles.recordCard}
      activeOpacity={0.7}
      onPress={onPress}
    >
      {/* Header: Icon, Date, and Doctor Name */}
      <View style={styles.cardHeader}>
        <View style={styles.headerTop}>
          <View style={styles.iconContainer}>
            <Text style={styles.medicalIcon}>🩺</Text>
          </View>
          <Text style={styles.visitDate}>{displayDate}</Text>
        </View>
        <Text style={styles.doctorName}>{doctorName}</Text>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Summary Content */}
      <View style={styles.summaryContent}>
        {record.diagnosis && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Diagnosis:</Text>
            <Text style={styles.summaryValue}>{record.diagnosis}</Text>
          </View>
        )}
        
        {record.chief_complaint && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Complaint:</Text>
            <Text style={styles.summaryValue}>{record.chief_complaint}</Text>
          </View>
        )}
      </View>

      {/* View Details Button */}
      <TouchableOpacity 
        style={styles.viewDetailsButton}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <MaterialIcons name="search" size={18} color="#3b82f6" />
        <Text style={styles.viewDetailsButtonText}>View Details</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  recordCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    marginBottom: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  iconContainer: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medicalIcon: {
    fontSize: 24,
  },
  visitDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  doctorName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748b',
    marginLeft: 40,
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 12,
  },
  summaryContent: {
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    marginBottom: 10,
    flexWrap: 'wrap',
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    minWidth: 80,
    marginRight: 8,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '400',
    color: '#1e293b',
    flex: 1,
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  viewDetailsButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3b82f6',
  },
});

