import React, { useMemo } from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import Header from '../sharedUI/dashboard/mobileUI/Header';
import TodayMedications from '../sharedUI/dashboard/mobileUI/TodayMedications';
import QueueStatus from '../sharedUI/dashboard/mobileUI/QueueStatus';
import NextAppointment from '../sharedUI/dashboard/mobileUI/NextAppointment';
import ProfileCompletionModal from '../sharedUI/dashboard/mobileUI/ProfileCompletionModal';
import PatientSelectorModal from '../../sharedprofile/PatientSelectorModal';
import { usePatientDashboard } from './usePatientDashboard';

type QuickAction = {
  id: string;
  icon: string;
  label: string;
  description: string;
  onPress: () => void;
  highlight?: boolean;
};

const QuickActionCard: React.FC<QuickAction> = ({ icon, label, description, onPress, highlight }) => (
  <TouchableOpacity
    style={[styles.quickActionCard, highlight && styles.quickActionCardHighlight]}
    onPress={onPress}
    activeOpacity={0.92}
  >
    <Text style={[styles.quickActionIcon, highlight && styles.quickActionIconHighlight]}>{icon}</Text>
    <Text style={[styles.quickActionLabel, highlight && styles.quickActionLabelHighlight]}>{label}</Text>
    <Text style={[styles.quickActionDescription, highlight && styles.quickActionDescriptionHighlight]}>{description}</Text>
  </TouchableOpacity>
);

export default function PatientDashboard() {
  const {
    user,
    selectedPatient,
    multiplePatients,
    showProfileModal,
    closeProfileModal,
    modalActionType,
    showPatientSelector,
    openPatientSelector,
    closePatientSelector,
    handlePatientSelected,
    handleNotificationsPress,
    handleJoinQueue,
    handleViewQueue,
    handleReschedule,
    handleViewAppointment,
    handleCompleteProfile,
    handleLogMedicine,
    navigateToPatientManagement,
    medications,
  } = usePatientDashboard();

  const quickActions = useMemo<QuickAction[]>(() => {
    const actions: QuickAction[] = [
      {
        id: 'joinQueue',
        icon: '🎫',
        label: 'Join Queue',
        description: 'Check in for today’s visit',
        onPress: handleJoinQueue,
        highlight: true,
      },
      {
        id: 'viewQueue',
        icon: '📍',
        label: 'View Queue',
        description: 'Track your real-time status',
        onPress: handleViewQueue,
      },
      {
        id: 'appointments',
        icon: '📅',
        label: 'Appointments',
        description: 'Review or reschedule visits',
        onPress: handleReschedule,
      },
      {
        id: 'profile',
        icon: '👤',
        label: 'Profile',
        description: 'Update personal information',
        onPress: handleCompleteProfile,
      },
    ];

    return actions;
  }, [handleJoinQueue, handleViewQueue, handleReschedule, handleCompleteProfile]);

  return (
    <View style={styles.container}>
      <Header 
        userName={user?.first_name}
        onNotificationsPress={handleNotificationsPress}
      />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <Text style={styles.heroGreeting}>Hi {user?.first_name || 'there'} 👋</Text>
          <Text style={styles.heroSubtitle}>Here’s a quick snapshot of your MediSync health activity.</Text>

          {selectedPatient && (
            <View style={styles.heroPatientChip}>
              <View style={styles.heroPatientInfo}>
                <Text style={styles.heroPatientLabel}>Currently managing</Text>
                <Text style={styles.heroPatientName}>
                  {selectedPatient.first_name} {selectedPatient.last_name}
                  {selectedPatient.relationship_to_user !== 'SELF' ? ` (${selectedPatient.relationship_to_user.toLowerCase()})` : ''}
                </Text>
              </View>
              <TouchableOpacity style={styles.switchButton} onPress={openPatientSelector}>
                <Text style={styles.switchButtonText}>Switch</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.heroStatsRow}>
            <View style={[styles.heroStatCard, styles.heroStatCardMuted]}>
              <Text style={styles.heroStatLabelMuted}>Medications today</Text>
              <Text style={styles.heroStatValueLight}>{medications.length}</Text>
            </View>
            <TouchableOpacity
              style={[styles.heroStatCard, styles.heroStatAction]}
              onPress={handleJoinQueue}
              activeOpacity={0.92}
            >
              <Text style={styles.heroStatLabelDark}>Queue</Text>
              <Text style={styles.heroStatValueDark}>Join now</Text>
              <Text style={styles.heroStatLink}>Tap to check-in</Text>
            </TouchableOpacity>
          </View>

          {multiplePatients && (
            <TouchableOpacity style={styles.heroManageButton} onPress={navigateToPatientManagement}>
              <Text style={styles.heroManageText}>👥 Manage dependents</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick actions</Text>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action) => (
              <QuickActionCard key={action.id} {...action} />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today’s care</Text>
        </View>
        <TodayMedications 
          meds={medications}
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

      {/* Patient Selector Modal */}
      <PatientSelectorModal
        visible={showPatientSelector}
        onClose={closePatientSelector}
        onSelectPatient={handlePatientSelected}
        title={modalActionType === 'queue' ? 'Select Patient for Queue' : 'Select Patient for Appointment'}
        subtitle="Choose which patient this is for"
      />
      
      {/* Profile Completion Modal */}
      <ProfileCompletionModal
        visible={showProfileModal}
        onClose={closeProfileModal}
        actionType={modalActionType}
        onCompleteProfile={handleCompleteProfile}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { paddingBottom: 32 },
  heroCard: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 20,
    padding: 20,
    borderRadius: 18,
    backgroundColor: '#1d4ed8',
    overflow: 'hidden',
    shadowColor: '#1d4ed8',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  heroGreeting: { fontSize: 22, fontWeight: '700', color: '#ffffff' },
  heroSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.78)', marginTop: 6, lineHeight: 20 },
  heroPatientChip: {
    marginTop: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroPatientInfo: { flexShrink: 1, paddingRight: 12 },
  heroPatientLabel: { fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', fontWeight: '600', color: 'rgba(255,255,255,0.7)' },
  heroPatientName: { fontSize: 16, fontWeight: '700', color: '#ffffff', marginTop: 6, lineHeight: 22 },
  switchButton: {
    backgroundColor: '#ffffff',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  switchButtonText: { color: '#1d4ed8', fontWeight: '700' },
  heroStatsRow: { flexDirection: 'row', marginTop: 18, gap: 12 },
  heroStatCard: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  heroStatCardMuted: { backgroundColor: 'rgba(15, 23, 42, 0.25)' },
  heroStatAction: {
    backgroundColor: '#ffffff',
    shadowColor: '#0f172a',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  heroStatLabelMuted: { color: 'rgba(255,255,255,0.72)', fontSize: 12, textTransform: 'uppercase', fontWeight: '600' },
  heroStatLabelDark: { color: '#0f172a', fontSize: 12, textTransform: 'uppercase', fontWeight: '700' },
  heroStatValueLight: { color: '#ffffff', fontSize: 24, fontWeight: '800', marginTop: 6 },
  heroStatValueDark: { color: '#1d4ed8', fontSize: 22, fontWeight: '800', marginTop: 6 },
  heroStatLink: { color: '#1d4ed8', fontSize: 13, fontWeight: '600', marginTop: 8 },
  heroManageButton: {
    marginTop: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignSelf: 'flex-start',
  },
  heroManageText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  section: { marginHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 12 },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  quickActionCard: {
    width: '48%',
    marginHorizontal: 6,
    marginBottom: 12,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  quickActionCardHighlight: { backgroundColor: '#1d4ed8' },
  quickActionIcon: { fontSize: 20, marginBottom: 12 },
  quickActionIconHighlight: { color: '#ffffff' },
  quickActionLabel: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  quickActionLabelHighlight: { color: '#ffffff' },
  quickActionDescription: { fontSize: 13, color: '#64748b', marginTop: 6, lineHeight: 18 },
  quickActionDescriptionHighlight: { color: 'rgba(255,255,255,0.82)' },
});
