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

  return (
    <TouchableOpacity onPress={() => onPress?.(appointment)} style={styles.card}>
      <Text style={styles.title}>{doctorName}</Text>
      <Text>{date || '—'} {time || ''}</Text>
      <Text>Status: {String((appointment as any)?.status ?? '')}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 8,
    elevation: 2,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  title: { fontWeight: 'bold', fontSize: 16, marginBottom: 4 },
});

export default PatientAppointmentCard;
