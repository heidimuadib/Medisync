import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

type Props = {
  onNextPatient: () => void;
  onAddPrescription: () => void;
  onViewHistory: () => void;
  onStartConsultation: () => void;
};

export default function QuickActionsBlock({ onNextPatient, onAddPrescription, onViewHistory, onStartConsultation }: Props) {
  const Button = ({ label, onPress }: { label: string; onPress: () => void }) => (
    <TouchableOpacity style={[styles.actionBtn, Platform.OS === 'web' && { cursor: 'pointer' } as any]} onPress={onPress}>
      <Text style={styles.actionText}>{label}</Text>
    </TouchableOpacity>
  );
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Quick Actions</Text>
      <View style={styles.row}>
        <Button label="Call Next Patient" onPress={onNextPatient} />
        <Button label="Add Prescription" onPress={onAddPrescription} />
      </View>
      <View style={styles.row}>
        <Button label="View Patient History" onPress={onViewHistory} />
        <Button label="Start Consultation" onPress={onStartConsultation} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginHorizontal: 12, marginBottom: 24 },
  title: { fontWeight: '700', marginBottom: 8, color: '#1e293b' },
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  actionBtn: { backgroundColor: '#3b82f6', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8 },
  actionText: { color: '#ffffff', fontWeight: '700' },
});
