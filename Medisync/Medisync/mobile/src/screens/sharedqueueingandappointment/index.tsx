import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View, Modal, Alert, KeyboardAvoidingView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { RadioButton } from 'react-native-paper';
import { getApiUrl } from '../../utils/networkConfig';
import PhilippineAddressSelector from '../auth/sharedUI/components/PhilippineAddressSelector';
import { appointmentTheme, roleThemes } from '../shared_appointments/theme';
import PatientSearch from './parts/EmailCheck';
import RelationSelection from './parts/RelationSelection';
import PrimaryForm from './parts/PrimaryForm';
import DependentForm from './parts/DependentForm';
import ReasonInput from './parts/ReasonInput';
import { DoctorPicker } from '../shared_appointments/ui/shared';
import { BookingFlow } from '../shared_appointments/ui/patient/BookingFlow';
import DoctorSelectionScreen from '../shared_queueing/ui/patient/DoctorSelectionScreen';
import { queueService, joinWalkInQueueAsStaff } from '../shared_queueing/services/queue.service';
import { UserRole } from '../shared_queueing/types/queue.types';
import { useTodaysAppointments } from '../shared_appointments/hooks/useAppointments';
import type { PatientAppointment } from '../shared_appointments/types/appointment.types';

// Add after imports
const genderOptions = [
  { label: 'Male', value: 'MALE' },
  { label: 'Female', value: 'FEMALE' },
  { label: 'Other', value: 'OTHER' },
  { label: 'Non-binary', value: 'NON_BINARY' },
  { label: 'Prefer not to say', value: 'PREFER_NOT_TO_SAY' },
];

const relationshipOptions = [
  { label: 'Son', value: 'SON' },
  { label: 'Daughter', value: 'DAUGHTER' },
  { label: 'Spouse', value: 'SPOUSE' },
  { label: 'Father', value: 'FATHER' },
  { label: 'Mother', value: 'MOTHER' },
  { label: 'Brother', value: 'BROTHER' },
  { label: 'Sister', value: 'SISTER' },
  { label: 'Grandfather', value: 'GRANDFATHER' },
  { label: 'Grandmother', value: 'GRANDMOTHER' },
  { label: 'Uncle', value: 'UNCLE' },
  { label: 'Aunt', value: 'AUNT' },
  { label: 'Cousin', value: 'COUSIN' },
  { label: 'Other', value: 'OTHER' },
];

const getGenderFromRelationship = (relationship: string, primaryGender?: string): string | null => {
  switch (relationship) {
    case 'SON':
    case 'FATHER':
    case 'BROTHER':
    case 'GRANDFATHER':
    case 'UNCLE':
      return 'MALE';
    case 'DAUGHTER':
    case 'MOTHER':
    case 'SISTER':
    case 'GRANDMOTHER':
    case 'AUNT':
      return 'FEMALE';
    case 'SPOUSE':
      if (primaryGender === 'MALE') return 'FEMALE';
      if (primaryGender === 'FEMALE') return 'MALE';
      return null;
    case 'COUSIN':
    case 'OTHER':
      return null;
    default:
      return null;
  }
};

const getPatientIcon = (relationship: string) => {
  switch (relationship) {
    case 'SELF': return '👤';
    case 'SON': return '👦';
    case 'DAUGHTER': return '👧';
    case 'SPOUSE': return '💑';
    case 'FATHER': return '👨';
    case 'MOTHER': return '👩';
    case 'BROTHER': return '👨‍💼';
    case 'SISTER': return '👩‍💼';
    case 'GRANDFATHER': return '👴';
    case 'GRANDMOTHER': return '👵';
    default: return '👤';
  }
};
const relationshipLabels: Record<string, string> = {
  'SELF': 'Self',
  'SON': 'Son',
  'DAUGHTER': 'Daughter',
  'SPOUSE': 'Spouse',
  'FATHER': 'Father',
  'MOTHER': 'Mother',
  'BROTHER': 'Brother',
  'SISTER': 'Sister',
  'GRANDFATHER': 'Grandfather',
  'GRANDMOTHER': 'Grandmother',
  'UNCLE': 'Uncle',
  'AUNT': 'Aunt',
  'COUSIN': 'Cousin',
  'OTHER': 'Other',
};
const calculateAge = (dateOfBirth: string): string => {
  if (!dateOfBirth) return 'Age not set';
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age.toString();
};

export interface PatientInfoStepperProps {
  mode: 'queue' | 'appointment';
  visible: boolean;
  onSuccess: () => void;
  onClose: () => void;
  onPatientInfoCollected?: (patientData: any) => void;
  onNavigateToQueue?: (doctor?: any, patientInfo?: any) => void; // For queue mode: navigate to patient queue screen after joining with selected doctor and patient info
  initialStep?: 'email' | 'emailConfirmation' | 'searchMatches' | 'patientType' | 'forms' | 'booking' | 'dependentSelection';
  rescheduleData?: any;
}

interface PatientInfo {
  firstName: string;
  middleName: string;
  lastName: string;
  phone: string;
  address: string;
  gender: string;
  dateOfBirth: string;
  relationship?: string;
}

// Validation functions
const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

const validatePhoneNumber = (phone: string): boolean => {
  const phoneRegex = /^09\d{9}$/;
  return phoneRegex.test(phone.trim());
};

const validateRequiredField = (value: string, fieldName: string): boolean => {
  if (!value || value.trim() === '') {
    Alert.alert('Validation Error', `${fieldName} is required.`);
    return false;
  }
  return true;
};

const validateName = (name: string, fieldName: string): boolean => {
  if (!name || name.trim() === '') {
    Alert.alert('Validation Error', `${fieldName} is required.`);
    return false;
  }
  if (name.trim().length < 2) {
    Alert.alert('Validation Error', `${fieldName} must be at least 2 characters long.`);
    return false;
  }
  return true;
};

const validatePatientInfo = (patient: PatientInfo, isDependent: boolean = false): boolean => {
  if (!validateName(patient.firstName, 'First name')) return false;
  if (!validateName(patient.lastName, 'Last name')) return false;
  if (!validateRequiredField(patient.phone, 'Phone number')) return false;
  if (!validatePhoneNumber(patient.phone)) {
    Alert.alert('Validation Error', 'Please enter a valid phone number (09XXXXXXXXX).');
    return false;
  }
  if (!validateRequiredField(patient.gender, 'Gender')) return false;
  if (!validateRequiredField(patient.dateOfBirth, 'Date of birth')) return false;
  if (!validateRequiredField(patient.address, 'Address')) return false;
  if (isDependent && !validateRequiredField(patient.relationship || '', 'Relationship')) return false;
  return true;
};

// DatePickerModal component
const DatePickerModal = ({
  visible,
  initialDate,
  onClose,
  onConfirm
}: {
  visible: boolean;
  initialDate: string;
  onClose: () => void;
  onConfirm: (date: string) => void;
}) => {
  // Only allow past years up to current year (no future dates for birthdate)
  const currentYear = new Date().getFullYear();
  
  // Default to a reasonable past date if no initial date (e.g., 25 years ago)
  const defaultDate = initialDate ? new Date(initialDate) : new Date(currentYear - 25, 0, 1);
  const [year, setYear] = useState(Math.min(defaultDate.getFullYear(), currentYear));
  const [month, setMonth] = useState(defaultDate.getMonth() + 1);
  const [day, setDay] = useState(defaultDate.getDate());

  React.useEffect(() => {
    if (initialDate) {
      const d = new Date(initialDate);
      const yearVal = Math.min(d.getFullYear(), currentYear); // Ensure not future year
      setYear(yearVal);
      setMonth(d.getMonth() + 1);
      setDay(d.getDate());
    }
  }, [initialDate, visible, currentYear]);

  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  
  // Calculate days based on month and year (handle leap years)
  const getDaysInMonth = (m: number, y: number) => {
    const daysInMonth = new Date(y, m, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  };
  
  const days = React.useMemo(() => getDaysInMonth(month, year), [month, year]);
  
  // Adjust day if current day exceeds days in selected month
  React.useEffect(() => {
    const maxDays = getDaysInMonth(month, year).length;
    if (day > maxDays) {
      setDay(maxDays);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);
  
  // Adjust month/day if current year selected and month/day is in future
  React.useEffect(() => {
    if (year === currentYear) {
      const today = new Date();
      const currentMonth = today.getMonth() + 1;
      const currentDay = today.getDate();
      
      if (month > currentMonth) {
        setMonth(currentMonth);
      }
      if (month === currentMonth && day > currentDay) {
        setDay(currentDay);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, currentYear]);
  
  const handleConfirm = () => {
    // Prevent future dates
    const selectedDate = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(23, 59, 59, 999); // End of today
    
    if (selectedDate > today) {
      Alert.alert('Invalid Date', 'Birthdate cannot be in the future.');
      return;
    }
    
    const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    onConfirm(date);
    onClose();
  };
  
  // Prevent selecting future months/days if current year is selected
  const isCurrentYear = year === currentYear;
  const today = new Date();
  const availableMonths = isCurrentYear 
    ? months.filter(m => m <= today.getMonth() + 1)
    : months;
    
  const availableDays = React.useMemo(() => {
    if (isCurrentYear && month === today.getMonth() + 1) {
      return days.filter(d => d <= today.getDate());
    }
    return days;
  }, [isCurrentYear, month, days, today]);
  
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 16, width: '90%', maxWidth: 340, padding: 24, maxHeight: 420, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10 }}>
          <Text style={{ fontSize: 17, fontWeight: 'bold', marginBottom: 10 }}>Select Birthdate</Text>
          <View style={{ flexDirection: 'row', height: 150, marginBottom: 10 }}>
            {/* Year column */}
            <View style={{ flex: 1 }}>
              <Text style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: 4 }}>Year</Text>
              <ScrollView 
                style={{ maxHeight: 120 }}
                showsVerticalScrollIndicator={true}
                nestedScrollEnabled={true}
              >
                {years.map((y) => (
                  <TouchableOpacity key={y} onPress={() => setYear(y)} style={{ backgroundColor: year === y ? '#dbeafe' : undefined, padding: 8, borderRadius: 5 }}>
                    <Text style={{ textAlign: 'center', color: year === y ? '#2563eb' : '#22223b' }}>{y}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {/* Month column */}
            <View style={{ flex: 1, marginHorizontal: 4 }}>
              <Text style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: 4 }}>Month</Text>
              <ScrollView 
                style={{ maxHeight: 120 }}
                showsVerticalScrollIndicator={true}
                nestedScrollEnabled={true}
              >
                {availableMonths.map((m) => (
                  <TouchableOpacity key={m} onPress={() => setMonth(m)} style={{ backgroundColor: month === m ? '#dbeafe' : undefined, padding: 8, borderRadius: 5 }}>
                    <Text style={{ textAlign: 'center', color: month === m ? '#2563eb' : '#22223b' }}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {/* Day column */}
            <View style={{ flex: 1 }}>
              <Text style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: 4 }}>Day</Text>
              <ScrollView 
                style={{ maxHeight: 120 }}
                showsVerticalScrollIndicator={true}
                nestedScrollEnabled={true}
              >
                {availableDays.map((d) => (
                  <TouchableOpacity key={d} onPress={() => setDay(d)} style={{ backgroundColor: day === d ? '#dbeafe' : undefined, padding: 8, borderRadius: 5 }}>
                    <Text style={{ textAlign: 'center', color: day === d ? '#2563eb' : '#22223b' }}>{d}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <TouchableOpacity onPress={onClose} style={{ flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#e5e7eb', alignItems: 'center' }}>
              <Text style={{ color: '#64748b' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleConfirm} style={{ flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#2563eb', alignItems: 'center' }}>
              <Text style={{ color: '#fff' }}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const PatientInfoStepper: React.FC<PatientInfoStepperProps> = ({ mode, visible, onSuccess, onClose, onPatientInfoCollected, onNavigateToQueue, initialStep, rescheduleData }) => {
  const insets = useSafeAreaInsets();
  // Core state management
  const [createStep, setCreateStep] = useState<'email' | 'emailConfirmation' | 'searchMatches' | 'patientType' | 'forms' | 'booking' | 'dependentSelection'>(initialStep || 'email');

  const prevVisibleRef = useRef(visible);
  useEffect(() => {
    if (visible && !prevVisibleRef.current && initialStep) {
      setCreateStep(initialStep);
    }
    
    // Handle Reschedule Data Pre-filling
    if (visible && !prevVisibleRef.current && rescheduleData) {
      const patient = rescheduleData.patient || {};
      const doctor = rescheduleData.doctor || {};
      
      const pFN = patient.firstName || patient.first_name || '';
      const pLN = patient.lastName || patient.last_name || '';
      const pEmail = patient.email || '';
      const pPhone = patient.phone || patient.phone_number || '';
      const pDOB = patient.date_of_birth || patient.dateOfBirth || '';
      const pGender = patient.gender || '';
      const pAddress = patient.address || '';
      const pRelationship = (patient.relationship_to_user || patient.relationshipToUser || 'SELF').toUpperCase();
      
      setPatientEmail(pEmail);
      setPatientFirstName(pFN);
      setPatientLastName(pLN);
      setPatientPhone(pPhone);
      setPatientBirthdate(pDOB);
      setPatientGender(pGender);
      setPatientAddress(pAddress);
      setEmailExists(!!pEmail);
      
      if (pRelationship === 'SELF') {
        setAppointmentTarget('SELF');
        setPrimaryFirstName(pFN);
        setPrimaryLastName(pLN);
        setPrimaryPhone(pPhone);
        setPrimaryDOB(pDOB);
        setPrimaryGender(pGender);
        setPrimaryAddress(pAddress);
      } else {
        setAppointmentTarget('DEPENDENT');
        setDepFirstName(pFN);
        setDepLastName(pLN);
        setDepPhone(pPhone);
        setDepDOB(pDOB);
        setDepGender(pGender);
        setDepAddress(pAddress);
        setDepRelationship(pRelationship);
        setSelectedDependentId(patient.id);
        
        // Try to pre-fill primary info if available
        if (patient.primaryUserFirstName || patient.primary_user_first_name) {
          setPrimaryFirstName(patient.primaryUserFirstName || patient.primary_user_first_name);
          setPrimaryLastName(patient.primaryUserLastName || patient.primary_user_last_name);
        }
      }
      
      if (doctor.id || doctor.userId) {
        setSelectedDoctor(doctor);
      }

      // Important: set the ref so BookingFlow knows which existing patient we're using
      lastFetchedPatientRef.current = patient;
      
      setCreateStep('booking');
    }
    
    prevVisibleRef.current = visible;
  }, [visible, initialStep, rescheduleData]);
  const [patientEmail, setPatientEmail] = useState('');
  const [patientFirstName, setPatientFirstName] = useState('');
  const [patientMiddleName, setPatientMiddleName] = useState('');
  const [patientLastName, setPatientLastName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAddress, setPatientAddress] = useState('');
  const [patientGender, setPatientGender] = useState('');
  const [patientBirthdate, setPatientBirthdate] = useState('');
  const [emailExists, setEmailExists] = useState(false);
  const [existingDependents, setExistingDependents] = useState<any[]>([]);
  const [appointmentTarget, setAppointmentTarget] = useState<'SELF' | 'DEPENDENT' | null>(null);
  
  // Primary patient info
  const [primaryFirstName, setPrimaryFirstName] = useState('');
  const [primaryMiddleName, setPrimaryMiddleName] = useState('');
  const [primaryLastName, setPrimaryLastName] = useState('');
  const [primaryPhone, setPrimaryPhone] = useState('');
  const [primaryGender, setPrimaryGender] = useState('');
  const [primaryDOB, setPrimaryDOB] = useState('');
  const [primaryAddress, setPrimaryAddress] = useState('');
  
  // Dependent patient info
  const [depFirstName, setDepFirstName] = useState('');
  const [depMiddleName, setDepMiddleName] = useState('');
  const [depLastName, setDepLastName] = useState('');
  const [depRelationship, setDepRelationship] = useState('SON');
  const [depDOB, setDepDOB] = useState('');
  const [depGender, setDepGender] = useState('');
  const [depPhone, setDepPhone] = useState('');
  const [depAddress, setDepAddress] = useState('');
  
  // Address breakdown
  const [primaryProvince, setPrimaryProvince] = useState('');
  const [primaryCity, setPrimaryCity] = useState('');
  const [primaryBarangay, setPrimaryBarangay] = useState('');
  const [primaryProvinceName, setPrimaryProvinceName] = useState('');
  const [primaryCityName, setPrimaryCityName] = useState('');
  const [primaryBarangayName, setPrimaryBarangayName] = useState('');
  const [depProvince, setDepProvince] = useState('');
  const [depCity, setDepCity] = useState('');
  const [depBarangay, setDepBarangay] = useState('');
  const [depProvinceName, setDepProvinceName] = useState('');
  const [depCityName, setDepCityName] = useState('');
  const [depBarangayName, setDepBarangayName] = useState('');
  
  // Modal states
  const [showPrimaryAddressModal, setShowPrimaryAddressModal] = useState(false);
  const [showDepAddressModal, setShowDepAddressModal] = useState(false);
  const [showPrimaryDatePicker, setShowPrimaryDatePicker] = useState(false);
  const [showDepDatePicker, setShowDepDatePicker] = useState(false);
  const [showGenderModal, setShowGenderModal] = useState<'primary' | 'dep' | null>(null);
  const [showRelationshipModal, setShowRelationshipModal] = useState(false);
  const [expandedField, setExpandedField] = useState<string | null>(null);
  
  // Loading and error states
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailCheckError, setEmailCheckError] = useState<string | null>(null);
  const [searchMatches, setSearchMatches] = useState<any[]>([]);
  
  const depPhoneAutoFilledRef = useRef<boolean>(false);
  
  useEffect(() => {
    if (appointmentTarget === 'DEPENDENT' && primaryPhone) {
      const primaryPhoneTrimmed = (primaryPhone || '').trim();
      if (!primaryPhoneTrimmed || primaryPhoneTrimmed === '0') return;
      
      setDepPhone(prevDepPhone => {
        const depPhoneTrimmed = (prevDepPhone || '').trim();
        
        if (!depPhoneTrimmed) {
          depPhoneAutoFilledRef.current = true;
          return primaryPhoneTrimmed;
        }
        
        if (depPhoneAutoFilledRef.current && primaryPhoneTrimmed.startsWith(depPhoneTrimmed)) {
          return primaryPhoneTrimmed;
        }
        
        if (depPhoneTrimmed === primaryPhoneTrimmed) {
          depPhoneAutoFilledRef.current = true;
          return primaryPhoneTrimmed;
        }
        
        if (!primaryPhoneTrimmed.startsWith(depPhoneTrimmed)) {
          depPhoneAutoFilledRef.current = false;
        }
        
        return prevDepPhone;
      });
    }
  }, [primaryPhone, appointmentTarget]);
  
  useEffect(() => {
    if (appointmentTarget === 'DEPENDENT') {
      const depAddressTrimmed = (depAddress || '').trim();
      const primaryAddressTrimmed = (primaryAddress || '').trim();
      
      if (!depAddressTrimmed && primaryAddressTrimmed) {
        setDepAddress(primaryAddressTrimmed);
        if (primaryProvince && !depProvince) setDepProvince(primaryProvince);
        if (primaryCity && !depCity) setDepCity(primaryCity);
        if (primaryBarangay && !depBarangay) setDepBarangay(primaryBarangay);
        if (primaryProvinceName && !depProvinceName) setDepProvinceName(primaryProvinceName);
        if (primaryCityName && !depCityName) setDepCityName(primaryCityName);
        if (primaryBarangayName && !depBarangayName) setDepBarangayName(primaryBarangayName);
      }
    }
  }, [primaryAddress, primaryProvince, primaryCity, primaryBarangay, primaryProvinceName, primaryCityName, primaryBarangayName, appointmentTarget]);
  
  useEffect(() => {
    if (appointmentTarget === 'DEPENDENT' && depRelationship) {
      setDepGender(prevDepGender => {
        const autoGender = getGenderFromRelationship(depRelationship, primaryGender);
        return autoGender || prevDepGender;
      });
    }
  }, [depRelationship, primaryGender, appointmentTarget]);
  
  // Queue-specific state
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [selectedDependentId, setSelectedDependentId] = useState<string | null>(null);
  
  // Ref for storing last fetched patient data
  const lastFetchedPatientRef = useRef<any>(null);
  
  // Real API integration
  const handleSearchPatient = async () => {
    if (!patientEmail.trim()) {
      setEmailCheckError('Please enter a name or email address.');
      return;
    }

    setIsCheckingEmail(true);
    setEmailCheckError(null);
    
    try {
      const url = getApiUrl(`/patient/check-email?email=${encodeURIComponent(patientEmail)}`);
      const resp = await fetch(url);
      
      if (!resp.ok) {
        throw new Error(`Server error (${resp.status}). Please try again.`);
      }
      
      const data = await resp.json();
      
      if (data.isExactEmail) {
        // Handle exact email match
        if (data.exists) {
          setEmailExists(true);
          setPatientFirstName(data.patient?.firstName || data.patient?.first_name || '');
          setPatientMiddleName(data.patient?.middleName || data.patient?.middle_name || '');
          setPatientLastName(data.patient?.lastName || data.patient?.last_name || '');
          setPatientPhone(data.patient?.phone || '');
          setPatientAddress(data.patient?.address || '');
          setPatientGender(data.patient?.gender || '');
          setPatientBirthdate(data.patient?.date_of_birth || '');
          setExistingDependents(data.dependents || []);
          lastFetchedPatientRef.current = data.patient || {};
          
          if (data.queueStatus && data.queueStatus.joined) {
            Alert.alert(
              'Already in Queue',
              `${data.patient?.firstName || 'This patient'} is already in the queue.`,
              [{ text: 'OK' }]
            );
          }
          setCreateStep('emailConfirmation');
        } else {
          // No such email, proceed to register
          setEmailExists(false);
          setExistingDependents([]);
          setCreateStep('patientType');
        }
      } else {
        // Name search result
        if (data.exists && data.matches && data.matches.length > 0) {
          setSearchMatches(data.matches);
          setCreateStep('searchMatches');
        } else {
          // No matches found, go to registration and pre-fill name
          const parts = patientEmail.trim().split(/\s+/);
          if (parts.length > 0) {
            setPrimaryFirstName(parts[0]);
            if (parts.length > 1) {
              setPrimaryLastName(parts[parts.length - 1]);
              if (parts.length > 2) {
                setPrimaryMiddleName(parts.slice(1, -1).join(' '));
              }
            }
          }
          setAppointmentTarget('SELF');
          setCreateStep('forms');
        }
      }
    } catch (err: any) {
      Alert.alert('Search error', err.message || 'Unable to complete search.');
    } finally {
      setIsCheckingEmail(false);
    }
  };

  const handleSelectMatchingPatient = (patient: any) => {
    // Fill in the data for this existing patient
    setEmailExists(true);
    setPatientFirstName(patient.firstName || patient.first_name || '');
    setPatientMiddleName(patient.middleName || patient.middle_name || '');
    setPatientLastName(patient.lastName || patient.last_name || '');
    setPatientEmail(patient.email || '');
    setPatientPhone(patient.phone || patient.phone_number || '');
    setPatientAddress(patient.address || '');
    setPatientGender(patient.gender || '');
    setPatientBirthdate(patient.date_of_birth || patient.dateOfBirth || '');
    
    // We treat this as a confirmed patient ready for booking
    setAppointmentTarget('SELF');
    lastFetchedPatientRef.current = patient;
    setCreateStep('booking');
  };

  const handleClose = useCallback(() => {
    setCreateStep('email');
    setPatientEmail('');
    setPatientFirstName('');
    setPatientMiddleName('');
    setPatientLastName('');
    setPatientPhone('');
    setPatientAddress('');
    setPatientGender('');
    setPatientBirthdate('');
    setEmailExists(false);
    setExistingDependents([]);
    setAppointmentTarget(null);
    setPrimaryFirstName('');
    setPrimaryLastName('');
    setPrimaryPhone('');
    setPrimaryGender('');
    setPrimaryDOB('');
    setPrimaryAddress('');
    setDepFirstName('');
    setDepLastName('');
    setDepRelationship('SON');
    setDepDOB('');
    setDepGender('');
    setDepPhone('');
    setDepAddress('');
    setEmailCheckError(null);
    onClose();
  }, [onClose, createStep]);

  // Render current step
  const renderCurrentStep = () => {
    switch (createStep) {
      case 'email':
        return (
          <PatientSearch
            value={patientEmail}
            onChange={setPatientEmail}
            onCheck={handleSearchPatient}
            onSkip={() => {
              setPatientEmail('');
              setEmailCheckError(null);
              setEmailExists(false);
              setExistingDependents([]);
              setAppointmentTarget('SELF');
              setCreateStep('forms');
            }}
            loading={isCheckingEmail}
            error={emailCheckError}
          />
        );
      case 'searchMatches':
        return (
          <View style={styles.relationContainer}>
            <View style={styles.relationHeader}>
              <TouchableOpacity onPress={() => setCreateStep('email')} style={styles.backButton}>
                <ArrowLeft size={20} {...({ color: "#64748b" } as any)} />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={styles.relationTitle}>Matching Patients</Text>
                <Text style={styles.relationSubtitle}>Found multiple patients. Select one or register new.</Text>
              </View>
            </View>
            
            <ScrollView style={styles.resultsScroll} contentContainerStyle={{ padding: 20 }}>
              {searchMatches.map((p) => (
                <TouchableOpacity 
                  key={p.id} 
                  style={styles.matchCard}
                  onPress={() => handleSelectMatchingPatient(p)}
                >
                  <View style={styles.matchAvatar}>
                    <Text style={styles.matchAvatarText}>{p.firstName?.[0]}{p.lastName?.[0]}</Text>
                  </View>
                  <View style={styles.matchInfo}>
                    <Text style={styles.matchName}>{p.firstName} {p.lastName}</Text>
                    <Text style={styles.matchDetails}>
                      {p.gender ? (p.gender.charAt(0) + p.gender.slice(1).toLowerCase()) : ''}
                      {p.dateOfBirth ? ` · Age ${calculateAge(p.dateOfBirth)}` : ''}
                    </Text>
                    <Text style={styles.matchAddress} numberOfLines={1}>{p.address || 'No address set'}</Text>
                  </View>
                  <View style={styles.matchSelect}>
                    <Text style={styles.matchSelectText}>Select</Text>
                  </View>
                </TouchableOpacity>
              ))}
              
              <TouchableOpacity 
                style={[styles.matchCard, styles.matchCardNew]}
                onPress={() => {
                  setAppointmentTarget('SELF');
                  setCreateStep('forms');
                }}
              >
                <View style={[styles.matchAvatar, { backgroundColor: '#f1f5f9' }]}>
                  <Text style={[styles.matchAvatarText, { color: '#64748b' }]}>+</Text>
                </View>
                <View style={styles.matchInfo}>
                  <Text style={[styles.matchName, { color: '#64748b' }]}>None of these</Text>
                  <Text style={styles.matchDetails}>Register as a new patient</Text>
                </View>
              </TouchableOpacity>
            </ScrollView>
          </View>
        );
      case 'emailConfirmation':
      case 'patientType':
        return (
          <View style={styles.relationContainer}>
            <View style={styles.relationHeader}>
              <TouchableOpacity onPress={() => setCreateStep('email')} style={styles.backButton}>
                <Text style={styles.backButtonText}>←</Text>
              </TouchableOpacity>
              <Text style={styles.relationTitle}>
                {emailExists ? 'Confirm Patient' : 'Email Not Found'}
              </Text>
            </View>
            
            <ScrollView 
              style={styles.relationContent}
              contentContainerStyle={styles.relationContentContainer}
            >
              {emailExists && (
                <View style={styles.confirmationCard}>
                  <Text style={styles.confirmationText}>
                    We found an existing account for this email:
                  </Text>
                  <View style={styles.patientCard}>
                    <Text style={styles.patientName}>
                      {appointmentTarget === 'DEPENDENT'
                        ? (() => {
                            // If a dependent was selected from existing list
                            if (selectedDependentId) {
                              const selectedDep = existingDependents.find(d => d.id === selectedDependentId);
                              if (selectedDep) {
                                return [selectedDep.first_name, selectedDep.middle_name, selectedDep.last_name].filter(Boolean).join(' ');
                              }
                            }
                            // If a new dependent was created (has dependent form data)
                            if (depFirstName || depLastName) {
                              return [depFirstName, depMiddleName, depLastName].filter(Boolean).join(' ');
                            }
                            // Fallback to primary name
                            return [patientFirstName, patientLastName].filter(Boolean).join(' ');
                          })()
                        : [patientFirstName, patientLastName].filter(Boolean).join(' ')}
                    </Text>
                    <Text style={styles.patientEmail}>{patientEmail}</Text>
                    {(() => {
                      let phoneToShow = null;
                      if (appointmentTarget === 'DEPENDENT') {
                        // If a dependent was selected from existing list
                        if (selectedDependentId) {
                          const selectedDep = existingDependents.find(d => d.id === selectedDependentId);
                          phoneToShow = selectedDep?.phone || depPhone || patientPhone;
                        } else {
                          // If a new dependent was created
                          phoneToShow = depPhone || patientPhone;
                        }
                      } else {
                        phoneToShow = patientPhone;
                      }
                      // Only render if phoneToShow is a non-empty string
                      if (phoneToShow && typeof phoneToShow === 'string' && phoneToShow.trim().length > 0) {
                        return <Text style={styles.patientPhone}>{phoneToShow}</Text>;
                      }
                      return null;
                    })()}
                  </View>
                </View>
              )}
              
              {!emailExists && (
                <View style={styles.notFoundCard}>
                  <Text style={styles.notFoundIcon}>❌</Text>
                  <Text style={styles.notFoundText}>
                    {patientEmail ? `No account exists for: ${patientEmail}` : 'No email provided. Account will not be synced.'}
                  </Text>
                </View>
              )}
              
              <Text style={styles.relationQuestion}>
                {emailExists ? 'Who is this appointment for?' : 'Is this appointment for Self or Dependent?'}
              </Text>
              
              <RelationSelection
                patientName={[patientFirstName, patientLastName].filter(Boolean).join(' ')}
                value={appointmentTarget}
                onChange={(value) => {
                  setAppointmentTarget(value);
                }}
                showLabels={false}
              />
              
                <TouchableOpacity
                style={[
                  styles.continueButton,
                  !appointmentTarget && styles.continueButtonDisabled
                ]}
                  onPress={() => {
                    if (!appointmentTarget) return;
                  
                    if (appointmentTarget === 'SELF') {
                      // For existing email + SELF, go directly to booking/doctor selection
                      if (emailExists) {
                          setCreateStep('booking');
                      } else {
                        // For new email + SELF, go to forms to create primary patient
                        setCreateStep('forms');
                      }
                    } else if (appointmentTarget === 'DEPENDENT') {
                      if (emailExists) {
                        // For existing email + DEPENDENT, show dependent selection
                        setCreateStep('dependentSelection');
                      } else {
                        // For new email + DEPENDENT, go to forms to create primary patient first
                        setCreateStep('forms');
                      }
                    }
                  }}
                disabled={!appointmentTarget}
                >
                <Text style={[
                  styles.continueButtonText,
                  !appointmentTarget && styles.continueButtonTextDisabled
                ]}>
                  Continue
                </Text>
                </TouchableOpacity>
            </ScrollView>
          </View>
        );
      case 'dependentSelection':
        return (
          <View style={styles.dependentSelectionContainer}>
            <View style={styles.dependentSelectionHeader}>
              <TouchableOpacity onPress={() => setCreateStep('emailConfirmation')} style={styles.backButton}>
                <Text style={styles.backButtonText}>←</Text>
              </TouchableOpacity>
              <Text style={styles.dependentSelectionTitle}>Select Dependent</Text>
            </View>
            
            <ScrollView style={styles.dependentSelectionContent}>
              <Text style={styles.dependentSelectionSubtitle}>
                Choose an existing dependent or add a new one
              </Text>
              
              {existingDependents.map((dependent) => (
                <TouchableOpacity
                  key={dependent.id}
                  style={styles.dependentCard}
                  onPress={() => {
                    // Set all dependent fields from the selected dependent
                    setDepFirstName(dependent.first_name || '');
                    setDepMiddleName(dependent.middle_name || '');
                    setDepLastName(dependent.last_name || '');
                    setDepRelationship(dependent.relationship_to_user || '');
                    setDepDOB(dependent.date_of_birth || '');
                    setDepGender(dependent.gender || '');
                    setDepPhone(dependent.phone || '');
                    setDepAddress(dependent.address || '');
                    setSelectedDependentId(dependent.id); // Track selected dependent ID
                    setCreateStep('booking');
                  }}
                >
                  <View style={styles.dependentInfo}>
                    <Text style={styles.dependentIcon}>
                      {getPatientIcon(dependent.relationship_to_user)}
                    </Text>
                    <View style={styles.dependentDetails}>
                      <Text style={styles.dependentName}>
                        {[dependent.first_name, dependent.middle_name, dependent.last_name]
                          .filter(Boolean)
                          .join(' ')}
                      </Text>
                      <Text style={styles.dependentRelationship}>
                        {relationshipLabels[dependent.relationship_to_user as string] || dependent.relationship_to_user}
                      </Text>
                      {dependent.date_of_birth && (
                        <Text style={styles.dependentAge}>
                          {calculateAge(dependent.date_of_birth)} years old
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={styles.selectIndicator}>
                    <Text style={styles.selectArrow}>→</Text>
                  </View>
                </TouchableOpacity>
              ))}
              
              <TouchableOpacity
                style={styles.addDependentButton}
                onPress={() => {
                  const p = lastFetchedPatientRef.current || {};
                  setPrimaryFirstName(p.first_name || '');
                  setPrimaryMiddleName(p.middle_name || '');
                  setPrimaryLastName(p.last_name || '');
                  setPrimaryPhone(p.phone || '');
                  setPrimaryGender(p.gender || '');
                  setPrimaryDOB(p.date_of_birth || '');
                  setPrimaryAddress(p.address || '');
                  setCreateStep('forms');
                }}
              >
                <Text style={styles.addDependentButtonText}>+ Add New Dependent</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        );
      case 'forms':
        return (
          <View style={styles.formsContainer}>
            <View style={styles.formsHeader}>
              <TouchableOpacity
                onPress={() => {
                  if (emailExists && appointmentTarget === 'DEPENDENT') {
                    setCreateStep('dependentSelection');
                  } else if (!patientEmail) {
                    setCreateStep('email');
                  } else if (emailExists) {
                    setCreateStep('emailConfirmation');
                  } else {
                    setCreateStep('patientType');
                  }
                }}
                style={styles.backButton}
              >
                <Text style={styles.backButtonText}>←</Text>
              </TouchableOpacity>
              <Text style={styles.formsTitle}>
                {appointmentTarget === 'SELF' ? 'Primary Patient Information' : 'Dependent Patient Information'}
              </Text>
            </View>
            
            <ScrollView 
              style={styles.formsContent}
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              {(appointmentTarget === 'SELF' || appointmentTarget === 'DEPENDENT') && (
                <PrimaryForm
                  value={{
                    firstName: primaryFirstName,
                    middleName: primaryMiddleName,
                    lastName: primaryLastName,
                    phone: primaryPhone,
                    address: primaryAddress,
                    gender: primaryGender,
                    dateOfBirth: primaryDOB,
                  }}
                  onChange={(updates: any) => {
                    if (updates.firstName !== undefined) setPrimaryFirstName(updates.firstName);
                    if (updates.middleName !== undefined) setPrimaryMiddleName(updates.middleName);
                    if (updates.lastName !== undefined) setPrimaryLastName(updates.lastName);
                    if (updates.phone !== undefined) setPrimaryPhone(updates.phone);
                    if (updates.address !== undefined) setPrimaryAddress(updates.address);
                    if (updates.gender !== undefined) setPrimaryGender(updates.gender);
                    if (updates.dateOfBirth !== undefined) setPrimaryDOB(updates.dateOfBirth);
                  }}
                  onShowGenderSelect={() => setShowGenderModal('primary')}
                  onShowAddressSelect={() => setShowPrimaryAddressModal(true)}
                  onShowDatePicker={() => setShowPrimaryDatePicker(true)}
                  expandedField={expandedField}
                  onExpand={setExpandedField}
                />
              )}
              
              {appointmentTarget === 'DEPENDENT' && (
                <DependentForm
                  value={{
                    firstName: depFirstName,
                    middleName: depMiddleName,
                    lastName: depLastName,
                    phone: depPhone,
                    address: depAddress,
                    gender: depGender,
                    dateOfBirth: depDOB,
                    relationshipToUser: depRelationship,
                  }}
                  onChange={(updates: any) => {
                    if (updates.firstName !== undefined) setDepFirstName(updates.firstName);
                    if (updates.middleName !== undefined) setDepMiddleName(updates.middleName);
                    if (updates.lastName !== undefined) setDepLastName(updates.lastName);
                    if (updates.phone !== undefined) {
                      const newPhone = (updates.phone || '').trim();
                      const primaryPhoneTrimmed = (primaryPhone || '').trim();
                      if (newPhone !== primaryPhoneTrimmed && !primaryPhoneTrimmed.startsWith(newPhone)) {
                        depPhoneAutoFilledRef.current = false;
                      }
                      setDepPhone(updates.phone);
                    }
                    if (updates.address !== undefined) setDepAddress(updates.address);
                    if (updates.gender !== undefined) setDepGender(updates.gender);
                    if (updates.dateOfBirth !== undefined) setDepDOB(updates.dateOfBirth);
                    if (updates.relationshipToUser !== undefined) setDepRelationship(updates.relationshipToUser);
                  }}
                  onShowGenderSelect={() => setShowGenderModal('dep')}
                  onShowAddressSelect={() => setShowDepAddressModal(true)}
                  onShowDatePicker={() => setShowDepDatePicker(true)}
                  onShowRelationshipSelect={() => setShowRelationshipModal(true)}
                  expandedField={expandedField}
                  onExpand={setExpandedField}
                />
              )}
              
              {(() => {
                // Validate required fields
                // For SELF: primary form must have firstName, lastName
                // For DEPENDENT: BOTH primary AND dependent forms must be completely filled
                const isPrimaryValid = appointmentTarget === 'SELF'
                  ? primaryFirstName.trim() && primaryLastName.trim()
                  : appointmentTarget === 'DEPENDENT'
                  ? primaryFirstName.trim() && 
                    primaryLastName.trim() && 
                    primaryPhone.trim() && 
                    primaryGender && 
                    primaryDOB && 
                    primaryAddress.trim()
                  : true;
                
                const isDependentValid = appointmentTarget === 'DEPENDENT'
                  ? depFirstName.trim() && 
                    depLastName.trim() && 
                    depRelationship &&
                    depPhone.trim() &&
                    depGender &&
                    depDOB &&
                    depAddress.trim()
                  : true;
                
                const isValid = isPrimaryValid && isDependentValid;
                
                return (
                  <TouchableOpacity
                    style={[styles.nextButton, !isValid && styles.nextButtonDisabled]}
                    onPress={() => {
                      if (isValid) {
                        setCreateStep('booking');
                      }
                    }}
                    disabled={!isValid}
                  >
                    <Text style={[styles.nextButtonText, !isValid && styles.nextButtonTextDisabled]}>
                      Next - {mode === 'appointment' ? 'Select Doctor & Time' : 'Select Doctor'}
                    </Text>
                  </TouchableOpacity>
                );
              })()}
            </ScrollView>
          </View>
        );
      case 'booking':
        if (mode === 'appointment') {
          const getPatientInfo = () => {
            if (rescheduleData) {
              const p = rescheduleData.patient || {};
              return {
                email: p.email || patientEmail,
                firstName: p.firstName || p.first_name || patientFirstName || primaryFirstName || depFirstName,
                middleName: p.middleName || p.middle_name || patientMiddleName || primaryMiddleName || depMiddleName,
                lastName: p.lastName || p.last_name || patientLastName || primaryLastName || depLastName,
                phone: p.phone || p.phone_number || patientPhone || primaryPhone || depPhone,
                address: p.address || patientAddress || primaryAddress || depAddress,
                gender: p.gender || patientGender || primaryGender || depGender,
                dateOfBirth: p.date_of_birth || p.dateOfBirth || patientBirthdate || primaryDOB || depDOB,
                id: p.id || selectedDependentId,
                relationship: p.relationship_to_user || p.relationshipToUser || depRelationship,
              };
            }
            if (appointmentTarget === 'SELF') {
              if (emailExists) {
                return {
                  email: patientEmail,
                  firstName: patientFirstName,
                  middleName: patientMiddleName,
                  lastName: patientLastName,
                  phone: patientPhone,
                  address: patientAddress,
                  gender: patientGender,
                  dateOfBirth: patientBirthdate,
                  id: lastFetchedPatientRef.current?.id,
                };
              } else {
                return {
                  email: patientEmail,
                  firstName: primaryFirstName,
                  middleName: primaryMiddleName,
                  lastName: primaryLastName,
                  phone: primaryPhone,
                  address: primaryAddress,
                  gender: primaryGender,
                  dateOfBirth: primaryDOB,
                  id: lastFetchedPatientRef.current?.id, // Use searched ID if present
                };
              }
            } else {
              return {
                email: patientEmail,
                firstName: depFirstName,
                middleName: depMiddleName,
                lastName: depLastName,
                phone: depPhone,
                address: depAddress,
                gender: depGender,
                dateOfBirth: depDOB,
                relationship: depRelationship,
                id: selectedDependentId, // Correctly using the tracked dependent ID
              };
            }
          };

          return (
            <BookingFlow
              mode="staff"
              initialPatientInfo={getPatientInfo()}
              appointmentTarget={appointmentTarget || undefined}
              selectedPatient={lastFetchedPatientRef.current}
              primaryPatientInfo={emailExists ? {
                firstName: primaryFirstName || patientFirstName,
                middleName: primaryMiddleName,
                lastName: primaryLastName || patientLastName,
                phone: primaryPhone || patientPhone,
                gender: primaryGender,
                dateOfBirth: primaryDOB,
                address: primaryAddress || patientAddress,
              } : {
                firstName: primaryFirstName,
                middleName: primaryMiddleName,
                lastName: primaryLastName,
                phone: primaryPhone,
                gender: primaryGender,
                dateOfBirth: primaryDOB,
                address: primaryAddress,
              }}
              onBack={() => {
                setCreateStep('forms');
              }}
              onSuccess={() => {
                onSuccess();
              }}
            />
          );
        } else if (mode === 'queue') {
          return (
            <View style={styles.queueFlowContainer}>
              <View style={styles.queueFlowContent}>
                {/* Import and use the patient-side DoctorSelectionScreen */}
                <DoctorSelectionScreen
                  onBack={() => {
                    if (!emailExists) {
                      // For new patients, always go back to the forms step
                      setCreateStep('forms');
                    } else if (appointmentTarget === 'SELF') {
                      // For existing primary patient, go back to confirmation
                      setCreateStep('emailConfirmation');
                    } else if (appointmentTarget === 'DEPENDENT') {
                      // For dependents, check if we were adding a new one or selecting existing
                      if (selectedDependentId) {
                        setCreateStep('dependentSelection');
                      } else {
                        setCreateStep('forms');
                      }
                    } else {
                      setCreateStep('email');
                    }
                  }}
                  onDoctorSelected={doc => {
                    const userId = doc.userid || doc.id;
                    const fixed = {
                      ...doc,
                      user_id: userId,
                      first_name: doc.firstName || doc.first_name || doc.firstname || '',
                      last_name: doc.lastName || doc.last_name || doc.lastname || '',
                    };
                    setSelectedDoctor(fixed);
                    // For queue mode, close modal and navigate to patient queue screen with selected doctor and patient info
                    if (mode === 'queue' && onNavigateToQueue) {
                      // Prepare patient information to pass
                      const target = appointmentTarget || 'SELF';
                      
                      // Get patient data - use existing patient info if email exists, otherwise use form data
                      const existingPatient = lastFetchedPatientRef.current || {};
                      // For both SELF and DEPENDENT, we need primary patient data when email exists
                      const primaryPatientData = emailExists ? {
                        firstName: existingPatient.first_name || patientFirstName || primaryFirstName,
                        middleName: existingPatient.middle_name || patientMiddleName || primaryMiddleName,
                        lastName: existingPatient.last_name || patientLastName || primaryLastName,
                        phone: existingPatient.phone || patientPhone || primaryPhone,
                        gender: existingPatient.gender || patientGender || primaryGender,
                        dateOfBirth: existingPatient.date_of_birth || patientBirthdate || primaryDOB,
                        address: existingPatient.address || patientAddress || primaryAddress,
                      } : {
                        firstName: primaryFirstName,
                        middleName: primaryMiddleName,
                        lastName: primaryLastName,
                        phone: primaryPhone,
                        gender: primaryGender,
                        dateOfBirth: primaryDOB,
                        address: primaryAddress,
                      };
                      
                      // For DEPENDENT: always include dependent info (whether existing or new)
                      const dependentInfo = target === 'DEPENDENT' ? {
                        firstName: depFirstName,
                        lastName: depLastName,
                        middleName: depMiddleName,
                        phone: depPhone,
                        gender: depGender,
                        dateOfBirth: depDOB,
                        address: depAddress,
                        relationship: depRelationship,
                      } : null;
                      
                      const patientInfo = {
                        id: target === 'DEPENDENT' ? (selectedDependentId || (dependentInfo as any)?.id) : (existingPatient.id || (primaryPatientData as any)?.id),
                        patientId: target === 'DEPENDENT' ? (selectedDependentId || (dependentInfo as any)?.id) : (existingPatient.id || (primaryPatientData as any)?.id),
                        email: patientEmail,
                        target: target,
                        ...primaryPatientData,
                        dependentId: target === 'DEPENDENT' && emailExists ? selectedDependentId : null,
                        dependentInfo: dependentInfo,
                      };
                      
                      onNavigateToQueue(fixed, patientInfo);
                    }
                  }}
                />
              </View>
            </View>
          );
        }
        return null;
      default:
        return null;
    }
  };

  // For appointment mode and queue mode, render BookingFlow / Doctor Selection full screen
  if (visible && createStep === 'booking') {
    if (mode === 'appointment') {
      return (
        <View style={{ 
          flex: 1, 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          right: 0, 
          bottom: 0, 
          zIndex: 1000, 
          backgroundColor: '#F9FAFB',
          paddingTop: Platform.OS !== 'web' ? insets.top : 0,
          paddingBottom: Platform.OS !== 'web' ? insets.bottom : 0,
        }}>

          {renderCurrentStep()}
        </View>
      );
    } else if (mode === 'queue') {
      return (
        <View style={{ 
          flex: 1, 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          right: 0, 
          bottom: 0, 
          zIndex: 1000, 
          backgroundColor: '#f8fafc',
          paddingTop: Platform.OS !== 'web' ? 0 : 0,
        }}>
          {renderCurrentStep()}
        </View>
      );
    }
  }
  
  // For queue mode and appointment mode early steps (email, forms, etc), use modal
  if (!visible) {
    return null;
  }

  return (
    <Modal 
      visible={true}
      animationType="slide" 
      transparent={true} 
      onRequestClose={() => {
        if (createStep === 'booking') {
          setCreateStep('forms');
        } else {
          handleClose();
        }
      }}
    >
      <View style={styles.modalOverlayContainer}>
      <TouchableOpacity 
          style={styles.modalOverlayBackdrop}
        activeOpacity={1} 
        onPress={handleClose}
        />
        <View style={styles.modalContentWrapper}>
        <KeyboardAvoidingView
            style={[
              styles.modalContent,
              createStep === 'booking' && styles.modalContentBooking
            ]}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
          pointerEvents="box-none"
        >
          <View 
              style={[
                styles.modalContentInner,
                createStep === 'email' && styles.modalContentInnerEmail,
                createStep === 'searchMatches' && styles.modalContentInnerSearchMatches,
                (createStep === 'patientType' || createStep === 'emailConfirmation') && styles.modalContentInnerPatientType,
                createStep === 'forms' && styles.modalContentInnerForms,
                createStep === 'dependentSelection' && styles.modalContentInnerDependentSelection,
                createStep === 'booking' && styles.modalContentInnerBooking
              ]}
            pointerEvents="auto"
          >
            {renderCurrentStep()}
          </View>
        </KeyboardAvoidingView>
        </View>
      </View>
      
      {/* Address Modals */}
      <Modal visible={showPrimaryAddressModal} transparent onRequestClose={() => setShowPrimaryAddressModal(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <PhilippineAddressSelector
              onAddressChange={(addr: any) => {
                setPrimaryProvince(addr.province);
                setPrimaryCity(addr.city);
                setPrimaryBarangay(addr.barangay);
                setPrimaryProvinceName(addr.provinceName || '');
                setPrimaryCityName(addr.cityName || '');
                setPrimaryBarangayName(addr.barangayName || '');
                const newAddr = `${addr.barangayName || ''}, ${addr.cityName || ''}, ${addr.provinceName || ''}`;
                setPrimaryAddress(newAddr);
              }}
              initialAddress={{ province: primaryProvince, city: primaryCity, barangay: primaryBarangay, region: '' }}
              initialAddressNames={{ provinceName: primaryProvinceName, cityName: primaryCityName, barangayName: primaryBarangayName }}
            />
            <TouchableOpacity style={styles.modalSaveButton} onPress={() => setShowPrimaryAddressModal(false)}>
              <Text style={styles.modalSaveButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      
      <Modal visible={showDepAddressModal} transparent onRequestClose={() => setShowDepAddressModal(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <PhilippineAddressSelector
              onAddressChange={(addr: any) => {
                setDepProvince(addr.province);
                setDepCity(addr.city);
                setDepBarangay(addr.barangay);
                setDepProvinceName(addr.provinceName || '');
                setDepCityName(addr.cityName || '');
                setDepBarangayName(addr.barangayName || '');
                setDepAddress(`${addr.barangayName || ''}, ${addr.cityName || ''}, ${addr.provinceName || ''}`);
              }}
              initialAddress={{ province: depProvince, city: depCity, barangay: depBarangay, region: '' }}
              initialAddressNames={{ provinceName: depProvinceName, cityName: depCityName, barangayName: depBarangayName }}
            />
            <TouchableOpacity style={styles.modalSaveButton} onPress={() => setShowDepAddressModal(false)}>
              <Text style={styles.modalSaveButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Gender Modal */}
      <Modal 
        visible={!!showGenderModal} 
        transparent 
        animationType="slide" 
        onRequestClose={() => setShowGenderModal(null)}
        presentationStyle="overFullScreen"
      >
        <View style={styles.genderModalBg}>
          <View style={styles.genderModalCard}>
            <Text style={styles.genderModalTitle}>Select Gender</Text>
            {genderOptions.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.genderModalBtn,
                  ((showGenderModal === 'primary' && primaryGender === opt.value) || (showGenderModal === 'dep' && depGender === opt.value)) && styles.genderModalBtnSelected
                ]}
                onPress={() => {
                  if (showGenderModal === 'primary') {
                    setPrimaryGender(opt.value);
                  } else {
                    setDepGender(opt.value);
                  }
                  setShowGenderModal(null);
                }}
              >
                <Text style={[
                  styles.genderModalBtnText,
                  ((showGenderModal === 'primary' && primaryGender === opt.value) || (showGenderModal === 'dep' && depGender === opt.value)) && styles.genderModalBtnTextSelected
                ]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.genderModalCancel} onPress={() => setShowGenderModal(null)}>
              <Text style={styles.genderModalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Relationship Modal */}
      <Modal 
        visible={showRelationshipModal} 
        transparent 
        animationType="slide" 
        onRequestClose={() => setShowRelationshipModal(false)}
        presentationStyle="overFullScreen"
      >
        <View style={styles.genderModalBg}>
          <View style={styles.genderModalCard}>
            <Text style={styles.genderModalTitle}>Select Relationship</Text>
            <ScrollView 
              style={{ maxHeight: '70%' }}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
            >
            {relationshipOptions.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.genderModalBtn,
                  depRelationship === opt.value && styles.genderModalBtnSelected
                ]}
                onPress={() => {
                  setDepRelationship(opt.value);
                    const autoGender = getGenderFromRelationship(opt.value, primaryGender);
                    if (autoGender) setDepGender(autoGender);
                  setShowRelationshipModal(false);
                }}
              >
                <Text style={[
                  styles.genderModalBtnText,
                  depRelationship === opt.value && styles.genderModalBtnTextSelected
                ]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
            </ScrollView>
            <TouchableOpacity style={styles.genderModalCancel} onPress={() => setShowRelationshipModal(false)}>
              <Text style={styles.genderModalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Date Picker for Primary */}
            <DatePickerModal
              visible={showPrimaryDatePicker}
              initialDate={primaryDOB}
              onClose={() => setShowPrimaryDatePicker(false)}
              onConfirm={(date) => {
                setPrimaryDOB(date);
                setShowPrimaryDatePicker(false);
              }}
            />
      
      {/* Date Picker for Dependent */}
            <DatePickerModal
              visible={showDepDatePicker}
              initialDate={depDOB}
              onClose={() => setShowDepDatePicker(false)}
              onConfirm={(date) => {
                setDepDOB(date);
                setShowDepDatePicker(false);
              }}
            />

    </Modal>
  );
};

const styles = StyleSheet.create({
  dependentSelectionContainer: {
    flex: 1,
  },
  dependentSelectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    marginBottom: 8,
  },
  dependentSelectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  dependentSelectionContent: {
    flex: 1,
    padding: 16,
    paddingBottom: 100,
  },
  dependentSelectionSubtitle: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 16,
  },
  dependentCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  dependentInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dependentIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  dependentDetails: {
    flex: 1,
  },
  dependentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  dependentRelationship: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 2,
  },
  dependentAge: {
    fontSize: 12,
    color: '#94a3b8',
  },
  selectIndicator: {
    marginLeft: 12,
  },
  selectArrow: {
    fontSize: 18,
    color: '#0f172a',
  },
  addDependentButton: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  addDependentButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  formsContainer: {
    flex: 1,
  },
  formsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    marginBottom: 8,
  },
  formsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  formsContent: {
    flex: 1,
    padding: 16,
    paddingBottom: 100,
  },
  nextButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  nextButtonDisabled: {
    backgroundColor: '#94a3b8',
    opacity: 0.6,
    elevation: 0,
    shadowOpacity: 0,
  },
  nextButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  nextButtonTextDisabled: {
    color: '#e2e8f0',
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  backButtonText: {
    fontSize: 20,
    fontWeight: '500',
    color: '#2563eb',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: '95%',
    maxWidth: 440,
    maxHeight: '85%',
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  modalSaveButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  modalSaveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  genderModalBg: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10000,
    elevation: 10000,
  },
  genderModalCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: '90%',
    maxWidth: 380,
    maxHeight: '70%',
    padding: 24,
    zIndex: 10001,
    elevation: 10001,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
  },
  genderModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
    textAlign: 'center',
  },
  genderModalBtn: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  genderModalBtnSelected: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  genderModalBtnText: {
    fontSize: 16,
    color: '#1e293b',
    textAlign: 'center',
  },
  genderModalBtnTextSelected: {
    color: 'white',
    fontWeight: '600',
  },
  genderModalCancel: {
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  genderModalCancelText: {
    fontSize: 16,
    color: '#64748b',
  },
  relationContainer: {
    flex: 1,
    backgroundColor: 'white',
    width: '100%',
    minHeight: 380,
  },
  relationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  relationTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
  },
  relationSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  resultsScroll: {
    flex: 1,
  },
  matchCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  matchCardNew: {
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    elevation: 0,
    shadowOpacity: 0,
  },
  matchAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#dbeafe',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  matchAvatarText: {
    color: '#2563eb',
    fontSize: 16,
    fontWeight: '700',
  },
  matchInfo: {
    flex: 1,
  },
  matchName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  matchDetails: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 2,
  },
  matchAddress: {
    fontSize: 12,
    color: '#94a3b8',
  },
  matchSelect: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#f1f5f9',
  },
  matchSelectText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563eb',
  },
  relationContent: {
    flex: 1,
    padding: 14,
    paddingTop: 10,
    paddingBottom: 12,
  },
  relationContentContainer: {
    flexGrow: 1,
    paddingBottom: 8,
  },
  confirmationCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  confirmationText: {
    fontSize: 13,
    color: '#475569',
    marginBottom: 8,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  patientCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  patientName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 3,
  },
  patientEmail: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 2,
  },
  patientPhone: {
    fontSize: 14,
    color: '#64748b',
  },
  notFoundCard: {
    backgroundColor: '#fef2f2',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#fecaca',
    alignItems: 'center',
  },
  notFoundIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  notFoundText: {
    fontSize: 13,
    color: '#DC2626',
    textAlign: 'center',
    fontWeight: '500',
  },
  relationQuestion: {
    fontSize: 15,
    color: '#1e293b',
    marginBottom: 10,
    fontWeight: '600',
  },
  continueButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  continueButtonDisabled: {
    backgroundColor: '#94a3b8',
    opacity: 0.6,
    shadowOpacity: 0,
    elevation: 0,
  },
  continueButtonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  continueButtonTextDisabled: {
    color: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
    textAlign: 'center',
  },
  // Queue flow styles
  queueFlowContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  queueFlowHeader: {
    display: 'none',
  },
  queueFlowContent: {
    flex: 1,
    padding: 0,
  },
  queueFlowSubtitle: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalOverlayContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalOverlayBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContentWrapper: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Platform.OS === 'web' ? 20 : 0,
  },
  modalContent: {
    width: Platform.OS === 'web' ? '100%' : '95%',
    maxWidth: 500,
    maxHeight: Platform.OS === 'web' ? '80%' : '85%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContentBooking: {
    width: Platform.OS === 'web' ? '90%' : '95%',
    maxWidth: 900,
    maxHeight: Platform.OS === 'web' ? '95%' : '95%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContentInner: {
    width: Platform.OS === 'web' ? '100%' : '95%',
    maxWidth: 500,
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
    maxHeight: Platform.OS === 'web' ? '80%' : '85%',
    minHeight: Platform.OS === 'web' ? 300 : 400,
  },
  modalContentInnerEmail: {
    maxWidth: 420,
    minHeight: Platform.OS === 'web' ? 200 : 220,
    maxHeight: 'auto',
  },
  modalContentInnerPatientType: {
    maxWidth: 480,
    minHeight: Platform.OS === 'web' ? 440 : 470,
    maxHeight: Platform.OS === 'web' ? '85%' : '88%',
  },
  modalContentInnerForms: {
    maxWidth: 500,
    minHeight: Platform.OS === 'web' ? 550 : 600,
    maxHeight: Platform.OS === 'web' ? '90%' : '92%',
  },
  modalContentInnerDependentSelection: {
    maxWidth: 500,
    minHeight: Platform.OS === 'web' ? 550 : 600,
    maxHeight: Platform.OS === 'web' ? '90%' : '92%',
  },
  modalContentInnerSearchMatches: {
    maxWidth: 500,
    minHeight: Platform.OS === 'web' ? 450 : 500,
    maxHeight: Platform.OS === 'web' ? '85%' : '88%',
  },
  modalContentInnerBooking: {
    maxWidth: Platform.OS === 'web' ? 900 : '95%',
    minHeight: Platform.OS === 'web' ? 700 : '90%',
    maxHeight: Platform.OS === 'web' ? '95%' : '95%',
    width: Platform.OS === 'web' ? '90%' : '100%',
  },
});

export { PatientInfoStepper };
