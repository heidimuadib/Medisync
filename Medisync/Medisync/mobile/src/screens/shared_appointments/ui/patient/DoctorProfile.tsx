import React, { useMemo } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ScrollView, SafeAreaView, Dimensions, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { appointmentTheme } from '../../theme';
import { Stethoscope, Clock, Star, DollarSign, Phone, MapPin, X, Info, Calendar, ChevronRight, Briefcase } from 'lucide-react-native';
import { getProfilePictureUrl } from '../../../../services/userService';
import { LinearGradient } from 'expo-linear-gradient';

const { width: screenWidth } = Dimensions.get('window');

export interface DoctorProfileProps {
  doctor: {
    firstName: string;
    lastName: string;
    specialization?: string;
    profilePictureUrl?: string;
    rating?: number;
    reviewsCount?: number;
    bio?: string;
    experience?: number;
    consultationFee?: number;
    phone?: string;
    clinic?: string;
    address?: string;
  };
  scheduleBlocks?: Array<{weekday: string; start_time: string; end_time: string}>;
  onBook: () => void;
  onClose?: () => void;
  bookButtonText?: string;
}

function formatTime24to12(time: string): string {
  if (!time) return '';
  const [hour, min] = time.split(':');
  let h = Number(hour) % 12;
  if (h === 0) h = 12;
  const ampm = Number(hour) < 12 ? 'AM' : 'PM';
  return `${h}:${min} ${ampm}`;
}

const WEEKDAYS_ORDER: string[] = ['MON','TUE','WED','THU','FRI','SAT','SUN'];
const WEEKDAY_LABELS: Record<string, string> = {
  'MON': 'Mon', 'TUE': 'Tue', 'WED': 'Wed', 'THU': 'Thu', 'FRI': 'Fri', 'SAT': 'Sat', 'SUN': 'Sun'
};

function groupSchedules(blocks: Array<{weekday: string, start_time: string, end_time: string}>): Array<{label: string, time: string}> {
  if (!blocks || blocks.length === 0) return [];
  type Block = { weekday: string; time: string };
  const mapped: Block[] = blocks.map((b) => ({
    weekday: b.weekday,
    time: `${b.start_time}-${b.end_time}`
  }));
  // Group by identical times
  const timeMap: Map<string, string[]> = new Map();
  for (const block of mapped) {
    if (!timeMap.has(block.time)) timeMap.set(block.time, []);
    (timeMap.get(block.time) as string[]).push(block.weekday);
  }
  // Sort by weekday order
  const result: Array<{ label: string, time: string }> = [];
  for (const [time, days] of Array.from(timeMap.entries())) {
    const sortedDays = days.sort((a: string, b: string) => WEEKDAYS_ORDER.indexOf(a)-WEEKDAYS_ORDER.indexOf(b));
    // Try to collapse into runs
    let label = '';
    if (sortedDays.length === 1) {
      label = WEEKDAY_LABELS[sortedDays[0]];
    } else {
      let runs: Array<[string, string]> = [];
      let runStart = 0;
      for (let i = 1; i < sortedDays.length; i++) {
        if (WEEKDAYS_ORDER.indexOf(sortedDays[i]) !== WEEKDAYS_ORDER.indexOf(sortedDays[i-1])+1) {
          runs.push([sortedDays[runStart], sortedDays[i-1]]);
          runStart = i;
        }
      }
      runs.push([sortedDays[runStart], sortedDays[sortedDays.length-1]]);
      label = runs.map(([start, end]) =>
        start===end
          ? WEEKDAY_LABELS[start]
          : `${WEEKDAY_LABELS[start]}–${WEEKDAY_LABELS[end]}`
        ).join(', ');
    }
    const [st, en] = time.split('-');
    result.push({ label, time: `${formatTime24to12(st)} – ${formatTime24to12(en)}` });
  }
  return result;
}

const AVATAR_SIZE = screenWidth * 0.14;

const DoctorProfile: React.FC<DoctorProfileProps> = ({ doctor, onBook, onClose, scheduleBlocks, bookButtonText }) => {
  const insets = useSafeAreaInsets();
  const scheduleRows = useMemo(() => groupSchedules(scheduleBlocks || []), [scheduleBlocks]);

  const initials = useMemo(() => {
    return `${doctor.firstName?.[0] || ''}${doctor.lastName?.[0] || ''}`.trim().toUpperCase() || '?';
  }, [doctor.firstName, doctor.lastName]);

  const resolvedAvatar = useMemo(() => {
    const anyDoctor: any = doctor as any;
    const rawUrl: string | undefined = (
      doctor.profilePictureUrl ||
      anyDoctor.profile_picture_url ||
      anyDoctor.user?.profile_picture_url ||
      anyDoctor.avatarUrl ||
      anyDoctor.avatar
    );
    return getProfilePictureUrl(rawUrl) || rawUrl || null;
  }, [doctor]);

  return (
    <View style={styles.root}>
      {/* Hero Header */}
      <View style={[styles.heroContainer, { paddingTop: insets.top }]}>
        <LinearGradient
          colors={['#1E40AF', '#3B82F6', '#60A5FA']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroGradient}
        />
        {/* Close Button */}
        {onClose && (
          <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { top: 12 + insets.top }]} activeOpacity={0.7}>
            <X size={20} {...({ color: '#FFFFFF', strokeWidth: 2.5 } as any)} />
          </TouchableOpacity>
        )}

        {/* Avatar */}
        <View style={styles.avatarOuter}>
          <View style={styles.avatarInner}>
            {resolvedAvatar ? (
              <Image source={{ uri: resolvedAvatar }} style={styles.avatar} />
            ) : (
              <LinearGradient
                colors={['#60A5FA', '#3B82F6']}
                style={[styles.avatar, styles.initialsCircle]}
              >
                <Text style={styles.initialsText}>{initials}</Text>
              </LinearGradient>
            )}
          </View>
          {/* Online indicator */}
          <View style={styles.onlineIndicator} />
        </View>

        {/* Name & Specialization */}
        <Text style={styles.heroName}>Dr. {doctor.firstName} {doctor.lastName}</Text>
        <View style={styles.specializationPill}>
          <Stethoscope size={14} {...({ color: '#FFFFFF', strokeWidth: 2.5 } as any)} />
          <Text style={styles.specializationText}>
            {doctor.specialization || 'General Practitioner'}
          </Text>
        </View>

        {/* Quick Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{doctor.experience || '—'}</Text>
            <Text style={styles.statLabel}>Years Exp.</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{doctor.rating?.toFixed(1) || '—'}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{doctor.reviewsCount || '—'}</Text>
            <Text style={styles.statLabel}>Reviews</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* About Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconWrap}>
              <Info size={16} {...({ color: '#3B82F6', strokeWidth: 2.5 } as any)} />
            </View>
            <Text style={styles.sectionTitle}>About</Text>
          </View>
          <Text style={styles.bioText}>
            {doctor.bio || 'No bio available for this doctor.'}
          </Text>
        </View>

        {/* Schedule Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconWrap}>
              <Calendar size={16} {...({ color: '#3B82F6', strokeWidth: 2.5 } as any)} />
            </View>
            <Text style={styles.sectionTitle}>Schedule</Text>
          </View>
          {scheduleRows.length === 0 ? (
            <View style={styles.emptySchedule}>
              <Clock size={20} {...({ color: '#9CA3AF', strokeWidth: 2 } as any)} />
              <Text style={styles.emptyScheduleText}>No schedule available</Text>
            </View>
          ) : (
            <View style={styles.scheduleGrid}>
              {scheduleRows.map((row, i) => (
                <View key={i} style={[styles.scheduleItem, i < scheduleRows.length - 1 && styles.scheduleItemBorder]}>
                  <View style={styles.scheduleDayPill}>
                    <Text style={styles.scheduleDayText}>{row.label}</Text>
                  </View>
                  <Text style={styles.scheduleTimeText}>{row.time}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Details Cards */}
        <View style={styles.detailsGrid}>
          {/* Experience Card */}
          <View style={styles.detailCard}>
            <View style={[styles.detailCardIcon, { backgroundColor: '#EFF6FF' }]}>
              <Briefcase size={18} {...({ color: '#3B82F6', strokeWidth: 2.5 } as any)} />
            </View>
            <Text style={styles.detailCardLabel}>Experience</Text>
            <Text style={styles.detailCardValue}>
              {doctor.experience ? `${doctor.experience} yrs` : 'N/A'}
            </Text>
          </View>

          {/* Fee Card */}
          <View style={styles.detailCard}>
            <View style={[styles.detailCardIcon, { backgroundColor: '#F0FDF4' }]}>
              <DollarSign size={18} {...({ color: '#10B981', strokeWidth: 2.5 } as any)} />
            </View>
            <Text style={styles.detailCardLabel}>Consult Fee</Text>
            <Text style={styles.detailCardValue}>
              {doctor.consultationFee != null ? `₱${doctor.consultationFee}` : 'N/A'}
            </Text>
          </View>

          {/* Rating Card */}
          <View style={styles.detailCard}>
            <View style={[styles.detailCardIcon, { backgroundColor: '#FFFBEB' }]}>
              <Star size={18} {...({ color: '#F59E0B', strokeWidth: 2.5 } as any)} />
            </View>
            <Text style={styles.detailCardLabel}>Rating</Text>
            <View style={styles.ratingStars}>
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  size={12}
                  {...({
                    color: '#F59E0B',
                    fill: doctor.rating && doctor.rating > i ? '#F59E0B' : 'none',
                    strokeWidth: 2,
                  } as any)}
                />
              ))}
            </View>
          </View>
        </View>

        {/* Contact & Location Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconWrap}>
              <MapPin size={16} {...({ color: '#3B82F6', strokeWidth: 2.5 } as any)} />
            </View>
            <Text style={styles.sectionTitle}>Contact & Location</Text>
          </View>

          {doctor.phone && (
            <View style={styles.contactItem}>
              <View style={[styles.contactIconWrap, { backgroundColor: '#F0FDF4' }]}>
                <Phone size={16} {...({ color: '#10B981', strokeWidth: 2.5 } as any)} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactLabel}>Phone</Text>
                <Text style={styles.contactValue}>{doctor.phone}</Text>
              </View>
            </View>
          )}

          {(doctor.clinic || doctor.address) && (
            <View style={styles.contactItem}>
              <View style={[styles.contactIconWrap, { backgroundColor: '#FEF3C7' }]}>
                <MapPin size={16} {...({ color: '#F59E0B', strokeWidth: 2.5 } as any)} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactLabel}>
                  {doctor.clinic || 'Clinic'}
                </Text>
                <Text style={styles.contactValue}>
                  {doctor.address || 'No address provided'}
                </Text>
              </View>
            </View>
          )}

          {!doctor.phone && !doctor.clinic && !doctor.address && (
            <View style={styles.emptySchedule}>
              <MapPin size={20} {...({ color: '#9CA3AF', strokeWidth: 2 } as any)} />
              <Text style={styles.emptyScheduleText}>No contact info available</Text>
            </View>
          )}
        </View>

        {/* Bottom spacer for sticky button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Sticky Book Button */}
      <View style={styles.bookBtnWrap}>
        <TouchableOpacity style={styles.bookBtn} onPress={onBook} activeOpacity={0.85}>
          <LinearGradient
            colors={['#2563EB', '#3B82F6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.bookBtnGradient}
          >
            <Text style={styles.bookBtnText}>{bookButtonText || 'Book Appointment'}</Text>
            <ChevronRight size={20} {...({ color: '#FFFFFF', strokeWidth: 2.5 } as any)} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  // ── Hero Section ──
  heroContainer: {
    alignItems: 'center',
    paddingBottom: 12,
    overflow: 'hidden',
  },
  heroGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  avatarOuter: {
    marginTop: 20,
    marginBottom: 6,
    position: 'relative',
  },
  avatarInner: {
    width: AVATAR_SIZE + 4,
    height: AVATAR_SIZE + 4,
    borderRadius: (AVATAR_SIZE + 4) / 2,
    backgroundColor: '#FFFFFF',
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  initialsCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontSize: AVATAR_SIZE * 0.42,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  heroName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    textAlign: 'center',
    marginBottom: 3,
  },
  specializationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 14,
    marginBottom: 8,
  },
  specializationText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
    letterSpacing: 0.2,
  },

  // ── Stats Row ──
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginHorizontal: 24,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.7)',
    marginTop: 1,
    letterSpacing: 0.1,
  },
  statDivider: {
    width: 1,
    height: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 3,
  },

  // ── Scroll ──
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingHorizontal: 16,
  },

  // ── Section ──
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  bioText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
    fontWeight: '400',
  },

  // ── Schedule ──
  scheduleGrid: {
    gap: 0,
  },
  scheduleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  scheduleItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  scheduleDayPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    minWidth: 70,
    alignItems: 'center',
    marginRight: 12,
  },
  scheduleDayText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
    letterSpacing: 0.2,
  },
  scheduleTimeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  emptySchedule: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  emptyScheduleText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '500',
  },

  // ── Detail Cards Grid ──
  detailsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  detailCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  detailCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  detailCardLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.2,
    marginBottom: 4,
  },
  detailCardValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  ratingStars: {
    flexDirection: 'row',
    gap: 2,
  },

  // ── Contact Items ──
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  contactIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    lineHeight: 18,
  },

  // ── Sticky Book Button ──
  bookBtnWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    backgroundColor: 'rgba(248,250,252,0.95)',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  bookBtn: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  bookBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  bookBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 17,
    letterSpacing: 0.3,
  },
});

export default DoctorProfile;

