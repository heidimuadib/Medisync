import React, { useState, useEffect } from 'react';
import {
  Drawer,
  Box,
  TextField,
  MenuItem,
  Button,
  Typography,
  Alert,
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  FormControl,
  InputLabel,
  Select,
  FormHelperText,
  Paper,
} from '@mui/material';
import { appointmentService } from '../../../services/appointment.service';
import { StaffAppointmentCreationPayload } from '../../../types/appointment.types';
import { queueService, StaffQueueCreationPayload } from '../../../services/queue.service';
import api from '../../../services/api';
import PhilippineAddressSelector, { AddressValue } from '../../adminuser/Ui/PhilippineAddressSelector';
import axios from 'axios';
import DatePicker from './DatePicker';
import GenderSelect from './GenderSelect';
import PatientDetailCard from './PatientDetailCard';
import PrimaryPatientForm from './PrimaryPatientForm';
import DependentForm from './DependentForm';
import DependentSelector from './DependentSelector';
import ConfirmStep from './ConfirmStep';
import { useDobDateHelpers, useAppointmentDateHelpers, getDaysInMonth } from '../hooks/useDateHelpers';

interface DoctorSummary {
  id: string;
  first_name: string;
  last_name: string;
}

const PSGC_API = 'https://psgc.gitlab.io/api';

interface ManualBookingDrawerProps {
  open: boolean;
  onClose: () => void;
  doctors: DoctorSummary[];
  onSuccess?: () => void;
  mode?: 'appointment' | 'queueing'; // New prop to distinguish between appointment and queueing
}

type BookingStep = 'patient' | 'appointment' | 'confirm';

export default function ManualBookingDrawer({
  open,
  onClose,
  doctors,
  onSuccess,
  mode = 'appointment', // Default to appointment mode
}: ManualBookingDrawerProps) {
  const [currentStep, setCurrentStep] = useState<BookingStep>('patient');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Patient info
  const [patientEmail, setPatientEmail] = useState('');
  const [target, setTarget] = useState<'SELF' | 'DEPENDENT' | ''>('');

  // Email check results
  const [emailChecked, setEmailChecked] = useState(false);
  const [emailExists, setEmailExists] = useState<boolean | null>(null);
  const [existingPatient, setExistingPatient] = useState<any | null>(null);
  const [existingDependents, setExistingDependents] = useState<any[]>([]);
  const [selectedDependentId, setSelectedDependentId] = useState<string>('');
  const [createNewDependent, setCreateNewDependent] = useState<boolean>(false);

  // Queue check results (for queueing mode only)
  const [queueChecked, setQueueChecked] = useState(false);
  const [patientInQueue, setPatientInQueue] = useState<{ inQueue: boolean; queueEntry?: any } | null>(null);

  // Primary patient info (for SELF or primary user for DEPENDENT)
  const [primaryFirstName, setPrimaryFirstName] = useState('');
  const [primaryLastName, setPrimaryLastName] = useState('');
  const [primaryPhone, setPrimaryPhone] = useState('');
  const [primaryGender, setPrimaryGender] = useState('');
  const [primaryDob, setPrimaryDob] = useState('');
  const [primaryDobYear, setPrimaryDobYear] = useState<number>(new Date().getFullYear() - 25);
  const [primaryDobMonth, setPrimaryDobMonth] = useState<number>(1);
  const [primaryDobDay, setPrimaryDobDay] = useState<number>(1);
  const [primaryAddressParts, setPrimaryAddressParts] = useState<AddressValue>({});

  // Dependent info (only for DEPENDENT)
  const [dependentFirstName, setDependentFirstName] = useState('');
  const [dependentLastName, setDependentLastName] = useState('');
  const [dependentGender, setDependentGender] = useState('');
  const [dependentDob, setDependentDob] = useState('');
  const [dependentDobYear, setDependentDobYear] = useState<number>(new Date().getFullYear() - 25);
  const [dependentDobMonth, setDependentDobMonth] = useState<number>(1);
  const [dependentDobDay, setDependentDobDay] = useState<number>(1);
  const [dependentRelationship, setDependentRelationship] = useState('');
  const [dependentPhone, setDependentPhone] = useState('');
  const [dependentAddressParts, setDependentAddressParts] = useState<AddressValue>({});
  const [dependentAutoAddress, setDependentAutoAddress] = useState<string>('');

  // Appointment info
  const [doctorId, setDoctorId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentYear, setAppointmentYear] = useState<number>(new Date().getFullYear());
  const [appointmentMonth, setAppointmentMonth] = useState<number>(new Date().getMonth() + 1);
  const [appointmentDay, setAppointmentDay] = useState<number>(new Date().getDate());
  const [reasonForVisit, setReasonForVisit] = useState('');

  // Reset form when drawer closes
  useEffect(() => {
    if (!open) {
      setCurrentStep('patient');
      setError(null);
      setPatientEmail('');
      setTarget('');
      setEmailChecked(false);
      setEmailExists(null);
      setExistingPatient(null);
      setExistingDependents([]);
      setSelectedDependentId('');
      setCreateNewDependent(false);
      setQueueChecked(false);
      setPatientInQueue(null);
      setPrimaryFirstName('');
      setPrimaryLastName('');
      setPrimaryPhone('');
      setPrimaryGender('');
      setPrimaryDob('');
      const resetDate = new Date();
      setPrimaryDobYear(resetDate.getFullYear() - 25);
      setPrimaryDobMonth(1);
      setPrimaryDobDay(1);

      setDependentFirstName('');
      setDependentLastName('');
      setDependentGender('');
      setDependentDob('');
      setDependentDobYear(resetDate.getFullYear() - 25);
      setDependentDobMonth(1);
      setDependentDobDay(1);
      setDependentRelationship('');
      setDependentPhone('');

      setDependentAddressParts({});
      setDependentAutoAddress('');
      setPrimaryAddressParts({});
      setDoctorId('');
      setAppointmentDate('');
      const today = new Date();
      setAppointmentYear(today.getFullYear());
      setAppointmentMonth(today.getMonth() + 1);
      setAppointmentDay(today.getDate());
      setReasonForVisit('');
    }
  }, [open]);

  // Auto-check email when email changes (debounced)
  useEffect(() => {
    const email = patientEmail.trim();

    // Reset state when email is cleared
    if (!email) {
      setEmailChecked(false);
      setEmailExists(null);
      setExistingPatient(null);
      setExistingDependents([]);
      setSelectedDependentId('');
      setCreateNewDependent(false);
      setTarget('');
      setQueueChecked(false);
      setPatientInQueue(null);
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailChecked(false);
      setEmailExists(null);
      setExistingPatient(null);
      setExistingDependents([]);
      setQueueChecked(false);
      setPatientInQueue(null);
      return;
    }

    // Debounce: wait 500ms after user stops typing
    const timeoutId = setTimeout(async () => {
      try {
        setLoading(true);
        setError(null);
        setEmailChecked(false);
        setEmailExists(null);
        setExistingPatient(null);
        setExistingDependents([]);
        setSelectedDependentId('');
        setCreateNewDependent(false);
        setQueueChecked(false);
        setPatientInQueue(null);

        // Check email first
        const { data } = await api.get('/patient/check-email', { params: { email } });
        const exists = !!data?.exists;
        setEmailExists(exists);
        setEmailChecked(true);
        if (exists) {
          setExistingPatient(data.patient || null);
          setExistingDependents(Array.isArray(data.dependents) ? data.dependents : []);
          // If dependents exist, default to selecting existing list (no auto select)
          if ((data.dependents || []).length > 0) {
            setCreateNewDependent(false);
          } else {
            setCreateNewDependent(true);
          }
          // Prefill for dependent creation: phone/address
          if ((data.patient?.phone_number || data.patient?.phone) && !dependentPhone) {
            setDependentPhone(data.patient.phone_number || data.patient.phone);
          }
          if (data.patient?.address) {
            setDependentAutoAddress(data.patient.address);
          }
        }

        // Check if patient is in queue (only for queueing mode)
        if (mode === 'queueing') {
          try {
            const queueCheck = await queueService.checkPatientInQueue(email);
            setPatientInQueue(queueCheck);
            setQueueChecked(true);

            if (queueCheck.inQueue && queueCheck.queueEntry) {
              const entry = queueCheck.queueEntry;
              const queueNumber = entry.queueNumber;
              const status = entry.status;
              const doctorName = `${entry.doctor.firstName} ${entry.doctor.lastName}`.trim();
              setError(
                `⚠️ This patient is already in the queue! Queue #${queueNumber} - Status: ${status.replace(/_/g, ' ')} - Doctor: ${doctorName}. Please check the queue list.`
              );
            }
          } catch (queueError) {
            console.error('Error checking queue status:', queueError);
            setQueueChecked(true);
            setPatientInQueue({ inQueue: false });
          }
        }
      } catch (e: any) {
        setError(e?.message || 'Failed to check email.');
        setEmailChecked(true);
        setEmailExists(false);
        setQueueChecked(false);
        setPatientInQueue(null);
      } finally {
        setLoading(false);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [patientEmail, mode]);

  // Auto set gender from relationship (can be overridden by user)
  useEffect(() => {
    if (!dependentRelationship) return;
    const rel = String(dependentRelationship).toUpperCase();
    const map: Record<string, string> = {
      SON: 'MALE',
      DAUGHTER: 'FEMALE',
      BROTHER: 'MALE',
      SISTER: 'FEMALE',
      FATHER: 'MALE',
      MOTHER: 'FEMALE',
      HUSBAND: 'MALE',
      WIFE: 'FEMALE',
      UNCLE: 'MALE',
      AUNT: 'FEMALE',
      GRANDFATHER: 'MALE',
      GRANDMOTHER: 'FEMALE',
    };
    const g = map[rel];
    if (g) setDependentGender(g);
  }, [dependentRelationship]);

  // Auto-fill address dropdown when dependentAutoAddress is set
  useEffect(() => {
    if (!dependentAutoAddress || !emailExists || !createNewDependent) return;

    const parseAndResolveAddress = async () => {
      try {
        // Parse address: "Halapitan, La Paz, Agusan Del Sur"
        const parts = dependentAutoAddress.split(',').map(p => p.trim());
        if (parts.length < 3) return;

        const [barangayName, cityName, provinceName] = parts;

        // Step 1: Find province
        const { data: provinces } = await axios.get(`${PSGC_API}/provinces/`);
        const province = provinces.find((p: any) =>
          p.name.toUpperCase() === provinceName.toUpperCase() ||
          p.name.toUpperCase().includes(provinceName.toUpperCase())
        );
        if (!province) return;

        // Step 2: Find city/municipality
        const { data: cities } = await axios.get(`${PSGC_API}/provinces/${province.code}/cities-municipalities/`);
        const city = cities.find((c: any) =>
          c.name.toUpperCase() === cityName.toUpperCase() ||
          c.name.toUpperCase().includes(cityName.toUpperCase())
        );
        if (!city) return;

        // Step 3: Find barangay
        const { data: barangays } = await axios.get(`${PSGC_API}/cities-municipalities/${city.code}/barangays/`);
        const barangay = barangays.find((b: any) =>
          b.name.toUpperCase() === barangayName.toUpperCase() ||
          b.name.toUpperCase().includes(barangayName.toUpperCase())
        );
        if (!barangay) return;

        // Step 4: Set the address parts
        setDependentAddressParts({
          province: province.code,
          city: city.code,
          barangay: barangay.code,
          addressString: dependentAutoAddress,
        });
      } catch (error) {
        console.error('Error resolving address:', error);
      }
    };

    parseAndResolveAddress();
  }, [dependentAutoAddress, emailExists, createNewDependent]);

  // Update appointmentDate when year, month, or day changes
  useEffect(() => {
    if (appointmentYear != null && appointmentMonth != null && appointmentDay != null) {
      const dateStr = `${appointmentYear}-${String(appointmentMonth).padStart(2, '0')}-${String(appointmentDay).padStart(2, '0')}`;
      setAppointmentDate(dateStr);
    }
  }, [appointmentYear, appointmentMonth, appointmentDay]);

  // Date helpers
  const appointmentDateHelpers = useAppointmentDateHelpers(appointmentYear, appointmentMonth);
  const primaryDobHelpers = useDobDateHelpers(primaryDobYear, primaryDobMonth, primaryDobDay);
  const dependentDobHelpers = useDobDateHelpers(dependentDobYear, dependentDobMonth, dependentDobDay);

  // Adjust appointment day if it exceeds available days
  useEffect(() => {
    const maxDays = getDaysInMonth(appointmentMonth, appointmentYear);
    if (appointmentDay > maxDays) {
      setAppointmentDay(maxDays);
    }
    const today = new Date();
    if (appointmentYear === today.getFullYear() && appointmentMonth === today.getMonth() + 1) {
      if (appointmentDay < today.getDate()) {
        setAppointmentDay(today.getDate());
      }
    }
  }, [appointmentMonth, appointmentYear, appointmentDay]);

  // Update DOB strings when year, month, or day changes
  useEffect(() => {
    if (primaryDobYear > 0 && primaryDobMonth > 0 && primaryDobDay > 0) {
      const dateStr = `${primaryDobYear}-${String(primaryDobMonth).padStart(2, '0')}-${String(primaryDobDay).padStart(2, '0')}`;
      setPrimaryDob(dateStr);
    }
  }, [primaryDobYear, primaryDobMonth, primaryDobDay]);

  useEffect(() => {
    if (dependentDobYear > 0 && dependentDobMonth > 0 && dependentDobDay > 0) {
      const dateStr = `${dependentDobYear}-${String(dependentDobMonth).padStart(2, '0')}-${String(dependentDobDay).padStart(2, '0')}`;
      setDependentDob(dateStr);
    }
  }, [dependentDobYear, dependentDobMonth, dependentDobDay]);

  // Adjust DOB days if they exceed available days
  useEffect(() => {
    const maxDays = getDaysInMonth(primaryDobMonth, primaryDobYear);
    if (primaryDobDay > maxDays) {
      setPrimaryDobDay(maxDays);
    }
    const today = new Date();
    if (primaryDobYear === today.getFullYear() && primaryDobMonth === today.getMonth() + 1 && primaryDobDay > today.getDate()) {
      setPrimaryDobDay(today.getDate());
    }
  }, [primaryDobMonth, primaryDobYear, primaryDobDay]);

  useEffect(() => {
    const maxDays = getDaysInMonth(dependentDobMonth, dependentDobYear);
    if (dependentDobDay > maxDays) {
      setDependentDobDay(maxDays);
    }
    const today = new Date();
    if (dependentDobYear === today.getFullYear() && dependentDobMonth === today.getMonth() + 1 && dependentDobDay > today.getDate()) {
      setDependentDobDay(today.getDate());
    }
  }, [dependentDobMonth, dependentDobYear, dependentDobDay]);

  const handleNext = () => {
    if (currentStep === 'patient') {
      // Email is mandatory
      if (!patientEmail.trim()) {
        setError('Patient email is required');
        return;
      }
      // Wait for email check to complete if still checking
      if (loading) {
        setError('Please wait while we check the email...');
        return;
      }
      if (!emailChecked) {
        setError('Please wait for email validation to complete.');
        return;
      }
      // Block if patient is already in queue (queueing mode only)
      if (mode === 'queueing') {
        if (!queueChecked) {
          setError('Please wait for queue status check to complete');
          return;
        }
        if (patientInQueue?.inQueue === true) {
          setError('Cannot proceed: Patient is already in the queue. Please check the queue list.');
          return;
        }
      }
      if (!target) {
        setError('Please select who the appointment is for (Primary or Dependent).');
        return;
      }

      // Validation matrix based on target and email existence
      if (target === 'SELF') {
        // If email exists, we can proceed without collecting names again
        if (!emailExists) {
          // Need primary names at minimum
          if (!primaryFirstName.trim() || !primaryLastName.trim()) {
            setError('First name and last name are required for the primary patient.');
            return;
          }
        }
      } else if (target === 'DEPENDENT') {
        if (emailExists) {
          // If dependents exist and user chooses existing, ensure one is selected
          if (!createNewDependent && existingDependents.length > 0) {
            if (!selectedDependentId) {
              setError('Please select an existing dependent or choose to add a new one.');
              return;
            }
          } else {
            // Creating a new dependent when email exists - require dependent fields
            const missingFields = [];
            if (!dependentFirstName.trim()) missingFields.push('First Name');
            if (!dependentLastName.trim()) missingFields.push('Last Name');
            if (!dependentRelationship.trim()) missingFields.push('Relationship');
            if (!dependentGender) missingFields.push('Gender');
            if (!dependentDob) missingFields.push('Date of Birth');

            if (missingFields.length > 0) {
              setError(`Missing dependent information: ${missingFields.join(', ')}`);
              return;
            }
            // Primary names not strictly required if a primary exists already
          }
        } else {
          // Email does not exist - require both primary and dependent forms
          if (!primaryFirstName.trim() || !primaryLastName.trim()) {
            setError('Primary user first name and last name are required.');
            return;
          }
          
          const missingFields = [];
          if (!dependentFirstName.trim()) missingFields.push('First Name');
          if (!dependentLastName.trim()) missingFields.push('Last Name');
          if (!dependentRelationship.trim()) missingFields.push('Relationship');
          if (!dependentGender) missingFields.push('Gender');
          if (!dependentDob) missingFields.push('Date of Birth');

          if (missingFields.length > 0) {
            setError(`Missing dependent information: ${missingFields.join(', ')}`);
            return;
          }
        }
      }
      setCurrentStep('appointment');
    } else if (currentStep === 'appointment') {
      if (!doctorId) {
        setError('Doctor is required');
        return;
      }
      if (mode === 'appointment' && !appointmentDate) {
        setError('Appointment date is required');
        return;
      }
      setCurrentStep('confirm');
    }
    setError(null);
  };

  const handleBack = () => {
    if (currentStep === 'confirm') {
      setCurrentStep('appointment');
    } else if (currentStep === 'appointment') {
      setCurrentStep('patient');
    }
    setError(null);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    try {
      // Resolve primary guardian info (align with mobile flow)
      const resolvedPrimaryFirst = (emailExists && existingPatient ? (existingPatient.first_name || existingPatient.firstName) : primaryFirstName || '').trim();
      const resolvedPrimaryLast = (emailExists && existingPatient ? (existingPatient.last_name || existingPatient.lastName) : primaryLastName || '').trim();
      const resolvedPrimaryPhone = (emailExists && existingPatient ? (existingPatient.phone_number || existingPatient.phone) : primaryPhone || '').trim();
      const resolvedPrimaryGender = (emailExists && existingPatient ? (existingPatient.gender || '') : (primaryGender || '')).trim();
      const resolvedPrimaryDob = (emailExists && existingPatient ? (existingPatient.date_of_birth || existingPatient.dateOfBirth || '') : (primaryDob || '')).toString();
      const resolvedPrimaryAddress = (emailExists && existingPatient ? (existingPatient.address || '') : (primaryAddressParts.addressString || '')).toString();

      if (mode === 'queueing') {
        // Double-check if patient is already in queue (in case they were added after email check)
        if (patientInQueue?.inQueue && patientInQueue?.queueEntry) {
          const entry = patientInQueue.queueEntry;
          const queueNumber = entry.queueNumber;
          const status = entry.status;
          const doctorName = `${entry.doctor.firstName} ${entry.doctor.lastName}`.trim();
          setError(
            `⚠️ This patient is already in the queue! Queue #${queueNumber} - Status: ${status.replace(/_/g, ' ')} - Doctor: ${doctorName}. Please check the queue list.`
          );
          setLoading(false);
          return;
        }

        // Queueing mode: use queue service
        const queuePayload: StaffQueueCreationPayload = {
          patientEmail: patientEmail.trim(),
          reasonForVisit: reasonForVisit.trim() || 'Walk-in consultation',
          doctorId: doctorId, // user_id of doctor
          target: (target as 'SELF' | 'DEPENDENT'),
        };

        if (target === 'SELF') {
          if (!resolvedPrimaryFirst || !resolvedPrimaryLast) {
            setError('Primary first name and last name are required.');
            setLoading(false);
            return;
          }
          queuePayload.primary_first_name = resolvedPrimaryFirst;
          queuePayload.primary_last_name = resolvedPrimaryLast;
          if (resolvedPrimaryPhone) queuePayload.primary_phone = resolvedPrimaryPhone;
          if (resolvedPrimaryGender) queuePayload.primary_gender = resolvedPrimaryGender;
          if (resolvedPrimaryDob) queuePayload.primary_dob = resolvedPrimaryDob;
          if (resolvedPrimaryAddress) queuePayload.primary_address = resolvedPrimaryAddress;
        } else {
          // DEPENDENT flow: always include primary guardian info when available
          if (resolvedPrimaryFirst && resolvedPrimaryLast) {
            queuePayload.primary_first_name = resolvedPrimaryFirst;
            queuePayload.primary_last_name = resolvedPrimaryLast;
            if (resolvedPrimaryPhone) queuePayload.primary_phone = resolvedPrimaryPhone;
            if (resolvedPrimaryGender) queuePayload.primary_gender = resolvedPrimaryGender;
            if (resolvedPrimaryDob) queuePayload.primary_dob = resolvedPrimaryDob;
            if (resolvedPrimaryAddress) queuePayload.primary_address = resolvedPrimaryAddress;
          }

          if (!createNewDependent && existingDependents.length > 0 && selectedDependentId) {
            // If selecting existing dependent, include full details required by backend
            const dep = existingDependents.find((d) => String(d.id) === String(selectedDependentId));
            if (dep) {
              const depFirst = (dep.first_name || dep.firstName || '').trim();
              const depLast = (dep.last_name || dep.lastName || '').trim();
              const depRel = (dep.relationship_to_user || dep.relationship || '').trim();
              const depGender = (dep.gender || '').trim();
              const depDob = dep.date_of_birth || dep.dateOfBirth || '';
              const depPhone = (dep.phone_number || dep.phone || '').trim();
              const depAddr = (dep.address || '').trim();

              // Backend requires: first_name, last_name, relationship, gender, dob
              if (!depFirst || !depLast || !depRel || !depGender || !depDob) {
                setError('Selected dependent is missing required info (name, relationship, gender, or date of birth).');
                setLoading(false);
                return;
              }

              queuePayload.dependent_first_name = depFirst;
              queuePayload.dependent_last_name = depLast;
              queuePayload.dependent_relationship = depRel;
              queuePayload.dependent_gender = depGender;
              queuePayload.dependent_dob = depDob;
              if (depPhone) queuePayload.dependent_phone = depPhone;
              if (depAddr) queuePayload.dependent_address = depAddr;
            }
          } else {
            // Creating new dependent
            const depFirstName = dependentFirstName.trim();
            const depLastName = dependentLastName.trim();
            const depRelationship = dependentRelationship.trim();

            if (!depFirstName || !depLastName || !depRelationship) {
              setError('Dependent first name, last name, and relationship are required.');
              setLoading(false);
              return;
            }

            queuePayload.dependent_first_name = depFirstName;
            queuePayload.dependent_last_name = depLastName;
            queuePayload.dependent_relationship = depRelationship;
            if (dependentPhone.trim()) queuePayload.dependent_phone = dependentPhone.trim();
            if (dependentGender) queuePayload.dependent_gender = dependentGender;
            if (dependentDob && dependentDob.trim()) queuePayload.dependent_dob = dependentDob.trim();
            if (dependentAddressParts.addressString) {
              queuePayload.dependent_address = dependentAddressParts.addressString;
            } else if (dependentAutoAddress) {
              queuePayload.dependent_address = dependentAutoAddress;
            }
          }
        }

        await queueService.createStaffQueue(queuePayload);
      } else {
        // Appointment mode: use appointment service
        const payload: StaffAppointmentCreationPayload = {
          patientEmail: patientEmail.trim(),
          target: (target as 'SELF' | 'DEPENDENT'),
          appointmentDate,
          // Pass doctor as userId (our UI uses user ids for doctors list)
          doctorUserId: doctorId,
          reasonForVisit: reasonForVisit.trim() || undefined,
        };

        if (target === 'SELF') {
          if (!resolvedPrimaryFirst || !resolvedPrimaryLast) {
            setError('Primary first name and last name are required.');
            setLoading(false);
            return;
          }
          payload.primary_first_name = resolvedPrimaryFirst;
          payload.primary_last_name = resolvedPrimaryLast;
          if (resolvedPrimaryPhone) payload.primary_phone = resolvedPrimaryPhone;
          if (resolvedPrimaryGender) payload.primary_gender = resolvedPrimaryGender;
          if (resolvedPrimaryDob) payload.primary_dob = resolvedPrimaryDob;
          if (resolvedPrimaryAddress) payload.primary_address = resolvedPrimaryAddress;
        } else {
          // DEPENDENT flow: always include primary guardian info when available
          if (resolvedPrimaryFirst && resolvedPrimaryLast) {
            payload.primary_first_name = resolvedPrimaryFirst;
            payload.primary_last_name = resolvedPrimaryLast;
            if (resolvedPrimaryPhone) payload.primary_phone = resolvedPrimaryPhone;
            if (resolvedPrimaryGender) payload.primary_gender = resolvedPrimaryGender;
            if (resolvedPrimaryDob) payload.primary_dob = resolvedPrimaryDob;
            if (resolvedPrimaryAddress) payload.primary_address = resolvedPrimaryAddress;
          }

          if (!createNewDependent && existingDependents.length > 0 && selectedDependentId) {
            // If selecting existing dependent, include full details required by backend
            const dep = existingDependents.find((d) => String(d.id) === String(selectedDependentId));
            if (dep) {
              const depFirst = (dep.first_name || dep.firstName || '').trim();
              const depLast = (dep.last_name || dep.lastName || '').trim();
              const depRel = (dep.relationship_to_user || dep.relationship || '').trim();
              const depGender = (dep.gender || '').trim();
              const depDob = dep.date_of_birth || dep.dateOfBirth || '';
              const depPhone = (dep.phone_number || dep.phone || '').trim();
              const depAddr = (dep.address || '').trim();

              // Backend requires: first_name, last_name, relationship, gender, dob
              if (!depFirst || !depLast || !depRel || !depGender || !depDob) {
                setError('Selected dependent is missing required info (name, relationship, gender, or date of birth).');
                setLoading(false);
                return;
              }

              payload.dependent_first_name = depFirst;
              payload.dependent_last_name = depLast;
              payload.dependent_relationship = depRel;
              payload.dependent_gender = depGender;
              payload.dependent_dob = depDob;
              if (depPhone) payload.dependent_phone = depPhone;
              if (depAddr) payload.dependent_address = depAddr;
            }
          } else {
            // Creating new dependent
            const depFirstName = dependentFirstName.trim();
            const depLastName = dependentLastName.trim();
            const depRelationship = dependentRelationship.trim();

            if (!depFirstName || !depLastName || !depRelationship) {
              setError('Dependent first name, last name, and relationship are required.');
              setLoading(false);
              return;
            }

            payload.dependent_first_name = depFirstName;
            payload.dependent_last_name = depLastName;
            payload.dependent_relationship = depRelationship;
            if (dependentPhone.trim()) payload.dependent_phone = dependentPhone.trim();
            if (dependentGender) payload.dependent_gender = dependentGender;
            if (dependentDob && dependentDob.trim()) payload.dependent_dob = dependentDob.trim();
            if (dependentAddressParts.addressString) {
              payload.dependent_address = dependentAddressParts.addressString;
            } else if (dependentAutoAddress) {
              payload.dependent_address = dependentAutoAddress;
            }
          }
        }

        await appointmentService.staffCreateAppointment(payload);
      }

      // Success - close drawer and refresh
      onClose();
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      // Extract error message from axios response or fallback to error.message
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to create. Please try again.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const steps: BookingStep[] = ['patient', 'appointment', 'confirm'];
  const stepLabels = mode === 'queueing'
    ? ['Patient Information', 'Queue Details', 'Confirm']
    : ['Patient Information', 'Appointment Details', 'Confirm'];

  return (
    <Drawer anchor="right" open={open} onClose={loading ? undefined : onClose}>
      <Box sx={{
        width: 500,
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        maxHeight: '100vh',
        overflowY: 'auto',
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          {mode === 'queueing' ? 'Add to Queue' : 'Create Appointment'}
        </Typography>

        <Stepper activeStep={steps.indexOf(currentStep)} sx={{ mb: 2 }}>
          {steps.map((step, index) => (
            <Step key={step}>
              <StepLabel>{stepLabels[index]}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {error && (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {currentStep === 'patient' && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* Email only first - auto checks */}
            <TextField
              label="Patient Email *"
              type="email"
              value={patientEmail}
              onChange={(e) => setPatientEmail(e.target.value)}
              fullWidth
              required
              error={mode === 'queueing' && queueChecked && patientInQueue?.inQueue === true}
              helperText={
                loading
                  ? 'Checking email and queue status...'
                  : mode === 'queueing' && queueChecked && patientInQueue?.inQueue === true
                    ? '⚠️ Patient is already in queue!'
                    : emailChecked
                      ? (emailExists ? 'Email found' : 'Email not found')
                      : 'Enter email to check for existing account'
              }
            />

            {/* Show queue warning if patient is already in queue */}
            {mode === 'queueing' && queueChecked && patientInQueue?.inQueue === true && patientInQueue?.queueEntry && (
              <Alert severity="error" sx={{ mt: 1 }}>
                <Typography variant="body2" fontWeight={600}>
                  ⚠️ This email is already registered or joined in the queue!
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  <strong>Queue #{patientInQueue.queueEntry.queueNumber}</strong> - Status: <strong>{patientInQueue.queueEntry.status.replace(/_/g, ' ')}</strong> - Doctor: <strong>{patientInQueue.queueEntry.doctor.firstName} {patientInQueue.queueEntry.doctor.lastName}</strong>
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5, fontSize: '0.75rem', color: 'error.dark' }}>
                  You cannot proceed. Please check the queue list or use a different email.
                </Typography>
              </Alert>
            )}

            {/* After email check, choose SELF/DEPENDENT */}
            {emailChecked && (
              <FormControl fullWidth>
                <InputLabel>{mode === 'queueing' ? 'Queue Entry For *' : 'Appointment For *'}</InputLabel>
                <Select
                  value={target}
                  label={mode === 'queueing' ? 'Queue Entry For *' : 'Appointment For *'}
                  onChange={(e) => {
                    const val = e.target.value as 'SELF' | 'DEPENDENT';
                    setTarget(val);
                    // Reset dependent selection/fields when switching
                    setSelectedDependentId('');
                    setCreateNewDependent(existingDependents.length === 0);
                  }}
                >
                  <MenuItem value="SELF">Primary (Self)</MenuItem>
                  <MenuItem value="DEPENDENT">Dependent</MenuItem>
                </Select>
                <FormHelperText>
                  {emailExists
                    ? mode === 'queueing'
                      ? 'Email found. Choose who will be added to the queue.'
                      : 'Email found. Please confirm the patient details below.'
                    : mode === 'queueing'
                      ? 'Email not found. Provide details to add this person to the queue.'
                      : 'Email not found. You will need to provide details.'}
                </FormHelperText>
              </FormControl>
            )}

            {/* SELF flow */}
            {emailChecked && target === 'SELF' && (
              <>
                {emailExists && existingPatient ? (
                  <PatientDetailCard patient={existingPatient} title="Confirm Patient Details" showSuccessMessage />
                ) : (
                  <PrimaryPatientForm
                    firstName={primaryFirstName}
                    lastName={primaryLastName}
                    phone={primaryPhone}
                    gender={primaryGender}
                    dobYear={primaryDobYear}
                    dobMonth={primaryDobMonth}
                    dobDay={primaryDobDay}
                    addressParts={primaryAddressParts}
                    onFirstNameChange={setPrimaryFirstName}
                    onLastNameChange={setPrimaryLastName}
                    onPhoneChange={setPrimaryPhone}
                    onGenderChange={setPrimaryGender}
                    onDobYearChange={setPrimaryDobYear}
                    onDobMonthChange={setPrimaryDobMonth}
                    onDobDayChange={setPrimaryDobDay}
                    onAddressChange={setPrimaryAddressParts}
                  />
                )}
              </>
            )}

            {/* DEPENDENT flow */}
            {emailChecked && target === 'DEPENDENT' && (
              <>
                {emailExists && existingPatient && (
                  <PatientDetailCard patient={existingPatient} title="Primary Patient Details" />
                )}

                {emailExists && (
                  <DependentSelector
                    existingDependents={existingDependents}
                    selectedDependentId={selectedDependentId}
                    createNewDependent={createNewDependent}
                    onSelectDependent={(id) => {
                      setSelectedDependentId(id);
                      setCreateNewDependent(false);
                    }}
                    onCreateNew={() => {
                      setCreateNewDependent(true);
                      setSelectedDependentId('');
                    }}
                  />
                )}

                {/* Create new dependent (also used when no dependents exist) */}
                {(emailExists ? createNewDependent : true) && (
                  <>
                    {!emailExists && (
                      <PrimaryPatientForm
                        firstName={primaryFirstName}
                        lastName={primaryLastName}
                        phone={primaryPhone}
                        gender={primaryGender}
                        dobYear={primaryDobYear}
                        dobMonth={primaryDobMonth}
                        dobDay={primaryDobDay}
                        addressParts={primaryAddressParts}
                        onFirstNameChange={setPrimaryFirstName}
                        onLastNameChange={setPrimaryLastName}
                        onPhoneChange={setPrimaryPhone}
                        onGenderChange={setPrimaryGender}
                        onDobYearChange={setPrimaryDobYear}
                        onDobMonthChange={setPrimaryDobMonth}
                        onDobDayChange={setPrimaryDobDay}
                        onAddressChange={setPrimaryAddressParts}
                      />
                    )}
                    <DependentForm
                      firstName={dependentFirstName}
                      lastName={dependentLastName}
                      relationship={dependentRelationship}
                      phone={dependentPhone}
                      gender={dependentGender}
                      dobYear={dependentDobYear}
                      dobMonth={dependentDobMonth}
                      dobDay={dependentDobDay}
                      addressParts={dependentAddressParts}
                      autoAddress={dependentAutoAddress}
                      emailExists={emailExists ?? false}
                      onFirstNameChange={setDependentFirstName}
                      onLastNameChange={setDependentLastName}
                      onRelationshipChange={setDependentRelationship}
                      onPhoneChange={setDependentPhone}
                      onGenderChange={setDependentGender}
                      onDobYearChange={setDependentDobYear}
                      onDobMonthChange={setDependentDobMonth}
                      onDobDayChange={setDependentDobDay}
                      onAddressChange={setDependentAddressParts}
                    />
                  </>
                )}
              </>
            )}
          </Box>
        )}

        {currentStep === 'appointment' && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              select
              label="Doctor *"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              fullWidth
              required
            >
              {doctors.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.first_name} {d.last_name}
                </MenuItem>
              ))}
            </TextField>

            {mode === 'appointment' ? (
              <>
                <DatePicker
                  year={appointmentYear}
                  month={appointmentMonth}
                  day={appointmentDay}
                  onYearChange={(y) => {
                    setAppointmentYear(y);
                    const today = new Date();
                    if (y === today.getFullYear() && appointmentMonth < today.getMonth() + 1) {
                      setAppointmentMonth(today.getMonth() + 1);
                    }
                  }}
                  onMonthChange={(m) => {
                    setAppointmentMonth(m);
                    const today = new Date();
                    if (appointmentYear === today.getFullYear() && m === today.getMonth() + 1 && appointmentDay < today.getDate()) {
                      setAppointmentDay(today.getDate());
                    }
                  }}
                  onDayChange={setAppointmentDay}
                  availableYears={appointmentDateHelpers.availableYears}
                  availableMonths={appointmentDateHelpers.availableMonths}
                  availableDays={appointmentDateHelpers.availableDays}
                  label="Appointment Date *"
                  variant="appointment"
                />

                <Alert severity="info" sx={{ mt: 1 }}>
                  <Typography variant="body2">
                    This is a date-only appointment. Priority will be automatically assigned based on booking order.
                  </Typography>
                </Alert>
              </>
            ) : (
              <Alert severity="info" sx={{ mt: 1 }}>
                <Typography variant="body2">
                  Patient will be added to today's queue. Queue number will be assigned automatically.
                </Typography>
              </Alert>
            )}

            <TextField
              label="Reason for Visit"
              value={reasonForVisit}
              onChange={(e) => setReasonForVisit(e.target.value)}
              fullWidth
              multiline
              rows={3}
              placeholder={mode === 'queueing' ? "Describe the reason for this visit" : "Optional: Describe the reason for this appointment"}
            />
          </Box>
        )}

        {currentStep === 'confirm' && (
          <ConfirmStep
            patientEmail={patientEmail}
            target={target as 'SELF' | 'DEPENDENT'}
            emailExists={emailExists ?? false}
            existingPatient={existingPatient}
            primaryFirstName={primaryFirstName}
            primaryLastName={primaryLastName}
            primaryPhone={primaryPhone}
            primaryAddressParts={primaryAddressParts}
            createNewDependent={createNewDependent}
            existingDependents={existingDependents}
            selectedDependentId={selectedDependentId}
            dependentFirstName={dependentFirstName}
            dependentLastName={dependentLastName}
            dependentRelationship={dependentRelationship}
            dependentAddressParts={dependentAddressParts}
            dependentAutoAddress={dependentAutoAddress}
            doctors={doctors}
            doctorId={doctorId}
            appointmentDate={appointmentDate}
            reasonForVisit={reasonForVisit}
          />
        )}

        <Box sx={{ display: 'flex', gap: 1, mt: 2, justifyContent: 'flex-end' }}>
          {currentStep !== 'patient' && (
            <Button onClick={handleBack} disabled={loading}>
              Back
            </Button>
          )}
          {currentStep !== 'confirm' ? (
            <Button
              variant="contained"
              onClick={handleNext}
              disabled={
                loading ||
                (mode === 'queueing' && queueChecked && patientInQueue?.inQueue === true)
              }
            >
              Next
            </Button>
          ) : (
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={
                loading ||
                (mode === 'queueing' && queueChecked && patientInQueue?.inQueue === true)
              }
              startIcon={loading ? <CircularProgress size={20} /> : null}
            >
              {loading ? (mode === 'queueing' ? 'Adding...' : 'Creating...') : (mode === 'queueing' ? 'Add to Queue' : 'Create Appointment')}
            </Button>
          )}
          <Button onClick={onClose} disabled={loading}>
            Cancel
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}


