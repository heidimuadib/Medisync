import React from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TextInput, Dimensions } from 'react-native';
import DatePicker from './DatePicker';
import TimePicker from './TimePicker';

type Doctor = { id: string; name: string; specialization: string };

type Props = {
  selectedDoctor: Doctor | null;
  date: Date;
  time: Date;
  reason: string;
  setDate: (v: Date) => void;
  setTime: (v: Date) => void;
  setReason: (v: string) => void;
  dateError?: string;
  timeError?: string;
  reasonError?: string;
  dateHelperText?: string;
  timeHelperText?: string;
  reasonHelperText?: string;
};

export default function DateTimeStep({
  selectedDoctor, date, time, reason, setDate, setTime, setReason,
  dateError, timeError, reasonError, dateHelperText, timeHelperText, reasonHelperText
}: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;
  const isMobile = Platform.OS !== 'web' || width <= 600;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      <View style={[styles.stepContainer, isDesktop && styles.desktopContainer]}>
        <Text style={[styles.stepTitle, isDesktop && styles.desktopStepTitle]}>
          Step 2: Select Date & Time
        </Text>
        <Text style={[styles.stepSubtitle, isDesktop && styles.desktopStepSubtitle]}>
          Choose when you'd like to see {selectedDoctor?.name}
        </Text>
        
        <View style={[styles.selectedDoctorInfo, isDesktop && styles.desktopSelectedDoctorInfo]}>
          <View style={[styles.selectedDoctorAvatar, isDesktop && styles.desktopSelectedDoctorAvatar]}>
            <Text style={styles.selectedDoctorInitials}>
              {selectedDoctor?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
            </Text>
          </View>
          <View style={styles.selectedDoctorDetails}>
            <Text style={[styles.selectedDoctorName, isDesktop && styles.desktopSelectedDoctorName]}>
              {selectedDoctor?.name}
            </Text>
            <Text style={[styles.selectedDoctorSpecialty, isDesktop && styles.desktopSelectedDoctorSpecialty]}>
              {selectedDoctor?.specialization}
            </Text>
          </View>
        </View>
        
        <View style={[styles.formSection, isDesktop && styles.desktopFormSection]}>
          <View style={[styles.formRow, isDesktop && styles.desktopFormRow]}>
            <View style={[styles.formField, isDesktop && styles.desktopFormField]}>
              <Text style={[styles.formLabel, isDesktop && styles.desktopFormLabel]}>Date</Text>
              <DatePicker 
                value={date} 
                onChange={setDate}
                error={dateError}
                helperText={dateHelperText}
              />
            </View>
            <View style={[styles.formField, isDesktop && styles.desktopFormField]}>
              <Text style={[styles.formLabel, isDesktop && styles.desktopFormLabel]}>Time</Text>
              <TimePicker 
                value={time} 
                onChange={setTime}
                error={timeError}
                helperText={timeHelperText}
              />
            </View>
          </View>
          
          <View style={[styles.formField, isDesktop && styles.desktopFormField]}>
            <Text style={[styles.formLabel, isDesktop && styles.desktopFormLabel]}>
              Reason for Visit (Optional)
            </Text>
            <TextInput
              style={[
                styles.textArea, 
                styles.textAreaWrapper, 
                reasonError && styles.inputError,
                isDesktop && styles.desktopTextArea
              ]}
              value={reason}
              onChangeText={setReason}
              placeholder="Describe your symptoms or reason for the appointment"
              multiline
              numberOfLines={isDesktop ? 3 : 4}
              textAlignVertical="top"
            />
            {reasonHelperText && (
              <Text style={[styles.helperText, isDesktop && styles.desktopHelperText]}>
                {reasonHelperText}
              </Text>
            )}
            {reasonError && (
              <Text style={[styles.errorText, isDesktop && styles.desktopErrorText]}>
                {reasonError}
              </Text>
            )}
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  stepContainer: {
    flex: 1,
  },
  desktopContainer: {
    padding: 24,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  desktopStepTitle: {
    fontSize: 22,
    textAlign: 'left',
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 28,
    textAlign: 'center',
    lineHeight: 22,
  },
  desktopStepSubtitle: {
    fontSize: 16,
    textAlign: 'left',
    marginBottom: 32,
  },
  selectedDoctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 16,
    marginBottom: 28,
  },
  desktopSelectedDoctorInfo: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 32,
  },
  selectedDoctorAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  desktopSelectedDoctorAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 16,
  },
  selectedDoctorInitials: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  selectedDoctorDetails: {
    flex: 1,
  },
  selectedDoctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  desktopSelectedDoctorName: {
    fontSize: 18,
  },
  selectedDoctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  desktopSelectedDoctorSpecialty: {
    fontSize: 14,
  },
  formSection: {
    gap: 24,
  },
  desktopFormSection: {
    gap: 24,
  },
  formRow: {
    flexDirection: 'row',
    gap: 16,
  },
  desktopFormRow: {
    flexDirection: 'row',
    gap: 20,
  },
  formField: {
    flex: 1,
    marginBottom: 16,
  },
  desktopFormField: {
    marginBottom: 24,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 10,
  },
  desktopFormLabel: {
    fontSize: 16,
    marginBottom: 8,
  },
  textAreaWrapper: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e1e8ed',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 100,
  },
  desktopTextArea: {
    minHeight: 80,
    borderWidth: 2,
  },
  textArea: {
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    color: '#2c3e50',
  },
  helperText: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
  },
  desktopHelperText: {
    fontSize: 13,
  },
  errorText: {
    fontSize: 13,
    color: '#ef4444',
    marginTop: 4,
  },
  desktopErrorText: {
    fontSize: 13,
  },
  inputError: {
    borderColor: '#ef4444',
  },
});
