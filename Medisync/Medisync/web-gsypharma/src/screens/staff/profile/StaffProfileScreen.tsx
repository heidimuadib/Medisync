import React, { useState, useRef } from 'react';
import {
  Box, Typography, Stack, Grid, Avatar, Button, Chip,
  TextField, useTheme, alpha, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Snackbar, Alert, Slide, MenuItem
} from '@mui/material';
import {
  Mail, Phone, Edit2,
  User as UserIcon, Lock,
  CheckCircle2, ShieldCheck,
  LogOut, Stethoscope, MapPin, Camera
} from 'lucide-react';
import { IconButton } from '@mui/material';
import api from '../../../api';
import PhilippineAddressSelector from '../../shared_queueandappointment/PhilippineAddressSelector';

// --- Theme / Style Helpers ---
const getGlassStyle = (isDark: boolean) => ({
  background: isDark ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.8)',
  backdropFilter: 'blur(20px)',
  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.2)'}`,
  borderRadius: 6,
  boxShadow: isDark
    ? '0 10px 40px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.05)'
    : '0 10px 40px rgba(148, 163, 184, 0.12), inset 0 1px 0 rgba(255,255,255,0.6)',
  transition: 'all 0.3s ease',
});


// --- Mock Data ---
const MOCK_PROFILE = {
  firstName: 'Eleanor',
  lastName: 'Rigby',
  role: 'Clinical Staff',
  department: 'Triage & Queueing',
  email: 'e.rigby@gsypharma.com',
  phone: '+1 (555) 019-2837',
  employeeId: 'EMP-9021',
  branch: 'GSY Main Clinic - Medical Hub',
  gender: 'Female',
  status: 'Active Account',
  permissions: ['Queue Management', 'Vitals Entry', 'Appointment Moderation'],
  assignedDoctors: [
    { name: 'Dr. Sarah Jenkins', specialization: 'Cardiology' },
    { name: 'Dr. Michael Chen', specialization: 'Dermatology' }
  ],
  recentActivity: [
    { action: 'Recorded Vitals for Queue A-021', time: '10 mins ago' },
    { action: 'Approved Appointment Request #829', time: '1 hour ago' },
    { action: 'Called Patient to Room 3', time: '2 hours ago' },
  ]
};

// --- Sub-components ---
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const InfoRow = ({ label, value, icon: Icon, helper }: any) => (
  <Box sx={{ mb: 3 }}>
    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1, mb: 1, display: 'block' }}>
      {label}
    </Typography>
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
      {Icon && <Box sx={{ color: 'primary.main', opacity: 0.8 }}><Icon size={18} /></Box>}
      <Typography variant="body1" sx={{ fontWeight: 700, color: 'text.primary' }}>
        {value}
      </Typography>
    </Stack>
    {helper && (
      <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, display: 'block', fontStyle: 'italic', opacity: 0.8 }}>
        {helper}
      </Typography>
    )}
  </Box>
);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SectionHeader = ({ title, icon: Icon, color }: any) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
    <Box sx={{
      p: 1, borderRadius: 2,
      bgcolor: alpha(color || '#3b82f6', 0.1),
      color: color || '#3b82f6',
      display: 'flex'
    }}>
      <Icon size={20} />
    </Box>
    <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>{title}</Typography>
  </Box>
);

export const StaffProfileScreen: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glass = getGlassStyle(isDark);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [user, setUser] = useState<any>(JSON.parse(localStorage.getItem('user') || '{}'));
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    phone: '',
    gender: '',
    address: '',
    dateOfBirth: '',
  });

  const [toast, setToast] = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' | 'warning' }>({
    open: false, message: '', severity: 'info'
  });

  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formDataUpload = new FormData();
    formDataUpload.append('avatar', file);

    try {
      setLoading(true);
      const res = await api.post('/users/me/profile-picture', formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data && res.data.profile_picture_url) {
        const updatedUser = {
          ...user,
          profile_picture_url: res.data.profile_picture_url
        };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        showToast('Profile picture updated successfully!', 'success');
      }
    } catch (err: any) {
      console.error('Avatar upload failed', err);
      showToast('Failed to upload profile picture', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchStaffProfile = async () => {
    try {
      const response = await api.get('/auth/me');
      const data = response.data;
      if (data && !data.message) {
        setUser(data);
        setFormData({
          firstName: data.first_name || '',
          middleName: data.middle_name || '',
          lastName: data.last_name || '',
          phone: data.phone_number || '',
          gender: data.gender || '',
          address: data.address || '',
          dateOfBirth: data.date_of_birth ? new Date(data.date_of_birth).toISOString().split('T')[0] : '',
        });
        localStorage.setItem('user', JSON.stringify(data));
      }
    } catch (err) {
      console.error('Failed to fetch profile', err);
    }
  };

  React.useEffect(() => {
    fetchStaffProfile();
  }, []);

  // Use real assigned doctor from database if available
  const assignedDoctors = user.doc_first_name
    ? [{ name: `Dr. ${user.doc_first_name} ${user.doc_last_name}`, specialization: user.doc_specialization }]
    : [];
  const displayName = (formData.firstName || formData.lastName)
    ? `${formData.firstName} ${formData.lastName}`.trim()
    : user.email?.split('@')[0] || 'Staff Member';
  const initials = (formData.firstName && formData.lastName)
    ? `${formData.firstName[0]}${formData.lastName[0]}`
    : displayName.substring(0, 2).toUpperCase();

  const showToast = (message: string, severity: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setToast({ open: true, message, severity });
  };

  const handleSaveProfile = async () => {
    // Validation
    if (!formData.firstName || !formData.lastName || !formData.phone || !formData.address || !formData.dateOfBirth) {
      showToast('Please fill in all required fields including Date of Birth.', 'warning');
      return;
    }

    if (formData.phone.length !== 11 || !/^\d+$/.test(formData.phone)) {
      showToast('Phone number must be exactly 11 digits.', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/complete-profile', {
        first_name: formData.firstName,
        middle_name: formData.middleName,
        last_name: formData.lastName,
        phone_number: formData.phone,
        gender: formData.gender,
        address: formData.address,
        date_of_birth: formData.dateOfBirth,
      });

      showToast('Profile updated successfully!', 'success');
      setUser(response.data.user);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      setIsEditing(false);
    } catch (err: any) {
      console.error('Profile update failed', err);
      showToast(err.response?.data?.message || 'Failed to update profile.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      firstName: user.first_name || '',
      middleName: user.middle_name || '',
      lastName: user.last_name || '',
      phone: user.phone_number || '',
      gender: user.gender || '',
      address: user.address || '',
      dateOfBirth: user.date_of_birth ? new Date(user.date_of_birth).toISOString().split('T')[0] : '',
    });
    setIsEditing(false);
  };

  const handleChangePassword = async () => {
    if (!passwordData.oldPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      showToast('Please fill in all password fields.', 'warning');
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }

    setPasswordLoading(true);
    try {
      // Backend expects camelCase: currentPassword, newPassword
      await api.post('/auth/change-password', {
        currentPassword: passwordData.oldPassword,
        newPassword: passwordData.newPassword
      });

      showToast('Password changed successfully!', 'success');
      setShowPasswordDialog(false);
      setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      console.error('Password change failed', err);
      showToast(err.response?.data?.message || 'Failed to change password.', 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/';
  };

  return (
    <Box sx={{
      p: { xs: 2, md: 4 },
      maxWidth: 1200,
      mx: 'auto',
      position: 'relative',
      minHeight: '100vh'
    }}>
      {/* Logout Confirmation Dialog */}
      <Dialog
        open={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 4, p: 1 } } }}
      >
        <DialogTitle sx={{ fontWeight: 950, letterSpacing: -1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <LogOut size={20} color={theme.palette.error.main} /> Sign Out
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            Are you sure you want to log out? You will need to sign in again to access the staff portal.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 1 }}>
          <Button onClick={() => setShowLogoutConfirm(false)} sx={{ fontWeight: 700, borderRadius: 2 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleLogout}
            sx={{ fontWeight: 800, borderRadius: 2, px: 3 }}
          >
            Sign Out
          </Button>
        </DialogActions>
      </Dialog>
      {/* --- Dynamic Background --- */}
      <Box sx={{
        position: 'fixed', top: 0, left: 0, right: 0, height: 400,
        background: isDark
          ? 'linear-gradient(180deg, rgba(30,58,138,0.1) 0%, transparent 100%)'
          : 'linear-gradient(180deg, rgba(59,130,246,0.05) 0%, transparent 100%)',
        zIndex: -1, pointerEvents: 'none'
      }} />

      {/* --- Header Section --- */}
      <Box sx={{ mb: 6 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-end' }, gap: 2 }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 950, letterSpacing: -1.5, color: 'text.primary', mb: 0.5 }}>
              My Profile
            </Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              Manage your staff identity and clinical permissions.
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            {isEditing ? (
              <>
                <Button
                  variant="outlined"
                  onClick={handleCancel}
                  sx={{ borderRadius: 3, px: 3, py: 1.2, fontWeight: 900, borderWidth: 2 }}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  startIcon={<CheckCircle2 size={18} />}
                  onClick={handleSaveProfile}
                  disabled={loading}
                  sx={{
                    borderRadius: 3, px: 3, py: 1.2, fontWeight: 900,
                    bgcolor: 'success.main',
                    boxShadow: '0 8px 24px rgba(16,185,129,0.3)',
                    '&:hover': { bgcolor: 'success.dark' }
                  }}
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </Button>
              </>
            ) : (
              <Button
                variant="contained"
                startIcon={<Edit2 size={18} />}
                onClick={() => setIsEditing(true)}
                sx={{
                  borderRadius: 3, px: 3, py: 1.2, fontWeight: 900,
                  bgcolor: 'primary.main',
                  boxShadow: '0 8px 24px rgba(59,130,246,0.3)',
                }}
              >
                Edit Profile
              </Button>
            )}
            <Button
              variant="outlined"
              color="error"
              startIcon={<LogOut size={18} />}
              onClick={() => setShowLogoutConfirm(true)}
              sx={{
                borderRadius: 3, px: 3, py: 1.2, fontWeight: 900,
                borderWidth: 2,
                '&:hover': { borderWidth: 2 }
              }}
            >
              Log Out
            </Button>
          </Stack>
        </Stack>
      </Box>

      <Grid container spacing={4}>
        {/* --- LEFT COLUMN --- */}
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={4}>

            {/* 1. Identity Hero Card */}
            <Box sx={{
              ...glass, p: 4,
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: 'center',
              gap: 4,
              background: isDark
                ? 'linear-gradient(135deg, rgba(30,58,138,0.3) 0%, rgba(15,23,42,0.6) 100%)'
                : 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(241,245,249,0.9) 100%)',
            }}>
              <Box sx={{ position: 'relative' }}>
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  accept="image/*"
                  onChange={handleAvatarUpload}
                />
                <Avatar 
                  src={user.profile_picture_url}
                  sx={{
                    width: 120, height: 120,
                    bgcolor: 'primary.main',
                    fontSize: '3rem',
                    fontWeight: 900,
                    boxShadow: '0 8px 32px rgba(59,130,246,0.4)',
                    border: '4px solid rgba(255,255,255,0.1)'
                  }}
                >
                  {initials}
                </Avatar>
                <IconButton
                  onClick={() => fileInputRef.current?.click()}
                  sx={{
                    position: 'absolute', bottom: 0, right: 0,
                    bgcolor: 'primary.main', color: '#fff',
                    p: 1, border: `3px solid ${isDark ? '#0f172a' : '#fff'}`,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                    '&:hover': { bgcolor: 'primary.dark', transform: 'scale(1.1)' },
                    transition: '0.2s',
                    zIndex: 2
                  }}
                >
                  <Camera size={16} />
                </IconButton>
              </Box>
              <Box sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
                <Typography variant="h4" sx={{ fontWeight: 950, letterSpacing: -1, mb: 0.5 }}>
                  {displayName}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ justifyContent: { xs: 'center', sm: 'flex-start' }, alignItems: 'center', mb: 2 }}>
                  <Typography variant="subtitle1" sx={{ color: 'primary.main', fontWeight: 800 }}>
                    {user.role || MOCK_PROFILE.role}
                  </Typography>
                  <Typography sx={{ color: 'text.secondary', opacity: 0.5 }}>•</Typography>
                  <Typography variant="subtitle1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                    {user.department || MOCK_PROFILE.department}
                  </Typography>
                </Stack>
                <Chip
                  icon={<CheckCircle2 size={14} />}
                  label="Active Account"
                  sx={{
                    bgcolor: 'rgba(16,185,129,0.1)',
                    color: '#10b981',
                    fontWeight: 900,
                    borderRadius: 2,
                    px: 1
                  }}
                />
              </Box>
            </Box>            {/* 2. Personal Information Section */}
            <Box sx={{ ...glass, p: 4 }}>
              <SectionHeader title="Personal Information" icon={UserIcon} color="#3b82f6" />
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  {isEditing ? (
                    <TextField
                      fullWidth label="First Name" variant="filled"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    />
                  ) : (
                    <InfoRow label="First Name" value={formData.firstName} />
                  )}
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  {isEditing ? (
                    <TextField
                      fullWidth label="Middle Name" variant="filled"
                      value={formData.middleName}
                      onChange={(e) => setFormData({ ...formData, middleName: e.target.value })}
                    />
                  ) : (
                    <InfoRow label="Middle Name" value={formData.middleName || '—'} />
                  )}
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  {isEditing ? (
                    <TextField
                      fullWidth label="Last Name" variant="filled"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    />
                  ) : (
                    <InfoRow label="Last Name" value={formData.lastName} />
                  )}
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  {isEditing ? (
                    <TextField
                      select
                      fullWidth label="Gender" variant="filled"
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    >
                      <MenuItem value="MALE">Male</MenuItem>
                      <MenuItem value="FEMALE">Female</MenuItem>
                      <MenuItem value="OTHER">Other</MenuItem>
                    </TextField>
                  ) : (
                    <InfoRow label="Gender" value={formData.gender} />
                  )}
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  {isEditing ? (
                    <TextField
                      fullWidth label="Phone Number" variant="filled"
                      placeholder="e.g. 09123456789"
                      value={formData.phone}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        if (val.length <= 11) {
                          setFormData({ ...formData, phone: val });
                        }
                      }}
                      helperText="Must be exactly 11 digits"
                      error={formData.phone.length > 0 && formData.phone.length !== 11}
                    />
                  ) : (
                    <InfoRow label="Phone Number" value={formData.phone} icon={Phone} />
                  )}
                </Grid>
                <Grid size={{ xs: 12, sm: 8 }}>
                  {isEditing ? (
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, mb: 1, display: 'block' }}>
                        Date of Birth
                      </Typography>
                      <Stack direction="row" spacing={1}>
                        <TextField
                          select
                          size="small"
                          label="Month"
                          variant="filled"
                          sx={{ flex: 2 }}
                          value={formData.dateOfBirth ? new Date(formData.dateOfBirth).getMonth() : ''}
                          onChange={(e) => {
                            const date = formData.dateOfBirth ? new Date(formData.dateOfBirth) : new Date(2000, 0, 1);
                            date.setMonth(parseInt(e.target.value as string));
                            setFormData({ ...formData, dateOfBirth: date.toISOString().split('T')[0] });
                          }}
                        >
                          {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => (
                            <MenuItem key={m} value={i}>{m}</MenuItem>
                          ))}
                        </TextField>
                        <TextField
                          select
                          size="small"
                          label="Day"
                          variant="filled"
                          sx={{ flex: 1 }}
                          value={formData.dateOfBirth ? new Date(formData.dateOfBirth).getDate() : ''}
                          onChange={(e) => {
                            const date = formData.dateOfBirth ? new Date(formData.dateOfBirth) : new Date(2000, 0, 1);
                            date.setDate(parseInt(e.target.value as string));
                            setFormData({ ...formData, dateOfBirth: date.toISOString().split('T')[0] });
                          }}
                        >
                          {Array.from({ length: 31 }, (_, i) => (
                            <MenuItem key={i + 1} value={i + 1}>{i + 1}</MenuItem>
                          ))}
                        </TextField>
                        <TextField
                          select
                          size="small"
                          label="Year"
                          variant="filled"
                          sx={{ flex: 2 }}
                          value={formData.dateOfBirth ? new Date(formData.dateOfBirth).getFullYear() : ''}
                          onChange={(e) => {
                            const date = formData.dateOfBirth ? new Date(formData.dateOfBirth) : new Date(2000, 0, 1);
                            date.setFullYear(parseInt(e.target.value as string));
                            setFormData({ ...formData, dateOfBirth: date.toISOString().split('T')[0] });
                          }}
                        >
                          {Array.from({ length: 100 }, (_, i) => (
                            <MenuItem key={i} value={new Date().getFullYear() - i}>{new Date().getFullYear() - i}</MenuItem>
                          ))}
                        </TextField>
                      </Stack>
                    </Box>
                  ) : (
                    <InfoRow label="Date of Birth" value={formData.dateOfBirth ? new Date(formData.dateOfBirth).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Not provided'} />
                  )}
                </Grid>
                <Grid size={{ xs: 12 }}>
                  {isEditing ? (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, mb: 1, display: 'block' }}>
                        Residential Address
                      </Typography>
                      <PhilippineAddressSelector
                        initialAddressNames={{
                          provinceName: formData.address?.split(', ')?.[2] || '',
                          cityName: formData.address?.split(', ')?.[1] || '',
                          barangayName: formData.address?.split(', ')?.[0] || ''
                        }}
                        onAddressChange={(addr) => setFormData(f => ({ ...f, address: `${addr.barangayName}, ${addr.cityName}, ${addr.provinceName}` }))}
                      />
                    </Box>
                  ) : (
                    <InfoRow label="Address" value={formData.address || 'Not provided'} icon={MapPin} />
                  )}
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <InfoRow
                    label="Work Email"
                    value={user.email || MOCK_PROFILE.email}
                    icon={Mail}
                    helper="Please contact IT to change your official work email."
                  />
                </Grid>
              </Grid>
            </Box>
          </Stack>
        </Grid>

        {/* RIGHT COLUMN: Account Security & Scope */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={4}>

            {/* 3. Assigned Physicians Section */}
            <Box sx={{ ...glass, p: 4 }}>
              <SectionHeader title="Assigned Physicians" icon={Stethoscope} color="#8b5cf6" />
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 3 }}>
                You are currently prioritizing patients for the following physicians:
              </Typography>
              <Stack spacing={2}>
                {assignedDoctors.length > 0 ? assignedDoctors.map((doc: any, i: number) => (
                  <Box
                    key={i}
                    sx={{
                      p: 2, borderRadius: 3,
                      bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                      border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`,
                      display: 'flex', alignItems: 'center', gap: 2
                    }}
                  >
                    <Avatar sx={{ bgcolor: alpha('#8b5cf6', 0.1), color: '#8b5cf6', width: 40, height: 40 }}>
                      <Stethoscope size={20} />
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 900 }}>{doc.name}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>{doc.specialization}</Typography>
                    </Box>
                  </Box>
                )) : (
                  <Box sx={{
                    p: 3, textAlign: 'center', borderRadius: 3,
                    bgcolor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)',
                    border: `1px dashed ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`
                  }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, fontStyle: 'italic' }}>
                      No physicians currently assigned.
                    </Typography>
                  </Box>
                )}
              </Stack>
            </Box>


            <Box sx={{ ...glass, p: 4, position: 'relative', overflow: 'hidden' }}>
              <Box sx={{
                position: 'absolute', top: -20, right: -20, width: 100, height: 100,
                bgcolor: alpha(theme.palette.primary.main, 0.05), borderRadius: '50%', zIndex: 0
              }} />
              <Typography variant="h6" sx={{ fontWeight: 900, mb: 3, display: 'flex', alignItems: 'center', gap: 1.5, letterSpacing: -0.5, position: 'relative' }}>
                <Box sx={{ p: 1, borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', display: 'flex' }}>
                  <ShieldCheck size={20} />
                </Box>
                Account Security
              </Typography>
              <Stack spacing={2} sx={{ position: 'relative' }}>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  Protect your staff account by maintaining a secure password.
                </Typography>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<Lock size={18} />}
                  onClick={() => setShowPasswordDialog(true)}
                  sx={{
                    borderRadius: 3,
                    fontWeight: 900,
                    py: 1.5,
                    background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #334155 0%, #1e293b 100%)',
                    }
                  }}
                >
                  Change Login Password
                </Button>
              </Stack>
            </Box>
          </Stack>
        </Grid>
      </Grid>

      {/* --- Page Footer --- */}
      <Box sx={{ mt: 8, textAlign: 'center', pb: 4, opacity: 0.5 }}>
        <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
          GSY Pharma Staff Portal v1.0.0
        </Typography>
        <Typography variant="caption" sx={{ fontWeight: 600 }}>
          © 2024 GSY Pharma Healthcare • Managed Clinical Environment
        </Typography>
      </Box>

      {/* Change Password Dialog */}
      <Dialog
        open={showPasswordDialog}
        onClose={() => setShowPasswordDialog(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 4, p: 1 } } }}
      >
        <DialogTitle sx={{ fontWeight: 950, letterSpacing: -1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Lock size={20} /> Change Password
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <TextField
              fullWidth
              label="Current Password"
              type="password"
              variant="filled"
              value={passwordData.oldPassword}
              onChange={(e) => setPasswordData({ ...passwordData, oldPassword: e.target.value })}
            />
            <Divider />
            <TextField
              fullWidth
              label="New Password"
              type="password"
              variant="filled"
              value={passwordData.newPassword}
              onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
            />
            <TextField
              fullWidth
              label="Confirm New Password"
              type="password"
              variant="filled"
              value={passwordData.confirmPassword}
              onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 1 }}>
          <Button onClick={() => setShowPasswordDialog(false)} sx={{ fontWeight: 700 }}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleChangePassword}
            disabled={passwordLoading}
            sx={{ fontWeight: 900, borderRadius: 2, px: 3 }}
          >
            {passwordLoading ? 'Updating...' : 'Update Password'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for modern notifications */}
      <Snackbar
        open={toast.open}
        autoHideDuration={6000}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        slots={{ transition: Slide }}
        slotProps={{ transition: { direction: 'up' } as any }}
      >
        <Alert
          onClose={() => setToast(prev => ({ ...prev, open: false }))}
          severity={toast.severity}
          sx={{
            width: '100%',
            borderRadius: 3,
            fontWeight: 800,
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
            backdropFilter: 'blur(10px)',
            bgcolor: alpha(theme.palette[toast.severity].main, 0.9),
            color: '#fff',
            '& .MuiAlert-icon': { color: '#fff' }
          }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default StaffProfileScreen;
