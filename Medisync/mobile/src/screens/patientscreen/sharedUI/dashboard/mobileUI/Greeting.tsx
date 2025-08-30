import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function Greeting({ name = 'Maria' }: { name?: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.greeting}>Good Morning, {name} 👋</Text>
      <Text style={styles.subtext}>Here’s what’s happening today</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  greeting: { fontSize: 22, fontWeight: '700', color: '#0f172a' },
  subtext: { fontSize: 14, color: '#64748b', marginTop: 4 },
});


