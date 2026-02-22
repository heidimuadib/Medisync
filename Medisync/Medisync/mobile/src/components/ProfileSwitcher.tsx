import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { patientService, Patient } from '../services/patientService';

interface ProfileSwitcherProps {
  selectedPatientId: string | null;
  onSelectPatient: (patientId: string, patientName: string) => void;
}

const RELATIONSHIP_LABELS: Record<string, string> = {
  SELF: 'You',
  SON: 'Son',
  DAUGHTER: 'Daughter',
  SPOUSE: 'Spouse',
  FATHER: 'Father',
  MOTHER: 'Mother',
  BROTHER: 'Brother',
  SISTER: 'Sister',
  GRANDFATHER: 'Grandfather',
  GRANDMOTHER: 'Grandmother',
  UNCLE: 'Uncle',
  AUNT: 'Aunt',
  COUSIN: 'Cousin',
  OTHER: 'Other',
};

export default function ProfileSwitcher({ selectedPatientId, onSelectPatient }: ProfileSwitcherProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPatients();
  }, []);

  const loadPatients = async () => {
    try {
      setLoading(true);
      const result = await patientService.getMyPatients();
      setPatients(result || []);
      // Auto-select SELF if nothing selected yet
      if (!selectedPatientId && result && result.length > 0) {
        const selfPatient = result.find(p => p.relationship_to_user === 'SELF');
        if (selfPatient) {
          onSelectPatient(selfPatient.id, `${selfPatient.first_name} ${selfPatient.last_name}`);
        }
      }
    } catch (error) {
      console.error('Error loading patients:', error);
    } finally {
      setLoading(false);
    }
  };

  // Don't render if only one patient (no dependents)
  if (!loading && patients.length <= 1) {
    return null;
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#3b82f6" />
      </View>
    );
  }

  const getInitials = (patient: Patient) => {
    return `${(patient.first_name || '')[0] || ''}${(patient.last_name || '')[0] || ''}`.toUpperCase();
  };

  const getRelationshipLabel = (rel: string) => {
    return RELATIONSHIP_LABELS[rel] || rel;
  };

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Ionicons name="people-outline" size={14} color="#64748b" />
        <Text style={styles.label}>Viewing records for:</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {patients.map((patient) => {
          const isSelected = selectedPatientId === patient.id;
          const name = `${patient.first_name} ${patient.last_name}`;
          const relationship = getRelationshipLabel(patient.relationship_to_user);

          return (
            <TouchableOpacity
              key={patient.id}
              style={[styles.chip, isSelected && styles.chipSelected]}
              onPress={() => onSelectPatient(patient.id, name)}
              activeOpacity={0.7}
            >
              <View style={[styles.avatar, isSelected && styles.avatarSelected]}>
                <Text style={[styles.avatarText, isSelected && styles.avatarTextSelected]}>
                  {getInitials(patient)}
                </Text>
              </View>
              <View style={styles.chipTextWrap}>
                <Text
                  style={[styles.chipName, isSelected && styles.chipNameSelected]}
                  numberOfLines={1}
                >
                  {patient.first_name}
                </Text>
                <Text
                  style={[styles.chipRelationship, isSelected && styles.chipRelationshipSelected]}
                  numberOfLines={1}
                >
                  {relationship}
                </Text>
              </View>
              {isSelected && (
                <Ionicons name="checkmark-circle" size={16} color="#3b82f6" style={styles.checkIcon} />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    paddingVertical: 10,
  },
  loadingContainer: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
    gap: 6,
  },
  label: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  scrollContent: {
    paddingHorizontal: 12,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    gap: 8,
    minWidth: 100,
  },
  chipSelected: {
    backgroundColor: '#eff6ff',
    borderColor: '#3b82f6',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSelected: {
    backgroundColor: '#3b82f6',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
  },
  avatarTextSelected: {
    color: '#ffffff',
  },
  chipTextWrap: {
    flexShrink: 1,
  },
  chipName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
  },
  chipNameSelected: {
    color: '#1e40af',
  },
  chipRelationship: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '500',
  },
  chipRelationshipSelected: {
    color: '#3b82f6',
  },
  checkIcon: {
    marginLeft: 2,
  },
});
