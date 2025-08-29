import React from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import DesktopHeader from './DesktopHeader';
import DesktopTabs from './DesktopTabs';
import DesktopAppointmentList from './DesktopAppointmentList';
import DesktopBookingModal from './DesktopBookingModal';
import type { UseAppointmentLogicReturn } from '../../../sharedlogic/appointments/useAppointmentLogic';

type Props = Pick<
  UseAppointmentLogicReturn,
  | 'loading'
  | 'appointments'
  | 'activeTab'
  | 'setActiveTab'
  | 'showBookingModal'
  | 'setShowBookingModal'
  | 'doctorList'
  | 'selectedDoctor'
  | 'setSelectedDoctor'
  | 'date'
  | 'time'
  | 'reason'
  | 'setDate'
  | 'setTime'
  | 'setReason'
  | 'bookingStep'
  | 'setBookingStep'
  | 'handleBook'
  | 'handleCancel'
  | 'resetBooking'
  | 'formatAppointmentTime'
  | 'formatAppointmentDate'
>;

export default function DesktopAppointmentsLayout(props: Props) {
  const {
    loading,
    appointments,
    activeTab,
    setActiveTab,
    showBookingModal,
    setShowBookingModal,
    doctorList,
    selectedDoctor,
    setSelectedDoctor,
    date,
    time,
    reason,
    setDate,
    setTime,
    setReason,
    bookingStep,
    setBookingStep,
    handleBook,
    handleCancel,
    resetBooking,
    formatAppointmentTime,
    formatAppointmentDate,
  } = props;

  return (
    <View style={styles.container}>
      <DesktopHeader title="My Appointments" subtitle="Manage your healthcare schedule" />
      <DesktopTabs activeTab={activeTab} setActiveTab={setActiveTab} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? null : (
          <DesktopAppointmentList
            items={appointments as any}
            formatTime={formatAppointmentTime}
            formatDate={formatAppointmentDate}
            activeTab={activeTab}
            onCancel={handleCancel}
          />
        )}
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={() => setShowBookingModal(true)}>
        {/* plus icon */}
      </TouchableOpacity>

      <DesktopBookingModal
        visible={showBookingModal}
        doctors={doctorList as any}
        step={bookingStep}
        selectedDoctor={selectedDoctor as any}
        date={date}
        time={time}
        reason={reason}
        onClose={resetBooking}
        setStep={setBookingStep}
        setSelectedDoctor={setSelectedDoctor as any}
        setDate={setDate}
        setTime={setTime}
        setReason={setReason}
        onConfirm={handleBook}
      />
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    minHeight: '100%',
  } as any,
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  fab: {
    position: 'absolute',
    bottom: 32,
    left: '50%',
    marginLeft: -28,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
