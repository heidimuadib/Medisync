import React from 'react';
import { View, Text, Image, TouchableOpacity, ActivityIndicator, ScrollView, TextInput } from 'react-native';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';
import { useSelectDoctor } from '../../hooks';

interface DoctorPickerProps {
  selectedDoctor: Doctor | null;
  onSelect: (doctor: Doctor) => void;
  onViewDoctor?: (doctor: Doctor) => void;
}

export const DoctorPicker: React.FC<DoctorPickerProps> = ({ selectedDoctor, onSelect, onViewDoctor }) => {
  const { doctors, loading, error, refresh, searchDoctors, searchQuery, setSearchQuery } = useSelectDoctor();

  if (loading) {
    return (
      <View style={[commonStyles.flex1, commonStyles.alignCenter, commonStyles.justifyCenter, { padding: appointmentTheme.spacing.lg }]}>
        <ActivityIndicator color={appointmentTheme.colors.primary} />
        <Text style={[commonStyles.textSecondary, { marginTop: appointmentTheme.spacing.sm }]}>Loading doctors...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[commonStyles.alignCenter, { padding: appointmentTheme.spacing.lg }]}>
        <Text style={[commonStyles.textError, { marginBottom: appointmentTheme.spacing.sm }]}>Failed to load doctors</Text>
        <TouchableOpacity 
          onPress={refresh} 
          style={[
            commonStyles.buttonPrimary,
            { paddingHorizontal: appointmentTheme.spacing.lg, paddingVertical: appointmentTheme.spacing.sm }
          ]}
        >
          <Text style={commonStyles.buttonTextPrimary}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!loading && !error && doctors.length === 0) {
    return (
      <View style={[commonStyles.flex1, commonStyles.alignCenter, commonStyles.justifyCenter, { padding: appointmentTheme.spacing.lg }]}>
        <Text style={[commonStyles.textSecondary, { marginBottom: appointmentTheme.spacing.sm }]}>No doctors available.</Text>
        <TouchableOpacity 
          onPress={refresh} 
          style={[commonStyles.buttonPrimary, { paddingHorizontal: appointmentTheme.spacing.lg, paddingVertical: appointmentTheme.spacing.sm }]}
        >
          <Text style={commonStyles.buttonTextPrimary}>Refresh</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: appointmentTheme.spacing.lg }}>
      {/* Search Input */}
      <View style={{ marginBottom: appointmentTheme.spacing.lg }}>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search doctors by name or specialization..."
          style={[
            commonStyles.input,
            {
              backgroundColor: appointmentTheme.colors.background.primary,
              borderColor: appointmentTheme.colors.border,
              paddingHorizontal: appointmentTheme.spacing.md,
              paddingVertical: appointmentTheme.spacing.sm,
              borderRadius: appointmentTheme.borderRadius.md,
            }
          ]}
          placeholderTextColor={appointmentTheme.colors.text.secondary}
        />
      </View>

      <View style={commonStyles.column}>
        {doctors.map((doc) => {
          const active = selectedDoctor?.id === doc.id || selectedDoctor?.userId === doc.userId;
          return (
            <View key={doc.id || doc.userId} style={{ width: '100%', position: 'relative' }}>
              {/* Absolute 'View' button sits above, not nested inside the select touchable */}
              <TouchableOpacity
                onPress={() => onViewDoctor && onViewDoctor(doc)}
                activeOpacity={0.8}
                style={{
                  position: 'absolute',
                  right: appointmentTheme.spacing.sm,
                  top: appointmentTheme.spacing.sm,
                  paddingHorizontal: appointmentTheme.spacing.sm,
                  paddingVertical: appointmentTheme.spacing.xs,
                  borderRadius: 9999,
                  borderWidth: 1,
                  borderColor: appointmentTheme.colors.border,
                  backgroundColor: appointmentTheme.colors.white,
                  zIndex: 10,
                }}
              >
                <Text style={{ color: appointmentTheme.colors.primary, fontWeight: '700', fontSize: 12 }}>View</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onSelect(doc)}
                activeOpacity={0.8}
                style={{
                  backgroundColor: active ? appointmentTheme.colors.primaryLight : appointmentTheme.colors.white,
                  borderWidth: 1,
                  borderColor: active ? appointmentTheme.colors.primary : appointmentTheme.colors.border,
                  borderRadius: appointmentTheme.borderRadius.lg,
                  padding: appointmentTheme.spacing.md,
                  marginBottom: appointmentTheme.spacing.md,
                  ...appointmentTheme.shadows.sm,
                }}
              >
                <View style={[commonStyles.alignCenter, { marginBottom: appointmentTheme.spacing.sm }]}>
                  <Image 
                    source={{ uri: (doc.profilePictureUrl || (doc as any).avatarUrl || (doc as any).profileImageUrl) as string }} 
                    style={{ 
                      width: 72, 
                      height: 72, 
                      borderRadius: 36, 
                      backgroundColor: appointmentTheme.colors.background.secondary 
                    }} 
                  />
                </View>
                <Text style={[commonStyles.textPrimary, { fontWeight: '700' }]}>
                  {doc.firstName} {doc.lastName}
                </Text>
                {!!doc.specialization && (
                  <Text style={[commonStyles.textSecondary, { marginTop: 2 }]}>
                    {doc.specialization}
                  </Text>
                )}
                {!!doc.consultationFee && (
                  <Text style={[commonStyles.textSecondary, { marginTop: 2, fontWeight: '600' }]}>
                    ₱{doc.consultationFee}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};

export default DoctorPicker;