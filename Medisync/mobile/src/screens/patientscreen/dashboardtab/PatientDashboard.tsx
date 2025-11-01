import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { usePatient } from '../../../context/PatientContext';
import Header from '../sharedUI/dashboard/mobileUI/Header';
import Greeting from '../sharedUI/dashboard/mobileUI/Greeting';
import TodayMedications from '../sharedUI/dashboard/mobileUI/TodayMedications';
import QueueStatus from '../sharedUI/dashboard/mobileUI/QueueStatus';
import NextAppointment from '../sharedUI/dashboard/mobileUI/NextAppointment';
import ProfileCompletionModal from '../sharedUI/dashboard/mobileUI/ProfileCompletionModal';
import PatientSelectorModal from '../../sharedprofile/PatientSelectorModal';
import ProfileScreen from '../../sharedprofile/ProfileScreen';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import { secureStorage } from '../../../utils/secureStorage';

export default function PatientDashboard() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { selectedPatient, hasMultiplePatients, checkProfileCompletion: checkPatientProfileCompletion } = usePatient();

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPatientSelector, setShowPatientSelector] = useState(false);
  const [modalActionType, setModalActionType] = useState<'queue' | 'booking'>('queue');
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [showProfile, setShowProfile] = useState(false);

  const handleProfilePress = () => {
    setShowProfile(true);
  };

  const handleNotificationsPress = () => {
    // TODO: Implement notifications
    console.log('Notifications pressed');
  };

  const checkProfileCompletion = async (actionType: 'queue' | 'booking') => {
    if (!selectedPatient) {
      console.error('No patient selected');
      return false;
    }

    try {
      const isComplete = await checkPatientProfileCompletion(selectedPatient.id);
      if (!isComplete) {
        setModalActionType(actionType);
        setShowProfileModal(true);
        return false;
      }
      return true;
    } catch (error) {
      console.error('Error checking profile completion:', error);
      setModalActionType(actionType);
      setShowProfileModal(true);
      return false;
    }
  };

  const handleActionWithPatientSelection = (actionType: 'queue' | 'booking', action: () => void) => {
    if (hasMultiplePatients()) {
      // Show patient selector first
      setModalActionType(actionType);
      setPendingAction(action);
      setShowPatientSelector(true);
    } else {
      // Direct action if only one patient
      action();
    }
  };

  const handlePatientSelected = async (patient: any) => {
    setShowPatientSelector(false);
    
    // Check if selected patient's profile is complete
    try {
      const isComplete = await checkPatientProfileCompletion(patient.id);
      if (!isComplete) {
        setShowProfileModal(true);
        return;
      }
      
      // Execute pending action
      if (pendingAction) {
        pendingAction();
        setPendingAction(null);
      }
    } catch (error) {
      console.error('Error checking profile completion:', error);
      setShowProfileModal(true);
    }
  };

  const handleJoinQueue = async () => {
    const action = async () => {
      try {
        const token = await secureStorage.getItem('access_token');
        const { data } = await axios.get(getApiUrl('/auth/me'), {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!data?.profile_completed) {
          setModalActionType('queue');
          setShowProfileModal(true);
          return;
        }
        (navigation as any).navigate('Queue');
      } catch (err) {
        setModalActionType('queue');
        setShowProfileModal(true);
      }
    };

    handleActionWithPatientSelection('queue', action);
  };

  const handleViewQueue = async () => {
    const action = async () => {
      try {
        const token = await secureStorage.getItem('access_token');
        const { data } = await axios.get(getApiUrl('/auth/me'), {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!data?.profile_completed) {
          setModalActionType('queue');
          setShowProfileModal(true);
          return;
        }
        (navigation as any).navigate('Queue');
      } catch (err) {
        setModalActionType('queue');
        setShowProfileModal(true);
      }
    };

    handleActionWithPatientSelection('queue', action);
  };

  const handleReschedule = () => {
    const action = () => {
      (navigation as any).navigate('Appointments');
    };

    handleActionWithPatientSelection('booking', action);
  };

  const handleViewAppointment = async () => {
    const isComplete = await checkProfileCompletion('booking');
    if (isComplete) {
      (navigation as any).navigate('Appointments');
    }
  };

  const handleLogMedicine = () => {
    // TODO: Implement medicine logging
    console.log('Log medicine pressed');
  };

  const handleCompleteProfile = () => {
    if (!selectedPatient) return;
    navigation.navigate('PatientProfileSettingsScreen', {
      patientId: selectedPatient.id,
      patientName: `${selectedPatient.first_name} ${selectedPatient.last_name}`,
    });
  };

  return (
    <View style={styles.container}>
      {showProfile ? (
        <ProfileScreen onClose={() => setShowProfile(false)} />
      ) : (
        <>
          <Header 
            userName={user?.first_name}
            onProfilePress={handleProfilePress}
            onNotificationsPress={handleNotificationsPress}
          />
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Patient Selection Info */}
            {hasMultiplePatients() && selectedPatient && (
              <View style={styles.patientInfoContainer}>
                <Text style={styles.patientInfoLabel}>Managing:</Text>
                <TouchableOpacity 
                  style={styles.patientInfoCard}
                  onPress={() => setShowPatientSelector(true)}
                >
                  <Text style={styles.patientInfoText}>
                    {selectedPatient.first_name} {selectedPatient.last_name}
                    {selectedPatient.relationship_to_user !== 'SELF' && 
                      ` (${selectedPatient.relationship_to_user.toLowerCase()})`
                    }
                  </Text>
                  <Text style={styles.changePatientText}>Tap to change</Text>
                </TouchableOpacity>
              </View>
            )}
            <>
              {/* Patient Management Link */}
              {hasMultiplePatients() && (
                <TouchableOpacity 
                  style={styles.managePatientsButton}
                  onPress={() => (navigation as any).navigate('PatientManagementScreen')}
                >
                  <Text style={styles.managePatientsText}>👥 Manage Patients</Text>
                </TouchableOpacity>
              )}
            </>
            
            <Greeting name={user?.first_name} />
            <TodayMedications 
              meds={[
                { id: '1', name: 'Amoxicillin 500mg', time: '8:00 AM', status: 'taken' },
                { id: '2', name: 'Vitamin D3 1000IU', time: '12:00 PM', status: 'upcoming' },
              ]}
              onLogMedicine={handleLogMedicine}
            />
            <QueueStatus 
              joined={false}
              onJoin={handleJoinQueue}
              onView={handleViewQueue}
            />
            <NextAppointment 
              doctor="Dr. Smith" 
              date="Mon, Sep 30" 
              time="10:30 AM"
              onReschedule={handleReschedule}
              onView={handleViewAppointment}
            />
          </ScrollView>
        </>
      )}
      
      {/* Patient Selector Modal */}
      <PatientSelectorModal
        visible={showPatientSelector}
        onClose={() => {
          setShowPatientSelector(false);
          setPendingAction(null);
        }}
        onSelectPatient={handlePatientSelected}
        title={modalActionType === 'queue' ? 'Select Patient for Queue' : 'Select Patient for Appointment'}
        subtitle="Choose which patient this is for"
      />
      
      {/* Profile Completion Modal */}
      <ProfileCompletionModal
        visible={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        actionType={modalActionType}
        onCompleteProfile={handleCompleteProfile}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { paddingBottom: 24 },
  patientInfoContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  patientInfoLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 8,
  },
  patientInfoCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  patientInfoText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  changePatientText: {
    fontSize: 12,
    color: '#3B82F6',
    fontWeight: '500',
  },
  managePatientsButton: {
    backgroundColor: 'white',
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  managePatientsText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#3B82F6',
  },
});
