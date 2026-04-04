import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity, Platform, useWindowDimensions } from 'react-native';
import { Ticket, Calendar, User } from 'lucide-react-native';
import dayjs from 'dayjs';
import Header from '../sharedUI/dashboard/mobileUI/Header';
import ProfileCompletionModal from '../sharedUI/dashboard/mobileUI/ProfileCompletionModal';
import HealthTipsCard from '../sharedUI/dashboard/mobileUI/HealthTipsCard';
import { usePatientDashboard } from './usePatientDashboard';

export default function PatientDashboard() {
  const {
    user,
    handleNotificationsPress,
    handleViewQueue,
    handleReschedule,
    handleProfilePress,
    handleJoinQueue,
    queueStatus,
    nextAppointment,
  } = usePatientDashboard();

  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const hasNextAppointment = !!nextAppointment;
  const isInQueue = !!(queueStatus as any)?.joined;

  return (
    <View
      style={styles.container}
      {...(Platform.OS === 'web' ? { className: 'patient-dashboard-root' } as any : {})}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .patient-dashboard-root {
            max-width: 1165px !important;
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
            display: flex !important;
            flex-direction: column !important;
            background-color: #f1f5f9 !important;
          }
        ` }} />
      )}
      <View style={Platform.OS === 'web' ? styles.webOuter : styles.nativeOuter}>
        <View style={Platform.OS === 'web' ? styles.webInner : styles.nativeInner}>
          {isMobile && (
            <Header
              userName={user?.first_name}
              onNotificationsPress={handleNotificationsPress}
              profilePicture={user?.profile_picture_url}
              onProfilePress={handleProfilePress}
            />
          )}

          <ScrollView 
            contentContainerStyle={[
              styles.scrollContent,
              !isMobile && { paddingTop: 30 } // Give extra space on desktop since header is gone
            ]} 
            showsVerticalScrollIndicator={false}
          >

            {/* Summary Cards */}
            <View style={styles.cardsContainer}>
              {/* Health Tips - First for visibility */}
              <HealthTipsCard />

              {/* Appointment Card - Premium Design */}
              <View style={[styles.premiumCard, { marginBottom: 20 }]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.iconBadge, { backgroundColor: '#eff6ff' }]}>
                    <Calendar {...({ size: 22, color: "#3b82f6" } as any)} />
                  </View>
                  <View style={styles.cardHeaderTextContainer}>
                    <Text style={styles.cardTitle}>Next Appointment</Text>
                    <Text style={styles.cardSubtitle}>
                      {hasNextAppointment
                        ? (() => {
                          const aptDate = dayjs((nextAppointment as any).appointmentDate);
                          const today = dayjs().startOf('day');
                          const tomorrow = today.add(1, 'day');
                          const fullDate = aptDate.format('MMM D, YYYY');
                          
                          if (aptDate.isSame(today, 'day')) return `Today - ${fullDate}`;
                          if (aptDate.isSame(tomorrow, 'day')) return `Tomorrow - ${fullDate}`;
                          return aptDate.format('dddd, MMM D, YYYY');
                        })()
                        : 'No upcoming appointments'}
                    </Text>
                  </View>
                  {hasNextAppointment && (
                    <View style={[
                      styles.statusBadge,
                      (nextAppointment as any).status === 'PENDING' && { backgroundColor: '#fef3c7' }, // Amber 100
                      (nextAppointment as any).status === 'APPROVED' && { backgroundColor: '#dcfce7' }  // Green 100
                    ]}>
                      <Text style={[
                        styles.statusText,
                        (nextAppointment as any).status === 'PENDING' && { color: '#92400e' }, // Amber 800
                        (nextAppointment as any).status === 'APPROVED' && { color: '#15803d' }  // Green 700
                      ]}>
                        {(nextAppointment as any).status}
                      </Text>
                    </View>
                  )}
                </View>

                {hasNextAppointment ? (
                  <View style={styles.cardBody}>
                    <View style={styles.doctorInfo}>
                      <View style={styles.doctorAvatarPlaceholder}>
                        <View style={{ marginTop: 40 * 0.15 }}>
                          <User
                            size={40 * 0.85}
                            {...({ color: '#FFFFFF', fill: '#FFFFFF', strokeWidth: 0 } as any)}
                          />
                        </View>
                      </View>
                      <View>
                        <Text style={styles.doctorName}>Dr. {(nextAppointment as any).doctor?.firstName} {(nextAppointment as any).doctor?.lastName}</Text>
                        <Text style={styles.specialty}>{(nextAppointment as any).doctor?.specialization || 'General Practitioner'}</Text>
                      </View>
                    </View>
                  </View>
                ) : (
                  <View style={styles.cardBody}>
                    <Text style={{ color: '#64748b', fontSize: 14 }}>You have no scheduled appointments.</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={hasNextAppointment ? handleReschedule : handleReschedule}
                  activeOpacity={0.8}
                >
                  <Text style={styles.actionButtonText}>
                    {hasNextAppointment ? 'View Details' : 'Book Appointment'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Queue Card - Premium Design */}
              <View style={styles.premiumCard}>
                <View style={styles.cardHeader}>
                  <View style={[styles.iconBadge, { backgroundColor: '#f0fdf4' }]}>
                    <Ticket {...({ size: 22, color: "#10b981" } as any)} />
                  </View>
                  <View style={styles.cardHeaderTextContainer}>
                    <Text style={styles.cardTitle}>Queue Status</Text>
                    <Text style={styles.cardSubtitle}>
                      {isInQueue ? ((queueStatus as any).doctor?.specialization || 'General Medicine') : 'Not in queue'}
                    </Text>
                  </View>
                  {isInQueue && (
                    <View style={[styles.statusBadge, { backgroundColor: '#dcfce7' }]}>
                      <Text style={[styles.statusText, { color: '#15803d' }]}>{(queueStatus as any).status || 'LIVE'}</Text>
                    </View>
                  )}
                </View>

                {isInQueue ? (
                  <View style={styles.queueBody}>
                    <View style={styles.queueInfo}>
                      <Text style={styles.queueLabel}>Your Position</Text>
                      <Text style={styles.queueNumber}>#{(queueStatus as any).peopleAhead + 1}</Text>
                    </View>
                    <View style={styles.queueDivider} />
                    <View style={styles.queueInfo}>
                      <Text style={styles.queueLabel}>Est. Wait</Text>
                      <Text style={styles.queueTime}>{(queueStatus as any).etaMinutes || 0} min</Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.cardBody}>
                    <Text style={{ color: '#64748b', fontSize: 14 }}>Join a queue to see your status here.</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: '#10b981' }]}
                  onPress={isInQueue ? handleViewQueue : handleJoinQueue}
                  activeOpacity={0.8}
                >
                  <Text style={styles.actionButtonText}>
                    {isInQueue ? 'View Ticket' : 'Join Queue'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F8' },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#F0F4F8',
  },
  webInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
    alignSelf: 'center',
  },
  nativeOuter: {
    flex: 1,
    width: '100%',
  },
  nativeInner: {
    flex: 1,
    width: '100%',
  },
  scrollContent: { paddingBottom: 40, paddingTop: 16 },
  cardsContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  premiumCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 22,
    shadowColor: '#64748b',
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconBadge: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardHeaderTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 3,
    fontWeight: '500',
  },
  statusBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1d4ed8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardBody: {
    marginBottom: 20,
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 14,
    borderRadius: 16,
  },
  doctorAvatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: 14,
  },
  doctorInitials: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  specialty: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  queueBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: 24,
    paddingVertical: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
  },
  queueInfo: {
    alignItems: 'center',
  },
  queueLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  queueNumber: {
    fontSize: 36,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: -1,
  },
  queueTime: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
  },
  queueDivider: {
    width: 1,
    height: 50,
    backgroundColor: '#e2e8f0',
  },
  actionButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
});
