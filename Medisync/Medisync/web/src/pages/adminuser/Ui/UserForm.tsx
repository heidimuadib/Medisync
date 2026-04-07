import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  TextField, 
  Button, 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  Box, 
  Typography, 
  Grid, 
  Chip, 
  IconButton, 
  Alert, 
  InputAdornment,
  CircularProgress,
  Fade,
  Paper
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import DescriptionIcon from '@mui/icons-material/Description';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import BadgeIcon from '@mui/icons-material/Badge';
import SchoolIcon from '@mui/icons-material/School';
import WorkIcon from '@mui/icons-material/Work';
import { AdminUser, CreateUserData, UpdateUserData } from '../logic/useAdminUser';
import PhilippineAddressSelector, { AddressValue } from './PhilippineAddressSelector';
import { useAdminDoctors } from '../../adminsharedqueueingandappointment/hooks/useAdminDoctors';

const ROLES = [
  { label: 'Patient', value: 'PATIENT', color: '#3b82f6', bg: '#eff6ff' },
  { label: 'Doctor', value: 'DOCTOR', color: '#10b981', bg: '#ecfeff' },
  { label: 'Staff', value: 'STAFF', color: '#8b5cf6', bg: '#f5f3ff' },
  { label: 'POS Admin', value: 'POS_ADMIN', color: '#f59e0b', bg: '#fffbeb' },
  { label: 'Inventory Admin', value: 'INVENTORY_ADMIN', color: '#0ea5e9', bg: '#f0f9ff' },
];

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
  const { doctors } = useAdminDoctors();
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
    role: 'PATIENT' as any,
    specialization: '',
    license_number: '',
    clinic: '',
    fee: '' as number | string,
    ptr: '',
    bio: '',
    education: '',
    employee_id: '',
    department: '',
    job_title: '',
    hire_date: '',
    salary: '' as number | string,
    assigned_doctor_id: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      if (user) {
        const u = user as any;
        
        // Check for nested profile data
        const profile = u.patient || u.doctor || u.staff || u.patient_profile || u.doctor_profile || u.staff_profile || {};
        
        // Robust mapping with snake_case and camelCase fallbacks
        setFormData({
          email: u.email || '',
          password: '',
          first_name: u.first_name || u.firstName || profile.first_name || profile.firstName || '',
          middle_name: u.middle_name || u.middleName || profile.middle_name || profile.middleName || '',
          last_name: u.last_name || u.lastName || profile.last_name || profile.lastName || '',
          phone: u.phone || u.phone_number || u.phoneNumber || profile.phone || profile.phone_number || profile.phoneNumber || '',
          gender: (u.gender || profile.gender || '').toUpperCase(),
          date_of_birth: (u.date_of_birth || u.dateOfBirth || profile.date_of_birth || profile.dateOfBirth || '').split('T')[0],
          address: u.address || profile.address || '',
          addressParts: { province: '', city: '', barangay: '', addressString: u.address || profile.address || '' },
          role: u.role || 'PATIENT',
          specialization: u.specialization || profile.specialization || u.speciality || profile.speciality || '',
          license_number: u.license_number || profile.license_number || u.licenseNumber || profile.licenseNumber || '',
          clinic: u.clinic || profile.clinic || '',
          fee: u.fee ?? profile.fee ?? 0,
          ptr: u.ptr || profile.ptr || '',
          bio: u.bio || profile.bio || '',
          education: u.education || profile.education || '',
          employee_id: u.employee_id || profile.employee_id || u.employeeId || profile.employeeId || '',
          department: u.department || profile.department || '',
          job_title: u.job_title || profile.job_title || u.jobTitle || profile.jobTitle || '',
          hire_date: (u.hire_date || profile.hire_date || u.hireDate || profile.hireDate || '').split('T')[0],
          salary: u.salary ?? profile.salary ?? 0,
          assigned_doctor_id: u.assigned_doctor_id || profile.assigned_doctor_id || u.assignedDoctorId || profile.assignedDoctorId || '',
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
      setErrors([]);
      setShowPassword(false);
    }
  }, [open, user]);

  const handleChange = (field: string) => (e: any) => {
    let value = e.target.value;
    if (field === 'phone') value = value.replace(/\D/g, '').slice(0, 11);
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors([]);

    const basicErrors: string[] = [];
    if (!formData.email) basicErrors.push('Email is required.');
    if (!isEditing && !formData.password) basicErrors.push('Password is required.');
    if (!formData.first_name) basicErrors.push('First name is required.');
    if (!formData.last_name) basicErrors.push('Last name is required.');

    if (basicErrors.length) {
      setErrors(basicErrors);
      setLoading(false);
      return;
    }

    try {
      const addressString = formData.addressParts.addressString || formData.address || undefined;
      const baseData: any = {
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

      if (!isEditing) baseData.password = formData.password;

      if (formData.role === 'DOCTOR') {
        Object.assign(baseData, {
          specialization: formData.specialization || undefined,
          license_number: formData.license_number || undefined,
          clinic: formData.clinic || undefined,
          fee: formData.fee === '' ? undefined : Number(formData.fee),
          ptr: formData.ptr || undefined,
          bio: formData.bio || undefined,
          education: formData.education || undefined,
        });
      } else if (['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role)) {
        Object.assign(baseData, {
          employee_id: formData.employee_id || undefined,
          department: formData.department || undefined,
          job_title: formData.job_title || undefined,
          hire_date: formData.hire_date || undefined,
          salary: formData.salary === '' ? undefined : Number(formData.salary),
          assigned_doctor_id: formData.role === 'STAFF' ? (formData.assigned_doctor_id || undefined) : undefined,
        });
      }

      await onSubmit(baseData);
    } catch (err: any) {
      setErrors([err.message || 'An error occurred while saving user.']);
    } finally {
      setLoading(false);
    }
  };

  const getSectionTitle = (title: string, icon: React.ReactNode) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2.5, mt: 1 }}>
      <Box sx={{ 
        p: 1, 
        borderRadius: '10px', 
        bgcolor: 'rgba(59, 130, 246, 0.1)', 
        color: '#3b82f6',
        display: 'flex'
      }}>
        {icon}
      </Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b', letterSpacing: '-0.01em' }}>
        {title}
      </Typography>
    </Box>
  );

  const textFieldSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      transition: 'all 0.2s ease',
      '&:hover': {
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: '#3b82f6',
        }
      },
      '&.Mui-focused': {
        '& .MuiOutlinedInput-notchedOutline': {
          borderWidth: '2px',
          borderColor: '#3b82f6',
          boxShadow: '0 0 0 4px rgba(59, 130, 246, 0.1)'
        }
      }
    },
    '& .MuiInputLabel-root': {
      fontWeight: 600,
      color: '#64748b',
      '&.Mui-focused': {
        color: '#3b82f6'
      }
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={loading ? undefined : onClose}
      TransitionComponent={Fade}
      TransitionProps={{ timeout: 250 }}
      maxWidth="md" 
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '24px',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column'
        }
      }}
    >
      <form onSubmit={handleSubmit} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        {/* Premium Header */}
        <DialogTitle sx={{ 
          p: 3, 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          borderBottom: '1px solid #f1f5f9',
          bgcolor: '#ffffff',
          flexShrink: 0
        }}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
              {isEditing ? 'Edit User Profile' : 'Create New User'}
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500, mt: 0.5 }}>
              {isEditing ? `Modifying access and details for ${formData.email}` : 'Enter user credentials and clinical details below'}
            </Typography>
          </Box>
          <IconButton onClick={onClose} disabled={loading} sx={{ color: '#94a3b8', '&:hover': { bgcolor: '#f1f5f9', color: '#1e293b' } }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ 
          p: 4, 
          bgcolor: '#ffffff',
          flex: 1,
          overflowY: 'auto',
          '&::-webkit-scrollbar': { width: '8px' },
          '&::-webkit-scrollbar-thumb': { bgcolor: '#e2e8f0', borderRadius: '4px' }
        }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {errors.length > 0 && (
              <Alert severity="error" sx={{ borderRadius: '12px', fontWeight: 600 }}>
                {errors.join(' ')}
              </Alert>
            )}

            {/* Section 1: Account Details */}
            <Paper elevation={0} sx={{ p: 3, borderRadius: '20px', border: '1px solid #f1f5f9', bgcolor: '#f8fafc' }}>
              {getSectionTitle('Account Configuration', <BadgeIcon fontSize="small" />)}
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <FormControl fullWidth sx={textFieldSx}>
                    <InputLabel>System Role *</InputLabel>
                    <Select
                      value={formData.role}
                      onChange={handleChange('role')}
                      label="System Role *"
                      renderValue={(selected) => {
                        const role = ROLES.find(r => r.value === selected);
                        return (
                          <Chip 
                            label={role?.label} 
                            size="small" 
                            sx={{ 
                              bgcolor: role?.bg, 
                              color: role?.color, 
                              fontWeight: 800, 
                              fontSize: '0.7rem',
                              height: 24,
                              borderRadius: '6px'
                            }} 
                          />
                        );
                      }}
                    >
                      {ROLES.map((role) => (
                        <MenuItem key={role.value} value={role.value} sx={{ py: 1.5 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: role.color }} />
                            <Typography sx={{ fontWeight: 600 }}>{role.label}</Typography>
                          </Box>
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                {formData.role === 'STAFF' && (
                  <Grid item xs={12} md={6}>
                    <FormControl fullWidth sx={textFieldSx}>
                      <InputLabel>Assigned Clinician</InputLabel>
                      <Select
                        value={formData.assigned_doctor_id || ''}
                        label="Assigned Clinician"
                        onChange={handleChange('assigned_doctor_id')}
                      >
                        <MenuItem value=""><em>None Selected</em></MenuItem>
                        {doctors.map((doc: any) => (
                          <MenuItem key={doc.id} value={doc.id} sx={{ py: 1.5 }}>
                             <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                               <Typography sx={{ fontWeight: 600 }}>Dr. {doc.first_name} {doc.last_name}</Typography>
                               <Chip label="Specialist" size="small" sx={{ fontSize: '0.6rem', height: 18 }} />
                             </Box>
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                )}
              </Grid>
            </Paper>

            {/* Section 2: Personal Information */}
            <Box>
              {getSectionTitle('Personal & Identity Information', <DescriptionIcon fontSize="small" />)}
              <Grid container spacing={2.5}>
                <Grid item xs={12} md={6}>
                  <TextField
                    label="Email Address"
                    type="email"
                    value={formData.email}
                    onChange={handleChange('email')}
                    fullWidth
                    required
                    sx={textFieldSx}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  {!isEditing && (
                    <TextField
                      label="Security Password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={handleChange('password')}
                      fullWidth
                      required
                      sx={textFieldSx}
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                              {showPassword ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                  )}
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField label="First Name" value={formData.first_name} onChange={handleChange('first_name')} fullWidth required sx={textFieldSx} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField label="Middle Name" value={formData.middle_name} onChange={handleChange('middle_name')} fullWidth sx={textFieldSx} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField label="Last Name" value={formData.last_name} onChange={handleChange('last_name')} fullWidth required sx={textFieldSx} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField label="Contact Number" value={formData.phone} onChange={handleChange('phone')} fullWidth sx={textFieldSx} placeholder="09XX XXX XXXX" />
                </Grid>
                <Grid item xs={12} md={4}>
                  <FormControl fullWidth sx={textFieldSx}>
                    <InputLabel>Biological Gender</InputLabel>
                    <Select value={formData.gender} label="Biological Gender" onChange={handleChange('gender')}>
                      <MenuItem value="MALE">Male</MenuItem>
                      <MenuItem value="FEMALE">Female</MenuItem>
                      <MenuItem value="OTHER">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField
                    label="Date of Birth"
                    type="date"
                    value={formData.date_of_birth}
                    onChange={handleChange('date_of_birth')}
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    sx={textFieldSx}
                  />
                </Grid>
              </Grid>
            </Box>

            {/* Section 3: Professional/Clinic Details (Conditional) */}
            {formData.role === 'DOCTOR' && (
              <Paper elevation={0} sx={{ p: 3, borderRadius: '20px', border: '1px solid #f1f5f9', bgcolor: '#f0fdf4' }}>
                {getSectionTitle('Clinical Professional Details', <SchoolIcon fontSize="small" />)}
                <Grid container spacing={2.5}>
                  <Grid item xs={12} md={6}>
                    <TextField label="Medical Specialization" value={formData.specialization} onChange={handleChange('specialization')} fullWidth sx={textFieldSx} placeholder="e.g. Cardiologist" />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField label="PRC License Number" value={formData.license_number} onChange={handleChange('license_number')} fullWidth sx={textFieldSx} />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField label="Consultation Fee" type="number" value={formData.fee} onChange={handleChange('fee')} fullWidth sx={textFieldSx} InputProps={{ startAdornment: <InputAdornment position="start">₱</InputAdornment> }} />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField label="PTR Number" value={formData.ptr} onChange={handleChange('ptr')} fullWidth sx={textFieldSx} />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField label="Clinic Name" value={formData.clinic} onChange={handleChange('clinic')} fullWidth sx={textFieldSx} />
                  </Grid>
                </Grid>
              </Paper>
            )}

            {['STAFF', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role) && (
              <Paper elevation={0} sx={{ p: 3, borderRadius: '20px', border: '1px solid #f1f5f9', bgcolor: '#f5f3ff' }}>
                {getSectionTitle('Employment Details', <WorkIcon fontSize="small" />)}
                <Grid container spacing={2.5}>
                  <Grid item xs={12} md={6}>
                    <TextField label="Employee ID (Optional)" value={formData.employee_id} onChange={handleChange('employee_id')} fullWidth sx={textFieldSx} />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField label="Job Title (Optional)" value={formData.job_title} onChange={handleChange('job_title')} fullWidth sx={textFieldSx} placeholder="e.g. Frontdesk Staff" />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField label="Department (Optional)" value={formData.department} onChange={handleChange('department')} fullWidth sx={textFieldSx} />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField label="Hire Date (Optional)" type="date" value={formData.hire_date} onChange={handleChange('hire_date')} fullWidth InputLabelProps={{ shrink: true }} sx={textFieldSx} />
                  </Grid>
                </Grid>
              </Paper>
            )}

            {/* Section 4: Address Information */}
            <Box>
              {getSectionTitle('Residential Location', <LocationOnIcon fontSize="small" />)}
              <PhilippineAddressSelector
                value={formData.addressParts as AddressValue}
                onChange={(val) => setFormData((prev: any) => ({ ...prev, addressParts: val }))}
                required={formData.role === 'PATIENT' || formData.role === 'DOCTOR'}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
              />
            </Box>
          </Box>
        </DialogContent>

        <DialogActions sx={{ 
          p: 3, 
          bgcolor: '#ffffff', 
          borderTop: '1px solid #f1f5f9',
          gap: 2,
          flexShrink: 0
        }}>
          <Button 
            onClick={onClose} 
            disabled={loading}
            sx={{ 
              textTransform: 'none', 
              fontWeight: 700, 
              color: '#64748b',
              px: 3,
              '&:hover': { bgcolor: '#f1f5f9', color: '#1e293b' }
            }}
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            variant="contained" 
            disabled={loading}
            sx={{
              bgcolor: '#3b82f6',
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: '12px',
              px: 4,
              py: 1.2,
              boxShadow: '0 10px 15px -3px rgba(59, 130, 246, 0.3)',
              '&:hover': {
                bgcolor: '#2563eb',
                boxShadow: '0 20px 25px -5px rgba(59, 130, 246, 0.4)',
              }
            }}
          >
            {loading ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <CircularProgress size={16} color="inherit" />
                <span>Processing...</span>
              </Box>
            ) : (
              isEditing ? 'Save Changes' : 'Register User'
            )}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
