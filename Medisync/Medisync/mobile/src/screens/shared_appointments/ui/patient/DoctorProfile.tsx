import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ScrollView, SafeAreaView, Dimensions } from 'react-native';
import { appointmentTheme } from '../../theme';
import { Stethoscope, Clock, Star, Award, DollarSign, Phone, MapPin, X, Info, Calendar } from 'lucide-react-native';
import { getProfilePictureUrl } from '../../../../services/userService';

const window = Dimensions.get('window');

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
      // Get consecutive runs (Mon–Fri, Sat, Sun)
      // For now, if run, do "Mon–Fri", otherwise comma-separated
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
    // Format the time as a human readable
    const [st, en] = time.split('-');
    result.push({ label, time: `${formatTime24to12(st)} – ${formatTime24to12(en)}` });
  }
  return result;
}

const DoctorProfile: React.FC<DoctorProfileProps> = ({ doctor, onBook, onClose, scheduleBlocks, bookButtonText }) => {
  const scheduleRows = groupSchedules(scheduleBlocks || []);
  return (
    <SafeAreaView style={styles.root}>
      {/* Header with optional close button */}
      <View style={styles.header}>
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={24} {...({ color: '#1f2937' } as any)} />
          </TouchableOpacity>
        )}
      </View>
      <ScrollView
        contentContainerStyle={{ alignItems: 'center', paddingBottom: 96 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar Section */}
        <View style={styles.avatarWrapper}>
          {(() => {
            const anyDoctor: any = doctor as any;
            const rawUrl: string | undefined = (
                doctor.profilePictureUrl ||
              anyDoctor.profile_picture_url ||
              anyDoctor.user?.profile_picture_url ||
              anyDoctor.avatarUrl ||
              anyDoctor.avatar
            );
            const resolved = getProfilePictureUrl(rawUrl) || rawUrl;
            if (resolved) {
              return (
                <Image source={{ uri: resolved }} style={styles.avatar} />
              );
            }
            return (
              <View style={[styles.avatar, styles.initialsCircle]}> 
                <Text style={styles.initialsText}>
                  {`${doctor.firstName?.[0] || ''}${doctor.lastName?.[0] || ''}`.trim().toUpperCase() || '?'}
                </Text>
              </View>
            );
          })()}
        </View>
        {/* Name, Specialization */}
        <Text style={styles.name}>
          Dr. {doctor.firstName} {doctor.lastName}
        </Text>
        <View style={styles.specializationPill}>
          <Stethoscope size={16} {...({ color: 'white', strokeWidth: 2.5 } as any)} style={{ marginRight: 6 }} />
          <Text style={styles.specializationText}>
            {doctor.specialization || 'Specialist'}
          </Text>
        </View>
        {/* Schedules */}
        <View style={styles.scheduleSection}>
          <Clock size={20} {...({ color: appointmentTheme.colors.primary, strokeWidth: 2.5 } as any)} style={{marginRight:8}}/>
          <View style={{flex:1}}>
            <Text style={styles.scheduleHeader}>Schedules</Text>
            {scheduleRows.length === 0 ? (
              <Text style={styles.scheduleNo}>No schedule provided.</Text>
            ) : scheduleRows.map((row,i) => (
              <Text style={styles.scheduleRow} key={i}>{row.label}: <Text style={styles.scheduleTime}>{row.time}</Text></Text>
            ))}
          </View>
        </View>
        {/* Ratings */}
        <View style={styles.ratingsRow}>
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              size={18}
              {...({ 
                color: appointmentTheme.colors.primary, 
                fill: doctor.rating && doctor.rating > i ? appointmentTheme.colors.primary : 'none',
                strokeWidth: 2
              } as any)}
            />
          ))}
          <Text style={styles.reviewsText}>
            {doctor.reviewsCount ? `(${doctor.reviewsCount} reviews)` : '(No reviews)'}
          </Text>
        </View>
        {/* Info Card */}
        <View style={styles.card}>
          {/* Bio */}
          <View style={styles.infoItem}>
            <Info size={18} {...({ color: appointmentTheme.colors.text.muted } as any)} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>About</Text>
            <Text style={styles.infoText}>
              {doctor.bio || 'No bio provided.'}
            </Text>
          </View>
          {/* Experience */}
          <View style={styles.infoItem}>
            <Award size={18} {...({ color: appointmentTheme.colors.text.muted } as any)} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Experience</Text>
            <Text style={styles.infoText}>{doctor.experience ? `${doctor.experience} years` : 'Not specified.'}</Text>
          </View>
          {/* Fee */}
          <View style={styles.infoItem}>
            <DollarSign size={18} {...({ color: appointmentTheme.colors.text.muted } as any)} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Consultation Fee</Text>
            <Text style={styles.infoText}>₱{doctor.consultationFee ?? 'N/A'}</Text>
          </View>
        </View>

        {/* Contacts Row (If available) */}
        {(doctor.phone) && (
          <View style={styles.contactRow}>
            {doctor.phone && (
              <TouchableOpacity style={styles.contactBtn}>
                <Phone size={20} {...({ color: appointmentTheme.colors.primary, strokeWidth: 2.5 } as any)} />
                <Text style={styles.contactBtnText}>Call</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Clinic Section (Bottom) */}
        <View style={styles.card}>
          <View style={{ marginBottom: 12 }}>
            <Text style={[styles.infoLabel, { marginBottom: 8 }]}>Clinic</Text>
            <View style={{ width: '100%', height: 160, borderRadius: 12, overflow: 'hidden', backgroundColor: '#e5e7eb' }}>
              <Image
                source={{ uri: 'https://images.unsplash.com/photo-1526256262350-7da7584cf5eb?q=80&w=1200&auto=format&fit=crop' }}
                style={{ width: '100%', height: '100%' }}
              />
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <MapPin size={20} {...({ color: appointmentTheme.colors.primary, strokeWidth: 2.5 } as any)} style={{marginRight:8, marginTop: 2}}/>
            <View style={{ flex: 1 }}>
              <Text style={[styles.infoText, { fontWeight: '700', marginBottom: 4 }]}>{doctor.clinic || 'No clinic name provided.'}</Text>
              <Text style={styles.infoText}>{doctor.address || 'No address provided.'}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
      {/* Sticky Book Button */}
      <View style={styles.bookBtnWrap}>
        <TouchableOpacity style={styles.bookBtn} onPress={onBook}>
          <Text style={styles.bookBtnText}>{bookButtonText || 'Book Appointment'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.background.primary,
  },
  header: {
    width: '100%',
    alignItems: 'flex-end',
    padding: appointmentTheme.spacing.md,
    minHeight: 40,
  },
  closeBtn: {
    padding: 4,
    borderRadius: 20,
    backgroundColor: '#f5f6fa',
    elevation: 0,
  },
  avatarWrapper: {
    marginTop: 8,
    marginBottom: 12,
    borderWidth: 4,
    borderColor: appointmentTheme.colors.primary,
    borderRadius: 100,
    padding: 4,
    backgroundColor: '#fff',
    shadowColor: appointmentTheme.colors.primary,
    shadowRadius: 24,
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 5 },
    elevation: 10,
  },
  avatar: {
    width: window.width * 0.32,
    height: window.width * 0.32,
    borderRadius: 90,
    resizeMode: 'cover',
    backgroundColor: appointmentTheme.colors.background.secondary,
  },
  initialsCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e5e7eb',
  },
  initialsText: {
    fontSize: 40,
    fontWeight: '700',
    color: '#374151',
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 2,
    textAlign: 'center',
  },
  specializationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: appointmentTheme.colors.primary,
    borderRadius: 18,
    marginBottom: 8,
    marginTop: 2,
  },
  specializationText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.1,
  },
  clinicSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: 22,
    padding: 18,
    marginVertical: 6,
    width: '93%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.10,
    shadowRadius: 18,
    elevation: 5,
  },
  clinicText: {
    fontSize: 15,
    color: appointmentTheme.colors.text.primary,
    flexShrink: 1,
    flexWrap: 'wrap',
  },
  scheduleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: 22,
    padding: 18,
    marginVertical: 6,
    width: '93%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.10,
    shadowRadius: 18,
    elevation: 5,
  },
  scheduleHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 8,
  },
  scheduleNo: {
    fontSize: 15,
    color: appointmentTheme.colors.text.muted,
    textAlign: 'center',
  },
  scheduleRow: {
    fontSize: 15,
    color: appointmentTheme.colors.text.primary,
    marginBottom: 4,
  },
  scheduleTime: {
    fontWeight: 'bold',
    color: appointmentTheme.colors.primary,
  },
  ratingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  reviewsText: {
    fontSize: 14,
    color: appointmentTheme.colors.text.muted,
    marginLeft: 6,
  },
  card: {
    width: '93%',
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: 22,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.10,
    shadowRadius: 18,
    elevation: 5,
    marginVertical: 6,
  },
  infoItem: {
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIcon: {
    marginRight: 8,
    opacity: 0.6,
    alignSelf: 'flex-start',
    marginTop: 1,
  },
  infoLabel: {
    fontWeight: '600',
    fontSize: 15,
    color: appointmentTheme.colors.text.muted,
    minWidth: 90,
    marginRight: 4,
  },
  infoText: {
    fontSize: 15,
    color: appointmentTheme.colors.text.primary,
    flexShrink: 1,
    flexWrap: 'wrap',
  },
  contactRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 10,
    marginBottom: 8,
  },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: appointmentTheme.colors.primary,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
    marginHorizontal: 6,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 3,
  },
  contactBtnText: {
    color: appointmentTheme.colors.primary,
    fontWeight: 'bold',
    fontSize: 15,
    marginLeft: 4,
  },
  bookBtnWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.85)',
    padding: 16,
    alignItems: 'center',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 12,
  },
  bookBtn: {
    width: '94%',
    borderRadius: 18,
    paddingVertical: 16,
    backgroundColor: appointmentTheme.colors.primary,
    alignItems: 'center',
  },
  bookBtnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 20,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
});

export default DoctorProfile;

