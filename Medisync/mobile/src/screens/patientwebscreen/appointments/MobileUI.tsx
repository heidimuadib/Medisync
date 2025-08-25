import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { styles } from './shared/styles';
import { UseAppointmentLogicReturn } from './shared/useAppointmentLogic';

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

export default function MobileUI(props: Props) {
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
      <View style={[styles.header, styles.headerMobile]}>
        <Text style={[styles.headerTitle, styles.headerTitleMobile]}>My Appointments</Text>
        <Text style={[styles.headerSubtitle, styles.headerSubtitleMobile]}>Manage your healthcare schedule</Text>
      </View>

      <View style={[styles.tabContainer, styles.tabContainerMobile]}>
        <TouchableOpacity style={[styles.tab, activeTab === 'upcoming' && styles.activeTab]} onPress={() => setActiveTab('upcoming')}>
          <Text style={[styles.tabText, activeTab === 'upcoming' ? styles.activeTabText : styles.inactiveTabText]}>Upcoming</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'past' && styles.activeTab]} onPress={() => setActiveTab('past')}>
          <Text style={[styles.tabText, activeTab === 'past' ? styles.activeTabText : styles.inactiveTabText]}>Past</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading appointments...</Text>
          </View>
        ) : (
          <View style={styles.appointmentsContainer}>
            {appointments.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>📅</Text>
                <Text style={styles.emptyTitle}>No {activeTab} appointments</Text>
                <Text style={styles.emptySubtitle}>
                  {activeTab === 'upcoming' ? 'Book your first appointment to get started' : 'Your past appointments will appear here'}
                </Text>
              </View>
            ) : (
              appointments.map(a => (
                <View key={a.id} style={[styles.appointmentCard, styles.appointmentCardMobile]}>
                  <View style={[styles.appointmentHeader, styles.appointmentHeaderMobile]}>
                    <View style={styles.appointmentTimeContainer}>
                      <Text style={[styles.appointmentTime, styles.appointmentTimeMobile]}>{formatAppointmentTime(a.appointmentTime)}</Text>
                      <Text style={[styles.appointmentDate, styles.appointmentDateMobile]}>{formatAppointmentDate(a.appointmentTime)}</Text>
                    </View>
                    <View style={styles.appointmentStatus}>
                      <View style={styles.statusBadge}>
                        <Text style={styles.statusText}>Scheduled</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.appointmentDetails}>
                    <Text style={[styles.doctorName, styles.doctorNameMobile]}>{a.doctorName || 'Dr. Unknown'}</Text>
                    <Text style={[styles.appointmentReason, styles.appointmentReasonMobile]}>{a.appointmentReason || 'General consultation'}</Text>
                    <Text style={styles.appointmentLocation}>📍 Clinic Consultation</Text>
                  </View>

                  {activeTab === 'upcoming' && (
                    <View style={[styles.appointmentActions, styles.appointmentActionsMobile]}>
                      <TouchableOpacity style={[styles.actionButton, styles.actionButtonMobile]}>
                        <Text style={[styles.actionButtonText, styles.actionButtonTextMobile]}>📅 Add to Calendar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.actionButton, styles.actionButtonMobile]}>
                        <Text style={[styles.actionButtonText, styles.actionButtonTextMobile]}>🔄 Reschedule</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.actionButton, styles.cancelButton, styles.actionButtonMobile]} onPress={() => handleCancel(a.id)}>
                        <Text style={styles.cancelButtonText}>❌ Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity style={[styles.fab, styles.fabMobile]} onPress={() => setShowBookingModal(true)}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {showBookingModal && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, styles.modalContainerMobile]}>
            <View style={[styles.modalHeader, styles.modalHeaderMobile]}>
              <Text style={[styles.modalTitle, styles.modalTitleMobile]}>Book New Appointment</Text>
              <TouchableOpacity onPress={resetBooking} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            {bookingStep === 'doctor' && (
              <View style={[styles.modalContent, styles.modalContentMobile]}>
                <Text style={[styles.stepTitle, styles.stepTitleMobile]}>Step 1: Choose Your Doctor</Text>
                <Text style={[styles.stepSubtitle, styles.stepSubtitleMobile]}>Select a healthcare provider based on your needs</Text>

                <ScrollView style={styles.doctorsList} showsVerticalScrollIndicator={false}>
                  {doctorList.map(doctor => (
                    <TouchableOpacity
                      key={doctor.id}
                      style={[styles.doctorCard, styles.doctorCardMobile]}
                      onPress={() => {
                        setSelectedDoctor(doctor);
                        setBookingStep('datetime');
                      }}
                    >
                      <View style={styles.doctorCardHeader}>
                        <View style={styles.doctorAvatar}>
                          <Text style={styles.doctorInitials}>{doctor.name.split(' ').slice(1).map(n => n[0]).join('')}</Text>
                        </View>
                        <View style={styles.doctorInfo}>
                          <Text style={[styles.doctorCardName, styles.doctorCardNameMobile]}>{doctor.name}</Text>
                          <Text style={styles.doctorSpecialty}>{doctor.specialization}</Text>
                        </View>
                      </View>
                      <View style={styles.doctorCardFooter}>
                        <Text style={styles.selectText}>Click to select this doctor</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {bookingStep === 'datetime' && (
              <View style={[styles.modalContent, styles.modalContentMobile]}>
                <Text style={[styles.stepTitle, styles.stepTitleMobile]}>Step 2: Select Date & Time</Text>
                <Text style={[styles.stepSubtitle, styles.stepSubtitleMobile]}>Choose when you'd like to see {selectedDoctor?.name}</Text>

                <View style={[styles.selectedDoctorInfo, styles.selectedDoctorInfoMobile]}>
                  <View style={styles.selectedDoctorAvatar}>
                    <Text style={styles.selectedDoctorInitials}>{selectedDoctor?.name.split(' ').slice(1).map(n => n[0]).join('')}</Text>
                  </View>
                  <View>
                    <Text style={[styles.selectedDoctorName, styles.selectedDoctorNameMobile]}>{selectedDoctor?.name}</Text>
                    <Text style={styles.selectedDoctorSpecialty}>{selectedDoctor?.specialization}</Text>
                  </View>
                </View>

                <View style={[styles.formGrid, styles.formGridMobile]}>
                  <View style={styles.formColumn}>
                    <Text style={styles.formLabel}>Date</Text>
                    <TextInput value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" style={[styles.formInput, styles.formInputMobile]} />
                  </View>
                  <View style={styles.formColumn}>
                    <Text style={styles.formLabel}>Time</Text>
                    <TextInput value={time} onChangeText={setTime} placeholder="HH:MM" style={[styles.formInput, styles.formInputMobile]} />
                  </View>
                </View>

                <View style={styles.formRow}>
                  <Text style={styles.formLabel}>Reason for Visit (Optional)</Text>
                  <TextInput
                    value={reason}
                    onChangeText={setReason}
                    placeholder="Describe your symptoms or reason for the appointment"
                    style={[styles.formInput, styles.textArea, styles.formInputMobile]}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={[styles.modalActions, styles.modalActionsMobile]}>
                  <TouchableOpacity style={[styles.modalButton, styles.secondaryButton]} onPress={() => setBookingStep('doctor')}>
                    <Text style={styles.secondaryButtonText}>← Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modalButton, styles.primaryButton]} onPress={() => setBookingStep('confirm')}>
                    <Text style={styles.primaryButtonText}>Continue →</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {bookingStep === 'confirm' && (
              <View style={[styles.modalContent, styles.modalContentMobile]}>
                <Text style={[styles.stepTitle, styles.stepTitleMobile]}>Step 3: Confirm Your Appointment</Text>
                <Text style={[styles.stepSubtitle, styles.stepSubtitleMobile]}>Please review the details below</Text>

                <View style={[styles.confirmationCard, styles.confirmationCardMobile]}>
                  <View style={styles.confirmationDoctor}>
                    <View style={styles.confirmationAvatar}>
                      <Text style={styles.confirmationInitials}>{selectedDoctor?.name.split(' ').slice(1).map(n => n[0]).join('')}</Text>
                    </View>
                    <View style={styles.confirmationDoctorInfo}>
                      <Text style={[styles.confirmationDoctorName, styles.confirmationDoctorNameMobile]}>{selectedDoctor?.name}</Text>
                      <Text style={styles.confirmationDoctorSpecialty}>{selectedDoctor?.specialization}</Text>
                    </View>
                  </View>

                  <View style={styles.confirmationDivider} />

                  <View style={styles.confirmationDetails}>
                    <View style={[styles.confirmationRow, styles.confirmationRowMobile]}>
                      <Text style={styles.confirmationLabel}>📅 Date:</Text>
                      <Text style={styles.confirmationValue}>{date}</Text>
                    </View>
                    <View style={[styles.confirmationRow, styles.confirmationRowMobile]}>
                      <Text style={styles.confirmationLabel}>🕐 Time:</Text>
                      <Text style={styles.confirmationValue}>{time}</Text>
                    </View>
                    {!!reason && (
                      <View style={[styles.confirmationRow, styles.confirmationRowMobile]}>
                        <Text style={styles.confirmationLabel}>📝 Reason:</Text>
                        <Text style={styles.confirmationValue}>{reason}</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={[styles.modalActions, styles.modalActionsMobile]}>
                  <TouchableOpacity style={[styles.modalButton, styles.secondaryButton]} onPress={() => setBookingStep('datetime')}>
                    <Text style={styles.secondaryButtonText}>← Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modalButton, styles.primaryButton]} onPress={handleBook}>
                    <Text style={styles.primaryButtonText}>✅ Confirm Booking</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

