import React from 'react';
import { View, Text } from 'react-native';

export const StepSuccess: React.FC = () => {
  return (
    <View style={{ padding: 16, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: '#d1fae5', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
        <Text style={{ fontSize: 40 }}>✅</Text>
      </View>
      <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 6 }}>Appointment Booked</Text>
      <Text style={{ color: '#6b7280', textAlign: 'center' }}>You're all set! We'll send you reminders before your visit.</Text>
    </View>
  );
};


