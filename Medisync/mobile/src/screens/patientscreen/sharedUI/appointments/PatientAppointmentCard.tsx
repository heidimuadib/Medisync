import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { PatientAppointment } from '../../sharedlogic/appointments';

type Props = {
  appointment: PatientAppointment;
  onPress?: (appointment: PatientAppointment) => void;
  onAction?: (appointment: PatientAppointment, action: string) => void;
  variant?: 'default' | 'compact';
};

const PatientAppointmentCard: React.FC<Props> = ({ appointment, onPress, onAction, variant = 'default' }) => {
  const doctorName = (() => {
    const fn = (appointment as any)?.doctor?.first_name || (appointment as any)?.doctor_first_name || (appointment as any)?.doctorName || '';
    const ln = (appointment as any)?.doctor?.last_name || (appointment as any)?.doctor_last_name || '';
    const combined = `${fn} ${ln}`.trim();
    return combined || 'Doctor';
  })();

  const rawTimeCandidate = (appointment as any)?.appointmentTime || (appointment as any)?.appointment_time || '';
  let time = '';
  if (typeof rawTimeCandidate === 'string') {
    if (/^\d{2}:\d{2}:\d{2}$/.test(rawTimeCandidate)) time = rawTimeCandidate;
    else if (/^\d{2}:\d{2}$/.test(rawTimeCandidate)) time = `${rawTimeCandidate}:00`;
    else {
      const matches = rawTimeCandidate.match(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/g);
      if (matches && matches.length > 0) {
        const last = matches[matches.length - 1];
        time = /^\d{2}:\d{2}$/.test(last) ? `${last}:00` : last;
      }
    }
  }

  let date = (appointment as any)?.appointmentDate || (appointment as any)?.appointment_date || '';
  if (!date && typeof rawTimeCandidate === 'string') {
    const dateMatch = rawTimeCandidate.match(/\b([A-Za-z]{3})\s+([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})\b/);
    if (dateMatch) {
      const monthMap: any = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 };
      const m = monthMap[dateMatch[2]];
      const d = parseInt(dateMatch[3], 10);
      const y = parseInt(dateMatch[4], 10);
      if (!Number.isNaN(m) && !Number.isNaN(d) && !Number.isNaN(y)) {
        const dt = new Date(y, m, d);
        const yyyy = dt.getFullYear();
        const mm = String(dt.getMonth() + 1).padStart(2, '0');
        const dd = String(dt.getDate()).padStart(2, '0');
        date = `${yyyy}-${mm}-${dd}`;
      }
    }
    if (!date) {
      const parsed = new Date(rawTimeCandidate);
      if (!isNaN(parsed.getTime())) {
        const yyyy = parsed.getFullYear();
        const mm = String(parsed.getMonth() + 1).padStart(2, '0');
        const dd = String(parsed.getDate()).padStart(2, '0');
        date = `${yyyy}-${mm}-${dd}`;
      }
    }
  }

  const status = String((appointment as any)?.status ?? '').toUpperCase();
  const initials = (() => {
    const parts = doctorName.split(' ').filter(Boolean);
    const first = parts[0]?.[0] || '';
    const last = parts[1]?.[0] || '';
    return (first + last).toUpperCase() || 'DR';
  })();

  const formatDate = (d: string) => {
    if (!d) return '—';
    try {
      const dt = new Date(d);
      if (isNaN(dt.getTime())) {
        // assume yyyy-mm-dd
        const parts = d.split('-');
        if (parts.length === 3) {
          const safe = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
          return safe.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        }
      }
      return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch { return d; }
  };

  const formatTime = (t: string) => {
    if (!t) return '';
    const [hh, mm] = t.split(':');
    if (!hh || !mm) return t;
    const h = Number(hh);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${mm} ${suffix}`;
  };

  const statusStyle = (() => {
    switch (status) {
      case 'PENDING':
        return { bg: '#FFFAE8', fg: '#7C3E0A', border: '#F59E0B', label: 'Pending' };
      case 'APPROVED':
        return { bg: '#EDFCF3', fg: '#065F46', border: '#22C55E', label: 'Approved' };
      case 'REJECTED':
        return { bg: '#FDF2F2', fg: '#991B1B', border: '#EF4444', label: 'Rejected' };
      case 'CANCELLED':
        return { bg: '#F8FAFC', fg: '#374151', border: '#94A3B8', label: 'Cancelled' };
      case 'RESCHEDULED':
        return { bg: '#EEF2FF', fg: '#3730A3', border: '#6366F1', label: 'Rescheduled' };
      case 'NO_SHOW':
        return { bg: '#FFF1F2', fg: '#9F1239', border: '#FB7185', label: 'No Show' };
      case 'COMPLETED':
        return { bg: '#EFF6FF', fg: '#1E40AF', border: '#3B82F6', label: 'Completed' };
      default:
        return { bg: '#E5E7EB', fg: '#374151', border: '#9CA3AF', label: status || '—' };
    }
  })();

  return (
    <TouchableOpacity
      onPress={() => onPress?.(appointment)}
      activeOpacity={0.85}
      style={[styles.card, variant === 'compact' && styles.cardCompact]}
    >
      <View style={[styles.accentBar, { backgroundColor: statusStyle.border }]} />
      <View style={styles.headerRow}>
        <View style={[styles.avatar, { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' }]}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={styles.title}>{doctorName}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>🗓️ {formatDate(date)}</Text>
            <View style={styles.dot} />
            <Text style={styles.metaText}>⏰ {formatTime(time)}</Text>
          </View>
        </View>
        <View style={[styles.statusPill, { backgroundColor: statusStyle.bg, borderColor: statusStyle.border }]}>
          <Text style={[styles.statusText, { color: statusStyle.fg }]}>{statusStyle.label}</Text>
        </View>
      </View>
      <View style={styles.divider} />
      {(appointment as any)?.reasonForVisit || (appointment as any)?.reason_for_visit ? (
        <View style={styles.reasonWrap}>
          <Text style={styles.reasonLabel}>Reason</Text>
          <Text style={styles.reasonText}>{(appointment as any)?.reasonForVisit || (appointment as any)?.reason_for_visit}</Text>
        </View>
      ) : null}

      <View style={styles.footerRow}>
        {status === 'PENDING' && (
          <TouchableOpacity
            onPress={() => onAction?.(appointment, 'cancel')}
            style={styles.secondaryBtn}
            activeOpacity={0.9}
          >
            <Text style={styles.secondaryBtnText}>Cancel</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() => onPress?.(appointment)}
          style={styles.ghostBtn}
          activeOpacity={0.9}
        >
          <Text style={styles.ghostBtnText}>Details</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        <Text style={styles.chevron}>›</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    position: 'relative',
    width: '92%',
    maxWidth: 320,
    alignSelf: 'center',
  },
  cardCompact: {
    padding: 12,
    borderRadius: 10,
    maxWidth: 300,
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: { fontWeight: '700', fontSize: 16, color: '#0F172A' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 8,
  },
  metaText: { color: '#6B7280', fontSize: 12 },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    marginLeft: 8,
  },
  statusText: { fontSize: 12, fontWeight: '600' },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 12 },
  reasonWrap: { marginTop: 4 },
  reasonLabel: { fontSize: 12, color: '#6B7280', marginBottom: 2 },
  reasonText: { fontSize: 14, color: '#374151', lineHeight: 20 },
  footerRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondaryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  secondaryBtnText: { color: '#374151', fontWeight: '600' },
  ghostBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginLeft: 8,
    backgroundColor: '#FFFFFF',
  },
  ghostBtnText: { color: '#111827', fontWeight: '600' },
  chevron: { color: '#9CA3AF', fontSize: 28, lineHeight: 28 },
});

export default PatientAppointmentCard;
