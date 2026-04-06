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
import { prefetchDoctors } from '../../hooks/useDoctorsQuery';
import { useAppointmentsQuery } from '../../hooks/useAppointmentsQuery';
import SearchFilterCard from '../../../shared_queueing/ui/shared/SearchFilterCard';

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
  initialDoctor?: Doctor;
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
  initialDoctor,
}) => {
  const initialState = useMemo(() => {
    const base = initialPatientInfo ? { initialPatientInfo } : {};
    if (initialDoctor) {
      return {
        ...base,
        selectedDoctor: initialDoctor,
        currentStep: 'datetime' as const
      };
    }
    return Object.keys(base).length > 0 ? base : undefined;
  }, [initialPatientInfo, initialDoctor]);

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
  
  // OPTIMIZED: Only fetch doctor details when actually needed (step 2+ with doctor selected)
  const shouldFetchDoctorDetails = useMemo(() => {
    // Only fetch when in 'datetime' or 'confirm' steps (not 'doctor' step)
    return !!selectedDoctorId && state.currentStep !== 'doctor';
  }, [selectedDoctorId, state.currentStep]);
  
  // Fetch schedule and exceptions for selected doctor - only when we have a doctor selected
  // OPTIMIZED: Lazy load - only fetch when doctor is actually selected (not on initial mount)
  const { exceptionBlocks: selectedDoctorExceptions, scheduleBlocks: selectedDoctorScheduleBlocks, loading: selectedDoctorLoading } = useDoctorDetails(
    shouldFetchDoctorDetails ? selectedDoctorId || undefined : undefined, 
    shouldFetchDoctorDetails ? selectedDoctorStable || null : null
  );
  
  // Stabilize loading prop - only true if actually loading AND no data
  // This prevents flicker from loading state changes when data already exists
  const stableLoading = useMemo(() => {
    if (!shouldFetchDoctorDetails) return false; // Don't show loading if we're not fetching
    const hasData = selectedDoctorScheduleBlocks && selectedDoctorScheduleBlocks.length > 0;
    return selectedDoctorLoading === true && !hasData;
  }, [shouldFetchDoctorDetails, selectedDoctorLoading, selectedDoctorScheduleBlocks?.length]);

  // Set the selected patient ID when component mounts
  React.useEffect(() => {
    if (selectedPatient && selectedPatient.id) {
      setSelectedPatientId(selectedPatient.id);
    } else if (state.initialPatientInfo && (state.initialPatientInfo as any).id) {
      setSelectedPatientId((state.initialPatientInfo as any).id);
    }
  }, [selectedPatient, state.initialPatientInfo, setSelectedPatientId]);
  
  const { addAppointment, appointments: contextAppointments } = useAppointmentContext();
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

  // Fetch existing appointments for the patient to show indicators in Step 2
  const patientId = useMemo(() => {
    return selectedPatient?.id || (state.initialPatientInfo as any)?.id || null;
  }, [selectedPatient?.id, state.initialPatientInfo]);

  const { appointments: patientAppointments } = useAppointmentsQuery(
    useMemo(() => ({
      patientId,
      showUpcoming: true, // Only show upcoming for booking conflict check
      showPast: false,
      // Status undefined catches everything
      status: undefined as any
    }), [patientId])
  );

  // Doctor search functionality - get all doctors without filtering
  // OPTIMIZED: Prefetch BEFORE hook runs to ensure instant data
  useEffect(() => {
    // Prefetch immediately on mount (non-blocking, but ensures cache is ready)
    prefetchDoctors();
  }, []);
  
  const { doctors: allDoctorsRaw, loading, error, refresh } = useSelectDoctor();
  
  // Local search and filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  
  // Use all doctors as base for filtering (we handle filtering locally)
  const allDoctors = allDoctorsRaw;
  
  // Extract unique specializations for categories - ULTRA stable with ref
  const categoriesRef = React.useRef<string[]>(['All']);
  const categoriesStrRef = React.useRef<string>('');
  
  // Create stable categories array - only updates when specializations actually change
  const categories = React.useMemo(() => {
    if (!allDoctors || allDoctors.length === 0) {
      return categoriesRef.current.length > 1 ? categoriesRef.current : ['All'];
    }
    
    // Create stable string from specializations
    const specs = allDoctors
      .map(d => d.specialization?.trim())
      .filter(Boolean)
      .sort()
      .join('|');
    
    // Only recalculate if specializations actually changed
    if (categoriesStrRef.current === specs && categoriesRef.current.length > 1) {
      return categoriesRef.current; // Return cached, stable reference - NO FLICKER
    }
    
    // Update refs and return new array only when specs actually changed
    categoriesStrRef.current = specs;
    const specializations = new Set(specs.split('|').filter(Boolean));
    const sorted = Array.from(specializations).sort();
    categoriesRef.current = ['All', ...sorted];
    
    return categoriesRef.current;
  }, [allDoctors]);
  
  // Filter doctors based on search query and selected category - optimized
  const doctors = useMemo(() => {
    if (!allDoctors || allDoctors.length === 0) return [];
    
    let filtered = allDoctors;
    
    // Apply category filter first (usually smaller result set)
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(doctor => doctor.specialization === selectedCategory);
    }
    
    // Apply search query filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(doctor => {
        const fullName = `${doctor.firstName || ''} ${doctor.lastName || ''}`.toLowerCase();
        const specialization = (doctor.specialization || '').toLowerCase();
        const email = (doctor.email || '').toLowerCase();
        return fullName.includes(query) || specialization.includes(query) || email.includes(query);
      });
    }
    
    return filtered;
  }, [allDoctors, selectedCategory, searchQuery]);
  
  // Handle category change
  const handleCategoryChange = useCallback((category: string) => {
    setSelectedCategory(category);
  }, []);
  
  // Handle search change
  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);
  }, []);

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
    // Prevent double-submission (guard against rapid taps before React re-renders)
    if (submitting) return;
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

  const displayPatient = useMemo(() => {
    if (selectedPatient) return selectedPatient;
    if (state.initialPatientInfo) {
      return {
        id: state.selectedPatientId || '',
        first_name: state.initialPatientInfo.firstName || '',
        middle_name: state.initialPatientInfo.middleName || '',
        last_name: state.initialPatientInfo.lastName || '',
        relationship_to_user: appointmentTarget || 'SELF',
        gender: state.initialPatientInfo.gender || '',
        date_of_birth: state.initialPatientInfo.dateOfBirth || '',
        address: state.initialPatientInfo.address || '',
      };
    }
    return undefined;
  }, [selectedPatient, state.initialPatientInfo, state.selectedPatientId, appointmentTarget]);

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

      {/* Search and Filter Container */}
      {state.currentStep === 'doctor' && (
        <SearchFilterCard
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          selectedCategory={selectedCategory}
          onCategoryChange={handleCategoryChange}
          categories={categories}
          containerStyle={{ marginTop: appointmentTheme.spacing.sm, marginBottom: 2 }}
        />
      )}

           {/* Content Area */}
           <View style={{ flex: 1 }}>
        {state.currentStep === 'doctor' && (
          <DoctorPicker
            selectedDoctor={state.selectedDoctor}
            doctors={doctors}
            loading={false}
            error={error}
            refresh={refresh}
            cardSpacing={-2}
            horizontalPadding={17}
            onSelect={(d) => {
              // Just select/highlight the doctor — no navigation
              const minimalDoctor = {
                id: d.id || d.userId,
                userId: d.userId || d.id,
                firstName: d.firstName,
                lastName: d.lastName,
                specialization: d.specialization,
                profilePictureUrl: d.profilePictureUrl,
              } as Doctor;
              setDoctor(minimalDoctor);
            }}
            onBookAppointment={async (d) => { 
              // Select the doctor AND navigate to step 2
              const minimalDoctor = {
                id: d.id || d.userId,
                userId: d.userId || d.id,
                firstName: d.firstName,
                lastName: d.lastName,
                specialization: d.specialization,
                profilePictureUrl: d.profilePictureUrl,
              } as Doctor;
              setDoctor(minimalDoctor);
              
              // Prefetch schedule data to prevent flicker in stepper 2
              const doctorId = d.userId || d.id;
              if (doctorId) {
                try {
                  const prefetchPromise = prefetchDoctorSchedule(doctorId);
                  await Promise.race([
                    prefetchPromise,
                    new Promise(resolve => setTimeout(resolve, 50))
                  ]);
                } catch {
                  // Ignore prefetch errors - will fetch normally when needed
                }
              }
              
              // Navigate to step 2
              next();
            }}
            onViewDoctor={setViewingDoctor}
          />
        )}

        {/* Render Doctor Details modal if viewingDoctor is set */}
        {state.currentStep === 'doctor' && !!viewingDoctor && (
          <Modal
            visible={!!viewingDoctor}
            onRequestClose={() => setViewingDoctor(null)}
            animationType="fade"
            transparent={true}
          >
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
              <View style={{ width: '92%', maxWidth: 450, height: '85%', maxHeight: 800, backgroundColor: '#F8FAFC', borderRadius: 24, overflow: 'hidden', shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, shadowRadius: 10, elevation: 10 }}>
                {docLoading ? (
                  <View style={{flex:1, justifyContent:'center', alignItems:'center', minHeight: 300}}>
                    <ActivityIndicator size="large" color={appointmentTheme.colors.primary} />
                  </View>
                ) : (
              <DoctorProfile
                doctor={{ ...viewingDoctor, ...docDetail }}
                scheduleBlocks={scheduleBlocks}
                onBook={async () => {
                  const selected = docDetail ?? viewingDoctor;
                  // Store only required fields to optimize performance
                  const minimalDoctor = {
                    id: selected?.id || selected?.userId,
                    userId: selected?.userId || selected?.id,
                    firstName: selected?.firstName,
                    lastName: selected?.lastName,
                    specialization: selected?.specialization,
                    profilePictureUrl: selected?.profilePictureUrl,
                  } as Doctor;
                  setDoctor(minimalDoctor);
                  
                  // Prefetch schedule data to prevent flicker in stepper 2
                  const doctorId = selected?.userId || selected?.id;
                  if (doctorId) {
                    try {
                      // Start prefetch (checks memory cache first - instant if cached)
                      const prefetchPromise = prefetchDoctorSchedule(doctorId);
                      
                      // Wait max 50ms for memory cache check/fetch to complete
                      await Promise.race([
                        prefetchPromise,
                        new Promise(resolve => setTimeout(resolve, 50))
                      ]);
                    } catch {
                      // Ignore errors - will fetch normally when needed
                    }
                  }
                  
                  // Navigate after ensuring cache is ready
                  next();
                  setViewingDoctor(null);
                }}
                onClose={() => setViewingDoctor(null)}
              />
            )}
          </View>
        </View>
          </Modal>
        )}

        {state.currentStep === 'datetime' && (
          <>
            <DoctorScheduleSummary 
              scheduleBlocks={selectedDoctorScheduleBlocks} 
              loading={stableLoading} 
            />
            <DateTimePicker
              doctor={state.selectedDoctor}
              date={state.selectedDate}
              onSelectDate={setDate}
              onContinue={() => next()}
              onBack={handleBack}
              canContinue={!!state.selectedDate}
              exceptions={selectedDoctorExceptions}
              existingAppointments={patientAppointments || []}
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
            selectedPatient={displayPatient as any}
            appointmentTarget={appointmentTarget}
            scheduleBlocks={selectedDoctorScheduleBlocks}
          />
        )}
      </View>
    </View>
  );
};

// Truly static header JSX - created once, never re-renders
const STATIC_SCHEDULE_HEADER = (
  <View style={{ 
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 10,
  }}>
    <Text style={{ fontSize: 18, marginRight: 8 }}>⏰</Text>
    <Text style={{ 
      fontSize: 15,
      fontWeight: '700' as const,
      color: appointmentTheme.colors.text.primary,
    }}>
      Available Schedule
    </Text>
  </View>
);

const DoctorScheduleSummary: React.FC<{ scheduleBlocks?: Array<{ weekday: string; start_time: string; end_time: string }>; loading?: boolean }> = React.memo(({ scheduleBlocks, loading }) => {
  // OPTIMIZED: Only show 2 items initially (like appointment list)
  const [showAll, setShowAll] = useState(false);
  
  const formatTime24to12 = useCallback((time: string): string => {
    if (!time) return '';
    const [hour, min] = time.split(':');
    let h = Number(hour) % 12;
    if (h === 0) h = 12;
    const ampm = Number(hour) < 12 ? 'AM' : 'PM';
    return `${h}:${min} ${ampm}`;
  }, []);

  const WEEKDAYS_ORDER: string[] = ['MON','TUE','WED','THU','FRI','SAT','SUN'];
  const WEEKDAY_LABELS: Record<string, string> = { 'MON': 'Mon', 'TUE': 'Tue', 'WED': 'Wed', 'THU': 'Thu', 'FRI': 'Fri', 'SAT': 'Sat', 'SUN': 'Sun' };
  
  const groupSchedules = useCallback((blocks: Array<{weekday: string, start_time: string, end_time: string}>): Array<{ label: string, time: string }> => {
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
  }, [formatTime24to12]);

  // Memoize schedule rows to prevent recalculation
  const scheduleRows = useMemo(() => {
    const allRows = groupSchedules(scheduleBlocks || []);
    // OPTIMIZED: Only show first 2 items initially
    return showAll ? allRows : allRows.slice(0, 2);
  }, [scheduleBlocks, groupSchedules, showAll]);
  
  // Check if there are more items to show
  const hasMore = useMemo(() => {
    const allRows = groupSchedules(scheduleBlocks || []);
    return allRows.length > 2;
  }, [scheduleBlocks, groupSchedules]);
  
  // Get all rows count for "Show More" button text
  const allRowsCount = useMemo(() => {
    return groupSchedules(scheduleBlocks || []).length;
  }, [scheduleBlocks, groupSchedules]);
  
  // ALWAYS render the container and header (static, no flicker)
  // Only conditionally render the content (schedule items or loading)
  const hasData = scheduleBlocks && scheduleBlocks.length > 0;
  // Only show loading if truly loading AND no data (prevent flicker from loading state changes)
  const shouldShowLoading = loading === true && !hasData;
  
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
      {/* Header with Icon - STATIC JSX, created once, never re-renders */}
      {STATIC_SCHEDULE_HEADER}

      {/* Content - conditionally render based on state */}
      {hasData ? (
        /* Schedule Items */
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
          
          {/* Show More / Show Less button */}
          {hasMore && (
            <TouchableOpacity
              onPress={() => setShowAll(!showAll)}
              style={{
                marginTop: 12,
                paddingVertical: 8,
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: appointmentTheme.colors.primary,
              }}>
                {showAll ? 'Show Less' : `Show ${allRowsCount - 2} More`}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : shouldShowLoading ? (
        /* Loading State */
        <View style={{ 
          alignItems: 'center', 
          justifyContent: 'center',
          paddingVertical: 16,
        }}>
          <ActivityIndicator size="small" color={appointmentTheme.colors.primary} />
        </View>
      ) : null}
    </View>
  );
}, (prevProps, nextProps) => {
  // Custom comparison to prevent re-renders unless data actually changes
  const prevHasData = prevProps.scheduleBlocks && prevProps.scheduleBlocks.length > 0;
  const nextHasData = nextProps.scheduleBlocks && nextProps.scheduleBlocks.length > 0;
  
  // If both have data or both don't have data, compare the actual blocks
  if (prevHasData === nextHasData) {
    if (prevHasData) {
      // Compare schedule blocks by stringifying (quick comparison)
      const prevStr = JSON.stringify(prevProps.scheduleBlocks);
      const nextStr = JSON.stringify(nextProps.scheduleBlocks);
      if (prevStr === nextStr && prevProps.loading === nextProps.loading) {
        return true; // Don't re-render
      }
    } else {
      // Both have no data - only re-render if loading state changes
      if (prevProps.loading === nextProps.loading) {
        return true; // Don't re-render
      }
    }
  }
  
  return false; // Re-render needed
});

export default BookingFlow;