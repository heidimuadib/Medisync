import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import DateTimeStep from './DateTimeStep';
import ConfirmStep from './ConfirmStep';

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
    <SafeAreaView style={styles.modalOverlay}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Book New Appointment</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
          {step === 'doctor' && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>Step 1: Choose Your Doctor</Text>
              <Text style={styles.stepSubtitle}>Select a healthcare provider based on your needs</Text>
              
              <View style={styles.doctorsList}>
                {doctors.map(doctor => (
                  <TouchableOpacity 
                    key={doctor.id} 
                    style={styles.doctorCard} 
                    onPress={() => { 
                      setSelectedDoctor(doctor); 
                      setStep('datetime'); 
                    }}
                  >
                    <View style={styles.doctorCardHeader}>
                      <View style={styles.doctorAvatar}>
                        <Text style={styles.doctorInitials}>
                          {doctor.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.doctorInfo}>
                        <Text style={styles.doctorCardName}>{doctor.name}</Text>
                        <Text style={styles.doctorSpecialty}>{doctor.specialization}</Text>
                      </View>
                    </View>
                    <View style={styles.doctorCardFooter}>
                      <Text style={styles.selectText}>Tap to select</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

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

          {step === 'confirm' && (
            <ConfirmStep
              selectedDoctor={selectedDoctor}
              date={date}
              time={time}
              reason={reason}
            />
          )}
        </ScrollView>

        <View style={styles.modalActions}>
          {step !== 'doctor' && (
            <TouchableOpacity 
              style={[styles.modalButton, styles.secondaryButton]} 
              onPress={() => setStep(step === 'confirm' ? 'datetime' : 'doctor')}
            >
              <Text style={styles.secondaryButtonText}>← Back</Text>
            </TouchableOpacity>
          )}
          
          {step === 'doctor' && (
            <TouchableOpacity 
              style={[styles.modalButton, styles.primaryButton, styles.fullWidthButton]} 
              onPress={() => setStep('datetime')}
              disabled={!selectedDoctor}
            >
              <Text style={styles.primaryButtonText}>Continue →</Text>
            </TouchableOpacity>
          )}
          
          {step === 'datetime' && (
            <TouchableOpacity 
              style={[styles.modalButton, styles.primaryButton, styles.fullWidthButton]} 
              onPress={() => setStep('confirm')}
              disabled={!date || !time}
            >
              <Text style={styles.primaryButtonText}>Continue →</Text>
            </TouchableOpacity>
          )}
          
          {step === 'confirm' && (
            <TouchableOpacity 
              style={[styles.modalButton, styles.primaryButton, styles.fullWidthButton]} 
              onPress={onConfirm}
            >
              <Text style={styles.primaryButtonText}>✅ Confirm Booking</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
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
});
