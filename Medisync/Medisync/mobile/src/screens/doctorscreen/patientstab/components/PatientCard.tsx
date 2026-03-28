import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { ProfileImage } from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import type { Patient } from '../types/patient.types';
import { calculateAge, maskEmail, getRelationshipInfo } from '../utils/patient.utils';
import { VitalsManager } from './PatientDetailsModal';

interface PatientCardProps {
  patient: Patient;
  onPress: (patient: Patient) => void;
  onDetailsPress?: (patient: Patient) => void;
  onMedicalRecordsPress?: (patient: Patient) => void;
  onVitalsPress?: (patient: Patient) => void;
  showDiagnosis?: boolean;
}

export default function PatientCard({ 
  patient, 
  onPress, 
  onDetailsPress, 
  onMedicalRecordsPress, 
  onVitalsPress,
  showDiagnosis = false
}: PatientCardProps) {
  // Prefetch vitals in background as soon as card renders
  // This makes the details modal "instant" as data is ready before you click.
  React.useEffect(() => {
    if (patient?.id) {
      VitalsManager.prefetchVitals(patient.id);
    }
  }, [patient?.id]);

  const age = calculateAge(patient.dateOfBirth);
  const { isPrimary, relationshipLabel } = getRelationshipInfo(patient);

  const handleDetailsPress = (e: any) => {
    e.stopPropagation();
    onDetailsPress?.(patient);
  };

  const handleMedicalRecordsPress = (e: any) => {
    e.stopPropagation();
    onMedicalRecordsPress?.(patient);
  };

  const handleVitalsPress = (e: any) => {
    e.stopPropagation();
    onVitalsPress?.(patient);
  };

  return (
    <TouchableOpacity
      style={styles.patientCard}
      onPress={() => onPress(patient)}
      activeOpacity={0.7}
    >
      <View style={styles.patientInfo}>
        <View style={styles.avatarContainer}>
          <ProfileImage user={patient} size={56} />
        </View>
        <View style={styles.patientDetails}>
          <View style={styles.patientNameRow}>
            <Text style={styles.patientName} numberOfLines={1}>
              {patient.firstName} {patient.lastName}
            </Text>
            <View style={[styles.relationshipBadge, isPrimary ? styles.primaryBadge : styles.dependentBadge]}>
              <Text style={[styles.relationshipBadgeText, isPrimary ? styles.primaryBadgeText : styles.dependentBadgeText]}>
                {isPrimary ? 'Primary' : 'Dependent'}
              </Text>
            </View>
          </View>

          <View style={styles.detailsGrid}>
            {!isPrimary && (
              <View style={styles.patientDetailRow}>
                <MaterialIcons name="family-restroom" size={16} color="#f59e0b" style={styles.detailIcon} />
                <Text style={styles.patientDetailText}>{relationshipLabel}</Text>
              </View>
            )}

            {patient.email && (
              <View style={styles.patientDetailRow}>
                <MaterialIcons name="email" size={16} color="#3b82f6" style={styles.detailIcon} />
                <Text style={styles.patientEmail} numberOfLines={1}>{maskEmail(patient.email)}</Text>
              </View>
            )}

            <View style={styles.patientDetailRow}>
              <MaterialIcons name="phone" size={16} color="#10b981" style={styles.detailIcon} />
              <Text style={styles.patientPhone}>{patient.phoneNumber}</Text>
            </View>

            {age !== null && (
              <View style={styles.patientDetailRow}>
                <MaterialIcons name="cake" size={16} color="#f97316" style={styles.detailIcon} />
                <Text style={styles.patientDetailText}>{age} years old</Text>
              </View>
            )}

            {patient.address && (
              <View style={styles.patientDetailRow}>
                <MaterialIcons name="location-on" size={16} color="#ef4444" style={styles.detailIcon} />
                <Text style={styles.patientAddress} numberOfLines={1}>{patient.address}</Text>
              </View>
            )}

            {showDiagnosis && (patient.latestDiagnosis || (patient.latestIcdCodes && patient.latestIcdCodes.length > 0)) && (
              <View style={styles.diagnosisContainer}>
                <View style={styles.diagnosisHeader}>
                  <MaterialIcons name="medical-information" size={14} color="#6366f1" style={styles.detailIcon} />
                  <Text style={styles.diagnosisLabel}>LATEST DIAGNOSIS</Text>
                </View>
                <Text style={styles.diagnosisText} numberOfLines={2}>
                  {patient.latestDiagnosis || patient.latestIcdCodes?.map(icd => icd.description).join(', ')}
                </Text>
              </View>
            )}

            {!isPrimary && patient.primaryPatient?.email && (
              <View style={styles.patientDetailRow}>
                <MaterialIcons name="email" size={16} color="#8b5cf6" style={styles.detailIcon} />
                <Text style={styles.patientEmail} numberOfLines={1}>
                  {maskEmail(patient.primaryPatient.email)} <Text style={styles.accountHolderLabel}>(Account Holder)</Text>
                </Text>
              </View>
            )}
          </View>

          {!isPrimary && patient.primaryPatient && (
            <View style={styles.primaryPatientInfo}>
              <View style={styles.primaryPatientHeader}>
                <MaterialIcons name="account-circle" size={14} color="#6366f1" style={styles.detailIcon} />
                <Text style={styles.primaryPatientLabel}>Primary Account Holder</Text>
              </View>
              <View style={styles.primaryPatientDetails}>
                <Text style={styles.primaryPatientName} numberOfLines={1}>
                  {patient.primaryPatient.firstName} {patient.primaryPatient.lastName}
                </Text>
                {patient.primaryPatient.email && (
                  <View style={styles.patientDetailRow}>
                    <MaterialIcons name="email" size={14} color="#8b5cf6" style={styles.detailIcon} />
                    <Text style={styles.primaryPatientEmail} numberOfLines={1}>
                      {maskEmail(patient.primaryPatient.email)}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}
        </View>
      </View>

      {(onDetailsPress || onMedicalRecordsPress || onVitalsPress) && (
        <View style={styles.actionsContainer}>
          {onDetailsPress && (
            <TouchableOpacity
              style={styles.detailsButton}
              onPress={handleDetailsPress}
              activeOpacity={0.8}
            >
              <MaterialIcons name="info" size={16} color="#3b82f6" />
              <Text style={styles.detailsButtonText}>Details</Text>
            </TouchableOpacity>
          )}
          {onMedicalRecordsPress && (
            <TouchableOpacity
              style={styles.recordsButton}
              onPress={handleMedicalRecordsPress}
              activeOpacity={0.8}
            >
              <MaterialIcons name="medical-services" size={16} color="#10b981" />
              <Text style={styles.recordsButtonText}>Records</Text>
            </TouchableOpacity>
          )}
          {onVitalsPress && (
            <TouchableOpacity
              style={styles.vitalsButton}
              onPress={handleVitalsPress}
              activeOpacity={0.8}
            >
              <MaterialIcons name="monitor-heart" size={16} color="#0ea5e9" />
              <Text style={styles.vitalsButtonText}>Vitals</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  patientCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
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
  patientInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  avatarContainer: {
    marginRight: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  patientDetails: {
    flex: 1,
    paddingTop: 2,
  },
  patientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
    justifyContent: 'space-between',
    minHeight: 24,
  },
  patientName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
    lineHeight: 22,
    marginRight: 8,
  },
  relationshipBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  primaryBadge: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3b82f6',
  },
  dependentBadge: {
    backgroundColor: '#FEF3C7',
    borderColor: '#f59e0b',
  },
  relationshipBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  primaryBadgeText: {
    color: '#1e40af',
  },
  dependentBadgeText: {
    color: '#92400e',
  },
  detailsGrid: {
    gap: 4,
  },
  patientDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
    minHeight: 20,
    paddingVertical: 1,
  },
  detailIcon: {
    minWidth: 16,
    minHeight: 16,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 0,
  },
  patientEmail: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    flex: 1,
    lineHeight: 18,
  },
  accountHolderLabel: {
    fontSize: 11,
    color: '#8b5cf6',
    fontWeight: '600',
    fontStyle: 'italic',
  },
  patientPhone: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  patientDetailText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  patientAddress: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    flex: 1,
  },
  diagnosisContainer: {
    marginTop: 8,
    marginBottom: 4,
    padding: 10,
    backgroundColor: '#F5F3FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  diagnosisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  diagnosisLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#7C3AED',
    letterSpacing: 0.5,
  },
  diagnosisText: {
    fontSize: 13,
    color: '#4C1D95',
    fontWeight: '600',
    lineHeight: 18,
  },
  primaryPatientInfo: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  primaryPatientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  primaryPatientLabel: {
    fontSize: 11,
    color: '#6366f1',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  primaryPatientDetails: {
    paddingLeft: 24,
  },
  primaryPatientName: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '600',
    marginBottom: 6,
    lineHeight: 18,
  },
  primaryPatientEmail: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
    flex: 1,
    lineHeight: 16,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  detailsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    gap: 6,
  },
  detailsButtonText: {
    color: '#3b82f6',
    fontSize: 13,
    fontWeight: '600',
  },
  recordsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1FAE5',
    gap: 6,
  },
  recordsButtonText: {
    color: '#10b981',
    fontSize: 13,
    fontWeight: '600',
  },
  vitalsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    gap: 6,
  },
  vitalsButtonText: {
    color: '#0ea5e9',
    fontSize: 13,
    fontWeight: '600',
  },
});

