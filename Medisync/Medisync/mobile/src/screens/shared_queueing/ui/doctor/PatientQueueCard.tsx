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
        styles.arrivedCard
      ]} 
      onPress={() => onPress(patient)}
      activeOpacity={0.8}
    >
      <View style={styles.contentContainer}>
        {/* Header with Queue Number and Status */}
        <View style={styles.cardHeader}>
          <View style={styles.queueNumberWrapper}>
            <View style={styles.queueBadge}>
              <Text style={styles.queueNumberLabel}>Queue No.</Text>
            </View>
            <Text style={styles.queueNumber}>
              {String(patient.queueNumber || patient.queue_number).startsWith('MS-')
                ? (patient.queueNumber || patient.queue_number)
                : `MS-${patient.queueNumber || patient.queue_number}`}
            </Text>
          </View>
          
          <View style={isCalling ? styles.calledStatusBadge : styles.statusBadge}>
            <View style={[styles.statusDot, isCalling ? styles.calledStatusDot : styles.arrivedStatusDot]} />
            <Text style={isCalling ? styles.calledStatusText : styles.statusText}>
              {isCalling ? 'CALLING' : (isServing ? 'SERVING' : 'ARRIVED')}
            </Text>
          </View>
        </View>
        
        {/* Patient Name & Details */}
        <View style={styles.patientHeaderRow}>
          <ProfileImage 
            user={patientData} 
            size={48} 
            backgroundColor={isCalling ? '#FFEDD5' : '#D1FAE5'}
            textColor={isCalling ? '#C2410C' : '#047857'}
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

            <View style={styles.metaContainer}>
              {!isPrimary && relationship && (
                <View style={styles.patientMetaItem}>
                  <MaterialIcons name="family-restroom" size={14} color="#8B5CF6" style={styles.metaIcon} />
                  <Text style={styles.patientMetaText} numberOfLines={1}>
                    {getRelationshipLabel(relationship)}
                  </Text>
                </View>
              )}
              {age !== null && (
                <View style={styles.patientMetaItem}>
                  <MaterialIcons name="cake" size={14} color="#F97316" style={styles.metaIcon} />
                  <Text style={styles.patientMetaText}>{age} yrs</Text>
                </View>
              )}
              {gender && (
                <View style={styles.patientMetaItem}>
                  <MaterialIcons name="wc" size={14} color="#0EA5E9" style={styles.metaIcon} />
                  <Text style={styles.patientMetaText}>
                    {gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase()}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
        
        {/* Divider - Same position as staff side */}
        <View style={styles.divider} />
        
        {/* Bottom Details (Type, Reason, Time) */}
        <View style={styles.detailsRow}>
          <View style={styles.typeBadge}>
            <MaterialIcons 
              name={isWalkIn ? "directions-walk" : "event"} 
              size={14} 
              color="#475569" 
            />
            <Text style={styles.typeText}>
              {isWalkIn ? 'Walk-in' : 'Scheduled'}
            </Text>
          </View>

          <View style={styles.timeBadge}>
             <MaterialIcons 
              name={isCalling ? "phone-in-talk" : "access-time"} 
              size={14} 
              color={isCalling ? '#C2410C' : '#475569'} 
            />
            <Text style={isCalling ? styles.calledTime : styles.arrivedTime}>
              {timeDisplay}
            </Text>
          </View>
        </View>

        {reason && (
          <View style={styles.reasonContainer}>
            <MaterialIcons name="notes" size={16} color="#64748b" style={styles.reasonIcon} />
            <Text style={styles.reasonText} numberOfLines={2}>
              {reason}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  patientCard: {
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#ffffff',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  contentContainer: {
    flex: 1,
    padding: 16,
  },
  arrivedCard: {
    borderColor: '#e2e8f0',
  },
  callingCard: {
    backgroundColor: '#FFFAF0',
    borderColor: '#FDBA74',
    shadowColor: '#F97316',
    shadowOpacity: 0.1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  queueNumberWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  queueBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  queueNumberLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  queueNumber: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
    marginTop: -4,
  },
  statusBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#34d399',
    gap: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: 0.5,
  },
  calledStatusBadge: {
    backgroundColor: '#fff7ed',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fdba74',
    gap: 6,
  },
  calledStatusText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ea580c',
    letterSpacing: 0.5,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  arrivedStatusDot: { backgroundColor: '#059669' },
  calledStatusDot: { backgroundColor: '#ea580c' },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
    width: '100%',
  },
  patientHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  patientHeaderText: {
    flex: 1,
    marginLeft: 14,
  },
  patientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    flexWrap: 'wrap',
    gap: 8,
  },
  patientName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  metaContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 16,
    rowGap: 8,
    marginTop: 4,
  },
  patientMetaItem: { 
    flexDirection: 'row', 
    alignItems: 'center',
    minHeight: 20,
  },
  metaIcon: { marginRight: 6 },
  patientMetaText: { fontSize: 13, color: '#64748b', fontWeight: '500' },
  patientTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: 'center',
  },
  primaryPatientBadge: { backgroundColor: '#EFF6FF', borderColor: '#bfdbfe' },
  dependentPatientBadge: { backgroundColor: '#FEF3C7', borderColor: '#fde68a' },
  patientTypeBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' },
  primaryPatientBadgeText: { color: '#2563eb' },
  dependentPatientBadgeText: { color: '#d97706' },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  typeText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  arrivedTime: { fontSize: 12, color: '#475569', fontWeight: '700' },
  calledTime: { fontSize: 12, color: '#ea580c', fontWeight: '700' },
  reasonContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
    borderLeftWidth: 3,
    borderColor: '#e2e8f0',
    borderLeftColor: '#cbd5e1',
  },
  reasonIcon: { marginRight: 8, marginTop: 2 },
  reasonText: { fontSize: 13, color: '#475569', fontWeight: '500', flex: 1, lineHeight: 18 },
});
