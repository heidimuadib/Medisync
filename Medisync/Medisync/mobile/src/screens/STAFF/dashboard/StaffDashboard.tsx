import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ticket, Calendar, Users, PlusCircle, ArrowRight, Activity, Clock } from 'lucide-react-native';
import Header from '../../patientscreen/sharedUI/dashboard/mobileUI/Header';
import { useStaffDashboard } from './useStaffDashboard';

export default function StaffDashboard() {
  const {
    user,
    stats,
    isLoading,
    handleViewQueue,
    handleViewAppointments,
    handleViewPatients,
    handleProfilePress,
  } = useStaffDashboard();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        userName={user?.first_name}
        profilePicture={user?.profile_picture_url}
        onProfilePress={handleProfilePress}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Quick Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: '#eff6ff' }]}>
            <View style={[styles.statIconBadge, { backgroundColor: '#3b82f6' }]}>
              <Ticket {...({ size: 20, color: "#fff" } as any)} />
            </View>
            <Text style={styles.statValue}>{stats.waitingInQueue}</Text>
            <Text style={styles.statLabel}>Waiting in Queue</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#f0fdf4' }]}>
            <View style={[styles.statIconBadge, { backgroundColor: '#10b981' }]}>
              <Calendar {...({ size: 20, color: "#fff" } as any)} />
            </View>
            <Text style={styles.statValue}>{stats.todaysAppointmentsCount}</Text>
            <Text style={styles.statLabel}>Today's Appts</Text>
          </View>
        </View>

        {/* Queue Overview Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Queue Overview</Text>
          <TouchableOpacity onPress={handleViewQueue}>
            <Text style={styles.seeAllText}>Manage Queue</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.premiumCard}>
          <View style={styles.cardContent}>
            <View style={styles.queueStatsRow}>
              <View style={styles.queueStatItem}>
                <Text style={styles.queueStatNumber}>{stats.servingInQueue}</Text>
                <Text style={styles.queueStatLabel}>Serving</Text>
              </View>
              <View style={styles.queueDivider} />
              <View style={styles.queueStatItem}>
                <Text style={styles.queueStatNumber}>{stats.waitingInQueue}</Text>
                <Text style={styles.queueStatLabel}>Waiting</Text>
              </View>
              <View style={styles.queueDivider} />
              <View style={styles.queueStatItem}>
                <Text style={styles.queueStatNumber}>{stats.totalQueue}</Text>
                <Text style={styles.queueStatLabel}>Total</Text>
              </View>
            </View>
            
            <TouchableOpacity 
              style={[styles.primaryAction, { backgroundColor: '#10b981' }]}
              onPress={handleViewQueue}
            >
              <Text style={styles.primaryActionText}>Manage Live Queue</Text>
              <ArrowRight {...({ size: 18, color: "#fff" } as any)} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Appointments Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Appointments</Text>
          <TouchableOpacity onPress={handleViewAppointments}>
            <Text style={styles.seeAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.premiumCard}>
          <View style={styles.cardContent}>
            <View style={styles.appointmentBreakdown}>
              <View style={styles.breakdownItem}>
                <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
                <Text style={styles.breakdownText}>{stats.pendingAppointmentsCount} Pending</Text>
              </View>
              <View style={styles.breakdownItem}>
                <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
                <Text style={styles.breakdownText}>{stats.approvedAppointmentsCount} Approved</Text>
              </View>
            </View>

            <TouchableOpacity 
              style={styles.primaryAction}
              onPress={handleViewAppointments}
            >
              <Text style={styles.primaryActionText}>Handle Appointments</Text>
              <ArrowRight {...({ size: 18, color: "#fff" } as any)} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={[styles.sectionTitle, { marginHorizontal: 20, marginTop: 24, marginBottom: 12 }]}>Quick Actions</Text>
        <View style={styles.quickActionsGrid}>
          <TouchableOpacity style={styles.quickActionCard} onPress={handleViewPatients}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#f59e0b15' }]}>
              <Activity {...({ size: 24, color: "#f59e0b" } as any)} />
            </View>
            <Text style={styles.quickActionLabel}>Record Vitals</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.quickActionCard} onPress={handleViewQueue}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#10b98115' }]}>
              <PlusCircle {...({ size: 24, color: "#10b981" } as any)} />
            </View>
            <Text style={styles.quickActionLabel}>Check-in</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.quickActionCard} onPress={handleViewPatients}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#3b82f615' }]}>
              <Users {...({ size: 24, color: "#3b82f6" } as any)} />
            </View>
            <Text style={styles.quickActionLabel}>Patients</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.quickActionCard} onPress={handleViewAppointments}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#8b5cf615' }]}>
              <Clock {...({ size: 24, color: "#8b5cf6" } as any)} />
            </View>
            <Text style={styles.quickActionLabel}>Schedule</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: 40, paddingTop: 16 },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  statIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  seeAllText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '600',
  },
  premiumCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#64748b',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  cardContent: {
    width: '100%',
  },
  queueStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 10,
  },
  queueStatItem: {
    alignItems: 'center',
  },
  queueStatNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
  },
  queueStatLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 4,
  },
  queueDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#e2e8f0',
  },
  primaryAction: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  primaryActionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  appointmentBreakdown: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 20,
    justifyContent: 'center',
  },
  breakdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  breakdownText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '600',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
  },
  quickActionCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  quickActionIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  quickActionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
  },
});
