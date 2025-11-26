import React, { useMemo, useCallback } from 'react';
import { View, ScrollView, StyleSheet, ActivityIndicator, Text, TouchableOpacity, Platform } from 'react-native';
import { Users, ArrowRight, Clock, Eye } from 'lucide-react-native';
import { MediSyncColors } from '../../theme';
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
}

interface DoctorGridProps {
  doctors: Doctor[];
  onDoctorSelect: (doctor: Doctor) => void;
  onDoctorViewDetails?: (doctor: Doctor) => void;
  onDoctorView?: (doctor: Doctor) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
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

const DoctorCard = React.memo(({ doctor, onSelect, onViewDetails, onViewDoctor, index = 0 }: DoctorCardProps) => {
  const viewDoctorHandler = onViewDoctor || onViewDetails;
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
      {viewDoctorHandler && (
        <TouchableOpacity
          onPress={handleViewDetails}
          activeOpacity={0.7}
          style={styles.viewIconButton}
        >
          <Eye size={16} {...({ color: '#3B82F6' } as any)} />
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.card}
        onPress={handlePress}
        activeOpacity={0.92}
      >
        <View style={styles.gradientOverlay} />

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
          <View style={[styles.headerContent, viewDoctorHandler && { paddingRight: 40 }]}>
            <Text style={styles.doctorName} numberOfLines={1} ellipsizeMode="tail">
              Dr. {firstName} {lastName}
            </Text>

            <Text style={styles.specialization} numberOfLines={1}>
              {doctor.specialization || 'General Consultation'}
            </Text>
          </View>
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
    prevProps.index === nextProps.index
  );
});

const DoctorGrid = React.memo(({
  doctors,
  onDoctorSelect,
  onDoctorViewDetails,
  onDoctorView,
  loading = false,
  error = null,
  onRetry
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
        <Text style={styles.emptyTitle}>No Doctors Available</Text>
        <Text style={styles.emptyText}>
          There are currently no doctors available. Please try again later.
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
        {doctors.map((doctor, index) => (
          <DoctorCard
            key={doctor.id}
            doctor={doctor}
            onSelect={onDoctorSelect}
            onViewDetails={onDoctorViewDetails}
            onViewDoctor={viewDoctorHandler}
            index={index}
          />
        ))}
      </ScrollView>
    </View>
  );
}, (prevProps, nextProps) => {
  if (prevProps.loading !== nextProps.loading) return false;
  if (prevProps.error !== nextProps.error) return false;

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
    right: 16,
    top: 16,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 250, 252, 0.95) 100%)',
        boxShadow: '0 1px 4px rgba(59, 130, 246, 0.12)',
        transition: 'all 0.2s ease',
        '&:hover': {
          borderColor: 'rgba(59, 130, 246, 0.3)',
          boxShadow: '0 2px 6px rgba(59, 130, 246, 0.2)',
        },
      },
    }),
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingTop: 18,
    paddingBottom: 18,
    paddingRight: 18,
    paddingLeft: 12,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
    overflow: 'hidden',
    position: 'relative',
    ...Platform.select({
      web: {
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
      },
    }),
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
    backgroundColor: 'rgba(59, 130, 246, 0.02)',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.04) 0%, rgba(59, 130, 246, 0.01) 50%, transparent 100%)',
      },
    }),
  },
  compactHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    position: 'relative',
    zIndex: 1,
  },
  avatarWrapper: {
    marginRight: 12,
    marginLeft: 0,
    marginTop: 0,
    alignSelf: 'flex-start',
    flexShrink: 0,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
    borderRadius: 32,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 3px 10px rgba(59, 130, 246, 0.2)',
      },
    }),
  },
  headerContent: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    position: 'relative',
    zIndex: 1,
    alignSelf: 'flex-start',
    marginLeft: 0,
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
    marginBottom: 6,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  specialization: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 6,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingLeft: 76,
  },
  inlineStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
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
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  waitContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  waitText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    marginVertical: 14,
    marginHorizontal: -12,
    ...Platform.select({
      web: {
        background: 'linear-gradient(90deg, transparent 0%, rgba(59, 130, 246, 0.12) 50%, transparent 100%)',
      },
    }),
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
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  compactActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 14,
    flexShrink: 0,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    ...Platform.select({
      web: {
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      },
    }),
  },
  compactActionButtonActive: {
    backgroundColor: '#3B82F6',
    borderWidth: 0,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
        boxShadow: '0 2px 10px rgba(59, 130, 246, 0.3)',
      },
    }),
  },
  compactActionButtonDisabled: {
    backgroundColor: '#F1F5F9',
    shadowColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  compactActionButtonText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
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