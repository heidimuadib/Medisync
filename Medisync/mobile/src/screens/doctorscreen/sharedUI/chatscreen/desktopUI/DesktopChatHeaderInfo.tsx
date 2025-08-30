import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = { name: string; email: string; initials: string };

export default function DesktopChatHeaderInfo({ name, email, initials }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
      <View>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.email}>{email}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: '#ffffff', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  name: { fontSize: 16, fontWeight: '600', color: '#1e293b' },
  email: { fontSize: 12, color: '#64748b' },
});


