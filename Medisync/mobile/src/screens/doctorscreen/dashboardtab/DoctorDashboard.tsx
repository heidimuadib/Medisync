import React, { useMemo, useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Dimensions, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import DesktopHeaderBlock from '../sharedUI/dashboard/desktopUI/DesktopHeaderBlock';
import DesktopGreetingBlock from '../sharedUI/dashboard/desktopUI/DesktopGreetingBlock';
import DesktopTodayScheduleBlock from '../sharedUI/dashboard/desktopUI/DesktopTodayScheduleBlock';
import DesktopQueueOverviewBlock from '../sharedUI/dashboard/desktopUI/DesktopQueueOverviewBlock';
import DesktopAppointmentsCalendarBlock from '../sharedUI/dashboard/desktopUI/DesktopAppointmentsCalendarBlock';
import DesktopPatientStatsBlock from '../sharedUI/dashboard/desktopUI/DesktopPatientStatsBlock';
import DesktopQuickActionsBlock from '../sharedUI/dashboard/desktopUI/DesktopQuickActionsBlock';

import MobileHeaderBlock from '../sharedUI/dashboard/mobileUI/HeaderBlock';
import { useDoctorWebNav } from '../../../navigation/DoctorWebNavContext';
import MobileGreetingBlock from '../sharedUI/dashboard/mobileUI/GreetingBlock';
import MobileTodayScheduleBlock from '../sharedUI/dashboard/mobileUI/TodayScheduleBlock';
import MobileQueueOverviewBlock from '../sharedUI/dashboard/mobileUI/QueueOverviewBlock';
import MobileAppointmentsCalendarBlock from '../sharedUI/dashboard/mobileUI/AppointmentsCalendarBlock';
import MobilePatientStatsBlock from '../sharedUI/dashboard/mobileUI/PatientStatsBlock';
import MobileQuickActionsBlock from '../sharedUI/dashboard/mobileUI/QuickActionsBlock';

export default function DoctorDashboard() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const name = useMemo(() => `Dr. ${user?.first_name || ''} ${user?.last_name || ''}`.trim(), [user]);
  const doctorNav = (() => {
    try {
      return useDoctorWebNav();
    } catch (e) {
      return null as any;
    }
  })();

  // TODO: Replace with real data
  const totalAppointments = 0;
  const filled = 0;
  const available = 0;
  const queueLength = 0;
  const nextPatientName = '';
  const nextConsultation = '';
  const activePatients = 0;
  const recentActivity: string[] = [];

  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkScreenSize = () => {
      const { width } = Dimensions.get('window');
      setIsMobile(width < 768);
    };
    
    checkScreenSize();
    // Note: Dimensions.addEventListener is deprecated, but works for basic screen size detection
  }, []);
  // Debug info
  console.log('DoctorDashboard render:', { isMobile, name, user: !!user });
  
  if (isMobile) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.mobileContent}>
        <MobileHeaderBlock onPressProfile={() => {
          if (doctorNav) {
            doctorNav.setActiveScreen('profile');
          } else {
            (navigation as any).navigate('Profile');
          }
        }} notificationsCount={0} />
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
      </ScrollView>
    );
  }
  
  try {
    return (
      <View style={styles.container}>
        <DesktopHeaderBlock onPressProfile={() => {
          if (doctorNav) {
            doctorNav.setActiveScreen('profile');
          } else {
            (navigation as any).navigate('Profile');
          }
        }} notificationsCount={0} />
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
      </View>
    );
  } catch (error) {
    console.error('Dashboard render error:', error);
    return (
      <View style={styles.container}>
        <View style={styles.fallback}>
          <Text style={styles.fallbackText}>Dashboard loading...</Text>
          <Text style={styles.fallbackSubtext}>Error: {String(error)}</Text>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  mobileContent: { paddingBottom: 24 },
  row: { flexDirection: 'row', paddingHorizontal: 16, gap: 12, marginBottom: 12 },
  fallback: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  fallbackText: { fontSize: 18, fontWeight: '600', color: '#334155', marginBottom: 8 },
  fallbackSubtext: { fontSize: 14, color: '#64748b' },
});


