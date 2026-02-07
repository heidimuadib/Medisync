import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { CalendarDays, Calendar, ArrowRight } from 'lucide-react-native';

type Props = { nextConsultation?: string; onOpenCalendar: () => void };

export default function AppointmentsCalendarBlock({ nextConsultation, onOpenCalendar }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <CalendarDays size={18} {...({ color: '#ec4899' } as any)} />
        <Text style={styles.title}>Appointments</Text>
      </View>
      
      <View style={styles.content}>
        <View style={styles.nextContainer}>
          <Text style={styles.nextLabel}>Next Consultation</Text>
          <View style={styles.nextValueRow}>
            <Calendar size={14} {...({ color: '#64748b' } as any)} />
            <Text style={styles.nextValue}>
              {nextConsultation ? nextConsultation : 'No upcoming'}
            </Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.btn, Platform.OS === 'web' && { cursor: 'pointer' } as any]} 
          onPress={onOpenCalendar}
          activeOpacity={0.8}
        >
          <Text style={styles.btnText}>Calendar</Text>
          <ArrowRight size={14} {...({ color: '#ffffff' } as any)} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { 
    backgroundColor: '#ffffff', 
    padding: 16, 
    borderRadius: 16, 
    // Flat white aesthetic
    marginHorizontal: 16, 
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  title: { 
    fontWeight: '700', 
    fontSize: 15,
    color: '#0f172a' 
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  nextContainer: {
    flex: 1,
    marginRight: 12,
  },
  nextLabel: { 
    fontSize: 11, 
    color: '#64748b',
    marginBottom: 6,
    fontWeight: '500',
  },
  nextValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  nextValue: { 
    color: '#334155',
    fontSize: 13,
    fontWeight: '600',
  },
  btn: { 
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6', 
    paddingHorizontal: 14, 
    paddingVertical: 10, 
    borderRadius: 10,
    gap: 6,
  },
  btnText: { 
    color: '#ffffff', 
    fontWeight: '600',
    fontSize: 13,
  },
});
