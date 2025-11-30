import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Phone, FileText, ClipboardList, MessageSquare } from 'lucide-react-native';

type Props = {
  onNextPatient: () => void;
  onAddPrescription: () => void;
  onViewHistory: () => void;
  onStartConsultation: () => void;
};

export default function QuickActionsBlock({ onNextPatient, onAddPrescription, onViewHistory, onStartConsultation }: Props) {
  const ActionButton = ({ label, icon: Icon, color, onPress }: { label: string; icon: any; color: string; onPress: () => void }) => (
    <TouchableOpacity 
      style={[styles.actionCard, Platform.OS === 'web' && { cursor: 'pointer' } as any]} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
        <Icon size={20} {...({ color: color } as any)} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Quick Actions</Text>
      <View style={styles.grid}>
        <ActionButton 
          label="Next Patient" 
          icon={Phone} 
          color="#3b82f6" 
          onPress={onNextPatient} 
        />
        <ActionButton 
          label="Consult" 
          icon={MessageSquare} 
          color="#10b981" 
          onPress={onStartConsultation} 
        />
        <ActionButton 
          label="Prescribe" 
          icon={FileText} 
          color="#f59e0b" 
          onPress={onAddPrescription} 
        />
        <ActionButton 
          label="History" 
          icon={ClipboardList} 
          color="#8b5cf6" 
          onPress={onViewHistory} 
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 24,
  },
  title: { 
    fontWeight: '700', 
    fontSize: 15,
    color: '#0f172a',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    width: '48%', // Approximately 2 columns with gap
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    // Flat white aesthetic
    gap: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
  },
});
