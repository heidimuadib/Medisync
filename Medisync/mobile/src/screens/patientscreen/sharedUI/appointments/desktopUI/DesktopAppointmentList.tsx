import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import DesktopAppointmentCard from './DesktopAppointmentCard';

type Appointment = {
  id: string;
  appointmentTime: string;
  appointmentReason?: string;
  doctorName?: string;
};

type Props = {
  items: Appointment[];
  formatTime: (ts: string) => string;
  formatDate: (ts: string) => string;
  activeTab: 'upcoming' | 'past';
  onCancel: (id: string) => void;
};

export default function DesktopAppointmentList({ items, formatTime, formatDate, activeTab, onCancel }: Props) {
  if (!items.length) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyIcon}>📅</Text>
        <Text style={styles.emptyTitle}>No {activeTab} appointments</Text>
        <Text style={styles.emptySubtitle}>
          {activeTab === 'upcoming' ? 'Book your first appointment to get started' : 'Your past appointments will appear here'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.appointmentsContainer}>
      {items.map(a => (
        <DesktopAppointmentCard
          key={a.id}
          id={a.id}
          timeText={formatTime(a.appointmentTime)}
          dateText={formatDate(a.appointmentTime)}
          doctorName={a.doctorName}
          reason={a.appointmentReason}
          onCancel={onCancel}
          showActions={activeTab === 'upcoming'}
        />
      ))}
    </View>
  );
}


const styles = StyleSheet.create({
  appointmentsContainer: {
    paddingBottom: 100,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    maxWidth: 400,
  },
});
