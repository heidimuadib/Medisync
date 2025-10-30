import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button, FormControl, InputLabel, Select, MenuItem, Box, Typography, Grid, Checkbox, FormGroup, FormControlLabel, Chip, IconButton, Divider, Alert, Stepper, Step, StepLabel, Collapse } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { AdminUser, CreateUserData, UpdateUserData } from '../logic/useAdminUser';
import PhilippineAddressSelector, { AddressValue } from './PhilippineAddressSelector';
import UserBasicInfoStep from './UserBasicInfoStep';
import DoctorProfessionalStep from './DoctorProfessionalStep';
import BirthDatePickerModal from './BirthDatePickerModal';

export default function UserForm({ 
  open, 
  onClose, 
  onSubmit, 
  user, 
  isEditing = false 
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateUserData | UpdateUserData) => Promise<void>;
  user?: AdminUser | null;
  isEditing?: boolean;
}) {
  type ScheduleBlock = { weekday: 'MON'|'TUE'|'WED'|'THU'|'FRI'|'SAT'|'SUN'; start_time: string; end_time: string; capacity_per_block?: number };
  type ExceptionBlock = { exception_date: string; is_closed: boolean; start_time?: string; end_time?: string; capacity_per_block?: number };

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    middle_name: '',
    last_name: '',
    phone: '',
    gender: '' as '' | 'MALE' | 'FEMALE' | 'OTHER',
    date_of_birth: '',
    address: '' as string,
    addressParts: { province: '', city: '', barangay: '', addressString: '' } as AddressValue,
    role: 'PATIENT' as 'ADMIN' | 'DOCTOR' | 'PATIENT',
    // Doctor-only
    specialization: '',
    license_number: '',
    clinic: '',
    fee: '' as number | string,
    schedule_start: '',
    schedule_end: '',
    schedule_blocks: [] as ScheduleBlock[],
    exception_blocks: [] as ExceptionBlock[],
    days_open: [] as string[],
    max_appointments_per_day: '' as number | string,
    blackout_dates_input: '',
    bio: '',
    education: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [activeStep, setActiveStep] = useState(0);
  const [dobModalOpen, setDobModalOpen] = useState(false);
  const [dobYear, setDobYear] = useState<string>('');
  const [dobMonth, setDobMonth] = useState<string>('');
  const [dobDay, setDobDay] = useState<string>('');

  // DEBUG: Log renders and dialog state
  useEffect(() => {
    console.log('[UserForm] RENDER open:', open, 'activeStep:', activeStep, 'role:', formData.role);
  });

  useEffect(() => {
    if (open) {
      setActiveStep(0);
      console.log('[UserForm] Dialog opened. Reset activeStep to 0.');
    } else {
      console.log('[UserForm] Dialog closed.');
    }
  }, [open]);

  // On open for CREATE flow, hard reset to pristine values to avoid leaking admin/defaults
  useEffect(() => {
    if (open && !isEditing && !user) {
      setFormData({
        email: '',
        password: '',
        first_name: '',
        middle_name: '',
        last_name: '',
        phone: '',
        gender: '',
        date_of_birth: '',
        address: '',
        addressParts: { province: '', city: '', barangay: '', addressString: '' },
        role: 'PATIENT',
        specialization: '',
        license_number: '',
        clinic: '',
        fee: '',
        schedule_start: '',
        schedule_end: '',
        schedule_blocks: [],
        exception_blocks: [],
        days_open: [],
        max_appointments_per_day: '',
        blackout_dates_input: '',
        bio: '',
        education: '',
      });
      setErrors([]);
    }
  }, [open, isEditing, user]);

  // Prevent accidental dialog close via backdrop/escape
  const handleDialogClose = (
    _event: unknown,
    reason?: 'backdropClick' | 'escapeKeyDown'
  ) => {
    if (reason === 'backdropClick' || reason === 'escapeKeyDown') {
      console.log('[UserForm] Prevented dialog close: reason', reason);
      return;
    }
    console.log('[UserForm] Dialog will close normally');
    onClose();
  };

  const WEEKDAY_LABELS: { key: string; label: string }[] = [
    { key: 'MON', label: 'Mon' },
    { key: 'TUE', label: 'Tue' },
    { key: 'WED', label: 'Wed' },
    { key: 'THU', label: 'Thu' },
    { key: 'FRI', label: 'Fri' },
    { key: 'SAT', label: 'Sat' },
    { key: 'SUN', label: 'Sun' },
  ];

  // Reset step whenever the dialog opens
  useEffect(() => {
    if (open) {
      setActiveStep(0);
    }
  }, [open]);

  // Update form data when user prop changes
  useEffect(() => {
    if (user) {
      setFormData({
        email: (user as any).email || '',
        password: '',
        first_name: (user as any).first_name || '',
        middle_name: (user as any).middle_name || '',
        last_name: (user as any).last_name || '',
        phone: (user as any).phone || '',
        gender: ((user as any).gender as any) || '',
        date_of_birth: (user as any).date_of_birth || '',
        address: (user as any).address || '',
        addressParts: { province: '', city: '', barangay: '', addressString: (user as any).address || '' },
        role: (user as any).role || 'PATIENT',
        specialization: (user as any).specialization || '',
        license_number: (user as any).license_number || '',
        clinic: (user as any).clinic || '',
        fee: ((user as any).fee as any) ?? '',
        schedule_start: (user as any).schedule_start || '',
        schedule_end: (user as any).schedule_end || '',
        schedule_blocks: (user as any).schedule_blocks || [],
        exception_blocks: (user as any).exception_blocks || [],
        days_open: (user as any).days_open || [],
        max_appointments_per_day: ((user as any).max_appointments_per_day as any) ?? '',
        blackout_dates_input: ((user as any).blackout_dates || []).join(', '),
        bio: (user as any).bio || '',
        education: (user as any).education || '',
      });
    } else {
      setFormData({
        email: '',
        password: '',
        first_name: '',
        middle_name: '',
        last_name: '',
        phone: '',
        gender: '',
        date_of_birth: '',
        address: '',
        addressParts: { province: '', city: '', barangay: '', addressString: '' },
        role: 'PATIENT',
        specialization: '',
        license_number: '',
        clinic: '',
        fee: '',
        schedule_start: '',
        schedule_end: '',
        schedule_blocks: [],
        exception_blocks: [],
        days_open: [],
        max_appointments_per_day: '',
        blackout_dates_input: '',
        bio: '',
        education: '',
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      setErrors([]);
      // Step 1 validations (Basic Info) based on role
      const isPatient = formData.role === 'PATIENT';
      const basicErrors: string[] = [];
      if (!formData.email) basicErrors.push('Email is required.');
      if (!isEditing && !formData.password) basicErrors.push('Password is required.');
      if (!formData.first_name) basicErrors.push('First name is required.');
      if (!formData.last_name) basicErrors.push('Last name is required.');
      if (!formData.phone) basicErrors.push('Phone number is required.');
      if (isPatient) {
        if (!formData.gender) basicErrors.push('Gender is required for patients.');
        if (!formData.date_of_birth) basicErrors.push('Birth date is required for patients.');
        const addrOk = !!(formData.addressParts.addressString || (formData.address && formData.address.trim() !== ''));
        if (!addrOk) basicErrors.push('Address (Province, City, Barangay) is required for patients.');
      } else if (formData.role === 'DOCTOR') {
        // Address is required for doctors
        const addrOk = !!(formData.addressParts.addressString || (formData.address && formData.address.trim() !== ''));
        if (!addrOk) basicErrors.push('Address (Province, City, Barangay) is required for doctors.');
      }
      if (basicErrors.length) {
        setErrors(basicErrors);
        setLoading(false);
        return;
      }

      // Note: Schedule management is now handled in the dedicated Schedule Management page
      // Build payloads; exclude empty optional fields
      const addressString = formData.addressParts.addressString || formData.address || undefined;
      const baseData = {
        email: formData.email,
        first_name: formData.first_name,
        middle_name: formData.middle_name || undefined,
        last_name: formData.last_name,
        phone: formData.phone || undefined,
        gender: formData.gender || undefined,
        date_of_birth: formData.date_of_birth || undefined,
        address: addressString,
        role: formData.role,
      };

      // Note: Schedule management (including blackout dates) is now handled in the dedicated Schedule Management page

      const doctorData = formData.role === 'DOCTOR' ? {
        specialization: formData.specialization || undefined,
        license_number: formData.license_number || undefined,
        clinic: formData.clinic || undefined,
        fee: formData.fee === '' ? undefined : Number(formData.fee),
        bio: formData.bio || undefined,
        education: formData.education || undefined,
      } : {};

      if (isEditing && user) {
        const updateData = {
          ...baseData,
          ...doctorData,
        } as any;
        await onSubmit(updateData);
      } else {
        const createData: CreateUserData = {
          ...baseData,
          password: formData.password,
          ...doctorData,
        } as any;
        await onSubmit(createData);
      }
      // Do not close here; the caller (mutation onSuccess) will close on success.
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = (e?: React.MouseEvent) => {
    // Prevent form submission
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    // Validate basic info before moving to next step (for doctor flow)
    const isPatient = formData.role === 'PATIENT';
    const basicErrors: string[] = [];
    if (!formData.email) basicErrors.push('Email is required.');
    if (!isEditing && !formData.password) basicErrors.push('Password is required.');
    if (!formData.first_name) basicErrors.push('First name is required.');
    if (!formData.last_name) basicErrors.push('Last name is required.');
    if (!formData.phone) basicErrors.push('Phone number is required.');
    
    // Validate role-specific required fields
    if (isPatient) {
      if (!formData.gender) basicErrors.push('Gender is required for patients.');
      if (!formData.date_of_birth) basicErrors.push('Birth date is required for patients.');
      const addrOk = !!(formData.addressParts.addressString || (formData.address && formData.address.trim() !== ''));
      if (!addrOk) basicErrors.push('Address (Province, City, Barangay) is required for patients.');
    } else if (formData.role === 'DOCTOR') {
      // Address is required for doctors
      const addrOk = !!(formData.addressParts.addressString || (formData.address && formData.address.trim() !== ''));
      if (!addrOk) basicErrors.push('Address (Province, City, Barangay) is required for doctors.');
    }
    
    if (basicErrors.length) {
      setErrors(basicErrors);
      console.log('[UserForm] Validation errors on Next:', basicErrors);
      return;
    }
    setErrors([]);
    console.log('[UserForm] handleNext: changing activeStep from', activeStep, 'to', activeStep + 1, 'role:', formData.role);
    setActiveStep((s) => s + 1);
  };

  const handleBack = () => {
    console.log('[UserForm] handleBack: changing activeStep from', activeStep, 'to', Math.max(0, activeStep - 1));
    setActiveStep((s) => Math.max(0, s - 1));
  };

  const handleChange = (field: string) => (e: any) => {
    console.log('[UserForm] handleChange:', field, 'value:', e.target.value);
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const toggleDay = (dayKey: string) => () => {
    setFormData(prev => {
      const exists = prev.days_open.includes(dayKey);
      const next = exists ? prev.days_open.filter(k => k !== dayKey) : [...prev.days_open, dayKey];
      return { ...prev, days_open: next };
    });
  };

  const WEEKDAY_KEYS: ScheduleBlock['weekday'][] = ['MON','TUE','WED','THU','FRI','SAT','SUN'];

  const addScheduleBlock = () => {
    setFormData(prev => ({
      ...prev,
      schedule_blocks: [...prev.schedule_blocks, { weekday: 'MON', start_time: '', end_time: '' }]
    }));
  };

  const updateScheduleBlock = (index: number, field: keyof ScheduleBlock | 'capacity_per_block', value: any) => {
    setFormData(prev => {
      const next = [...prev.schedule_blocks];
      const blk: any = { ...next[index] };
      blk[field] = value;
      next[index] = blk;
      return { ...prev, schedule_blocks: next };
    });
  };

  const removeScheduleBlock = (index: number) => {
    setFormData(prev => {
      const next = [...prev.schedule_blocks];
      next.splice(index, 1);
      return { ...prev, schedule_blocks: next };
    });
  };

  const addExceptionBlock = () => {
    setFormData(prev => ({
      ...prev,
      exception_blocks: [...prev.exception_blocks, { exception_date: '', is_closed: false } as ExceptionBlock]
    }));
  };

  // Birthdate helpers (mobile-like picker UX)
  const years = Array.from({ length: 120 }, (_, i) => (new Date().getFullYear() - i).toString());
  const months = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
  const days = Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0'));

  const openDobModal = () => {
    if (formData.date_of_birth) {
      const d = new Date(formData.date_of_birth);
      if (!isNaN(d.getTime())) {
        setDobYear(d.getFullYear().toString());
        setDobMonth((d.getMonth() + 1).toString().padStart(2, '0'));
        setDobDay(d.getDate().toString().padStart(2, '0'));
      }
    } else {
      const now = new Date();
      setDobYear(now.getFullYear().toString());
      setDobMonth((now.getMonth() + 1).toString().padStart(2, '0'));
      setDobDay(now.getDate().toString().padStart(2, '0'));
    }
    setDobModalOpen(true);
  };

  const confirmDob = () => {
    const y = dobYear || '2000';
    const m = dobMonth || '01';
    const d = dobDay || '01';
    const iso = `${y}-${m}-${d}`;
    setFormData(prev => ({ ...prev, date_of_birth: iso }));
    setDobModalOpen(false);
  };

  const formatDobForDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const updateExceptionBlock = (index: number, field: keyof ExceptionBlock, value: any) => {
    setFormData(prev => {
      const next = [...prev.exception_blocks];
      const blk: any = { ...next[index] };
      blk[field] = value;
      // If closed, clear times and capacity
      if (field === 'is_closed' && value) {
        blk.start_time = undefined;
        blk.end_time = undefined;
        blk.capacity_per_block = undefined;
      }
      next[index] = blk;
      return { ...prev, exception_blocks: next };
    });
  };

  const removeExceptionBlock = (index: number) => {
    setFormData(prev => {
      const next = [...prev.exception_blocks];
      next.splice(index, 1);
      return { ...prev, exception_blocks: next };
    });
  };

  // Also watch for role change and log
  useEffect(() => {
    console.log('[UserForm] Role changed to', formData.role);
  }, [formData.role]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Only submit if we're on the final step or not a doctor
    if (formData.role !== 'DOCTOR' || activeStep === 1) {
      handleSubmit(e);
    }
  };

  return (
    <>
    <Dialog open={open} onClose={handleDialogClose as any} maxWidth="md" fullWidth>
      <DialogTitle>
        {isEditing ? 'Edit User' : 'Create New User'}
      </DialogTitle>
      <form onSubmit={handleFormSubmit} autoComplete="off">
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 1 }}>
            <Stepper activeStep={activeStep} alternativeLabel>
              <Step>
                <StepLabel>Basic Information</StepLabel>
              </Step>
              {formData.role === 'DOCTOR' && (
                <Step>
                  <StepLabel>Doctor Details</StepLabel>
                </Step>
              )}
            </Stepper>
            {errors.length > 0 && (
              <Alert severity="error">
                <ul style={{ margin: 0, paddingLeft: 16 }}>
                  {errors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </Alert>
            )}
            {/* Step 1 - Basic Info (kept mounted) */}
            <Box sx={{ display: activeStep === 0 ? 'block' : 'none' }}>
              <UserBasicInfoStep
                formData={formData}
                onChange={handleChange}
                setDobModalOpen={setDobModalOpen}
                setFormData={setFormData}
                isEditing={isEditing}
              />
            </Box>

            {/* Step 2 - Doctor Details (kept mounted) */}
            <Box sx={{ display: activeStep === 1 && formData.role === 'DOCTOR' ? 'block' : 'none' }}>
              <DoctorProfessionalStep
                formData={formData}
                onChange={handleChange}
                setFormData={setFormData}
              />
            </Box>

            {/* Step 2 - Finish for non-doctor (kept mounted) */}
            <Box sx={{ display: activeStep === 1 && formData.role !== 'DOCTOR' ? 'block' : 'none' }}>
              <>
                <Typography variant="subtitle1">Finish</Typography>
                <Typography variant="body2" sx={{ color: '#64748b' }}>
                  Review the details and click {isEditing ? 'Update' : 'Create'} to proceed.
                </Typography>
              </>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          {activeStep > 0 && (
            <Button onClick={handleBack} disabled={loading}>
              Back
            </Button>
          )}
          <Button onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          {formData.role === 'DOCTOR' && activeStep === 0 ? (
            <Button type="button" onClick={(e) => handleNext(e)} variant="contained" disabled={loading}>
              Next
            </Button>
          ) : formData.role === 'DOCTOR' && activeStep === 1 ? (
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Saving...' : (isEditing ? 'Update' : 'Create')}
            </Button>
          ) : (
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Saving...' : (isEditing ? 'Update' : 'Create')}
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>

    {/* Birth Date Picker Modal (mobile-like) */}
    <BirthDatePickerModal
      open={dobModalOpen}
      value={formData.date_of_birth}
      onChange={(dateStr) => setFormData(prev => ({ ...prev, date_of_birth: dateStr }))}
      onClose={() => setDobModalOpen(false)}
    />
    </>
  );
}
