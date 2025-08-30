import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';

type Props = {
  userName?: string;
  onProfilePress?: () => void;
  onNotificationsPress?: () => void;
};

export default function Header({ userName = 'Maria', onProfilePress, onNotificationsPress }: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <Image source={{ uri: 'https://dummyimage.com/40x40/3b82f6/ffffff&text=M' }} style={styles.logo} />
        <Text style={styles.brandText}>Medisync</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.iconButton} onPress={onNotificationsPress}>
          <Text style={styles.icon}>🔔</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.avatar} onPress={onProfilePress}>
          <Text style={styles.avatarText}>👤</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#ffffff' },
  brand: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 32, height: 32, borderRadius: 6, marginRight: 8 },
  brandText: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  actions: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { padding: 8, marginRight: 8 },
  icon: { fontSize: 18 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16 },
});


