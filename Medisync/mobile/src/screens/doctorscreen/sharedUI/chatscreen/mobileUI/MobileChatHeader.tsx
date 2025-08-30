import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

type Props = {
  patientName: string;
  patientEmail: string;
  initials: string;
  onBack: () => void;
};

export default function MobileChatHeader({ patientName, patientEmail, initials, onBack }: Props) {
  return (
    <View style={styles.header}>
      <TouchableOpacity
        style={[styles.backButton, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
        onPress={onBack}
      >
        <Text style={styles.backIcon}>←</Text>
      </TouchableOpacity>
      <View style={styles.info}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
        <View>
          <Text style={styles.name}>{patientName}</Text>
          <Text style={styles.email}>{patientEmail}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn}><Text style={styles.actionIcon}>📞</Text></TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn}><Text style={styles.actionIcon}>📹</Text></TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: '#3b82f6', paddingTop: 60, paddingBottom: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { padding: 8 },
  backIcon: { fontSize: 24, color: '#ffffff', fontWeight: 'bold' },
  info: { flexDirection: 'row', alignItems: 'center', flex: 1, marginHorizontal: 8 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  avatarText: { color: '#3b82f6', fontWeight: '600' },
  name: { fontSize: 16, fontWeight: '600', color: '#ffffff' },
  email: { fontSize: 12, color: '#dbeafe' },
  actions: { flexDirection: 'row' },
  actionBtn: { padding: 8, marginLeft: 6 },
  actionIcon: { fontSize: 20, color: '#ffffff' },
});


