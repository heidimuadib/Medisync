import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from 'react-native';

type Doctor = { id: string; name: string; specialization: string };

type Props = {
  visible: boolean;
  doctors: Doctor[];
  step: 'doctor' | 'datetime' | 'confirm';
  selectedDoctor: Doctor | null;
  date: string;
  time: string;
  reason: string;
  onClose: () => void;
  setStep: (s: 'doctor' | 'datetime' | 'confirm') => void;
  setSelectedDoctor: (d: Doctor | null) => void;
  setDate: (v: string) => void;
  setTime: (v: string) => void;
  setReason: (v: string) => void;
  onConfirm: () => void;
};

export default function MobileBookingModal({ visible, doctors, step, selectedDoctor, date, time, reason, onClose, setStep, setSelectedDoctor, setDate, setTime, setReason, onConfirm }: Props) {
  if (!visible) return null;
  return (
    <View style={styles.modalOverlay}>
      <View style={[styles.modalContainer, styles.modalContainerMobile]}>
        <View style={[styles.modalHeader, styles.modalHeaderMobile]}>
          <Text style={[styles.modalTitle, styles.modalTitleMobile]}>Book New Appointment</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        {step === 'doctor' && (
          <View style={[styles.modalContent, styles.modalContentMobile]}>
            <Text style={[styles.stepTitle, styles.stepTitleMobile]}>Step 1: Choose Your Doctor</Text>
            <Text style={[styles.stepSubtitle, styles.stepSubtitleMobile]}>Select a healthcare provider based on your needs</Text>
            <ScrollView style={styles.doctorsList} showsVerticalScrollIndicator={false}>
              {doctors.map(doctor => (
                <TouchableOpacity key={doctor.id} style={[styles.doctorCard, styles.doctorCardMobile]} onPress={() => { setSelectedDoctor(doctor); setStep('datetime'); }}>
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

        {step === 'datetime' && (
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
              <TextInput value={reason} onChangeText={setReason} placeholder="Describe your symptoms or reason for the appointment" style={[styles.formInput, styles.textArea, styles.formInputMobile]} multiline numberOfLines={3} />
            </View>
            <View style={[styles.modalActions, styles.modalActionsMobile]}>
              <TouchableOpacity style={[styles.modalButton, styles.secondaryButton]} onPress={() => setStep('doctor')}>
                <Text style={styles.secondaryButtonText}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.primaryButton]} onPress={() => setStep('confirm')}>
                <Text style={styles.primaryButtonText}>Continue →</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {step === 'confirm' && (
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
              <TouchableOpacity style={[styles.modalButton, styles.secondaryButton]} onPress={() => setStep('datetime')}>
                <Text style={styles.secondaryButtonText}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.primaryButton]} onPress={onConfirm}>
                <Text style={styles.primaryButtonText}>✅ Confirm Booking</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '90%',
    maxWidth: 600,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 25,
    elevation: 20,
  },
  modalContainerMobile: {
    width: '95%',
    maxWidth: '95%',
    maxHeight: '95%',
    borderRadius: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  modalHeaderMobile: {
    padding: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
  },
  modalTitleMobile: {
    fontSize: 20,
  },
  closeButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
  },
  closeButtonText: {
    fontSize: 20,
    color: '#7f8c8d',
    fontWeight: '600',
  },
  modalContent: {
    padding: 24,
    maxHeight: '70%',
  },
  modalContentMobile: {
    padding: 16,
    maxHeight: '75%',
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepTitleMobile: {
    fontSize: 18,
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 32,
    textAlign: 'center',
  },
  stepSubtitleMobile: {
    fontSize: 14,
    marginBottom: 24,
  },
  selectedDoctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    marginBottom: 32,
  },
  selectedDoctorInfoMobile: {
    padding: 16,
    marginBottom: 24,
  },
  selectedDoctorAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  selectedDoctorInitials: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  selectedDoctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  selectedDoctorNameMobile: {
    fontSize: 16,
  },
  selectedDoctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  formGrid: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 24,
  },
  formGridMobile: {
    flexDirection: 'column',
    gap: 16,
  },
  formColumn: {
    flex: 1,
  },
  formRow: {
    marginBottom: 24,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e1e8ed',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  formInputMobile: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  doctorsList: {
    maxHeight: 400,
  },
  doctorCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#e1e8ed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  doctorCardMobile: {
    padding: 16,
    marginBottom: 12,
  },
  doctorCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  doctorAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  doctorInitials: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  doctorInfo: {
    flex: 1,
  },
  doctorCardName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  doctorCardNameMobile: {
    fontSize: 16,
  },
  doctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  doctorCardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 16,
    alignItems: 'center',
  },
  selectText: {
    fontSize: 12,
    color: '#3498db',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 32,
    gap: 16,
  },
  modalActionsMobile: {
    marginTop: 24,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#3498db',
  },
  secondaryButton: {
    backgroundColor: '#95a5a6',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmationCard: {
    backgroundColor: '#f8f9fa',
    padding: 24,
    borderRadius: 16,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  confirmationCardMobile: {
    padding: 16,
    marginBottom: 24,
  },
  confirmationDoctor: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  confirmationAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  confirmationInitials: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  confirmationDoctorInfo: {
    flex: 1,
  },
  confirmationDoctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  confirmationDoctorNameMobile: {
    fontSize: 16,
  },
  confirmationDoctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  confirmationDivider: {
    height: 1,
    backgroundColor: '#e1e8ed',
    marginVertical: 20,
  },
  confirmationDetails: {
    gap: 16,
  },
  confirmationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  confirmationRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
  },
  confirmationLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7f8c8d',
  },
  confirmationValue: {
    fontSize: 16,
    color: '#2c3e50',
    fontWeight: '500',
  },
});
