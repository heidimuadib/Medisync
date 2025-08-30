import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = {
  userName?: string;
  onProfilePress?: () => void;
  onNotificationsPress?: () => void;
};

export default function Header({ userName = 'Maria', onProfilePress, onNotificationsPress }: Props) {
  return (
    <SafeAreaView style={styles.safeArea}>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#ffffff',
  },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: 16, 
    backgroundColor: '#ffffff',
    marginTop: -15, // Increased top margin to move header higher
  },
  brand: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 32, height: 32, borderRadius: 6, marginRight: 8 },
  brandText: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  actions: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { padding: 8, marginRight: 8 },
  icon: { fontSize: 18 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16 },
});


