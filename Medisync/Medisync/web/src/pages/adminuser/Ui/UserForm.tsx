import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button, FormControl, InputLabel, Select, MenuItem, Box, Typography, Grid, Checkbox, FormGroup, FormControlLabel, Chip, IconButton, Divider, Alert, Stepper, Step, StepLabel, Collapse } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { AdminUser, CreateUserData, UpdateUserData } from '../logic/useAdminUser';
import PhilippineAddressSelector, { AddressValue } from './PhilippineAddressSelector';
import UserBasicInfoStep from './UserBasicInfoStep';
import DoctorProfessionalStep from './DoctorProfessionalStep';
import StaffProfessionalStep from './StaffProfessionalStep';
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
  // Scheduling is handled in Schedule Management; no local schedule types needed here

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
    role: 'PATIENT' as 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'STAFF' | 'POS_ADMIN' | 'INVENTORY_ADMIN',
    // Doctor-only
    specialization: '',
    license_number: '',
    clinic: '',
    fee: '' as number | string,
    ptr: '',
    bio: '',
    education: '',
    // Staff-only
    employee_id: '',
    department: '',
    job_title: '',
    hire_date: '',
    salary: '' as number | string,
    assigned_doctor_id: '',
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
        role: 'PATIENT' as 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'STAFF' | 'POS_ADMIN' | 'INVENTORY_ADMIN',
        specialization: '',
        license_number: '',
        clinic: '',
        fee: '',
        ptr: '',
        bio: '',
        education: '',
        employee_id: '',
        department: '',
        job_title: '',
        hire_date: '',
        salary: '',
        assigned_doctor_id: '',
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

  // No weekday constants needed in this form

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
        ptr: (user as any).ptr || '',
        bio: (user as any).bio || '',
        education: (user as any).education || '',
        employee_id: (user as any).employee_id || '',
        department: (user as any).department || '',
        job_title: (user as any).job_title || '',
        hire_date: (user as any).hire_date || '',
        salary: ((user as any).salary as any) ?? '',
        assigned_doctor_id: (user as any).assigned_doctor_id || '',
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
        role: 'PATIENT' as 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'STAFF' | 'POS_ADMIN' | 'INVENTORY_ADMIN',
        specialization: '',
        license_number: '',
        clinic: '',
        fee: '',
        ptr: '',
        bio: '',
        education: '',
        employee_id: '',
        department: '',
        job_title: '',
        hire_date: '',
        salary: '',
        assigned_doctor_id: '',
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
      const isPhoneRequired = isPatient;
      const basicErrors: string[] = [];
      if (!formData.email) basicErrors.push('Email is required.');
      if (!isEditing && !formData.password) basicErrors.push('Password is required.');
      if (!formData.first_name) basicErrors.push('First name is required.');
      if (!formData.last_name) basicErrors.push('Last name is required.');
      if (isPhoneRequired && !formData.phone) basicErrors.push('Phone number is required.');
      if (formData.phone) {
        if (!/^\d{11}$/.test(formData.phone)) {
          basicErrors.push('Phone number must be exactly 11 digits.');
        }
      }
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
        ptr: formData.ptr || undefined,
        bio: formData.bio || undefined,
        education: formData.education || undefined,
      } : {};

      const staffData = formData.role === 'STAFF' ? {
        employee_id: formData.employee_id || undefined,
        department: formData.department || undefined,
        job_title: formData.job_title || undefined,
        hire_date: formData.hire_date || undefined,
        salary: formData.salary === '' ? undefined : Number(formData.salary),
        assigned_doctor_id: formData.assigned_doctor_id || undefined,
      } : {};

      if (isEditing && user) {
        const updateData = {
          ...baseData,
          ...doctorData,
          ...staffData,
        } as any;
        await onSubmit(updateData);
      } else {
        const createData: CreateUserData = {
          ...baseData,
          password: formData.password,
          ...doctorData,
          ...staffData,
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
    const isPhoneRequired = isPatient;
    const basicErrors: string[] = [];
    if (!formData.email) basicErrors.push('Email is required.');
    if (!isEditing && !formData.password) basicErrors.push('Password is required.');
    if (!formData.first_name) basicErrors.push('First name is required.');
    if (!formData.last_name) basicErrors.push('Last name is required.');
    if (isPhoneRequired && !formData.phone) basicErrors.push('Phone number is required.');
    if (formData.phone) {
      if (!/^\d{11}$/.test(formData.phone)) {
        basicErrors.push('Phone number must be exactly 11 digits.');
      }
    }
    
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
    } else if (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role)) {
      // Staff-related validation will be in step 2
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
    let value = e.target.value as string;
    if (field === 'phone') {
      // Allow digits only, max 11 characters
      value = value.replace(/\D/g, '').slice(0, 11);
    }
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Removed schedule/exception helpers; scheduling lives in Schedule Management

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

  // Removed schedule/exception helpers; scheduling lives in Schedule Management

  // Also watch for role change and log
  useEffect(() => {
    console.log('[UserForm] Role changed to', formData.role);
  }, [formData.role]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Only submit if we're on the final step or not a doctor/staff/admin
    if (['DOCTOR', 'STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role)) {
      if (activeStep === 1) {
        handleSubmit(e);
      }
    } else {
      handleSubmit(e);
    }
  };

  return (
    <>
    <Dialog 
      open={open} 
      onClose={handleDialogClose as any} 
      maxWidth="md" 
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: '0 8px 24px rgba(0,0,0,0.12), 0 4px 8px rgba(0,0,0,0.08)'
        }
      }}
    >
      <DialogTitle sx={{ 
        bgcolor: '#f8fafc', 
        borderBottom: '1px solid #e5e7eb',
        pb: 2.5,
        pt: 3
      }}>
        <Box component="span" sx={{ 
          fontWeight: 700, 
          color: '#0f172a',
          fontSize: '1.5rem',
          display: 'block'
        }}>
          {isEditing ? 'Edit User' : 'Create New User'}
        </Box>
      </DialogTitle>
      <form onSubmit={handleFormSubmit} autoComplete="off">
        <DialogContent sx={{ pt: 3, pb: 2 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Stepper activeStep={activeStep} alternativeLabel>
              <Step>
                <StepLabel>Basic Information</StepLabel>
              </Step>
              {formData.role === 'DOCTOR' && (
                <Step>
                  <StepLabel>Doctor Details</StepLabel>
                </Step>
              )}
              {(formData.role === 'STAFF' || formData.role === 'POS_ADMIN' || formData.role === 'INVENTORY_ADMIN') && (
                <Step>
                  <StepLabel>Staff Details</StepLabel>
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
              <Box sx={{ 
                p: 2.5, 
                bgcolor: '#f8fafc', 
                borderRadius: 2, 
                border: '1px solid #e5e7eb' 
              }}>
                <DoctorProfessionalStep
                  formData={formData}
                  onChange={handleChange}
                  setFormData={setFormData}
                />
              </Box>
            </Box>

            {/* Step 2 - Staff Details (kept mounted) */}
            <Box sx={{ display: activeStep === 1 && (formData.role === 'STAFF' || formData.role === 'POS_ADMIN' || formData.role === 'INVENTORY_ADMIN') ? 'block' : 'none' }}>
              <Box sx={{ 
                p: 2.5, 
                bgcolor: '#f8fafc', 
                borderRadius: 2, 
                border: '1px solid #e5e7eb' 
              }}>
                <StaffProfessionalStep
                  formData={formData}
                  onChange={handleChange}
                  setFormData={setFormData}
                />
              </Box>
            </Box>

            {/* Step 2 - Finish for other roles (kept mounted) */}
            <Box sx={{ display: activeStep === 1 && !['DOCTOR', 'STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role) ? 'block' : 'none' }}>
              <Box sx={{ 
                p: 2.5, 
                bgcolor: '#f8fafc', 
                borderRadius: 2, 
                border: '1px solid #e5e7eb' 
              }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Review</Typography>
                <Typography variant="body2" sx={{ color: '#64748b' }}>
                  Review the details and click {isEditing ? 'Update' : 'Create'} to proceed.
                </Typography>
              </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ 
          p: 3, 
          pt: 2,
          bgcolor: '#f8fafc',
          borderTop: '1px solid #e5e7eb',
          gap: 1.5
        }}>
          {activeStep > 0 && (
            <Button 
              onClick={handleBack} 
              disabled={loading}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: 2,
                px: 3
              }}
            >
              Back
            </Button>
          )}
          <Button 
            onClick={onClose} 
            disabled={loading}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: 2,
              px: 3
            }}
          >
            Cancel
          </Button>
          {(['DOCTOR', 'STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role)) && activeStep === 0 ? (
            <Button 
              type="button" 
              onClick={(e) => handleNext(e)} 
              variant="contained" 
              disabled={loading}
              sx={{
                bgcolor: '#0ea5e9',
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: 2,
                px: 3,
                boxShadow: '0 2px 8px rgba(14, 165, 233, 0.3)',
                '&:hover': {
                  bgcolor: '#0284c7',
                  boxShadow: '0 4px 12px rgba(14, 165, 233, 0.4)'
                }
              }}
            >
              Next
            </Button>
          ) : (
            <Button 
              type="submit" 
              variant="contained" 
              disabled={loading}
              sx={{
                bgcolor: '#0ea5e9',
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: 2,
                px: 3,
                boxShadow: '0 2px 8px rgba(14, 165, 233, 0.3)',
                '&:hover': {
                  bgcolor: '#0284c7',
                  boxShadow: '0 4px 12px rgba(14, 165, 233, 0.4)'
                }
              }}
            >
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
