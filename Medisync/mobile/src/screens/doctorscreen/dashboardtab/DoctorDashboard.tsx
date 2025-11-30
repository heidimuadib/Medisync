import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, useWindowDimensions, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useDoctorDashboardData } from '../../../hooks/useDoctorDashboardData';

// Desktop-style blocks for tablets
import DesktopHeaderBlock from '../sharedUI/dashboard/desktopUI/DesktopHeaderBlock';
import DesktopGreetingBlock from '../sharedUI/dashboard/desktopUI/DesktopGreetingBlock';
import DesktopTodayScheduleBlock from '../sharedUI/dashboard/desktopUI/DesktopTodayScheduleBlock';
import DesktopQueueOverviewBlock from '../sharedUI/dashboard/desktopUI/DesktopQueueOverviewBlock';
import DesktopAppointmentsCalendarBlock from '../sharedUI/dashboard/desktopUI/DesktopAppointmentsCalendarBlock';
import DesktopPatientStatsBlock from '../sharedUI/dashboard/desktopUI/DesktopPatientStatsBlock';
import DesktopQuickActionsBlock from '../sharedUI/dashboard/desktopUI/DesktopQuickActionsBlock';

// Mobile blocks
import MobileHeaderBlock from '../sharedUI/dashboard/mobileUI/HeaderBlock';
import MobileGreetingBlock from '../sharedUI/dashboard/mobileUI/GreetingBlock';
import MobileTodayScheduleBlock from '../sharedUI/dashboard/mobileUI/TodayScheduleBlock';
import MobileQueueOverviewBlock from '../sharedUI/dashboard/mobileUI/QueueOverviewBlock';
import MobileAppointmentsCalendarBlock from '../sharedUI/dashboard/mobileUI/AppointmentsCalendarBlock';
import MobilePatientStatsBlock from '../sharedUI/dashboard/mobileUI/PatientStatsBlock';
import MobileQuickActionsBlock from '../sharedUI/dashboard/mobileUI/QuickActionsBlock';

import ProfileScreen from '../../sharedprofile/ProfileScreen';

export default function DoctorDashboard() {
  const navigation = useNavigation() as any;
  const { stats, loading, refreshing, onRefresh, user } = useDoctorDashboardData();
  const name = useMemo(() => {
    const base = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();
    if (base) {
      // Don't add Dr. prefix if already present
      if (!base.toLowerCase().startsWith('dr.') && !base.toLowerCase().startsWith('dr ')) {
        return `Dr. ${base}`;
      }
      return base;
    }
    // Fallback: use email username
    const emailName = user?.email?.split('@')[0] || '';
    const formattedEmail = emailName
      .split(/[._-]/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
    if (formattedEmail) {
      // Check if email-derived name already starts with Dr
      if (!formattedEmail.toLowerCase().startsWith('dr ')) {
        return `Dr. ${formattedEmail}`;
      }
      return formattedEmail;
    }
    return 'Doctor';
  }, [user]);
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  // Toggle to show profile inline when avatar is pressed
  const [showProfile, setShowProfile] = useState(false);

  const {
    totalAppointments,
    filled,
    available,
    queueLength,
    nextPatientName,
    nextConsultation,
    activePatients,
    recentActivity
  } = stats;

  if (isTablet) {
    return (
      <View style={styles.container}>
        {/* Only show DesktopHeaderBlock if not viewing profile */}
        {!showProfile && (
          <DesktopHeaderBlock onPressProfile={() => setShowProfile((prev) => !prev)} notificationsCount={0} />
        )}
        {showProfile ? (
          <ProfileScreen onClose={() => setShowProfile(false)} />
        ) : (
          <>
            <DesktopGreetingBlock name={name || 'Doctor'} specialty={user?.specialization} />
            <View style={styles.row}>
              <DesktopTodayScheduleBlock total={totalAppointments} filled={filled} available={available} />
              <DesktopQueueOverviewBlock length={queueLength} nextPatientName={nextPatientName} />
            </View>
            <View style={styles.row}>
              <DesktopAppointmentsCalendarBlock nextConsultation={nextConsultation} onOpenCalendar={() => navigation.navigate('Appointments')} />
              <DesktopPatientStatsBlock activePatients={activePatients} recentActivity={recentActivity} />
            </View>
            <DesktopQuickActionsBlock
              onNextPatient={() => navigation.navigate('Queue')}
              onAddPrescription={() => {}}
              onViewHistory={() => navigation.navigate('Patients')}
              onStartConsultation={() => navigation.navigate('Messages')}
            />
          </>
        )}
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.mobileContent}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Only show MobileHeaderBlock if not viewing profile */}
      {!showProfile && (
        <MobileHeaderBlock onPressProfile={() => setShowProfile((prev) => !prev)} notificationsCount={0} />
      )}
      {showProfile ? (
        <ProfileScreen onClose={() => setShowProfile(false)} />
      ) : (
        <>
          <MobileGreetingBlock name={name || 'Doctor'} specialty={user?.specialization} />
          <MobileTodayScheduleBlock total={totalAppointments} filled={filled} available={available} />
          <MobileQueueOverviewBlock length={queueLength} nextPatientName={nextPatientName} />
          <MobileAppointmentsCalendarBlock nextConsultation={nextConsultation} onOpenCalendar={() => navigation.navigate('Appointments')} />
          <MobilePatientStatsBlock activePatients={activePatients} recentActivity={recentActivity} />
          <MobileQuickActionsBlock
            onNextPatient={() => navigation.navigate('Queue')}
            onAddPrescription={() => {}}
            onViewHistory={() => navigation.navigate('Patients')}
            onStartConsultation={() => navigation.navigate('Messages')}
          />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F8' },
  mobileContent: { paddingBottom: 24 },
  row: { flexDirection: 'row', paddingHorizontal: 16, gap: 12, marginBottom: 12 },
});


