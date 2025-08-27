import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface Props {
  onManage: () => void;
}

export default function PracticeManagement({ onManage }: Props) {
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Practice Management</Text>
        <TouchableOpacity style={styles.manageButton} onPress={onManage}>
          <Text style={styles.manageText}>Manage</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}> 
        <Text style={styles.itemTitle}>Clinic Schedules</Text>
        <Text style={styles.itemSubtitle}>Walk-in windows, hospital locations</Text>
      </View>

      <View style={styles.card}> 
        <Text style={styles.itemTitle}>Appointment Types & Fees</Text>
        <Text style={styles.itemSubtitle}>Consultation, follow-up, teleconsult</Text>
      </View>

      <View style={styles.card}> 
        <Text style={styles.itemTitle}>Staff Contacts</Text>
        <Text style={styles.itemSubtitle}>Secretary phone number, email</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 24 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  manageButton: {
    backgroundColor: '#ffffff',
    borderColor: '#dfe6eb',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  manageText: { color: '#2c3e50', fontWeight: '600' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
  },
  itemTitle: { fontSize: 16, fontWeight: '600', color: '#2c3e50' },
  itemSubtitle: { fontSize: 13, color: '#7f8c8d', marginTop: 4 },
});


