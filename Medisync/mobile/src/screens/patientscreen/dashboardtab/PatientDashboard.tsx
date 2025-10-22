import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import Header from '../sharedUI/dashboard/mobileUI/Header';
import Greeting from '../sharedUI/dashboard/mobileUI/Greeting';
import TodayMedications from '../sharedUI/dashboard/mobileUI/TodayMedications';
import QueueStatus from '../sharedUI/dashboard/mobileUI/QueueStatus';
import NextAppointment from '../sharedUI/dashboard/mobileUI/NextAppointment';
import ProfileScreen from '../../sharedprofile/ProfileScreen';
import ProfileCompletionModal from '../sharedUI/dashboard/mobileUI/ProfileCompletionModal';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import { secureStorage } from '../../../utils/secureStorage';

export default function PatientDashboard() {
  const navigation = useNavigation();
  const { user } = useAuth();

  const [showProfile, setShowProfile] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [modalActionType, setModalActionType] = useState<'queue' | 'booking'>('queue');

  const handleProfilePress = () => {
    setShowProfile((prev) => !prev);
  };

  const handleNotificationsPress = () => {
    // TODO: Implement notifications
    console.log('Notifications pressed');
  };

  const checkProfileCompletion = (actionType: 'queue' | 'booking') => {
    // Check if profile is completed
    if (!user?.profile_completed) {
      setModalActionType(actionType);
      setShowProfileModal(true);
      return false;
    }
    return true;
  };

  const handleJoinQueue = async () => {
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

  const handleViewQueue = async () => {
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

  const handleReschedule = () => {
    if (checkProfileCompletion('booking')) {
      (navigation as any).navigate('Appointments');
    }
  };

  const handleViewAppointment = () => {
    if (checkProfileCompletion('booking')) {
      (navigation as any).navigate('Appointments');
    }
  };

  const handleLogMedicine = () => {
    // TODO: Implement medicine logging
    console.log('Log medicine pressed');
  };

  return (
    <View style={styles.container}>
      <Header 
        userName={user?.first_name}
        onProfilePress={handleProfilePress}
        onNotificationsPress={handleNotificationsPress}
      />
      {showProfile ? (
        <ProfileScreen />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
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
      )}
      
      {/* Profile Completion Modal */}
      <ProfileCompletionModal
        visible={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        actionType={modalActionType}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { paddingBottom: 24 },
});
