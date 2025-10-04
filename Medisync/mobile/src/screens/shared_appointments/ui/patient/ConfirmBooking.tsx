import React from 'react';
import { View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';

interface ConfirmBookingProps {
  doctor: Doctor | null;
  date: string | null;
  reason: string;
  onReasonChange: (reason: string) => void;
  onConfirm: () => void;
  loading?: boolean;
}

export const ConfirmBooking: React.FC<ConfirmBookingProps> = ({
  doctor,
  date,
  reason,
  onReasonChange,
  onConfirm,
  loading,
}) => {
  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
      style={commonStyles.flex1}
    >
      <ScrollView 
        keyboardShouldPersistTaps="handled" 
        contentContainerStyle={{ 
          padding: appointmentTheme.spacing.lg, 
          paddingBottom: appointmentTheme.spacing.xl 
        }}
      >
        {/* Appointment Details Card */}
        <View style={[
          commonStyles.card,
          { 
            backgroundColor: appointmentTheme.colors.white, 
            padding: appointmentTheme.spacing.lg, 
            marginBottom: appointmentTheme.spacing.lg 
          }
        ]}>
          <Text style={[
            commonStyles.textPrimary, 
            { fontSize: 16, fontWeight: '700', marginBottom: appointmentTheme.spacing.sm }
          ]}>
            Confirm your booking
          </Text>
          
          <View style={{ marginBottom: 6 }}>
            <Text style={commonStyles.textSecondary}>Doctor</Text>
            <Text style={[commonStyles.textPrimary, { fontWeight: '600' }]}>
              {doctor ? 
                `${doctor.firstName || ''} ${doctor.lastName || ''}`.trim() || 
                `${(doctor as any).name || ''}`.trim() || 
                `${(doctor as any).fullName || ''}`.trim() || 
                'Dr. Unknown' 
                : '-'}
            </Text>
          </View>
          
          <View style={{ marginBottom: 6 }}>
            <Text style={commonStyles.textSecondary}>Date</Text>
            <Text style={[commonStyles.textPrimary, { fontWeight: '600' }]}>
              {date || '-'}
            </Text>
          </View>
        </View>

        {/* Reason for Visit Section */}
        <View style={[
          commonStyles.card,
          { 
            backgroundColor: appointmentTheme.colors.white, 
            padding: appointmentTheme.spacing.lg, 
            marginBottom: appointmentTheme.spacing.lg 
          }
        ]}>
          <Text style={[
            commonStyles.textPrimary, 
            { fontSize: 16, fontWeight: '700', marginBottom: appointmentTheme.spacing.sm }
          ]}>
            Reason for Visit
          </Text>
          
          <Text style={[
            commonStyles.textSecondary, 
            { fontSize: 14, marginBottom: appointmentTheme.spacing.md }
          ]}>
            Let your doctor know why you're scheduling this appointment (optional)
          </Text>
          
          <TextInput
            value={reason}
            onChangeText={onReasonChange}
            placeholder="e.g., Regular checkup, specific symptoms, follow-up..."
            multiline
            numberOfLines={3}
            style={[
              commonStyles.input,
              {
                backgroundColor: appointmentTheme.colors.background.primary,
                textAlignVertical: 'top',
                minHeight: 96,
                padding: appointmentTheme.spacing.md,
              }
            ]}
            placeholderTextColor={appointmentTheme.colors.text.secondary}
            returnKeyType="done"
            blurOnSubmit
          />
        </View>

        {/* Confirm Button */}
        <TouchableOpacity
          onPress={onConfirm}
          disabled={loading}
          activeOpacity={0.8}
          style={[
            commonStyles.buttonPrimary,
            { 
              backgroundColor: appointmentTheme.colors.success,
              paddingVertical: appointmentTheme.spacing.md,
            }
          ]}
        >
          <Text style={commonStyles.buttonTextPrimary}>
            {loading ? 'Booking...' : 'Book Appointment'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default ConfirmBooking;