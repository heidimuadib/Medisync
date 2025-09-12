import React from 'react';
import { View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Doctor } from '../../../sharedlogic/appointments/types';

interface StepConfirmProps {
  doctor: Doctor | null;
  date: string | null;
  time: string | null;
  reason: string;
  onReasonChange: (reason: string) => void;
  onConfirm: () => void;
  loading?: boolean;
}

export const StepConfirm: React.FC<StepConfirmProps> = ({
  doctor,
  date,
  time,
  reason,
  onReasonChange,
  onConfirm,
  loading,
}) => {
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <View style={{ backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: '#e5e7eb', padding: 16, marginBottom: 16,
          shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 8 }}>Confirm your booking</Text>
          <View style={{ marginBottom: 6 }}>
            <Text style={{ color: '#6b7280' }}>Doctor</Text>
            <Text style={{ color: '#111827', fontWeight: '600' }}>{doctor ? `${doctor.firstName} ${doctor.lastName}` : '-'}</Text>
          </View>
          <View style={{ marginBottom: 6 }}>
            <Text style={{ color: '#6b7280' }}>Date</Text>
            <Text style={{ color: '#111827', fontWeight: '600' }}>{date || '-'}</Text>
          </View>
          <View style={{ marginBottom: 6 }}>
            <Text style={{ color: '#6b7280' }}>Time</Text>
            <Text style={{ color: '#111827', fontWeight: '600' }}>{time || '-'}</Text>
          </View>
        </View>

        {/* Reason for Visit Section */}
        <View style={{ backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: '#e5e7eb', padding: 16, marginBottom: 16,
          shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 8 }}>Reason for Visit</Text>
          <Text style={{ color: '#6b7280', fontSize: 14, marginBottom: 12 }}>
            Let your doctor know why you're scheduling this appointment (optional)
          </Text>
          <TextInput
            value={reason}
            onChangeText={onReasonChange}
            placeholder="e.g., Regular checkup, specific symptoms, follow-up..."
            multiline
            numberOfLines={3}
            style={{
              borderWidth: 1,
              borderColor: '#e5e7eb',
              borderRadius: 8,
              padding: 12,
              fontSize: 16,
              color: '#111827',
              backgroundColor: '#f9fafb',
              textAlignVertical: 'top',
              minHeight: 96,
            }}
            placeholderTextColor="#9ca3af"
            returnKeyType="done"
            blurOnSubmit
          />
        </View>

        <TouchableOpacity
          onPress={onConfirm}
          disabled={loading}
          activeOpacity={0.8}
          style={{ backgroundColor: '#10b981', paddingVertical: 14, borderRadius: 12, alignItems: 'center' }}
        >
          <Text style={{ color: 'white', fontWeight: '700' }}>{loading ? 'Booking...' : 'Book Appointment'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};


