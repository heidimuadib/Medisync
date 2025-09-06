import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView, Platform, Dimensions } from 'react-native';
import DateTimeStep from './DateTimeStep';

type Doctor = { id: string; name: string; specialization: string };

type Props = {
  visible: boolean;
  doctors: Doctor[];
  step: 'doctor' | 'datetime' | 'confirm';
  selectedDoctor: Doctor | null;
  date: Date;
  time: Date;
  reason: string;
  onClose: () => void;
  setStep: (s: 'doctor' | 'datetime' | 'confirm') => void;
  setSelectedDoctor: (d: Doctor | null) => void;
  setDate: (v: Date) => void;
  setTime: (v: Date) => void;
  setReason: (v: string) => void;
  onConfirm: () => void;
};

export default function BookingModal({ 
  visible, doctors, step, selectedDoctor, date, time, reason, 
  onClose, setStep, setSelectedDoctor, setDate, setTime, setReason, onConfirm 
}: Props) {
  if (!visible) return null;
  
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;
  const isMobile = Platform.OS !== 'web' || width <= 600;

  const renderDoctorStep = () => (
    <View style={[styles.stepContainer, isDesktop && styles.desktopStepContainer]}>
      <Text style={[styles.stepTitle, isDesktop && styles.desktopStepTitle]}>
        Step 1: Choose Your Doctor
      </Text>
      <Text style={[styles.stepSubtitle, isDesktop && styles.desktopStepSubtitle]}>
        Select a healthcare provider based on your needs
      </Text>
      
      <ScrollView 
        style={[styles.doctorsList, isDesktop && styles.desktopDoctorsList]} 
        showsVerticalScrollIndicator={false}
      >
        {doctors.map(doctor => (
          <TouchableOpacity 
            key={doctor.id} 
            style={[styles.doctorCard, isDesktop && styles.desktopDoctorCard]} 
            onPress={() => { 
              setSelectedDoctor(doctor); 
              setStep('datetime'); 
            }}
          >
            <View style={[styles.doctorCardHeader, isDesktop && styles.desktopDoctorCardHeader]}>
              <View style={[styles.doctorAvatar, isDesktop && styles.desktopDoctorAvatar]}>
                <Text style={[styles.doctorInitials, isDesktop && styles.desktopDoctorInitials]}>
                  {doctor.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                </Text>
              </View>
              <View style={styles.doctorInfo}>
                <Text style={[styles.doctorCardName, isDesktop && styles.desktopDoctorCardName]}>
                  {doctor.name}
                </Text>
                <Text style={[styles.doctorSpecialty, isDesktop && styles.desktopDoctorSpecialty]}>
                  {doctor.specialization}
                </Text>
              </View>
            </View>
            <View style={[styles.doctorCardFooter, isDesktop && styles.desktopDoctorCardFooter]}>
              <Text style={[styles.selectText, isDesktop && styles.desktopSelectText]}>
                {isDesktop ? 'Click to select this doctor' : 'Tap to select'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderConfirmStep = () => (
    <View style={[styles.stepContainer, isDesktop && styles.desktopStepContainer]}>
      <Text style={[styles.stepTitle, isDesktop && styles.desktopStepTitle]}>
        Step 3: Confirm Your Appointment
      </Text>
      <Text style={[styles.stepSubtitle, isDesktop && styles.desktopStepSubtitle]}>
        Please review the details below
      </Text>
      
      <View style={[styles.confirmationCard, isDesktop && styles.desktopConfirmationCard]}>
        <View style={[styles.confirmationDoctor, isDesktop && styles.desktopConfirmationDoctor]}>
          <View style={[styles.confirmationAvatar, isDesktop && styles.desktopConfirmationAvatar]}>
            <Text style={styles.confirmationInitials}>
              {selectedDoctor?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
            </Text>
          </View>
          <View style={styles.confirmationDoctorInfo}>
            <Text style={[styles.confirmationDoctorName, isDesktop && styles.desktopConfirmationDoctorName]}>
              {selectedDoctor?.name}
            </Text>
            <Text style={[styles.confirmationDoctorSpecialty, isDesktop && styles.desktopConfirmationDoctorSpecialty]}>
              {selectedDoctor?.specialization}
            </Text>
          </View>
        </View>
        <View style={[styles.confirmationDivider, isDesktop && styles.desktopConfirmationDivider]} />
        <View style={styles.confirmationDetails}>
          <View style={[styles.confirmationRow, isDesktop && styles.desktopConfirmationRow]}>
            <Text style={[styles.confirmationLabel, isDesktop && styles.desktopConfirmationLabel]}>📅 Date:</Text>
            <Text style={[styles.confirmationValue, isDesktop && styles.desktopConfirmationValue]}>
              {date.toDateString()}
            </Text>
          </View>
          <View style={[styles.confirmationRow, isDesktop && styles.desktopConfirmationRow]}>
            <Text style={[styles.confirmationLabel, isDesktop && styles.desktopConfirmationLabel]}>🕐 Time:</Text>
            <Text style={[styles.confirmationValue, isDesktop && styles.desktopConfirmationValue]}>
              {time.toTimeString().slice(0, 5)}
            </Text>
          </View>
          {!!reason && (
            <View style={[styles.confirmationRow, isDesktop && styles.desktopConfirmationRow]}>
              <Text style={[styles.confirmationLabel, isDesktop && styles.desktopConfirmationLabel]}>📝 Reason:</Text>
              <Text style={[styles.confirmationValue, isDesktop && styles.desktopConfirmationValue]}>
                {reason}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.modalOverlay, isDesktop && styles.desktopModalOverlay]}>
      <View style={[styles.modalContainer, isDesktop && styles.desktopModalContainer]}>
        <View style={[styles.modalHeader, isDesktop && styles.desktopModalHeader]}>
          <Text style={[styles.modalTitle, isDesktop && styles.desktopModalTitle]}>
            Book New Appointment
          </Text>
          <TouchableOpacity onPress={onClose} style={[styles.closeButton, isDesktop && styles.desktopCloseButton]}>
            <Text style={[styles.closeButtonText, isDesktop && styles.desktopCloseButtonText]}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={[styles.modalContent, isDesktop && styles.desktopModalContent]} 
          showsVerticalScrollIndicator={false}
        >
          {step === 'doctor' && renderDoctorStep()}
          {step === 'datetime' && (
            <DateTimeStep
              selectedDoctor={selectedDoctor}
              date={date}
              time={time}
              reason={reason}
              setDate={setDate}
              setTime={setTime}
              setReason={setReason}
            />
          )}
          {step === 'confirm' && renderConfirmStep()}
        </ScrollView>

        <View style={[styles.modalActions, isDesktop && styles.desktopModalActions]}>
          {step !== 'doctor' && (
            <TouchableOpacity 
              style={[styles.modalButton, styles.secondaryButton, isDesktop && styles.desktopModalButton]} 
              onPress={() => setStep(step === 'confirm' ? 'datetime' : 'doctor')}
            >
              <Text style={[styles.secondaryButtonText, isDesktop && styles.desktopButtonText]}>← Back</Text>
            </TouchableOpacity>
          )}
          
          {step === 'doctor' && (
            <TouchableOpacity 
              style={[styles.modalButton, styles.primaryButton, styles.fullWidthButton, isDesktop && styles.desktopModalButton]} 
              onPress={() => setStep('datetime')}
              disabled={!selectedDoctor}
            >
              <Text style={[styles.primaryButtonText, isDesktop && styles.desktopButtonText]}>Continue →</Text>
            </TouchableOpacity>
          )}
          
          {step === 'datetime' && (
            <TouchableOpacity 
              style={[styles.modalButton, styles.primaryButton, styles.fullWidthButton, isDesktop && styles.desktopModalButton]} 
              onPress={() => setStep('confirm')}
              disabled={!date || !time}
            >
              <Text style={[styles.primaryButtonText, isDesktop && styles.desktopButtonText]}>Continue →</Text>
            </TouchableOpacity>
          )}
          
          {step === 'confirm' && (
            <TouchableOpacity 
              style={[styles.modalButton, styles.primaryButton, styles.fullWidthButton, isDesktop && styles.desktopModalButton]} 
              onPress={onConfirm}
            >
              <Text style={[styles.primaryButtonText, isDesktop && styles.desktopButtonText]}>✅ Confirm Booking</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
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
    width: '98%',
    maxWidth: 500,
    height: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c3e50',
    flex: 1,
  },
  closeButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#7f8c8d',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 28,
    textAlign: 'center',
    lineHeight: 22,
  },
  doctorsList: {
    gap: 16,
  },
  doctorCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  doctorCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  doctorAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  doctorInitials: {
    fontSize: 18,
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
    fontSize: 13,
    color: '#3498db',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  confirmationCard: {
    backgroundColor: '#f8f9fa',
    padding: 24,
    borderRadius: 16,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#e1e8ed',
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
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 24,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#e1e8ed',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  fullWidthButton: {
    flex: 1,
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

  // Desktop styles
  desktopModalOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  desktopModalContainer: {
    width: '90%',
    maxWidth: 600,
    maxHeight: '90%',
    height: 'auto',
  },
  desktopModalHeader: {
    padding: 24,
  },
  desktopModalTitle: {
    fontSize: 24,
  },
  desktopCloseButton: {
    padding: 8,
  },
  desktopCloseButtonText: {
    fontSize: 20,
  },
  desktopModalContent: {
    padding: 24,
    maxHeight: '70%',
  },
  desktopStepContainer: {
    padding: 0,
  },
  desktopStepTitle: {
    fontSize: 22,
    textAlign: 'left',
  },
  desktopStepSubtitle: {
    fontSize: 16,
    textAlign: 'left',
    marginBottom: 32,
  },
  desktopDoctorsList: {
    maxHeight: 400,
  },
  desktopDoctorCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  desktopDoctorCardHeader: {
    marginBottom: 16,
  },
  desktopDoctorAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 20,
  },
  desktopDoctorInitials: {
    fontSize: 20,
  },
  desktopDoctorCardName: {
    fontSize: 18,
  },
  desktopDoctorSpecialty: {
    fontSize: 14,
  },
  desktopDoctorCardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 16,
    alignItems: 'center',
  },
  desktopSelectText: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
  desktopConfirmationCard: {
    padding: 24,
    borderRadius: 16,
    marginBottom: 32,
  },
  desktopConfirmationDoctor: {
    marginBottom: 20,
  },
  desktopConfirmationAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 16,
  },
  desktopConfirmationDoctorName: {
    fontSize: 18,
  },
  desktopConfirmationDoctorSpecialty: {
    fontSize: 14,
  },
  desktopConfirmationDivider: {
    marginVertical: 20,
  },
  desktopConfirmationRow: {
    justifyContent: 'space-between',
  },
  desktopConfirmationLabel: {
    fontSize: 16,
  },
  desktopConfirmationValue: {
    fontSize: 16,
  },
  desktopModalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 32,
    gap: 16,
    borderTopWidth: 0,
    padding: 24,
  },
  desktopModalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
  },
  desktopButtonText: {
    fontSize: 16,
  },
});
