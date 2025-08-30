import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function QueueScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Queue</Text>
      <Text style={styles.subtitle}>Join and track your queue here.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#64748b' },
});


