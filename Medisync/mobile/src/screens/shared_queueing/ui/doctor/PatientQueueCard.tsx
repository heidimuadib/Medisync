import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import ProfileImage from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { QueueType } from '../../types/queue.types';

interface PatientQueueCardProps {
  patient: any;
  onPress: (patient: any) => void;
}

const getRelationshipLabel = (relationship: string): string => {
  switch (relationship?.toUpperCase()) {
    case 'SELF': return 'Self';
    case 'SON': return 'Son';
    case 'DAUGHTER': return 'Daughter';
    case 'SPOUSE': return 'Spouse';
    case 'FATHER': return 'Father';
    case 'MOTHER': return 'Mother';
    case 'BROTHER': return 'Brother';
    case 'SISTER': return 'Sister';
    case 'GRANDFATHER': return 'Grandfather';
    case 'GRANDMOTHER': return 'Grandmother';
    case 'UNCLE': return 'Uncle';
    case 'AUNT': return 'Aunt';
    case 'COUSIN': return 'Cousin';
    case 'OTHER': return 'Other';
    default: return relationship || 'Self';
  }
};

const calculateAge = (dateOfBirth?: string): string | null => {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age.toString();
};

export default function PatientQueueCard({ patient, onPress }: PatientQueueCardProps) {
  const isCalling = patient.status === 'CALLING';
  const isServing = patient.status === 'SERVING';
  const isArrived = patient.status === 'ARRIVED';
  
  const patientData = patient.patient || {};
  const relationship = patientData.relationshipToUser || patientData.relationship_to_user;
  const isPrimary = !relationship || relationship.toUpperCase() === 'SELF';
  const age = calculateAge(patientData.dateOfBirth || patientData.date_of_birth);
  const gender = patientData.gender;
  const primaryFirstName = patientData.primaryUserFirstName || patientData.primary_user_first_name;
  const primaryLastName = patientData.primaryUserLastName || patientData.primary_user_last_name;
  
  const isWalkIn = !patient.appointment_id || 
                  patient.type === QueueType.WALK_IN || 
                  patient.queue_type === 'walk-in' ||
                  patient.queue_type === 'walk_in';

  const patientName = patientData.firstName && patientData.lastName 
    ? `${patientData.firstName} ${patientData.lastName}`
    : patient.patient_name || 'Unknown Patient';

  const reason = patient.reasonForVisit || patient.reason_for_visit;
  const timeDisplay = isCalling 
    ? new Date((patient.updated_at || Date.now())).toLocaleTimeString()
    : new Date((patient.checkInTime || patient.check_in_time || Date.now())).toLocaleTimeString();

  return (
    <TouchableOpacity 
      style={[
        styles.patientCard,
        isCalling ? styles.callingCard : styles.arrivedCard
      ]} 
      onPress={() => onPress(patient)}
      activeOpacity={0.7}
    >
      {/* Header with Queue Number and Status */}
      <View style={styles.cardHeader}>
        <View style={styles.queueNumberContainer}>
          <Text style={styles.queueNumberLabel}>Queue</Text>
          <Text style={styles.queueNumber}>MS-{patient.queueNumber || patient.queue_number}</Text>
        </View>
        <View style={isCalling ? styles.calledStatusBadge : styles.statusBadge}>
          <View style={[styles.statusDot, isCalling ? styles.calledStatusDot : styles.arrivedStatusDot]} />
          <Text style={isCalling ? styles.calledStatusText : styles.statusText}>
            {isCalling ? 'CALLING' : (isServing ? 'SERVING' : 'ARRIVED')}
          </Text>
        </View>
      </View>
      
      {/* Patient Name */}
      <View style={styles.patientHeaderRow}>
        <ProfileImage 
          user={patientData} 
          size={40} 
          backgroundColor={isCalling ? '#F97316' : '#059669'}
          textColor="#FFFFFF"
          showBorder={true}
          borderColor={isCalling ? '#FDBA74' : '#34D399'}
        />
        <View style={styles.patientHeaderText}>
          <View style={styles.patientNameRow}>
            <Text style={styles.patientName} numberOfLines={1}>
              {patientName}
            </Text>
            <View style={[styles.patientTypeBadge, isPrimary ? styles.primaryPatientBadge : styles.dependentPatientBadge]}>
              <Text style={[styles.patientTypeBadgeText, isPrimary ? styles.primaryPatientBadgeText : styles.dependentPatientBadgeText]}>
                {isPrimary ? 'Primary' : 'Dependent'}
              </Text>
            </View>
          </View>
          {!isPrimary && relationship && (
            <View style={styles.patientMetaRow}>
              <MaterialIcons name="family-restroom" size={12} color="#8B5CF6" style={styles.metaIcon} />
              <Text style={styles.patientMetaText} numberOfLines={1}>
                {getRelationshipLabel(relationship)}
                {primaryFirstName && primaryLastName ? ` of ${primaryFirstName} ${primaryLastName}` : ''}
              </Text>
            </View>
          )}
          {(age !== null || !!gender) && (
            <View style={styles.patientMetaRow}>
              {age !== null && (
                <View style={styles.patientMetaItem}>
                  <MaterialIcons name="cake" size={12} color="#F97316" style={styles.metaIcon} />
                  <Text style={styles.patientMetaText}>
                    {age} yrs
                  </Text>
                </View>
              )}
              {gender && (
                <View style={styles.patientMetaItem}>
                  <MaterialIcons name="wc" size={12} color="#0EA5E9" style={styles.metaIcon} />
                  <Text style={styles.patientMetaText}>
                    {gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase()}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
      
      {/* Patient Type and Reason */}
      <View style={styles.detailsRow}>
        <View style={styles.typeBadge}>
          <MaterialIcons 
            name={isWalkIn ? "directions-walk" : "event"} 
            size={14} 
            color="#64748b" 
          />
          <Text style={styles.typeText}>
            {isWalkIn ? 'Walk-in' : 'Scheduled'}
          </Text>
        </View>
        
        {reason && (
          <View style={styles.reasonContainer}>
            <MaterialIcons name="description" size={14} color="#64748b" style={styles.reasonIcon} />
            <Text style={styles.reasonText} numberOfLines={1}>
              {reason}
            </Text>
          </View>
        )}
      </View>
      
      {/* Time Info */}
      <View style={styles.timeRow}>
        <MaterialIcons 
          name={isCalling ? "phone" : "schedule"} 
          size={14} 
          color={isCalling ? '#92400e' : '#64748b'} 
        />
        <Text style={isCalling ? styles.calledTime : styles.arrivedTime}>
          {isCalling ? 'Called' : (isServing ? 'Serving' : 'Arrived')}: {timeDisplay}
        </Text>
      </View>
      
      {/* Action Hint */}
      <View style={styles.actionHint}>
        <Text style={styles.actionHintText}>Tap to view details →</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  patientCard: {
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    overflow: 'hidden',
  },
  arrivedCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
  },
  callingCard: {
    backgroundColor: '#fffbeb',
    borderColor: '#fed7aa',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  queueNumberContainer: {
    flex: 1,
  },
  queueNumberLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  queueNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  statusBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#166534',
    letterSpacing: 0.3,
  },
  calledStatusBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  calledStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400e',
    letterSpacing: 0.3,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  arrivedStatusDot: {
    backgroundColor: '#166534',
  },
  calledStatusDot: {
    backgroundColor: '#92400e',
  },
  patientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  icon: {
    marginRight: 8,
  },
  patientName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
  },
  patientHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  patientHeaderText: {
    flex: 1,
    marginLeft: 10,
  },
  patientMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 2,
    gap: 8,
  },
  patientMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  metaIcon: {
    marginRight: 4,
  },
  patientMetaText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  patientTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPatientBadge: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3b82f6',
  },
  dependentPatientBadge: {
    backgroundColor: '#FEF3C7',
    borderColor: '#f59e0b',
  },
  patientTypeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  primaryPatientBadgeText: {
    color: '#1d4ed8',
  },
  dependentPatientBadgeText: {
    color: '#92400e',
  },
  detailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
    marginBottom: 10,
    alignItems: 'center',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  reasonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 140,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#f9fafb',
  },
  reasonIcon: {
    marginRight: 6,
  },
  reasonText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    flex: 1,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 8,
    gap: 6,
  },
  arrivedTime: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  calledTime: {
    fontSize: 12,
    color: '#92400e',
    fontWeight: '600',
  },
  actionHint: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionHintText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '500',
    letterSpacing: 0.2,
  },
});
