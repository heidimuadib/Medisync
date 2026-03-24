import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { CalendarDays, ArrowUpRight, Calendar } from 'lucide-react-native';

type Props = { nextConsultation?: string; onOpenCalendar: () => void };

export default function DesktopAppointmentsCalendarBlock({ nextConsultation, onOpenCalendar }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <CalendarDays size={20} {...({ color: '#ec4899' } as any)} />
        <Text style={styles.title}>Appointments</Text>
      </View>
      
      <View style={styles.contentRow}>
        <View style={styles.nextContainer}>
          <Text style={styles.nextLabel}>Next Consultation</Text>
          <View style={styles.nextValueRow}>
            <Calendar size={16} {...({ color: '#64748b' } as any)} />
            <Text style={styles.nextValue}>
              {nextConsultation ? nextConsultation : 'No upcoming consultation'}
            </Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.btn, Platform.OS === 'web' && { cursor: 'pointer' } as any]} 
          onPress={onOpenCalendar}
          activeOpacity={0.8}
        >
          <Text style={styles.btnText}>Open Calendar</Text>
          <ArrowUpRight size={16} {...({ color: '#ffffff' } as any)} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nextContainer: {
    flex: 1,
    marginRight: 16,
  },
  nextLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
    fontWeight: '500',
  },
  nextValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  nextValue: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '600',
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  btnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
});


