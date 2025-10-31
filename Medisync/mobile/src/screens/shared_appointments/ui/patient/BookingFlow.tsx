import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { View, TextInput, Text, TouchableOpacity, Modal, Button, ActivityIndicator } from 'react-native';
import { Stepper, DoctorPicker, DateTimePicker } from '../shared';
import { ConfirmBooking } from './ConfirmBooking';
import { useBookingStepper, useConfirmBooking, useSelectDoctor, useDoctorDetails } from '../../hooks';
import { useAppointmentContext } from '../../context';
import { appointmentTheme, commonStyles } from '../../theme';
import { useToast } from '../../../../context/ToastContext';
import DoctorProfile from './DoctorProfile';
import { MaterialIcons } from '@expo/vector-icons';
import { Doctor } from '../../types/appointment.types';
import { prefetchDoctorSchedule } from '../../hooks/useDoctorScheduleQuery';

const isWeb = typeof window !== 'undefined' && typeof document !== 'undefined';

type Props = { 
  onViewDoctor?: (doctor: any) => void; 
  onSuccess?: (appointment?: any) => void;
  onBack?: () => void;
  setNativeBackHelper?: (api: { getCurrentStep: () => string, goBackStep: () => void }) => void;
  initialPatientInfo?: { 
    email?: string; 
    firstName?: string; 
    middleName?: string;
    lastName?: string; 
    phone?: string; 
    address?: string; 
    gender?: string;
    dateOfBirth?: string;
  };
  selectedPatient?: {
    id: string;
    first_name: string;
    middle_name?: string;
    last_name: string;
    relationship_to_user: string;
    date_of_birth?: string;
    gender?: string;
  };
  mode?: 'staff' | 'patient';
  appointmentTarget?: 'SELF' | 'DEPENDENT';
  primaryPatientInfo?: {
    firstName?: string;
    middleName?: string;
    lastName?: string;
    phone?: string;
    gender?: string;
    dateOfBirth?: string;
    address?: string;
  };
};

export const BookingFlow: React.FC<Props> = ({
  onViewDoctor,
  onSuccess,
  onBack,
  initialPatientInfo,
  selectedPatient,
  mode = 'patient',
  appointmentTarget,
  primaryPatientInfo,
  setNativeBackHelper,
}) => {
  const initialState = initialPatientInfo
    ? { initialPatientInfo }
    : undefined;
  const { 
    state, 
    goTo, 
    next, 
    back, 
    setDoctor, 
    setDate, 
    setReason, 
    setSelectedPatientId,
    canProceed,
    reset
  } = useBookingStepper(initialState);

  const [viewingDoctor, setViewingDoctor] = useState<any>(null);
  
  // Always call useDoctorDetails at top level (Rules of Hooks)
  const { doctor: docDetail, loading: docLoading, scheduleBlocks, exceptionBlocks } = useDoctorDetails(viewingDoctor?.id, viewingDoctor || null);
  
  // Pre-fetch schedule when viewing doctor profile
  useEffect(() => {
    if (viewingDoctor) {
      const doctorId = viewingDoctor.userId || viewingDoctor.id;
      if (doctorId) {
        prefetchDoctorSchedule(doctorId).catch(() => {
          // Ignore prefetch errors
        });
      }
    }
  }, [viewingDoctor]);
  
  // Memoize selected doctor ID to prevent unnecessary refetches
  const selectedDoctorId = useMemo(() => {
    return (state.selectedDoctor?.userId as any) || (state.selectedDoctor?.id as any) || null;
  }, [state.selectedDoctor?.userId, state.selectedDoctor?.id]);
  
  // Memoize selected doctor object to provide stable reference - only recreate if ID actually changes
  const selectedDoctorStable = useMemo(() => {
    if (!state.selectedDoctor) return null;
    // Create a minimal stable object with just the ID to prevent unnecessary refetches
    return {
      id: state.selectedDoctor.userId || state.selectedDoctor.id,
      userId: state.selectedDoctor.userId || state.selectedDoctor.id,
    } as Doctor;
  }, [state.selectedDoctor?.userId, state.selectedDoctor?.id]);
  
  // Fetch schedule and exceptions for selected doctor - only when we have a doctor selected
  const { exceptionBlocks: selectedDoctorExceptions, scheduleBlocks: selectedDoctorScheduleBlocks, loading: selectedDoctorLoading } = useDoctorDetails(
    selectedDoctorId || undefined, 
    selectedDoctorStable || null
  );

  // Set the selected patient ID when component mounts
  React.useEffect(() => {
    if (selectedPatient?.id) {
      setSelectedPatientId(selectedPatient.id);
    }
  }, [selectedPatient, setSelectedPatientId]);
  
  const { addAppointment } = useAppointmentContext();
  const { showToast } = useToast();
  
  // Memoize the success callback to ensure it's stable
  const handleBookingSuccess = useCallback(() => {
    showToast('Appointment booked successfully!', 'success');
    // Navigate away immediately to main appointments screen
    // The setTimeout ensures navigation happens after React state updates
    setTimeout(() => {
      if (onSuccess) {
        onSuccess();
      }
    }, 0);
  }, [onSuccess, showToast]);
  
  // Booking logic
  const { submitting, error: bookingError, submit } = useConfirmBooking(
    () => ({ ...state, ...initialPatientInfo }),
    handleBookingSuccess,
    (optimisticAppointment) => {
      addAppointment(optimisticAppointment);
    },
    appointmentTarget,
    primaryPatientInfo,
    (errorMessage) => {
      showToast(errorMessage, 'error');
    }
  );

  // Doctor search functionality
  const { doctors, loading, error, refresh, searchDoctors, searchQuery, setSearchQuery } = useSelectDoctor();

  const handleBack = useCallback(() => {
    
    if (state.currentStep === 'doctor') {
      // If we're on the first step, call the onBack prop to close the modal
      if (onBack) {
        onBack();
      }
    } else {
      // Otherwise, navigate to the previous step
      back();
    }
  }, [state.currentStep, onBack, back]);

  React.useEffect(() => {
    if (typeof setNativeBackHelper === 'function') {
      setNativeBackHelper({
        getCurrentStep: () => state.currentStep,
        goBackStep: () => {
          if (state.currentStep !== 'doctor') back();
        },
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentStep, back]);

  const stepIndex = useMemo(() => {
    switch (state.currentStep) {
      case 'doctor': return 0;
      case 'datetime': return 1;
      case 'confirm': return 2;
      default: return 0;
    }
  }, [state.currentStep]);

  const steps = [
    { key: 'doctor', label: 'Doctor' },
    { key: 'datetime', label: 'Select Date' },
    { key: 'confirm', label: 'Confirm' }
  ];

  const handleConfirmBooking = async () => {
    try {
      await submit(); // Or your actual async booking
    } catch (err) {
      let msg = '';
      if (err && typeof err === 'object' && 'message' in err) {
        msg = (err as any).message;
      } else {
        msg = (typeof err === 'string' ? err : 'Booking failed');
      }
      showToast(msg, 'error');
      // Optionally: setError(msg)
    }
  };

  React.useEffect(() => {
    if (state.currentStep !== 'doctor' && viewingDoctor) setViewingDoctor(null);
  }, [state.currentStep]);

  return (
    <View style={{ flex: 1, backgroundColor: appointmentTheme.colors.background.primary }}>
      {/* BookingFlow.tsx, inside return, immediately before Stepper: */}
      {state.currentStep === 'doctor' && onBack && isWeb && (
        <View style={{
          backgroundColor: '#fff',
          flexDirection: 'row',
          alignItems: 'center',
          paddingTop: 8,
          paddingBottom: 0,
          borderBottomWidth: 1,
          borderBottomColor: '#e5e7eb',
          zIndex: 101,
        }}>
          <TouchableOpacity
            onPress={onBack}
            style={{ paddingVertical: 10, paddingHorizontal: 12 }}
          >
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#2563EB' }}>← Back</Text>
          </TouchableOpacity>
        </View>
      )}
      {/* Modern Stepper Container */}
      <Stepper steps={steps} current={stepIndex} />

      {/* Modern Doctor Search Bar */}
      {state.currentStep === 'doctor' && (
        <View style={{
          backgroundColor: appointmentTheme.colors.white,
          borderRadius: 16,
          padding: appointmentTheme.spacing.md,
          marginHorizontal: appointmentTheme.spacing.sm,
          marginVertical: appointmentTheme.spacing.xs,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 4,
          elevation: 2,
          borderWidth: 1,
          borderColor: '#E5E7EB',
        }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#F8FAFC',
            borderRadius: 12,
            paddingHorizontal: appointmentTheme.spacing.md,
            paddingVertical: appointmentTheme.spacing.sm,
            borderWidth: 1,
            borderColor: '#E2E8F0',
          }}>
            <Text style={{ fontSize: 16, marginRight: appointmentTheme.spacing.sm }}>🔍</Text>
            <TextInput
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                searchDoctors(text);
              }}
              placeholder="Search doctors by name or specialization..."
              style={{
                flex: 1,
                fontSize: 14,
                fontWeight: '500',
                color: '#1F2937',
                paddingVertical: 0,
              }}
              placeholderTextColor="#9CA3AF"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  searchDoctors('');
                }}
                style={{
                  padding: 4,
                  borderRadius: 6,
                  backgroundColor: '#E5E7EB',
                }}
              >
                <Text style={{ fontSize: 12, color: '#6B7280' }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

           {/* Content Area */}
           <View style={{ flex: 1 }}>
        {state.currentStep === 'doctor' && (
          <DoctorPicker
            selectedDoctor={state.selectedDoctor}
            onSelect={async (d) => { 
              setDoctor(d);
              const doctorId = d.userId || d.id;
              if (doctorId) {
                // Wait for prefetch to complete before navigating (ensures data is in cache)
                // Use Promise.race to avoid blocking too long
                await Promise.race([
                  prefetchDoctorSchedule(doctorId),
                  new Promise(resolve => setTimeout(resolve, 300)) // Max 300ms wait
                ]).catch(() => {
                  // Ignore errors - proceed anyway
                });
              }
              next();
            }}
            onViewDoctor={setViewingDoctor}
            doctors={doctors}
            loading={loading}
            error={error}
            refresh={refresh}
          />
        )}

        {/* Render Doctor Details modal if viewingDoctor is set */}
        {state.currentStep === 'doctor' && !!viewingDoctor && (
          <Modal
            visible={!!viewingDoctor}
            onRequestClose={() => setViewingDoctor(null)}
            animationType="slide"
            transparent={false}
          >
            {docLoading ? (
              <View style={{flex:1, justifyContent:'center', alignItems:'center'}}>
                <ActivityIndicator size="large" color={appointmentTheme.colors.primary} />
              </View>
            ) : (
              <DoctorProfile
                doctor={{ ...viewingDoctor, ...docDetail }}
                scheduleBlocks={scheduleBlocks}
                onBook={async () => {
                  const selected = docDetail ?? viewingDoctor;
                  setDoctor(selected);
                  const doctorId = selected?.userId || selected?.id;
                  if (doctorId) {
                    // Wait for prefetch before navigating
                    await Promise.race([
                      prefetchDoctorSchedule(doctorId),
                      new Promise(resolve => setTimeout(resolve, 300))
                    ]).catch(() => {
                      // Ignore errors
                    });
                  }
                  next();
                  setViewingDoctor(null);
                }}
                onClose={() => setViewingDoctor(null)}
              />
            )}
          </Modal>
        )}

        {state.currentStep === 'datetime' && (
          <>
            <DoctorScheduleSummary scheduleBlocks={selectedDoctorScheduleBlocks} loading={selectedDoctorLoading} />
          <DateTimePicker
            doctor={state.selectedDoctor}
            date={state.selectedDate}
            onSelectDate={setDate}
            onContinue={() => next()}
            onBack={handleBack}
            canContinue={!!state.selectedDate}
              exceptions={selectedDoctorExceptions}
          />
          </>
        )}

        {state.currentStep === 'confirm' && (
          <ConfirmBooking 
            doctor={state.selectedDoctor} 
            date={state.selectedDate} 
            reason={state.reasonForVisit || ''}
            onReasonChange={setReason}
            onConfirm={handleConfirmBooking} 
            onBack={handleBack}
            loading={submitting}
            error={bookingError}
            selectedPatient={selectedPatient}
            appointmentTarget={appointmentTarget}
            scheduleBlocks={selectedDoctorScheduleBlocks}
          />
        )}
      </View>
    </View>
  );
};

const DoctorScheduleSummary: React.FC<{ scheduleBlocks?: Array<{ weekday: string; start_time: string; end_time: string }>; loading?: boolean }> = ({ scheduleBlocks, loading }) => {
  function formatTime24to12(time: string): string {
    if (!time) return '';
    const [hour, min] = time.split(':');
    let h = Number(hour) % 12;
    if (h === 0) h = 12;
    const ampm = Number(hour) < 12 ? 'AM' : 'PM';
    return `${h}:${min} ${ampm}`;
  }
  const WEEKDAYS_ORDER: string[] = ['MON','TUE','WED','THU','FRI','SAT','SUN'];
  const WEEKDAY_LABELS: Record<string, string> = { 'MON': 'Mon', 'TUE': 'Tue', 'WED': 'Wed', 'THU': 'Thu', 'FRI': 'Fri', 'SAT': 'Sat', 'SUN': 'Sun' };
  function groupSchedules(blocks: Array<{weekday: string, start_time: string, end_time: string}>): Array<{ label: string, time: string }> {
    if (!blocks || blocks.length === 0) return [];
    type Block = { weekday: string; time: string };
    const mapped: Block[] = blocks.map((b) => ({ weekday: b.weekday, time: `${b.start_time}-${b.end_time}` }));
    const timeMap: Map<string, string[]> = new Map();
    for (const block of mapped) {
      if (!timeMap.has(block.time)) timeMap.set(block.time, []);
      (timeMap.get(block.time) as string[]).push(block.weekday);
    }
    const result: Array<{ label: string, time: string }> = [];
    for (const [time, days] of Array.from(timeMap.entries())) {
      const sortedDays: string[] = days.sort((a: string, b: string) => WEEKDAYS_ORDER.indexOf(a)-WEEKDAYS_ORDER.indexOf(b));
      let label = '';
      if (sortedDays.length === 1) {
        label = WEEKDAY_LABELS[sortedDays[0]];
      } else {
        let runs: Array<[string,string]> = [];
        let runStart = 0;
        for (let i = 1; i < sortedDays.length; i++) {
          if (WEEKDAYS_ORDER.indexOf(sortedDays[i]) !== WEEKDAYS_ORDER.indexOf(sortedDays[i-1])+1) {
            runs.push([sortedDays[runStart], sortedDays[i-1]]);
            runStart = i;
          }
        }
        runs.push([sortedDays[runStart], sortedDays[sortedDays.length-1]]);
        label = runs.map(([start, end]: [string, string]) => start===end ? WEEKDAY_LABELS[start] : `${WEEKDAY_LABELS[start]}–${WEEKDAY_LABELS[end]}`).join(', ');
      }
      const [st, en] = time.split('-');
      result.push({ label, time: `${formatTime24to12(st)} – ${formatTime24to12(en)}` });
    }
    return result;
  }
  const scheduleRows = groupSchedules(scheduleBlocks || []);
  
  // NEVER show loading if we have data - always prioritize showing data
  // Only show loading if we truly have NO data AND are loading
  const shouldShowLoading = loading && (!scheduleBlocks || scheduleBlocks.length === 0);
  
  // If we have data, show it immediately (ignore loading state completely)
  if (scheduleBlocks && scheduleBlocks.length > 0) {
    return (
      <View style={{ 
        backgroundColor: appointmentTheme.colors.white,
        borderRadius: 12,
        marginHorizontal: 17,
        marginTop: appointmentTheme.spacing.xs,
        marginBottom: appointmentTheme.spacing.xs,
        padding: appointmentTheme.spacing.md,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#F1F5F9',
      }}>
        {/* Header with Icon */}
        <View style={{ 
          flexDirection: 'row', 
          alignItems: 'center', 
          marginBottom: 10,
        }}>
          <MaterialIcons name="schedule" size={18} color={appointmentTheme.colors.primary} style={{ marginRight: 8 }} />
          <Text style={{ 
            fontSize: 15,
            fontWeight: '700',
            color: appointmentTheme.colors.text.primary,
          }}>
            Available Hours
          </Text>
        </View>

        {/* Schedule Items */}
        <View>
          {scheduleRows.map((row, i) => (
            <View 
              key={i} 
              style={{ 
                marginBottom: i < scheduleRows.length - 1 ? 8 : 0,
                paddingBottom: i < scheduleRows.length - 1 ? 8 : 0,
                borderBottomWidth: i < scheduleRows.length - 1 ? 1 : 0,
                borderBottomColor: '#F1F5F9',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                <View style={{
                  backgroundColor: `${appointmentTheme.colors.primary}10`,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 6,
                  marginRight: 8,
                }}>
                  <Text style={{ 
                    fontSize: 12,
                    fontWeight: '700',
                    color: appointmentTheme.colors.primary,
                  }}>
                    {row.label}
                  </Text>
                </View>
                <Text style={{ 
                  fontSize: 14,
                  fontWeight: '600',
                  color: appointmentTheme.colors.text.primary,
                }}>
                  {row.time}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  }
  
  // Only show loading if we truly have no data
  if (shouldShowLoading) {
    return (
      <View style={{ 
        alignItems: 'center', 
        justifyContent: 'center',
        paddingVertical: 16,
        marginHorizontal: appointmentTheme.spacing.lg,
        marginTop: appointmentTheme.spacing.md,
      }}>
        <ActivityIndicator size="small" color={appointmentTheme.colors.primary} />
      </View>
    );
  }
  
  // No data and not loading - don't render anything
  return null;
};

export default BookingFlow;