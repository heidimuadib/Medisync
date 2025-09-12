import React from 'react';
import { View, Text, Image, ActivityIndicator, ScrollView } from 'react-native';
import { useDoctorDetails } from '../../../sharedlogic/appointments/steps';

type Props = {
  doctorId?: string;
  // or pass preloaded minimal info
  doctor?: {
    id: string;
    firstName: string;
    lastName: string;
    profilePictureUrl?: string;
    specialization?: string;
  };
};

export const DoctorDetails: React.FC<Props> = ({ doctorId, doctor }) => {
  // Web usage passes props directly; native navigation can still pass props
  const paramDoctorId = doctorId;
  const paramDoctor = doctor;
  const { doctor: full, loading, error, reload } = useDoctorDetails(paramDoctorId, paramDoctor as any);
  const d = full || (paramDoctor as any);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8, color: '#6b7280' }}>Loading doctor...</Text>
      </View>
    );
  }

  if (error || !d) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <Text style={{ color: '#ef4444', marginBottom: 8 }}>{error || 'Doctor not found'}</Text>
        <Text onPress={() => reload()} style={{ color: '#3b82f6', fontWeight: '700' }}>Retry</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <View style={{ alignItems: 'center', marginBottom: 16 }}>
        <Image source={{ uri: d.profilePictureUrl }} style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: '#f3f4f6' }} />
        <Text style={{ marginTop: 8, fontSize: 18, fontWeight: '800', color: '#111827' }}>{d.firstName} {d.lastName}</Text>
        {!!d.specialization && (
          <Text style={{ color: '#6b7280' }}>{d.specialization}</Text>
        )}
      </View>

      {!!d.bio && (
        <View style={{ backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: '#e5e7eb', padding: 16, marginBottom: 12 }}>
          <Text style={{ fontWeight: '700', color: '#111827', marginBottom: 6 }}>About</Text>
          <Text style={{ color: '#374151' }}>{d.bio}</Text>
        </View>
      )}

      <View style={{ backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: '#e5e7eb', padding: 16, marginBottom: 12 }}>
        <Text style={{ fontWeight: '700', color: '#111827', marginBottom: 6 }}>Details</Text>
        {!!d.experience && <Text style={{ color: '#374151' }}>Experience: {d.experience} years</Text>}
        {!!d.consultationFee && <Text style={{ color: '#374151' }}>Consultation Fee: ${d.consultationFee}</Text>}
        {!!d.rating && <Text style={{ color: '#374151' }}>Rating: {d.rating.toFixed(1)} / 5</Text>}
        {!!d.email && <Text style={{ color: '#374151' }}>Email: {d.email}</Text>}
        {!!d.phoneNumber && <Text style={{ color: '#374151' }}>Phone: {d.phoneNumber}</Text>}
      </View>
    </ScrollView>
  );
};


