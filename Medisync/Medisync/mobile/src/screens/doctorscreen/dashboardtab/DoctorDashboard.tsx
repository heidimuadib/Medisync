import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, useWindowDimensions, RefreshControl, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useDoctorDashboardData } from '../../../hooks/useDoctorDashboardData';

// Desktop-style blocks for tablets
import DesktopHeaderBlock from '../sharedUI/dashboard/desktopUI/DesktopHeaderBlock';
import DesktopTodayScheduleBlock from '../sharedUI/dashboard/desktopUI/DesktopTodayScheduleBlock';
import DesktopQueueOverviewBlock from '../sharedUI/dashboard/desktopUI/DesktopQueueOverviewBlock';
import DesktopAppointmentsCalendarBlock from '../sharedUI/dashboard/desktopUI/DesktopAppointmentsCalendarBlock';
import DesktopQuickStatsBlock from '../sharedUI/dashboard/desktopUI/DesktopQuickStatsBlock';

// Mobile blocks
import MobileHeaderBlock from '../sharedUI/dashboard/mobileUI/HeaderBlock';
import MobileTodayScheduleBlock from '../sharedUI/dashboard/mobileUI/TodayScheduleBlock';
import MobileQueueOverviewBlock from '../sharedUI/dashboard/mobileUI/QueueOverviewBlock';
import MobileAppointmentsCalendarBlock from '../sharedUI/dashboard/mobileUI/AppointmentsCalendarBlock';
import MobileQuickStatsBlock from '../sharedUI/dashboard/mobileUI/QuickStatsBlock';

import ProfileScreen from '../../sharedprofile/ProfileScreen';

export default function DoctorDashboard() {
  const navigation = Platform.OS !== 'web' ? (useNavigation() as any) : null;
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
    arrivedCount,
    finishedCount,
    cancelledCount,
    nowServing,
    nextPatientName,
    nextConsultation,
    approvedAppointments,
    completedAppointments,
  } = stats;

  if (isTablet) {
    return (
      <View style={styles.container}>
        <View style={styles.tabletOuter}>
          <View style={styles.tabletInner}>
            {/* Only show DesktopHeaderBlock if not viewing profile */}
            {!showProfile && (
              <DesktopHeaderBlock
                onPressProfile={() => setShowProfile((prev) => !prev)}
                notificationsCount={0}
                userName={name}
              />
            )}
            {showProfile ? (
              <ProfileScreen onClose={() => setShowProfile(false)} />
            ) : (
              <>
                <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
                  <DesktopQueueOverviewBlock arrivedCount={arrivedCount} cancelledCount={cancelledCount} finishedCount={finishedCount} nowServing={nowServing} nextPatientName={nextPatientName} />
                </View>
                <View style={styles.row}>
                  <DesktopTodayScheduleBlock total={totalAppointments} filled={filled} available={available} />
                </View>
                <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
                  <DesktopAppointmentsCalendarBlock nextConsultation={nextConsultation} onOpenCalendar={() => navigation.navigate('Appointments')} />
                </View>
              </>
            )}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header - Fixed at top, not scrolling */}
      {!showProfile && (
        <MobileHeaderBlock
          onPressProfile={() => setShowProfile((prev) => !prev)}
          notificationsCount={0}
          userName={name}
        />
      )}

      {showProfile ? (
        <ProfileScreen onClose={() => setShowProfile(false)} />
      ) : (
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.mobileContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <MobileQueueOverviewBlock arrivedCount={arrivedCount} cancelledCount={cancelledCount} finishedCount={finishedCount} nowServing={nowServing} nextPatientName={nextPatientName} />
          <MobileTodayScheduleBlock total={totalAppointments} filled={filled} available={available} />
          <MobileAppointmentsCalendarBlock nextConsultation={nextConsultation} onOpenCalendar={() => navigation.navigate('Appointments')} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F8' },
  tabletOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
  },
  tabletInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
    alignSelf: 'center',
  },
  scrollContainer: { flex: 1 },
  mobileContent: { paddingBottom: 24 },
  row: { flexDirection: 'row', paddingHorizontal: 16, gap: 12, marginBottom: 12 },
});


