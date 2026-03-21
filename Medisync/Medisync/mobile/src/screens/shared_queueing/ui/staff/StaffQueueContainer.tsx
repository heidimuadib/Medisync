import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import {
  Clock,
  Megaphone,
  SkipForward,
  CheckCircle2,
  XCircle,
  Users,
  Stethoscope,
  Plus,
  ArrowRight,
  CheckCircle,
} from 'lucide-react-native';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { useStaffQueue, useQueueActions } from '../../hooks/useQueue';
import { UserRole } from '../../permissions';
import { QueueStatus, QueueType } from '../../types/queue.types';
import { queueService } from '../../services/queue.service';
import StaffQueueuingDetails from './staffQueueuingDetails';
import { PatientInfoStepper } from '../../../sharedqueueingandappointment';
import PatientQueueContainer from '../patient/PatientQueueContainer';
import { GSYPharmaColors, commonStyles, getRoleBackgroundColor } from '../../theme';
import ProfileImage from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { appointmentTheme } from '../../../shared_appointments/theme';

/* ── Design tokens ─────────────────────────────────────────────── */
const BRAND = {
  indigo: '#6366f1',
  indigoDark: '#4f46e5',
  indigoDeep: '#4338ca',
  indigoLight: '#e0e7ff',
  indigoMid: '#818cf8',
  bg: '#f1f5f9',
  surface: '#ffffff',
  surfaceAlt: '#f8fafc',
  border: '#e2e8f0',
  text: '#0f172a',
  textSecondary: '#64748b',
  textMuted: '#94a3b8',
  amber: '#f59e0b',
  amberLight: '#fef3c7',
  purple: '#8b5cf6',
  purpleLight: '#f3e8ff',
  emerald: '#10b981',
  emeraldLight: '#d1fae5',
  red: '#ef4444',
  redLight: '#fee2e2',
  sky: '#0ea5e9',
  skyLight: '#e0f2fe',
};

const STATUS_CONFIG: Record<string, { label: string; color: string; light: string; borderColor: string }> = {
  WAITING: { label: 'Waiting', color: BRAND.amber, light: BRAND.amberLight, borderColor: '#fbbf24' },
  ARRIVED: { label: 'Arrived', color: BRAND.sky, light: BRAND.skyLight, borderColor: BRAND.sky },
  CALLING: { label: 'Calling', color: BRAND.purple, light: BRAND.purpleLight, borderColor: BRAND.purple },
  SERVING: { label: 'In Consult', color: BRAND.emerald, light: BRAND.emeraldLight, borderColor: BRAND.emerald },
  SKIPPED: { label: 'Skipped', color: BRAND.red, light: BRAND.redLight, borderColor: BRAND.red },
  DONE: { label: 'Finished', color: '#64748b', light: '#f1f5f9', borderColor: '#cbd5e1' },
  CANCELLED: { label: 'Cancelled', color: BRAND.red, light: BRAND.redLight, borderColor: BRAND.red },
};

const getRelationshipLabel = (relationship?: string): string => {
  switch (relationship?.toUpperCase()) {
    case 'SELF': return 'Self';
    case 'SON': return 'Son';
    case 'DAUGHTER': return 'Daughter';
    case 'SPOUSE': return 'Spouse';
    case 'PARENT': return 'Parent';
    case 'SIBLING': return 'Sibling';
    case 'OTHER': return 'Other';
    default: return relationship || 'Self';
  }
};

/* ── Stat Card Component ───────────────────────────────────────── */
interface StatCardProps {
  icon: React.ReactNode;
  count: number;
  label: string;
  iconBg: string;
  iconColor: string;
  countColor: string;
}
const StatCard = ({ icon, count, label, iconBg, iconColor, countColor }: StatCardProps) => (
  <View style={styles.statCard}>
    <View style={[styles.statIconBox, { backgroundColor: iconBg }]}>{icon}</View>
    <Text style={[styles.statCount, { color: countColor }]}>{count}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

/* ── Main Component ─────────────────────────────────────────────── */
export default function StaffQueueContainer() {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const staffId = user?.id || '';

  const isMobile = width < 768;

  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'history' | 'consultation'>('active');
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [showAddQueueModal, setShowAddQueueModal] = useState(false);
  const [showPatientQueue, setShowPatientQueue] = useState(false);
  const [selectedDoctorForQueue, setSelectedDoctorForQueue] = useState<any>(null);
  const [patientInfoForQueue, setPatientInfoForQueue] = useState<any>(null);
  const [stepperInitialStep, setStepperInitialStep] = useState<'email' | 'booking'>('email');
  const [stepperKey, setStepperKey] = useState(0);

  const { queue, stats, loading, error, refreshQueue, updateLocalEntryStatus } = useStaffQueue(
    {},
    { autoRefresh: false, refreshInterval: 30000 }
  );
  const { loading: actionLoading } = useQueueActions(UserRole.STAFF);

  /* Categorize */
  const waiting = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.WAITING), [queue]);
  const called = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.CALLING), [queue]);
  const skipped = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.SKIPPED), [queue]);
  const inConsultation = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.SERVING), [queue]);
  const arrived = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.ARRIVED), [queue]);
  const finished = useMemo(() => queue.filter((q: any) => q.status === QueueStatus.DONE), [queue]);

  /* Tab filtered queue */
  const filteredQueue = useMemo(() => {
    let filtered = [...queue];

    if (activeTab === 'active') {
      filtered = filtered.filter((e: any) =>
        [QueueStatus.WAITING, QueueStatus.ARRIVED, QueueStatus.CALLING, QueueStatus.SERVING, QueueStatus.SKIPPED].includes(e.status)
      );
    } else if (activeTab === 'history') {
      filtered = filtered.filter((e: any) => [QueueStatus.DONE, QueueStatus.CANCELLED].includes(e.status));
    } else if (activeTab === 'consultation') {
      filtered = filtered.filter((e: any) => [QueueStatus.SERVING, QueueStatus.DONE].includes(e.status));
    }
    return filtered;
  }, [queue, activeTab]);

  /* Sorted display queue */
  const displayQueue = useMemo(() => {
    const notSkipped = [...filteredQueue].filter(e => e.status !== 'SKIPPED').sort((a, b) => Number(a.queueNumber) - Number(b.queueNumber));
    const sk = [...filteredQueue].filter(e => e.status === 'SKIPPED').sort((a, b) => Number(a.queueNumber) - Number(b.queueNumber));
    return notSkipped.concat(sk);
  }, [filteredQueue]);

  /* Socket refresh */
  useEffect(() => {
    if (!socket || !isConnected) return;
    let t: ReturnType<typeof setTimeout>;
    const debounced = () => { clearTimeout(t); t = setTimeout(() => refreshQueue(true), 500); };
    socket.on('queue:update', debounced);
    socket.on('queue:patient_joined', debounced);
    socket.on('queue:patient_left', debounced);
    socket.on('queue:status:changed', debounced);
    socket.on('queue:status_update', debounced); // Listen to status_update too
    return () => {
      clearTimeout(t);
      socket.off('queue:update', debounced);
      socket.off('queue:patient_joined', debounced);
      socket.off('queue:patient_left', debounced);
      socket.off('queue:status:changed', debounced);
      socket.off('queue:status_update', debounced);
    };
  }, [socket, isConnected, refreshQueue]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshQueue();
    setRefreshing(false);
  }, [refreshQueue]);

  const handleEntryPress = useCallback((entry: any) => {
    setSelectedEntry(entry);
    setShowEntryModal(true);
  }, []);

  /* Actions */
  const handleCallPatient = useCallback(async (id: string, entry?: any) => {
    try { 
      // Update local state immediately for a smooth feel
      if (updateLocalEntryStatus) updateLocalEntryStatus(id, QueueStatus.CALLING);
      
      await queueService.callPatient(id); 
      // Refresh silently in background to keep data in sync
      await refreshQueue(true); 
    }
    catch (e: any) { 
      // If error, refresh properly to revert state
      await refreshQueue(false);
      Alert.alert('Error', `Failed to call patient: ${e.message}`); 
    }
  }, [refreshQueue, updateLocalEntryStatus]);

  const handleRecallPatient = useCallback(async (id: string) => {
    try { 
      if (updateLocalEntryStatus) updateLocalEntryStatus(id, QueueStatus.CALLING);
      await queueService.recallPatient(id); 
      await refreshQueue(true); 
    }
    catch (e: any) { 
      await refreshQueue(false);
      Alert.alert('Error', `Failed to recall: ${e.message}`); 
    }
  }, [refreshQueue, updateLocalEntryStatus]);

  const handleMarkAsDone = useCallback(async (id: string) => {
    try { 
      if (updateLocalEntryStatus) updateLocalEntryStatus(id, QueueStatus.DONE);
      await queueService.markPatientAsDone(id); 
      await refreshQueue(true); 
    }
    catch (e: any) { 
      await refreshQueue(false);
      Alert.alert('Error', `Failed: ${e.message}`); 
    }
  }, [refreshQueue, updateLocalEntryStatus]);

  const handleMarkAsNoShow = useCallback(async (id: string) => {
    try { 
      if (updateLocalEntryStatus) updateLocalEntryStatus(id, QueueStatus.CANCELLED);
      await queueService.markPatientAsNoShow(id); 
      await refreshQueue(true); 
    }
    catch (e: any) { 
      await refreshQueue(false);
      Alert.alert('Error', `Failed: ${e.message}`); 
    }
  }, [refreshQueue, updateLocalEntryStatus]);

  const handleMarkAsArrived = useCallback(async (id: string) => {
    try { 
      if (updateLocalEntryStatus) updateLocalEntryStatus(id, QueueStatus.ARRIVED);
      await queueService.markPatientAsArrived(id); 
      await refreshQueue(true); 
    }
    catch (e: any) { 
      await refreshQueue(false);
      Alert.alert('Error', `Failed: ${e.message}`); 
    }
  }, [refreshQueue, updateLocalEntryStatus]);

  const handleSkipPatient = useCallback(async (id: string) => {
    try { 
      if (updateLocalEntryStatus) updateLocalEntryStatus(id, QueueStatus.SKIPPED);
      await queueService.skipPatient(id); 
      await refreshQueue(true); 
    }
    catch (e: any) { 
      await refreshQueue(false);
      Alert.alert('Error', `Failed: ${e.message}`); 
    }
  }, [refreshQueue, updateLocalEntryStatus]);

  const handleFinishConsultation = useCallback(async (id: string) => {
    try { 
      if (updateLocalEntryStatus) updateLocalEntryStatus(id, QueueStatus.DONE);
      await queueService.finishConsultation(id); 
      await refreshQueue(true); 
    }
    catch (e: any) { 
      await refreshQueue(false);
      Alert.alert('Error', `Failed: ${e.message}`); 
    }
  }, [refreshQueue, updateLocalEntryStatus]);

  const handleRemovePatient = useCallback((id: string) => {
    Alert.alert(
      'Remove Patient',
      'Are you sure you want to remove this patient from the queue?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive', 
          onPress: async () => {
            try {
              await queueService.cancelQueueEntryAsStaff(id);
              await refreshQueue(true);
            } catch (e: any) {
              Alert.alert('Error', `Failed to remove: ${e.message}`);
            }
          } 
        }
      ]
    );
  }, [refreshQueue]);

  /* ── Render ──────────────────────────────────────────────────── */
  return (
    <View
      style={[
        styles.root,
        Platform.OS !== 'web' && {
          paddingTop: Math.max(insets.top, 0),
          paddingBottom: Math.max(insets.bottom, 0),
        },
      ]}
      {...(Platform.OS === 'web' ? { className: 'staff-queue-root' } as any : {})}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .staff-queue-root {
            max-width: 1165px !important;
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
            display: flex !important;
            flex-direction: column !important;
          }
        ` }} />
      )}
      <View style={Platform.OS === 'web' ? styles.webOuter : styles.nativeOuter}>
        <View style={Platform.OS === 'web' ? styles.webInner : styles.nativeInner}>

          {/* ── Header & Stats Wrapper ── */}
          <View style={styles.headerStatsContainer}>
            {/* ── Header ── */}
            <View style={styles.pageHeader}>
              <View>
                <Text style={styles.pageTitle}>Queue Management</Text>
                <Text style={styles.pageSubtitle}>Monitor and manage today's patient queue</Text>
              </View>
            </View>

            {/* ── Stat Cards ── */}
            <View style={styles.statsRow}>
              <StatCard
                icon={<Clock size={12} strokeWidth={2.5} {...{ color: BRAND.amber } as any} />}
                count={waiting.length}
                label="Waiting"
                iconBg={BRAND.amberLight}
                iconColor={BRAND.amber}
                countColor={BRAND.amber}
              />
              <StatCard
                icon={<Users size={12} strokeWidth={2.5} {...{ color: BRAND.sky } as any} />}
                count={arrived.length}
                label="Arrived"
                iconBg={BRAND.skyLight}
                iconColor={BRAND.sky}
                countColor={BRAND.sky}
              />
              <StatCard
                icon={<Megaphone size={12} strokeWidth={2.5} {...{ color: BRAND.purple } as any} />}
                count={called.length}
                label="Called"
                iconBg={BRAND.purpleLight}
                iconColor={BRAND.purple}
                countColor={BRAND.purple}
              />
              <StatCard
                icon={<SkipForward size={12} strokeWidth={2.5} {...{ color: "#f97316" } as any} />}
                count={skipped.length}
                label="Skipped"
                iconBg="#fff7ed"
                iconColor="#f97316"
                countColor="#f97316"
              />
              <StatCard
                icon={<CheckCircle2 size={12} strokeWidth={2.5} {...{ color: BRAND.emerald } as any} />}
                count={finished.length}
                label="Done"
                iconBg={BRAND.emeraldLight}
                iconColor={BRAND.emerald}
                countColor={BRAND.emerald}
              />
              <StatCard
                icon={<XCircle size={12} strokeWidth={2.5} {...{ color: BRAND.red } as any} />}
                count={stats.cancelled || 0}
                label="Cancelled"
                iconBg={BRAND.redLight}
                iconColor={BRAND.red}
                countColor={BRAND.red}
              />
            </View>
          </View>

          {/* Search and Action Bar */}
          <View style={styles.searchFilterBar}>
            {/* Now Serving Card */}
            <View style={styles.nowServingCard}>
              <View style={styles.nowServingContent}>
                <View style={styles.nowServingIcon}>
                  <Text style={styles.nowServingIconText}>🎯</Text>
                </View>
                <View style={styles.nowServingInfo}>
                  <Text style={styles.nowServingLabel}>Now Serving</Text>
                  <Text style={styles.nowServingNumber}>
                    {inConsultation.length > 0 ? `MS-${inConsultation[0]?.queueNumber || 'N/A'}` : 'None'}
                  </Text>
                </View>
              </View>
              <View style={styles.queueStatusInfo}>
                <Text style={styles.queueStatusText}>
                  {waiting.length} waiting • {finished.length} completed
                </Text>
              </View>
            </View>

            <View style={styles.actionsContainer}>
              <View style={styles.searchRow}>
                <TouchableOpacity
                  style={styles.filterDropdownTrigger}
                  onPress={() => setFilterDropdownOpen(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.filterDropdownText}>
                    {activeTab === 'active' ? 'Active' : activeTab === 'history' ? 'History' : 'Consultation'}
                  </Text>
                  <MaterialIcons name="keyboard-arrow-down" size={20} color="#64748b" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.addQueueButton}
                  onPress={() => {
                    setStepperKey(prev => prev + 1);
                    setShowAddQueueModal(true);
                  }}
                >
                  <Text style={styles.addQueueButtonText}>Add Queue</Text>
                  <Text style={styles.addQueueIcon}>➕</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* ── Error ── */}
          {error && <Text style={styles.errorText}>{error.message}</Text>}

          {/* ── Queue List ── */}
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={[
              styles.scrollContent,
              Platform.OS !== 'web' && { paddingBottom: Math.max(insets.bottom + 24, 40) },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[BRAND.indigo]}
                tintColor={BRAND.indigo}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color={BRAND.indigo} />
                <Text style={styles.loadingText}>Loading queue…</Text>
              </View>
            ) : displayQueue.length === 0 ? (
              <View style={styles.emptyBox}>
                <View style={styles.emptyIconWrap}>
                  <Users size={40} strokeWidth={1.5} {...{ color: BRAND.indigoMid } as any} />
                </View>
                <Text style={styles.emptyTitle}>No Queue Entries</Text>
                <Text style={styles.emptyDesc}>
                  {queue.length === 0
                    ? 'No patients are currently in the queue'
                    : 'No entries match the selected filter'}
                </Text>
              </View>
            ) : (
              displayQueue.map((entry, index) => {
                const cfg = STATUS_CONFIG[entry.status] ?? STATUS_CONFIG['DONE'];
                const initials = `${entry.patient.firstName?.[0] ?? ''}${entry.patient.lastName?.[0] ?? ''}`.toUpperCase();
                const isDependent = entry.patient.relationshipToUser && entry.patient.relationshipToUser !== 'SELF';
                const isPartial = (entry as any).createdByStaffId || !entry.patient.userId;

                return (
                  <TouchableOpacity
                    key={entry.id}
                    style={[styles.queueCard, { borderLeftColor: cfg.color }, index < displayQueue.length - 1 && styles.queueCardSpacing]}
                    onPress={() => handleEntryPress(entry)}
                    activeOpacity={0.75}
                  >
                    {/* Card Top */}
                    <View style={styles.cardTop}>
                      {/* Queue Number */}
                      <View style={[styles.queueNumBadge, { backgroundColor: BRAND.indigoLight }]}>
                        <Text style={styles.queueNumText}>MS-{entry.queueNumber}</Text>
                      </View>

                      {/* Status Pill */}
                      <View style={[styles.statusPill, { backgroundColor: cfg.light }]}>
                        <View style={[styles.statusDot, { backgroundColor: cfg.color }]} />
                        <Text style={[styles.statusPillText, { color: cfg.color }]}>{cfg.label}</Text>
                      </View>
                    </View>

                    {/* Patient Row */}
                    <View style={styles.patientRow}>
                      <ProfileImage
                        user={entry.patient}
                        size={44}
                        backgroundColor={BRAND.indigo}
                        textColor="#ffffff"
                        showBorder={true}
                        borderColor={BRAND.indigoLight}
                      />
                      <View style={styles.patientInfo}>
                        <View style={styles.patientNameRow}>
                          <Text style={styles.patientName} numberOfLines={1}>
                            {entry.patient.firstName} {entry.patient.lastName}
                          </Text>
                          {isPartial && entry.patient.email && (
                            <View style={styles.partialBadge}>
                              <Text style={styles.partialBadgeText}>Partial</Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.metaRow}>
                          <MaterialIcons name="email" size={11} color={BRAND.emerald} />
                          <Text style={styles.metaText} numberOfLines={1}>
                            {entry.patient.email || 'No email'}
                          </Text>
                        </View>

                        {isDependent && (
                          <View style={styles.metaRow}>
                            <MaterialIcons name="family-restroom" size={11} color={BRAND.purple} />
                            <Text style={[styles.metaText, { color: BRAND.purple }]}>
                              {getRelationshipLabel(entry.patient.relationshipToUser)}
                              {entry.patient.primaryUserFirstName ? ` · ${entry.patient.primaryUserFirstName} ${entry.patient.primaryUserLastName}` : ''}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    {/* Divider */}
                    <View style={styles.divider} />

                    {/* Details Grid */}
                    <View style={styles.detailsGrid}>
                      <View style={styles.detailItem}>
                        <View style={[styles.detailIconBox, { backgroundColor: '#8B5CF615' }]}>
                          <MaterialIcons name="event-note" size={13} color={BRAND.purple} />
                        </View>
                        <View>
                          <Text style={styles.detailLabel}>TYPE</Text>
                          <Text style={styles.detailValue}>
                            {entry.type === QueueType.WALK_IN ? 'Walk-in' : 'Scheduled'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.detailItem}>
                        <View style={[styles.detailIconBox, { backgroundColor: '#06B6D415' }]}>
                          <MaterialIcons name="schedule" size={13} color={BRAND.sky} />
                        </View>
                        <View>
                          <Text style={styles.detailLabel}>JOINED</Text>
                          <Text style={styles.detailValue}>
                            {new Date(entry.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Reason */}
                    {entry.reasonForVisit && (
                      <View style={styles.reasonBox}>
                        <MaterialIcons name="note" size={13} color={BRAND.indigo} />
                        <Text style={styles.reasonText} numberOfLines={2}>
                          {entry.reasonForVisit}
                        </Text>
                      </View>
                    )}

                    {/* Tap hint */}
                    <View style={styles.cardFooter}>
                      <MaterialIcons name="touch-app" size={12} color={BRAND.textMuted} />
                      <Text style={styles.cardFooterText}>Tap to manage</Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          {/* ── Filter Dropdown Modal ── */}
          <Modal
            visible={filterDropdownOpen}
            transparent
            animationType="fade"
            onRequestClose={() => setFilterDropdownOpen(false)}
          >
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={() => setFilterDropdownOpen(false)}
            >
              <View style={styles.dropdownCard} onStartShouldSetResponder={() => true}>
                <Text style={styles.dropdownTitle}>Filter Queue</Text>
                {[
                  { value: 'active', label: 'Active Patients' },
                  { value: 'history', label: 'History' },
                  { value: 'consultation', label: 'Consultation' },
                ].map((opt) => {
                  const isSelected = activeTab === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.dropdownOption, isSelected && styles.dropdownOptionSelected]}
                      onPress={() => { setActiveTab(opt.value as any); setFilterDropdownOpen(false); }}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.dropdownOptionText, isSelected && styles.dropdownOptionTextSelected]}>
                        {opt.label}
                      </Text>
                      {isSelected && <CheckCircle size={16} strokeWidth={2.5} {...{ color: BRAND.indigo } as any} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableOpacity>
          </Modal>

          {/* ── Entry Detail Modal ── */}
          <StaffQueueuingDetails
            visible={showEntryModal}
            onClose={() => setShowEntryModal(false)}
            selectedEntry={selectedEntry}
            onMarkAsArrived={handleMarkAsArrived}
            onSkipPatient={handleSkipPatient}
            onCallPatient={handleCallPatient}
            onRecallPatient={handleRecallPatient}
            onMarkAsNoShow={handleMarkAsNoShow}
            onRemovePatient={handleRemovePatient}
          />

          {/* ── Patient Queue Overlay ── */}
          {showPatientQueue && selectedDoctorForQueue && patientInfoForQueue && (
            <View style={styles.fullOverlay}>
              <PatientQueueContainer
                preselectedDoctor={selectedDoctorForQueue}
                patientInfo={patientInfoForQueue}
                isStaffMode={true}
                onBack={() => {
                  setShowPatientQueue(false);
                  setStepperInitialStep('booking');
                  setShowAddQueueModal(true);
                }}
                onClose={() => {
                  setShowPatientQueue(false);
                  setSelectedDoctorForQueue(null);
                  setPatientInfoForQueue(null);
                  setStepperInitialStep('email');
                  refreshQueue();
                }}
              />
            </View>
          )}

          {/* ── Add Queue Modal ── */}
          <PatientInfoStepper
              key={`stepper-${stepperKey}`}
              mode="queue"
              visible={showAddQueueModal}
              initialStep={stepperInitialStep === 'booking' ? 'booking' : 'email'}
              onSuccess={() => { refreshQueue(); setShowAddQueueModal(false); setShowPatientQueue(false); setStepperInitialStep('email'); }}
              onClose={() => { setShowAddQueueModal(false); setShowPatientQueue(false); setStepperInitialStep('email'); }}
              onNavigateToQueue={(doctor, patientInfo) => {
                setSelectedDoctorForQueue(doctor);
                setPatientInfoForQueue(patientInfo);
                setShowAddQueueModal(false);
                setShowPatientQueue(true);
              }}
            />

        </View>
      </View>
    </View>
  );
}

/* ── Styles ──────────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BRAND.bg,
  },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
  },
  webInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
  },
  nativeOuter: {
    flex: 1,
    width: '100%',
  },
  nativeInner: {
    flex: 1,
    width: '100%',
  },

  /* Header & Stats Container */
  headerStatsContainer: {
    backgroundColor: BRAND.surface,
    borderRadius: 12,
    marginHorizontal: 12,
    marginTop: 0,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    paddingTop: 6,
    paddingBottom: 6,
  },
  /* Header */
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    marginBottom: 2,
  },
  pageHeaderLeft: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: BRAND.text,
    letterSpacing: -0.5,
    marginBottom: 0,
  },
  pageSubtitle: {
    fontSize: 11,
    color: BRAND.textSecondary,
    fontWeight: '500',
  },

  /* Stat Cards */
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    paddingBottom: 0,
    justifyContent: 'space-between',
  },
  statCard: {
    width: '32%',
    backgroundColor: BRAND.surfaceAlt,
    borderRadius: 10,
    paddingVertical: 3,
    paddingHorizontal: 2,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BRAND.border,
    marginBottom: 4,
  },
  statIconBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1,
  },
  statCount: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: -0.2,
    lineHeight: 18,
  },
  statLabel: {
    fontSize: 7.5,
    fontWeight: '800',
    color: BRAND.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.2,
    textAlign: 'center',
  },

  // Search and Filter Styles
  searchFilterBar: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: BRAND.surface,
    borderRadius: 16,
    marginHorizontal: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    gap: 8,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  // Now Serving Card Styles
  nowServingCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: BRAND.indigoLight,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.2)', // branding indigo
  },
  nowServingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  nowServingIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: BRAND.indigo,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    shadowColor: BRAND.indigo,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  nowServingIconText: {
    fontSize: 20,
  },
  nowServingInfo: {
    flex: 1,
  },
  nowServingLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: BRAND.indigo,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  nowServingNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: BRAND.text,
    letterSpacing: -0.5,
  },
  queueStatusInfo: {
    alignItems: 'flex-end',
    backgroundColor: '#ffffff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  queueStatusText: {
    fontSize: 11,
    color: BRAND.textSecondary,
    fontWeight: '700',
  },
  // Actions Container
  actionsContainer: {
    gap: 12,
  },
  // Dropdown & Buttons
  searchRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  filterDropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.bg,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    flex: 1,
  },
  filterDropdownText: {
    fontSize: 14,
    fontWeight: '700',
    color: BRAND.text,
    flex: 1,
  },
  addQueueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: BRAND.emerald,
    borderRadius: 12,
    gap: 8,
    shadowColor: BRAND.emerald,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    flex: 1,
  },
  addQueueButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  addQueueIcon: {
    fontSize: 14,
  },

  /* Error */
  errorText: {
    color: BRAND.red,
    marginHorizontal: 20,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },

  /* ScrollView */
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 40,
  },

  /* Loading / Empty */
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: BRAND.textSecondary,
    fontWeight: '500',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 70,
    paddingHorizontal: 24,
  },
  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: BRAND.indigoLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: BRAND.text,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: BRAND.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  /* Queue Card */
  queueCard: {
    backgroundColor: BRAND.surface,
    borderRadius: 18,
    padding: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  queueCardSpacing: {
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  queueNumBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  queueNumText: {
    fontSize: 13,
    fontWeight: '800',
    color: BRAND.indigoDark,
    letterSpacing: 0.2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  patientRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  patientInfo: {
    flex: 1,
    gap: 4,
  },
  patientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  patientName: {
    fontSize: 15,
    fontWeight: '800',
    color: BRAND.text,
    flex: 1,
  },
  partialBadge: {
    backgroundColor: BRAND.amberLight,
    borderWidth: 1,
    borderColor: BRAND.amber,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  partialBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: BRAND.amber,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: BRAND.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: BRAND.border,
    marginVertical: 12,
    marginHorizontal: -2,
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 4,
  },
  detailItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  detailIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: BRAND.textMuted,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 1,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: BRAND.text,
  },
  reasonBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 10,
    backgroundColor: '#f0f0ff',
    borderRadius: 10,
    padding: 10,
  },
  reasonText: {
    flex: 1,
    fontSize: 12,
    color: BRAND.textSecondary,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 12,
  },
  cardFooterText: {
    fontSize: 10,
    color: BRAND.textMuted,
    fontWeight: '500',
  },

  /* Filter Dropdown Modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dropdownCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: BRAND.surface,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 12,
  },
  dropdownTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: BRAND.text,
    marginBottom: 14,
    letterSpacing: -0.3,
  },
  dropdownOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 4,
  },
  dropdownOptionSelected: {
    backgroundColor: BRAND.indigoLight,
  },
  dropdownOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: BRAND.text,
  },
  dropdownOptionTextSelected: {
    color: BRAND.indigoDark,
    fontWeight: '700',
  },

  /* Full overlay for patient queue */
  fullOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    backgroundColor: BRAND.surface,
  },
});
