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
          label="Appointments" 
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
    marginHorizontal: 20,
    marginBottom: 24,
  },
  title: { 
    fontWeight: '700', 
    fontSize: 16,
    color: '#0f172a',
    marginBottom: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    width: '47%',
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#64748b',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },
});
