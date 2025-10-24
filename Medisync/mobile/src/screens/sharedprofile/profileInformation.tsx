import React, { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { usePatient } from '../../context/PatientContext';
import { useAppointmentSocket } from '../shared_appointments/hooks';

const relationshipLabels: any = {
  'SELF': 'Self',
  'SON': 'Son',
  'DAUGHTER': 'Daughter',
  'SPOUSE': 'Spouse',
  'FATHER': 'Father',
  'MOTHER': 'Mother',
  'BROTHER': 'Brother',
  'SISTER': 'Sister',
  'GRANDFATHER': 'Grandfather',
  'GRANDMOTHER': 'Grandmother',
  'UNCLE': 'Uncle',
  'AUNT': 'Aunt',
  'COUSIN': 'Cousin',
  'OTHER': 'Other',
};

function getAge(dateOfBirth?: string): string {
  if (!dateOfBirth) return 'N/A';
  const today = new Date();
  const dob = new Date(dateOfBirth);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age.toString();
}

const ProfileInformationScreen = () => {
  const navigation = useNavigation();
  const { patients, loadPatients } = usePatient();

  // 🔥 REAL-TIME: Set up socket listeners for patient updates
  useAppointmentSocket(() => {
    // Refresh patients when appointments/patients are updated
    console.log('🔥 Real-time event - refreshing patient list');
    loadPatients();
  });

  // Refresh patients list when component mounts
  useEffect(() => {
    loadPatients();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Profile Information</Text>
      </View>
      <TouchableOpacity
         style={styles.addButton}
         onPress={() => navigation.navigate('PatientProfileSettingsScreen', { addNew: true, relationship_to_user: 'DEPENDENT' })}
      >
        <Text style={styles.addButtonText}>+ Add Dependent Patient</Text>
      </TouchableOpacity>
      <ScrollView style={styles.scroll}>
        {patients.map((patient) => (
          <View key={patient.id} style={[styles.card, patient.relationship_to_user === 'SELF' && styles.selfCard]}>
            <View style={styles.cardRow}>
              <Text style={styles.cardIcon}>{patient.relationship_to_user === 'SELF' ? '🩺' : '👶'}</Text>
              <View style={styles.cardInfo}>
                <Text style={styles.cardName}>
                  {[patient.first_name, patient.middle_name, patient.last_name]
                    .filter(Boolean)
                    .join(' ')} {patient.relationship_to_user === 'SELF' && '(Self)'}
                </Text>
                <Text style={styles.cardMeta}>Age: {getAge(patient.date_of_birth)} | Gender: {patient.gender || 'N/A'}</Text>
                <Text style={styles.cardMeta}>Relation: {relationshipLabels[patient.relationship_to_user]}</Text>
              </View>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => navigation.navigate('PatientProfileSettingsScreen', { patientId: patient.id })}>
                <Text style={styles.editButtonText}>View / Edit</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    marginRight: 16,
  },
  backButtonText: {
    fontSize: 16,
    color: '#2563eb',
    fontWeight: '600',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    flex: 1,
  },
  addButton: {
    backgroundColor: '#2563EB',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingVertical: 20,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  selfCard: {
    borderWidth: 2,
    borderColor: '#2563EB',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardIcon: {
    fontSize: 32,
    marginRight: 14,
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#22223b',
    marginBottom: 2,
  },
  cardMeta: {
    fontSize: 14,
    color: '#4a4e69',
    marginBottom: 1,
  },
  editButton: {
    backgroundColor: '#10b981',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 10,
    alignSelf: 'flex-start',
  },
  editButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
});
export default ProfileInformationScreen;
