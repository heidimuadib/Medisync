import React from 'react';
import { View } from 'react-native';
import { BookingFlow } from '../sharedUI/appointments/steps';
import { useNavigation } from '@react-navigation/native';

export default function BookingScreen() {
  const navigation = useNavigation();
  return (
    <View style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
      {/* @ts-ignore route exists in stack */}
      <BookingFlow
        onViewDoctor={(d) => navigation.navigate('DoctorDetails' as any, { doctorId: d.id, doctor: d } as any)}
        onSuccess={() => {
          // Close booking and return to appointments list; it will refresh on focus
          // @ts-ignore generic goBack exists
          (navigation as any).goBack();
        }}
      />
    </View>
  );
}


