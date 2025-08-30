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

export default function PatientDashboard() {
  const navigation = useNavigation();
  const { user } = useAuth();

  const [showProfile, setShowProfile] = useState(false);

  const handleProfilePress = () => {
    setShowProfile((prev) => !prev);
  };

  const handleNotificationsPress = () => {
    // TODO: Implement notifications
    console.log('Notifications pressed');
  };

  const handleJoinQueue = () => {
    // TODO: Navigate to queue or show queue modal
    console.log('Join queue pressed');
  };

  const handleViewQueue = () => {
    // TODO: Navigate to queue or show queue modal
    console.log('View queue pressed');
  };

  const handleReschedule = () => {
    // TODO: Navigate to appointments
    console.log('Reschedule pressed');
  };

  const handleViewAppointment = () => {
    // TODO: Navigate to appointments
    console.log('View appointment pressed');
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { paddingBottom: 24 },
});
