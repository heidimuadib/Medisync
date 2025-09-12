import React from 'react';
import { View, Text, Image, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { useSelectDoctor } from '../../../sharedlogic/appointments/steps/useSelectDoctor';
import { Doctor } from '../../../sharedlogic/appointments/types';

interface StepDoctorProps {
  selectedDoctor: Doctor | null;
  onSelect: (doctor: Doctor) => void;
  onViewDoctor?: (doctor: Doctor) => void;
}

export const StepDoctor: React.FC<StepDoctorProps> = ({ selectedDoctor, onSelect, onViewDoctor }) => {
  const { doctors, loading, error, refresh } = useSelectDoctor();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8, color: '#6b7280' }}>Loading doctors...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ padding: 16, alignItems: 'center' }}>
        <Text style={{ color: '#ef4444', marginBottom: 8 }}>Failed to load doctors</Text>
        <TouchableOpacity onPress={refresh} style={{ paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#3b82f6', borderRadius: 12 }}>
          <Text style={{ color: 'white', fontWeight: '600' }}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!loading && !error && doctors.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <Text style={{ color: '#6b7280', marginBottom: 8 }}>No doctors available.</Text>
        <TouchableOpacity onPress={refresh} style={{ paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#3b82f6', borderRadius: 12 }}>
          <Text style={{ color: 'white', fontWeight: '600' }}>Refresh</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <View style={{ flexDirection: 'column' }}>
        {doctors.map((doc) => {
          const active = selectedDoctor?.id === doc.id || selectedDoctor?.userId === doc.userId;
          return (
            <View key={doc.id || doc.userId} style={{ width: '100%', position: 'relative' }}>
              {/* Absolute 'View' button sits above, not nested inside the select touchable */}
              <TouchableOpacity
                onPress={() => onViewDoctor && onViewDoctor(doc)}
                activeOpacity={0.8}
                style={{ position: 'absolute', right: 12, top: 12, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9999, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: 'white', zIndex: 10 }}
              >
                <Text style={{ color: '#3b82f6', fontWeight: '700', fontSize: 12 }}>View</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onSelect(doc)}
                activeOpacity={0.8}
                style={{
                  backgroundColor: active ? '#eff6ff' : 'white',
                  borderWidth: 1,
                  borderColor: active ? '#3b82f6' : '#e5e7eb',
                  borderRadius: 16,
                  padding: 12,
                  marginBottom: 12,
                  shadowColor: '#000',
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 2 },
                }}
              >
                <View style={{ alignItems: 'center', marginBottom: 8 }}>
                  <Image source={{ uri: (doc.profilePictureUrl || (doc as any).avatarUrl || (doc as any).profileImageUrl) as string }} style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: '#f3f4f6' }} />
                </View>
                <Text style={{ fontWeight: '700', color: '#111827' }}>{doc.firstName} {doc.lastName}</Text>
                {!!doc.specialization && (
                  <Text style={{ color: '#6b7280', marginTop: 2 }}>{doc.specialization}</Text>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};


