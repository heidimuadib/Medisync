import React, { useMemo, useState } from 'react';
import { View, StyleSheet, useWindowDimensions, ScrollView, RefreshControl, Platform } from 'react-native';
import { useNavigate } from 'react-router-dom';
import DesktopGreetingBlock from '../sharedUI/dashboard/desktopUI/DesktopGreetingBlock';
import DesktopTodayScheduleBlock from '../sharedUI/dashboard/desktopUI/DesktopTodayScheduleBlock';
import DesktopQueueOverviewBlock from '../sharedUI/dashboard/desktopUI/DesktopQueueOverviewBlock';
import DesktopAppointmentsCalendarBlock from '../sharedUI/dashboard/desktopUI/DesktopAppointmentsCalendarBlock';
import DesktopQuickStatsBlock from '../sharedUI/dashboard/desktopUI/DesktopQuickStatsBlock';
import MobileHeaderBlock from '../sharedUI/dashboard/mobileUI/HeaderBlock';
import { useDoctorWebNav } from '../../../navigation/web/DoctorWebNavContext';
import MobileGreetingBlock from '../sharedUI/dashboard/mobileUI/GreetingBlock';
import MobileTodayScheduleBlock from '../sharedUI/dashboard/mobileUI/TodayScheduleBlock';
import MobileQueueOverviewBlock from '../sharedUI/dashboard/mobileUI/QueueOverviewBlock';
import MobileAppointmentsCalendarBlock from '../sharedUI/dashboard/mobileUI/AppointmentsCalendarBlock';
import MobileQuickStatsBlock from '../sharedUI/dashboard/mobileUI/QuickStatsBlock';
import ProfileScreen from '../../sharedprofile/ProfileScreen';
import { useDoctorDashboardData } from '../../../hooks/useDoctorDashboardData';

export default function DoctorDashboard() {
  const navigate = useNavigate();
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
  const isMobile = width < 768;
  const doctorNav = (() => {
    try {
      return useDoctorWebNav();
    } catch (e) {
      return null as any;
    }
  })();

  // Toggle to show profile inline when avatar is pressed
  const [showProfile, setShowProfile] = useState(false);

  const {
    totalAppointments,
    filled,
    available,
    queueLength,
    nextPatientName,
    nextConsultation,
    approvedAppointments,
    completedAppointments,
  } = stats;

  const content = useMemo(() => {
    if (showProfile) {
      return <ProfileScreen />;
    }

    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={isMobile ? styles.mobileContent : styles.desktopContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={Platform.OS === 'web' ? styles.webInner : styles.nativeInner}>
          {isMobile ? (
            <>
              <MobileHeaderBlock
                onPressProfile={() => setShowProfile((prev) => !prev)}
                notificationsCount={0}
                userName={name}
              />
              <MobileQuickStatsBlock
                queueLength={queueLength}
                approvedAppointments={approvedAppointments}
                completedAppointments={completedAppointments}
              />
              <MobileTodayScheduleBlock total={totalAppointments} filled={filled} available={available} />
              <MobileQueueOverviewBlock length={queueLength} nextPatientName={nextPatientName} />
              <MobileAppointmentsCalendarBlock nextConsultation={nextConsultation} onOpenCalendar={() => navigate('/appointments')} />
            </>
          ) : (
            <>
              <DesktopGreetingBlock name={name || 'Doctor'} specialty={user?.specialization} />
              <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
                <DesktopQuickStatsBlock
                  queueLength={queueLength}
                  approvedAppointments={approvedAppointments}
                  completedAppointments={completedAppointments}
                />
              </View>
              <View style={styles.row}>
                <DesktopTodayScheduleBlock total={totalAppointments} filled={filled} available={available} />
                <DesktopQueueOverviewBlock length={queueLength} nextPatientName={nextPatientName} />
              </View>
              <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
                <DesktopAppointmentsCalendarBlock nextConsultation={nextConsultation} onOpenCalendar={() => navigate('/appointments')} />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    );
  }, [showProfile, isMobile, refreshing, onRefresh, name, totalAppointments, filled, available, queueLength, nextPatientName, nextConsultation, approvedAppointments, completedAppointments, navigate, user]);

  return (
    <View
      style={styles.rootView}
      {...(Platform.OS === 'web' ? { className: 'doctor-dashboard-root' } as any : {})}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .doctor-dashboard-root {
            width: 100% !important;
            height: 100% !important;
            display: flex !important;
            flex-direction: column !important;
            background-color: #f1f5f9 !important;
            overflow: hidden !important;
            align-items: center !important;
          }
        ` }} />
      )}
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  rootView: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1, width: '100%' },
  webInner: {
    width: '100%',
    maxWidth: 1165,
    alignSelf: 'center',
    paddingBottom: 40,
  },
  nativeInner: { flex: 1 },
  mobileContent: { paddingBottom: 24, width: '100%' },
  desktopContent: { paddingVertical: 20, width: '100%' },
  row: { flexDirection: 'row', paddingHorizontal: 24, gap: 16, marginBottom: 16 },
});


