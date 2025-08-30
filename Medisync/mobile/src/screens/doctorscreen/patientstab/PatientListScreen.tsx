import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function PatientListScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Patients (Mobile)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc' },
  text: { fontSize: 18, color: '#334155', fontWeight: '600' },
});


