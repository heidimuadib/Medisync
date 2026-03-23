import React, { useMemo, useCallback } from 'react';
import { View, ScrollView, StyleSheet, ActivityIndicator, Text, TouchableOpacity, Platform } from 'react-native';
import { Users, ArrowRight, Clock, Eye, CheckCircle } from 'lucide-react-native';
import { GSYPharmaColors } from '../../theme';
import { ProfileImage } from '../../../sharedprofile/component/sharedcomponents/ProfileImage';

interface Doctor {
  id: string;
  firstName?: string;
  lastName?: string;
  first_name?: string;
  last_name?: string;
  firstname?: string;
  lastname?: string;
  specialization?: string;
  roomNumber?: string;
  isAvailable?: boolean;
  waitingCount?: number;
  status?: 'Accepting' | 'Limited Slots' | 'Busy';
  estimatedWait?: string;
  gender?: string;
}

interface DoctorCardProps {
  doctor: Doctor;
  onSelect: (doctor: Doctor) => void;
  onViewDetails?: (doctor: Doctor) => void;
  onViewDoctor?: (doctor: Doctor) => void;
  index?: number;
  isQueued?: boolean;
}

interface DoctorGridProps {
  doctors: Doctor[];
  onDoctorSelect: (doctor: Doctor) => void;
  onDoctorViewDetails?: (doctor: Doctor) => void;
  onDoctorView?: (doctor: Doctor) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  queuedDoctorId?: string | null;
}

const getStatusConfig = (status?: string) => {
  switch (status) {
    case 'Accepting':
      return {
        backgroundColor: '#D1FAE5',
        color: '#065F46',
        dotColor: '#10B981',
        label: 'Accepting Patients'
      };
    case 'Limited Slots':
      return {
        backgroundColor: '#FEF3C7',
        color: '#92400E',
        dotColor: '#F59E0B',
        label: 'Limited Slots'
      };
    case 'Busy':
      return {
        backgroundColor: '#FEE2E2',
        color: '#991B1B',
        dotColor: '#EF4444',
        label: 'Busy'
      };
    default:
      return {
        backgroundColor: '#F3F4F6',
        color: '#374151',
        dotColor: '#6B7280',
        label: 'Available'
      };
  }
};

// Generate avatar color based on index - shades of teal for subtle variety
// Single cohesive avatar color - Soft Blue that complements the design without clashing
const getAvatarColor = (index: number) => {
  return '#60A5FA'; // Blue-400: Softer, lighter blue than the active tab
};

const DoctorCard = React.memo(({ doctor, onSelect, onViewDetails, onViewDoctor, index = 0, isQueued = false }: DoctorCardProps) => {
  const viewDoctorHandler = onViewDoctor || onViewDetails;
  console.log('[DoctorCard] viewDoctorHandler exists:', !!viewDoctorHandler, 'doctor:', doctor.firstName);
  const firstName = doctor.firstName || doctor.first_name || doctor.firstname || '';
  const lastName = doctor.lastName || doctor.last_name || doctor.lastname || '';

  // Mock data if missing
  const estimatedWait = doctor.estimatedWait || `${5 + (doctor.waitingCount || 0) * 10} min`;

  const statusConfig = useMemo(() => getStatusConfig(doctor.status), [doctor.status]);
  const isAvailable = useMemo(() =>
    doctor.isAvailable && doctor.status !== 'Busy',
    [doctor.isAvailable, doctor.status]
  );

  const handlePress = useCallback(() => {
    onSelect(doctor);
  }, [onSelect, doctor]);

  const handleViewDetails = useCallback((e: any) => {
    e?.stopPropagation?.();
    if (viewDoctorHandler) {
      viewDoctorHandler(doctor);
    }
  }, [viewDoctorHandler, doctor]);

  return (
    <View style={[styles.cardWrapper, { marginTop: index === 0 ? 0 : 16 }]}>
      <TouchableOpacity
        style={[styles.card, isQueued && styles.cardQueued]}
        onPress={handlePress}
        activeOpacity={0.92}
      >
        <View style={styles.gradientOverlay} />

        {/* Queued banner */}
        {isQueued && (
          <View style={styles.queuedBanner}>
            <CheckCircle size={14} {...({ color: '#ffffff' } as any)} />
            <Text style={styles.queuedBannerText}>You are in this queue</Text>
          </View>
        )}

        <View style={styles.compactHeader}>
          <View style={styles.avatarWrapper}>
            <ProfileImage
              user={doctor}
              size={64}
              backgroundColor={getAvatarColor(index)}
              textColor="#FFFFFF"
              showBorder={false}
            />
          </View>
          <View style={[styles.headerContent, viewDoctorHandler && { paddingRight: 48 }]}>
            <Text style={styles.doctorName} numberOfLines={1} ellipsizeMode="tail">
              Dr. {firstName} {lastName}
            </Text>

            <Text style={styles.specialization} numberOfLines={1}>
              {doctor.specialization || 'General Consultation'}
            </Text>
          </View>

          {viewDoctorHandler && (
            <TouchableOpacity
              onPress={handleViewDetails}
              activeOpacity={0.7}
              style={styles.viewIconButton}
            >
              <Eye size={15} {...({ color: '#0f172a', strokeWidth: 2.5 } as any)} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.statusRow}>
          <View style={[styles.inlineStatusBadge, { backgroundColor: statusConfig.backgroundColor, borderColor: statusConfig.dotColor + '30' }]}>
            <View style={[styles.statusDot, { backgroundColor: statusConfig.dotColor }]} />
            <Text style={[styles.statusText, { color: statusConfig.color }]} numberOfLines={1}>
              {statusConfig.label}
            </Text>
          </View>
          <View style={styles.waitContainer}>
            <Clock size={12} {...({ color: '#64748B' } as any)} />
            <Text style={styles.waitText}>~{estimatedWait}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.compactFooter}>
          <View style={styles.queueInfo}>
            <Users size={14} {...({ color: '#64748B' } as any)} />
            <Text style={styles.queueText}>
              {doctor.waitingCount || 0} {(doctor.waitingCount || 0) === 1 ? 'patient' : 'patients'} in queue
            </Text>
          </View>

          {isQueued ? (
            <TouchableOpacity
              style={[styles.compactActionButton, styles.compactActionButtonQueued]}
              onPress={handlePress}
              activeOpacity={0.9}
            >
              <CheckCircle size={14} {...({ color: '#059669' } as any)} style={{ marginRight: 4 }} />
              <Text style={[styles.compactActionButtonText, styles.compactActionButtonTextQueued]}>
                View Queue
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.compactActionButton,
                isAvailable ? styles.compactActionButtonActive : styles.compactActionButtonDisabled
              ]}
              disabled={!isAvailable}
              onPress={handlePress}
              activeOpacity={0.9}
            >
              <Text style={[
                styles.compactActionButtonText,
                isAvailable ? styles.compactActionButtonTextActive : styles.compactActionButtonTextDisabled
              ]}>
                {isAvailable ? 'Join Queue' : 'Unavailable'}
              </Text>
              {isAvailable && (
                <ArrowRight size={14} {...({ color: '#ffffff' } as any)} style={{ marginLeft: 4 }} />
              )}
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.doctor.id === nextProps.doctor.id &&
    prevProps.doctor.firstName === nextProps.doctor.firstName &&
    prevProps.doctor.lastName === nextProps.doctor.lastName &&
    prevProps.doctor.status === nextProps.doctor.status &&
    prevProps.doctor.isAvailable === nextProps.doctor.isAvailable &&
    prevProps.doctor.waitingCount === nextProps.doctor.waitingCount &&
    prevProps.index === nextProps.index &&
    prevProps.isQueued === nextProps.isQueued
  );
});

const DoctorGrid = React.memo(({
  doctors,
  onDoctorSelect,
  onDoctorViewDetails,
  onDoctorView,
  loading = false,
  error = null,
  onRetry,
  queuedDoctorId = null,
}: DoctorGridProps) => {
  const viewDoctorHandler = onDoctorView || onDoctorViewDetails;
  const handleRetry = React.useCallback(() => {
    if (onRetry) {
      onRetry();
    }
  }, [onRetry]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading doctors...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        {onRetry && (
          <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  if (!doctors || doctors.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>👨‍⚕️</Text>
        <Text style={styles.emptyTitle}>No Doctors Found</Text>
        <Text style={styles.emptyText}>
          No doctors are listed under this specialty yet.
        </Text>
        {onRetry && (
          <TouchableOpacity style={styles.refreshButton} onPress={handleRetry}>
            <Text style={styles.refreshButtonText}>Refresh</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.verticalScrollContent}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        removeClippedSubviews={true}
      >
        {doctors.map((doctor, index) => {
          const docUserId = String((doctor as any).userid || (doctor as any).userId || doctor.id || '');
          const docInternalId = String((doctor as any).doctorId || (doctor as any).doctor_id || '');
          const isQueued = !!(queuedDoctorId && (
            queuedDoctorId === docUserId ||
            queuedDoctorId === docInternalId ||
            queuedDoctorId === doctor.id
          ));
          return (
            <DoctorCard
              key={doctor.id}
              doctor={doctor}
              onSelect={onDoctorSelect}
              onViewDetails={onDoctorViewDetails}
              onViewDoctor={viewDoctorHandler}
              index={index}
              isQueued={isQueued}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}, (prevProps, nextProps) => {
  if (prevProps.loading !== nextProps.loading) return false;
  if (prevProps.error !== nextProps.error) return false;
  if (prevProps.queuedDoctorId !== nextProps.queuedDoctorId) return false;

  const prevDoctors = prevProps.doctors || [];
  const nextDoctors = nextProps.doctors || [];

  if (prevDoctors.length !== nextDoctors.length) return false;

  for (let i = 0; i < prevDoctors.length; i++) {
    const prev = prevDoctors[i];
    const next = nextDoctors[i];
    if (
      prev.id !== next.id ||
      prev.status !== next.status ||
      prev.isAvailable !== next.isAvailable ||
      prev.waitingCount !== next.waitingCount ||
      prev.firstName !== next.firstName ||
      prev.lastName !== next.lastName
    ) {
      return false;
    }
  }

  return true;
});

DoctorGrid.displayName = 'DoctorGrid';
export default DoctorGrid;

const styles = StyleSheet.create({
  cardWrapper: {
    position: 'relative',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  viewIconButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingTop: 20,
    paddingBottom: 20,
    paddingRight: 20,
    paddingLeft: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  cardQueued: {
    borderColor: '#059669',
    borderWidth: 2,
    shadowColor: '#059669',
    shadowOpacity: 0.12,
  },
  queuedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 12,
    gap: 6,
  },
  queuedBannerText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  compactActionButtonQueued: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#059669',
  },
  compactActionButtonTextQueued: {
    color: '#059669',
    fontWeight: '800',
  },
  gradientOverlay: {
    display: 'none',
  },
  compactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    position: 'relative',
    zIndex: 1,
  },
  avatarWrapper: {
    marginRight: 16,
    marginLeft: 0,
    marginTop: 0,
    alignSelf: 'center',
    flexShrink: 0,
    // Flat aesthetic
    borderRadius: 32,
    overflow: 'hidden',
  },
  headerContent: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    position: 'relative',
    zIndex: 1,
    alignSelf: 'center',
    marginLeft: 0,
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  specialization: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingLeft: 80,
  },
  inlineStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    flexShrink: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  waitContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  waitText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 16,
    marginHorizontal: -16,
  },
  compactFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 0,
    marginTop: 0,
    position: 'relative',
    zIndex: 1,
  },
  queueInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingLeft: 4,
  },
  queueText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  compactActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    flexShrink: 0,
  },
  compactActionButtonActive: {
    backgroundColor: '#0f172a',
    borderWidth: 0,
  },
  compactActionButtonDisabled: {
    backgroundColor: '#F1F5F9',
    shadowColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  compactActionButtonText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  compactActionButtonTextActive: {
    color: '#FFFFFF',
  },
  compactActionButtonTextDisabled: {
    color: '#94A3B8',
  },
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  verticalScrollContent: {
    paddingVertical: 8,
    paddingBottom: 24,
    paddingHorizontal: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  retryButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
    lineHeight: 24,
  },
  refreshButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  refreshButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});