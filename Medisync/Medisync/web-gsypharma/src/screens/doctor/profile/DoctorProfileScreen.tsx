import React, { useState, useEffect, useRef } from 'react';
import {
  Box, Typography, Stack, Grid, Avatar, Button, Chip,
  TextField, useTheme, alpha, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Snackbar, Alert, Slide, MenuItem, IconButton
} from '@mui/material';
import {
  Mail, Phone, Edit2,
  User as UserIcon, Lock,
  CheckCircle2, ShieldCheck,
  LogOut, Award, MapPin, Camera
} from 'lucide-react';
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



// --- Sub-components ---
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const InfoRow = ({ label, value, icon: Icon, helper, isEditing, onChange, placeholder, editComponent, inputProps }: any) => (
  <Box sx={{ mb: 3 }}>
    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1, mb: 1, display: 'block' }}>
      {label}
    </Typography>
    {isEditing ? (
      editComponent ? editComponent : (
        onChange && (
          <TextField
            fullWidth
            size="small"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder || label}
            variant="filled"
            slotProps={{
              htmlInput: inputProps,
              input: {
                startAdornment: Icon ? (
                  <Box sx={{ color: 'primary.main', opacity: 0.8, mr: 1, display: 'flex' }}><Icon size={18} /></Box>
                ) : undefined,
                disableUnderline: true,
                sx: { borderRadius: 2, bgcolor: 'rgba(255,255,255,0.05)' }
              }
            }}
          />
        )
      )
    ) : (
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        {Icon && <Box sx={{ color: 'primary.main', opacity: 0.8 }}><Icon size={18} /></Box>}
        <Typography variant="body1" sx={{ fontWeight: 700, color: 'text.primary' }}>
          {value || 'Not provided'}
        </Typography>
      </Stack>
    )}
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

export const DoctorProfileScreen: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glass = getGlassStyle(isDark);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [user, setUser] = useState<any>(JSON.parse(localStorage.getItem('user') || '{}'));
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    gender: '',
    address: '',
  });

  const [toast, setToast] = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' | 'warning' }>({
    open: false, message: '', severity: 'info'
  });

  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formDataUpload = new FormData();
    formDataUpload.append('avatar', file);

    try {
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
    }
  };

  // Fetch full profile data on mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/auth/me');
        const data = response.data;
        if (data && !data.message) {
          setUser(data);
          setFormData({
            firstName: data.first_name || '',
            lastName: data.last_name || '',
            phone: data.phone_number || '',
            gender: data.gender || '',
            address: data.address || '',
          });
          localStorage.setItem('user', JSON.stringify(data));
        }
      } catch (err) {
        console.error('Failed to fetch profile', err);
      }
    };
    fetchProfile();
  }, []);

  const displayName = (formData.firstName || formData.lastName)
    ? `Dr. ${formData.firstName} ${formData.lastName}`.trim()
    : user.email?.split('@')[0] || 'Doctor';
  const initials = (formData.firstName && formData.lastName)
    ? `${formData.firstName[0]}${formData.lastName[0]}`
    : 'DR';

  const showToast = (message: string, severity: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setToast({ open: true, message, severity });
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/';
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
      await api.post('/auth/change-password', {
        currentPassword: passwordData.oldPassword,
        newPassword: passwordData.newPassword
      });

      showToast('Password changed successfully!', 'success');
      setShowPasswordDialog(false);
      setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      console.error('Password change failed', err);
      showToast(err.response?.data?.message || 'Failed to change password.', 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setFormData({
      firstName: user.first_name || '',
      lastName: user.last_name || '',
      phone: user.phone_number || '',
      gender: user.gender || '',
      address: user.address || '',
    });
    setIsEditing(false);
  };

  const handleToggleEdit = async () => {
    if (isEditing) {
      try {
        const response = await api.post('/auth/complete-profile', {
          first_name: formData.firstName,
          last_name: formData.lastName,
          phone_number: formData.phone,
          gender: formData.gender,
          address: formData.address,
          date_of_birth: user.date_of_birth || '1990-01-01', // required by backend
          middle_name: user.middle_name || ''
        });
        showToast('Profile updated successfully!', 'success');
        if (response.data?.user) {
          setUser(response.data.user);
          localStorage.setItem('user', JSON.stringify(response.data.user));
        }
      } catch (err: any) {
        console.error('Update failed', err);
        showToast(err.response?.data?.message || 'Failed to update profile.', 'error');
        return; // Don't exit edit mode on failure
      }
    }
    setIsEditing(!isEditing);
  };

  return (
    <Box sx={{
      p: { xs: 2, md: 4 },
      maxWidth: 1200,
      mx: 'auto',
      position: 'relative',
      minHeight: '100vh'
    }}>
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
              Manage your professional identity and security settings.
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            {isEditing ? (
              <>
                <Button
                  variant="outlined"
                  color="inherit"
                  onClick={handleCancelEdit}
                  sx={{
                    borderRadius: 3, px: 3, py: 1.2, fontWeight: 900,
                    borderWidth: 2,
                    borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)',
                    '&:hover': { borderWidth: 2, bgcolor: 'rgba(255,255,255,0.05)' }
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  startIcon={<CheckCircle2 size={18} />}
                  onClick={handleToggleEdit}
                  sx={{
                    borderRadius: 3, px: 3, py: 1.2, fontWeight: 900,
                    bgcolor: 'success.main',
                    boxShadow: '0 8px 24px rgba(16,185,129,0.3)',
                    '&:hover': { bgcolor: 'success.dark' }
                  }}
                >
                  Save Changes
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="contained"
                  startIcon={<Edit2 size={18} />}
                  onClick={handleToggleEdit}
                  sx={{
                    borderRadius: 3, px: 3, py: 1.2, fontWeight: 900,
                    bgcolor: 'primary.main',
                    boxShadow: '0 8px 24px rgba(59,130,246,0.3)',
                    '&:hover': { bgcolor: 'primary.dark' }
                  }}
                >
                  Edit Profile
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<LogOut size={18} />}
                  onClick={() => setShowLogoutDialog(true)}
                  sx={{
                    borderRadius: 3, px: 3, py: 1.2, fontWeight: 900,
                    borderWidth: 2,
                    '&:hover': { borderWidth: 2 }
                  }}
                >
                  Log Out
                </Button>
              </>
            )}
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
                    {user.specialization || 'General Physician'}
                  </Typography>
                  <Typography sx={{ color: 'text.secondary', opacity: 0.5 }}>•</Typography>
                  <Typography variant="subtitle1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                    {user.department || 'Outpatient Department'}
                  </Typography>
                </Stack>
                <Chip
                  icon={<CheckCircle2 size={14} />}
                  label="Verified Physician"
                  sx={{
                    bgcolor: 'rgba(16,185,129,0.1)',
                    color: '#10b981',
                    fontWeight: 900,
                    borderRadius: 2,
                    px: 1
                  }}
                />
              </Box>
            </Box>

            {/* 2. Personal Information Section */}
            <Box sx={{ ...glass, p: 4 }}>
              <SectionHeader title="Personal Information" icon={UserIcon} color="#3b82f6" />
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InfoRow 
                    label="First Name" 
                    value={formData.firstName} 
                    isEditing={isEditing}
                    onChange={(v: string) => setFormData({ ...formData, firstName: v })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InfoRow 
                    label="Last Name" 
                    value={formData.lastName} 
                    isEditing={isEditing}
                    onChange={(v: string) => setFormData({ ...formData, lastName: v })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InfoRow 
                    label="Gender" 
                    value={
                      formData.gender === 'MALE' ? 'Male' :
                      formData.gender === 'FEMALE' ? 'Female' :
                      formData.gender === 'PREFER_NOT_TO_SAY' ? 'Prefer not to say' :
                      formData.gender === 'OTHER' ? 'Other' : formData.gender
                    } 
                    isEditing={isEditing}
                    editComponent={
                      <TextField
                        select
                        fullWidth
                        size="small"
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                        variant="filled"
                        slotProps={{
                          input: {
                            disableUnderline: true,
                            sx: { borderRadius: 2, bgcolor: 'rgba(255,255,255,0.05)' }
                          }
                        }}
                      >
                        {[
                          { label: 'Male', value: 'MALE' },
                          { label: 'Female', value: 'FEMALE' },
                          { label: 'Other', value: 'OTHER' },
                          { label: 'Prefer not to say', value: 'PREFER_NOT_TO_SAY' }
                        ].map((option) => (
                          <MenuItem key={option.value} value={option.value}>
                            {option.label}
                          </MenuItem>
                        ))}
                      </TextField>
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InfoRow 
                    label="Phone Number" 
                    value={formData.phone} 
                    icon={Phone} 
                    isEditing={isEditing}
                    inputProps={{ maxLength: 11 }}
                    onChange={(v: string) => {
                      const numericOnly = v.replace(/\D/g, '').slice(0, 11);
                      setFormData({ ...formData, phone: numericOnly });
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <InfoRow 
                    label="Residential/Clinic Address" 
                    value={formData.address} 
                    icon={MapPin} 
                    isEditing={isEditing}
                    editComponent={
                      <Box sx={{ mt: 1 }}>
                        <PhilippineAddressSelector
                          initialAddressNames={{
                            provinceName: formData.address?.split(', ')?.[2] || '',
                            cityName: formData.address?.split(', ')?.[1] || '',
                            barangayName: formData.address?.split(', ')?.[0] || ''
                          }}
                          onAddressChange={(addr) => setFormData(f => ({ ...f, address: `${addr.barangayName}, ${addr.cityName}, ${addr.provinceName}` }))}
                        />
                      </Box>
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <InfoRow
                    label="Work Email"
                    value={user.email || 'Not provided'}
                    icon={Mail}
                    helper="Please contact IT to change your official work email."
                  />
                </Grid>
              </Grid>
            </Box>
          </Stack>
        </Grid>

        {/* RIGHT COLUMN: Professional Credentials & Scope */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={4}>

            {/* 3. Professional Credentials Section */}
            <Box sx={{ ...glass, p: 4 }}>
              <SectionHeader title="Professional Credentials" icon={Award} color="#8b5cf6" />
              <Stack spacing={3}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1, mb: 1, display: 'block' }}>
                    Medical License No.
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 800, color: '#8b5cf6', fontFamily: 'monospace', fontSize: '1.1rem' }}>
                    {user.license_number || 'Not verified'}
                  </Typography>
                </Box>
                
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1, mb: 1, display: 'block' }}>
                    PTR Number
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 800, color: 'text.secondary', fontFamily: 'monospace' }}>
                    {user.ptr || 'Not provided'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1, mb: 1, display: 'block' }}>
                    Specialization
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 700 }}>
                    {user.specialization || 'Not specified'}
                  </Typography>
                </Box>
              </Stack>
            </Box>


            {/* 4. Account Security */}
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
                  Protect your physician account by maintaining a secure password.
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
          GSY Pharma Doctor Portal v1.0.0
        </Typography>
        <Typography variant="caption" sx={{ fontWeight: 600 }}>
          © 2026 GSY Pharma Healthcare • Managed Clinical Environment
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

      {/* Logout Confirmation Dialog */}
      <Dialog
        open={showLogoutDialog}
        onClose={() => setShowLogoutDialog(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 4, p: 1 } } }}
      >
        <DialogTitle sx={{ fontWeight: 950, letterSpacing: -1, display: 'flex', alignItems: 'center', gap: 1.5, color: 'error.main' }}>
          <LogOut size={20} /> Confirm Log Out
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ fontWeight: 600, color: 'text.secondary', mt: 1 }}>
            Are you sure you want to log out? Any unsaved changes in other tabs may be lost.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 1 }}>
          <Button onClick={() => setShowLogoutDialog(false)} sx={{ fontWeight: 700, color: 'text.secondary' }}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleLogout}
            sx={{ 
              fontWeight: 900, 
              borderRadius: 2, 
              px: 3,
              boxShadow: '0 4px 12px rgba(239, 68, 68, 0.2)'
            }}
          >
            Yes, Log Out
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
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

export default DoctorProfileScreen;
