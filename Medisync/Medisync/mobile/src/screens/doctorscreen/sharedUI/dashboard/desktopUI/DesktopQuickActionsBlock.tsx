import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Phone, FileText, ClipboardList, MessageSquare, ArrowRight } from 'lucide-react-native';

type Props = {
  onNextPatient: () => void;
  onAddPrescription: () => void;
  onViewHistory: () => void;
  onStartConsultation: () => void;
};

export default function DesktopQuickActionsBlock({ onNextPatient, onAddPrescription, onViewHistory, onStartConsultation }: Props) {
  const ActionCard = ({ label, icon: Icon, color, onPress, subtext }: { label: string; icon: any; color: string; onPress: () => void; subtext: string }) => (
    <TouchableOpacity 
      style={[styles.actionCard, Platform.OS === 'web' && { cursor: 'pointer' } as any]} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
        <Icon size={24} {...({ color: color } as any)} />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.actionLabel}>{label}</Text>
        <Text style={styles.actionSubtext}>{subtext}</Text>
      </View>
      <View style={styles.arrowContainer}>
        <ArrowRight size={16} {...({ color: '#94a3b8' } as any)} />
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Quick Actions</Text>
      <View style={styles.grid}>
        <ActionCard 
          label="Call Next Patient" 
          subtext="Advance the queue"
          icon={Phone} 
          color="#3b82f6" 
          onPress={onNextPatient} 
        />
        <ActionCard 
          label="Start Consultation" 
          subtext="Begin session"
          icon={MessageSquare} 
          color="#10b981" 
          onPress={onStartConsultation} 
        />
        <ActionCard 
          label="Appointments" 
          subtext="View schedule"
          icon={FileText} 
          color="#f59e0b" 
          onPress={onAddPrescription} 
        />
        <ActionCard 
          label="Patient History" 
          subtext="View records"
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
    marginTop: 8,
    marginHorizontal: 24,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  actionCard: {
    flex: 1,
    minWidth: 200,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 2,
  },
  actionSubtext: {
    fontSize: 12,
    color: '#64748b',
  },
  arrowContainer: {
    marginLeft: 4,
  },
});


