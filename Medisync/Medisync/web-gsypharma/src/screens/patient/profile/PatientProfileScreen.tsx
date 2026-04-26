import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box,
  Typography,
  Stack,
  Grid,
  Avatar,
  Button,
  Chip,
  TextField,
  IconButton,
  useTheme,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  LinearProgress,
  Divider,
  alpha,
  Alert,
  Snackbar,
  Slide
} from '@mui/material';
import {
  User as UserIcon,
  Edit2,
  ChevronRight,
  Users,
  Plus,
  Star,
  LogOut,
  CheckCircle,
  Baby,
  Smile,
  Lock,
  ShieldCheck
} from 'lucide-react';
import api from '../../../api';
import PhilippineAddressSelector from '../../shared_queueandappointment/PhilippineAddressSelector';

// --- Types ---
interface Patient {
  id: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  email?: string;
  phone_number?: string;
  date_of_birth?: string;
  gender?: string;
  relationship_to_user: string;
  profile_picture_url?: string;
  address?: string;
  profile_completed?: boolean;
}

interface ActivityStats {
  totalConsultations: number;
  nextAppointmentDate: string | null;
}

// --- Helpers ---
const getGlassStyle = (isDark: boolean) => ({
  background: isDark ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.8)',
  backdropFilter: 'blur(20px)',
  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.2)'}`,
  borderRadius: 6,
  boxShadow: isDark
    ? '0 10px 40px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.05)'
    : '0 10px 40px rgba(148, 163, 184, 0.12), inset 0 1px 0 rgba(255,255,255,0.6)',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
});


const getAge = (dob?: string) => {
  if (!dob) return 'N/A';
  const age = Math.floor((new Date().getTime() - new Date(dob).getTime()) / 3.15576e+10);
  return age > 0 ? age : 0;
};

const relationshipLabels: Record<string, string> = {
  'SELF': 'Primary Holder',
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
  'OTHER': 'Dependent',
};

const parseAddressParts = (address: string) => {
  if (!address) return { provinceName: '', cityName: '', barangayName: '' };
  const parts = address.split(',').map(p => p.trim());
  return {
    barangayName: parts[0] || '',
    cityName: parts[1] || '',
    provinceName: parts[2] || '',
  };
};

// --- Main Component ---
export const PatientProfileScreen: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glassStyle = getGlassStyle(isDark);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Current User (Primary)
  const user = useMemo(() => {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  }, []);

  const [formData, setFormData] = useState({
    first_name: user?.first_name || '',
    middle_name: user?.middle_name || '',
    last_name: user?.last_name || '',
    phone_number: user?.phone_number || '',
    address: user?.address || '',
    gender: user?.gender || 'MALE',
    date_of_birth: user?.date_of_birth || '',
  });

  const [, setStats] = useState<ActivityStats>({
    totalConsultations: 0,
    nextAppointmentDate: null,
  });

  const [toast, setToast] = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' | 'warning' }>({
    open: false, message: '', severity: 'info'
  });

  const showToast = (message: string, severity: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setToast({ open: true, message, severity });
  };

  const [newDependent, setNewDependent] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    phone_number: '',
    address: '',
    relationship: 'SON',
    gender: 'MALE',
    dob: ''
  });

  const [selectedDependent, setSelectedDependent] = useState<Patient | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [isEditingDependent, setIsEditingDependent] = useState(false);
  const [editDependentData, setEditDependentData] = useState<any>(null);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordLoading, setPasswordLoading] = useState(false);

  const fetchPatients = async () => {
    try {
      const res = await api.get('/patient/my-patients');
      if (res.data && res.data.patients) {
        setPatients(res.data.patients);

        // Find primary and update form if not editing
        const primary = res.data.patients.find((p: any) => p.relationship_to_user === 'SELF');
        if (primary && !isEditing) {
          setFormData({
            first_name: primary.first_name || '',
            middle_name: primary.middle_name || '',
            last_name: primary.last_name || '',
            phone_number: primary.phone_number || '',
            address: primary.address || '',
            gender: primary.gender || 'MALE',
            date_of_birth: primary.date_of_birth || '',
          });
        }
      }

      // Fetch Stats
      const [recordsRes, aptRes] = await Promise.all([
        api.get('/patient/medical-records').catch(() => ({ data: { total: 0 } })),
        api.get('/patient/appointments', { params: { showUpcoming: true } }).catch(() => ({ data: { appointments: [] } }))
      ]);

      const upcoming = (aptRes?.data?.appointments || []).sort((a: any, b: any) =>
        new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime()
      );

      setStats({
        totalConsultations: recordsRes?.data?.total || 0,
        nextAppointmentDate: upcoming.length > 0 ? upcoming[0].appointmentDate : null
      });

    } catch (err) {
      console.error('Failed to fetch profile data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/auth/me');
        const data = response.data;
        if (data && !data.message) {
          // Sync to localStorage
          localStorage.setItem('user', JSON.stringify(data));
          setFormData({
            first_name: data.first_name || '',
            middle_name: data.middle_name || '',
            last_name: data.last_name || '',
            phone_number: data.phone_number || '',
            address: data.address || '',
            gender: data.gender || 'MALE',
            date_of_birth: data.date_of_birth || '',
          });
        }
      } catch (err) {
        console.error('Failed to fetch profile', err);
      }
    };
    fetchProfile();
    fetchPatients();
  }, []);

  const primaryPatient = useMemo(() => patients.find(p => p.relationship_to_user === 'SELF') || user, [patients, user]);
  const familyMembers = useMemo(() => patients.filter(p => p.relationship_to_user !== 'SELF'), [patients]);

  const handleOpenViewModal = (member: Patient) => {
    setSelectedDependent(member);
    setEditDependentData({
      first_name: member.first_name || '',
      middle_name: member.middle_name || '',
      last_name: member.last_name || '',
      phone_number: member.phone_number || '',
      address: member.address || '',
      relationship: member.relationship_to_user,
      gender: member.gender || 'MALE',
      dob: member.date_of_birth || '',
    });
    setShowViewModal(true);
    setIsEditingDependent(false);
  };

  const handleUpdateDependent = async () => {
    try {
      if (!selectedDependent) return;
      await api.put(`/patient/${selectedDependent.id}`, {
        ...editDependentData,
        relationship_to_user: editDependentData.relationship
      });
      setShowViewModal(false);
      fetchPatients();
    } catch (err) {
      console.error('Update dependent failed', err);
    }
  };

  const completion = useMemo(() => {
    const p = primaryPatient;
    let score = 0;
    if (p?.first_name && p?.last_name) score += 25;
    if (p?.phone_number) score += 25;
    if (p?.address) score += 25;
    if (p?.date_of_birth) score += 25;
    return score;
  }, [primaryPatient]);

  const handleSave = async () => {
    try {
      const res = await api.post('/auth/complete-profile', {
        ...formData,
        date_of_birth: formData.date_of_birth
      });

      if (res.data && res.data.user) {
        localStorage.setItem('user', JSON.stringify(res.data.user));
      }

      setIsEditing(false);
      fetchPatients();
      showToast('Profile updated successfully!', 'success');
    } catch (err: any) {
      console.error('Update failed', err);
      showToast(err.response?.data?.message || 'Failed to update profile', 'error');
    }
  };

  const handleAddDependent = async () => {
    try {
      await api.post('/patient/dependents', {
        first_name: newDependent.first_name,
        middle_name: newDependent.middle_name,
        last_name: newDependent.last_name,
        phone_number: newDependent.phone_number,
        address: newDependent.address,
        relationship_to_user: newDependent.relationship,
        gender: newDependent.gender,
        date_of_birth: newDependent.dob
      });
      setShowAddModal(false);
      fetchPatients();
      setNewDependent({
        first_name: '',
        middle_name: '',
        last_name: '',
        phone_number: '',
        address: '',
        relationship: 'SON',
        gender: 'MALE',
        dob: ''
      });
    } catch (err) {
      console.error('Add failed', err);
    }
  };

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

      if (res.data && res.data.user) {
        // Update local user state if available or just refresh
        localStorage.setItem('user', JSON.stringify({
          ...JSON.parse(localStorage.getItem('user') || '{}'),
          profile_picture_url: res.data.profile_picture_url
        }));
        fetchPatients(); // Refetch to update UI
      }
    } catch (err: any) {
      console.error('Avatar upload failed', err);
      alert('Failed to upload profile picture');
    } finally {
      setLoading(false);
    }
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
    } catch (err: any) {
      console.error('Password change failed', err);
      showToast(err.response?.data?.message || 'Failed to change password. Ensure old password is correct.', 'error');
    } finally {
      setPasswordLoading(false);
    }
  };
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: 'auto' }}>

      {/* Header Section */}
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 5, gap: 2 }}>
        <Box>
          <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -1, mb: 1, fontFamily: 'Outfit' }}>
            My Health Profile
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            Manage your personal data, dependants, and account security.
          </Typography>
        </Box>
        <Stack direction="row" spacing={2}>
          {isEditing && (
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => {
                if (primaryPatient) {
                  setFormData({
                    first_name: primaryPatient.first_name || '',
                    middle_name: primaryPatient.middle_name || '',
                    last_name: primaryPatient.last_name || '',
                    phone_number: primaryPatient.phone_number || '',
                    address: primaryPatient.address || '',
                    gender: primaryPatient.gender || 'MALE',
                    date_of_birth: primaryPatient.date_of_birth || '',
                  });
                }
                setIsEditing(false);
              }}
              sx={{ borderRadius: 3, fontWeight: 800, px: 3, py: 1, border: '1px solid rgba(0,0,0,0.1)' }}
            >
              Cancel
            </Button>
          )}
          <Button
            variant={isEditing ? "contained" : "outlined"}
            onClick={() => isEditing ? handleSave() : setIsEditing(true)}
            startIcon={isEditing ? <CheckCircle size={18} /> : <Edit2 size={18} />}
            sx={{ borderRadius: 3, fontWeight: 800, px: 3, py: 1 }}
          >
            {isEditing ? 'Save Profile' : 'Edit Profile'}
          </Button>
          <Button
            variant="outlined"
            color="error"
            onClick={() => setShowLogoutConfirm(true)}
            startIcon={<LogOut size={18} />}
            sx={{ borderRadius: 3, fontWeight: 800 }}
          >
            Logout
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={4}>
        {/* Left Column: Primary Identity */}
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={4}>

            {/* Completion Banner */}
            {completion < 100 && (
              <Paper sx={{ p: 4, borderRadius: 5, background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', color: '#fff', position: 'relative', overflow: 'hidden' }}>
                <Box sx={{ position: 'relative', zIndex: 1 }}>
                  <Typography variant="h5" sx={{ fontWeight: 900, mb: 1 }}>Profile setup {completion}% complete</Typography>
                  <Typography variant="body2" sx={{ mb: 3, opacity: 0.9 }}>Complete your profile to unlock verified status and faster bookings.</Typography>
                  <LinearProgress variant="determinate" value={completion} sx={{ height: 8, borderRadius: 4, bgcolor: 'rgba(255,255,255,0.2)', '& .MuiLinearProgress-bar': { bgcolor: '#fff' } }} />
                </Box>
                <Users size={120} style={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.1, color: '#fff' }} />
              </Paper>
            )}

            {/* Profile Identity Card */}
            <Box sx={{ ...glassStyle, p: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Box sx={{ position: 'relative' }}>
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  accept="image/*"
                  onChange={handleAvatarUpload}
                />
                <Avatar
                  src={user?.profile_picture_url || primaryPatient?.profile_picture_url}
                  sx={{ width: 120, height: 120, bgcolor: 'primary.main', fontSize: '3rem', fontWeight: 900, border: '4px solid rgba(59,130,246,0.2)' }}
                >
                  {primaryPatient?.first_name && primaryPatient?.last_name 
                    ? `${primaryPatient.first_name[0]}${primaryPatient.last_name[0]}`
                    : (primaryPatient?.first_name ? primaryPatient.first_name[0] : 'U')}
                </Avatar>
                <IconButton
                  sx={{ position: 'absolute', bottom: 4, right: 4, bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' }, border: '2px solid white' }}
                  size="small"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Edit2 size={14} />
                </IconButton>
              </Box>
              <Box>
                <Stack direction="row" spacing={1} sx={{ mb: 0.5, alignItems: 'center' }}>
                  <Typography variant="h4" sx={{ fontWeight: 900, fontFamily: 'Outfit' }}>
                    {primaryPatient?.first_name} {primaryPatient?.last_name}
                  </Typography>
                  {primaryPatient?.profile_completed && <CheckCircle size={20} color="#10b981" />}
                </Stack>
                <Typography variant="subtitle1" sx={{ color: 'primary.main', fontWeight: 700, mb: 1 }}>
                  Official Multi-sync Member
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Chip label="Primary Holder" size="small" icon={<Star size={12} />} sx={{ fontWeight: 800, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', borderRadius: 2 }} />
                  {primaryPatient?.profile_completed && (
                    <Chip label="Verified" size="small" icon={<CheckCircle size={12} />} sx={{ fontWeight: 800, bgcolor: 'rgba(16,185,129,0.1)', color: '#10b981', borderRadius: 2 }} />
                  )}
                </Stack>
              </Box>
            </Box>

            {/* Personal Details Form */}
            <Box sx={{ ...glassStyle, p: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 900, mb: 4, display: 'flex', alignItems: 'center', gap: 1.5, letterSpacing: -0.5 }}>
                <Box sx={{ p: 1, borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', display: 'flex' }}>
                  <UserIcon size={20} />
                </Box>
                Personal Information
              </Typography>
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth label="First Name" variant="filled"
                    value={formData.first_name} disabled={!isEditing}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth label="Middle Name" variant="filled"
                    value={formData.middle_name} disabled={!isEditing}
                    onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth label="Last Name" variant="filled"
                    value={formData.last_name} disabled={!isEditing}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  />
                </Grid>
                <Grid size={12}>
                  <TextField
                    fullWidth label="Registered Email" variant="filled"
                    value={user?.email} disabled
                    helperText="Contact support to update your registered email."
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth label="Phone Number" variant="filled"
                    placeholder="09XXXXXXXXX"
                    value={formData.phone_number} disabled={!isEditing}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 11);
                      setFormData({ ...formData, phone_number: val });
                    }}
                  />
                </Grid>
                <Grid size={12}>
                  <Box>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1, display: 'block' }}>
                      Date of Birth
                    </Typography>
                    <Grid container spacing={1.5}>
                      <Grid size={5}>
                        <TextField
                          select fullWidth label="Month" variant="filled"
                          value={formData.date_of_birth ? formData.date_of_birth.split('T')[0].split('-')[1] || '' : ''}
                          disabled={!isEditing}
                          onChange={(e) => {
                            const parts = (formData.date_of_birth || '1990-01-01').split('T')[0].split('-');
                            setFormData({ ...formData, date_of_birth: `${parts[0] || '1990'}-${e.target.value}-${parts[2] || '01'}` });
                          }}
                        >
                          {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => (
                            <MenuItem key={m} value={(i + 1).toString().padStart(2, '0')}>{m}</MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                      <Grid size={3}>
                        <TextField
                          select fullWidth label="Day" variant="filled"
                          value={formData.date_of_birth ? formData.date_of_birth.split('T')[0].split('-')[2] || '' : ''}
                          disabled={!isEditing}
                          onChange={(e) => {
                            const parts = (formData.date_of_birth || '1990-01-01').split('T')[0].split('-');
                            setFormData({ ...formData, date_of_birth: `${parts[0] || '1990'}-${parts[1] || '01'}-${e.target.value}` });
                          }}
                        >
                          {Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0')).map(d => (
                            <MenuItem key={d} value={d}>{d}</MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                      <Grid size={4}>
                        <TextField
                          select fullWidth label="Year" variant="filled"
                          value={formData.date_of_birth ? formData.date_of_birth.split('T')[0].split('-')[0] || '' : ''}
                          disabled={!isEditing}
                          onChange={(e) => {
                            const parts = (formData.date_of_birth || '1990-01-01').split('T')[0].split('-');
                            setFormData({ ...formData, date_of_birth: `${e.target.value}-${parts[1] || '01'}-${parts[2] || '01'}` });
                          }}
                        >
                          {Array.from({ length: 100 }, (_, i) => (new Date().getFullYear() - i).toString()).map(y => (
                            <MenuItem key={y} value={y}>{y}</MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                    </Grid>
                  </Box>
                </Grid>
                <Grid size={12}>
                  <TextField
                    select fullWidth label="Gender" variant="filled"
                    value={formData.gender} disabled={!isEditing}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  >
                    <MenuItem value="MALE">Male</MenuItem>
                    <MenuItem value="FEMALE">Female</MenuItem>
                    <MenuItem value="OTHER">Other</MenuItem>
                    <MenuItem value="NON_BINARY">Non-binary</MenuItem>
                    <MenuItem value="PREFER_NOT_TO_SAY">Prefer not to say</MenuItem>
                  </TextField>
                </Grid>
                <Grid size={12}>
                  {isEditing ? (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1, display: 'block' }}>
                        Update Home Address (Structured Selection)
                      </Typography>
                      <PhilippineAddressSelector
                        initialAddressNames={parseAddressParts(formData.address)}
                        onAddressChange={(addr) => {
                          const formatted = `${addr.barangayName}, ${addr.cityName}, ${addr.provinceName}`;
                          setFormData({ ...formData, address: formatted });
                        }}
                      />
                    </Box>
                  ) : (
                    <TextField
                      fullWidth multiline rows={2} label="Home Address" variant="filled"
                      value={formData.address} disabled
                    />
                  )}
                </Grid>
              </Grid>
            </Box>
          </Stack>
        </Grid>

        {/* Right Column: Family & Dependants */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={4}>

            {/* Family Members Section */}
            <Box sx={{ ...glassStyle, p: 4 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Users size={20} color={theme.palette.primary.main} /> Family Profiles
                </Typography>
                <Button
                  startIcon={<Plus size={16} />}
                  sx={{ fontWeight: 800, textTransform: 'none' }}
                  onClick={() => setShowAddModal(true)}
                >
                  Add Member
                </Button>
              </Stack>

              {familyMembers.length === 0 ? (
                <Box sx={{ p: 4, textAlign: 'center', bgcolor: 'rgba(0,0,0,0.02)', borderRadius: 3, border: '2px dashed rgba(0,0,0,0.05)' }}>
                  <Users size={40} style={{ opacity: 0.2, marginBottom: 12 }} />
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                    Add children, spouse, or parents to manage their records.
                  </Typography>
                </Box>
              ) : (
                <List sx={{ p: 0 }}>
                  {familyMembers.map((member) => (
                    <ListItem
                      key={member.id}
                      onClick={() => handleOpenViewModal(member)}
                      sx={{
                        p: 2, mb: 1.5, borderRadius: 3, bgcolor: 'rgba(0,0,0,0.03)',
                        border: '1px solid rgba(0,0,0,0.03)',
                        '&:hover': { bgcolor: 'rgba(0,0,0,0.05)', cursor: 'pointer' }
                      }}
                    >
                      <ListItemIcon>
                        <Avatar src={member.profile_picture_url} sx={{ bgcolor: 'rgba(59,130,246,0.1)', color: '#3b82f6' }}>
                          {member.relationship_to_user === 'SON' ? <Baby size={20} /> : <Smile size={20} />}
                        </Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary={<Typography sx={{ fontWeight: 800 }}>{member.first_name} {member.last_name}</Typography>}
                        slotProps={{ secondary: { component: 'div' } }}
                        secondary={
                          <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                            <Chip label={relationshipLabels[member.relationship_to_user] || member.relationship_to_user} size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }} />
                            <Typography variant="caption" sx={{ fontWeight: 600 }}>{getAge(member.date_of_birth)} yrs • {member.gender}</Typography>
                          </Stack>
                        }
                      />
                      <ListItemSecondaryAction>
                        <IconButton size="small"><ChevronRight size={18} /></IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>

            {/* Security Section */}
            <Box sx={{ ...glassStyle, p: 4, position: 'relative', overflow: 'hidden' }}>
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
                  Ensure your account remains secure by using a strong, unique password.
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

      {/* Logout Confirmation Dialog */}
      <Dialog
        open={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 4, p: 1 } } }}
      >
        <DialogTitle sx={{ fontWeight: 900, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <LogOut size={20} color={theme.palette.error.main} /> Sign Out
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            Are you sure you want to log out? You will need to sign in again to access your medical records and appointments.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 1 }}>
          <Button 
            onClick={() => setShowLogoutConfirm(false)} 
            sx={{ fontWeight: 700, borderRadius: 2 }}
          >
            Stay Logged In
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

      {/* Add Dependant Dialog */}
      <Dialog open={showAddModal} onClose={() => setShowAddModal(false)} maxWidth="xs" fullWidth slotProps={{ paper: { sx: { borderRadius: 4 } } }}>
        <DialogTitle sx={{ fontWeight: 900, fontFamily: 'Outfit' }}>Add Family Member</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 4 }}>
                <TextField
                  fullWidth label="First Name" size="small"
                  value={newDependent.first_name}
                  onChange={(e) => setNewDependent({ ...newDependent, first_name: e.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 4 }}>
                <TextField
                  fullWidth label="Middle Name" size="small"
                  value={newDependent.middle_name}
                  onChange={(e) => setNewDependent({ ...newDependent, middle_name: e.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 4 }}>
                <TextField
                  fullWidth label="Last Name" size="small"
                  value={newDependent.last_name}
                  onChange={(e) => setNewDependent({ ...newDependent, last_name: e.target.value })}
                />
              </Grid>
            </Grid>

            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}>
                <TextField
                  fullWidth label="Phone (Optional)" size="small"
                  placeholder="09XXXXXXXXX"
                  value={newDependent.phone_number}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 11);
                    setNewDependent({ ...newDependent, phone_number: val });
                  }}
                />
              </Grid>
              <Grid size={12}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1, display: 'block' }}>
                    Date of Birth
                  </Typography>
                  <Grid container spacing={1}>
                    <Grid size={5}>
                      <TextField select fullWidth label="Month" size="small" value={newDependent.dob ? newDependent.dob.split('-')[1] || '' : ''} onChange={(e) => {
                        const parts = (newDependent.dob || '2000-01-01').split('-');
                        setNewDependent({ ...newDependent, dob: `${parts[0] || '2000'}-${e.target.value}-${parts[2] || '01'}` });
                      }}>
                        {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => (
                          <MenuItem key={m} value={(i + 1).toString().padStart(2, '0')}>{m}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={3}>
                      <TextField select fullWidth label="Day" size="small" value={newDependent.dob ? newDependent.dob.split('-')[2] || '' : ''} onChange={(e) => {
                        const parts = (newDependent.dob || '2000-01-01').split('-');
                        setNewDependent({ ...newDependent, dob: `${parts[0] || '2000'}-${parts[1] || '01'}-${e.target.value}` });
                      }}>
                        {Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0')).map(d => (
                          <MenuItem key={d} value={d}>{d}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={4}>
                      <TextField select fullWidth label="Year" size="small" value={newDependent.dob ? newDependent.dob.split('-')[0] || '' : ''} onChange={(e) => {
                        const parts = (newDependent.dob || '2000-01-01').split('-');
                        setNewDependent({ ...newDependent, dob: `${e.target.value}-${parts[1] || '01'}-${parts[2] || '01'}` });
                      }}>
                        {Array.from({ length: 100 }, (_, i) => (new Date().getFullYear() - i).toString()).map(y => (
                          <MenuItem key={y} value={y}>{y}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  </Grid>
                </Box>
              </Grid>
            </Grid>

            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}>
                <TextField select fullWidth label="Relationship" size="small" value={newDependent.relationship} onChange={(e) => setNewDependent({ ...newDependent, relationship: e.target.value })}>
                  {Object.entries(relationshipLabels).filter(([val]) => val !== 'SELF').map(([val, label]) => (
                    <MenuItem key={val} value={val}>{label as string}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField select fullWidth label="Gender" size="small" value={newDependent.gender} onChange={(e) => setNewDependent({ ...newDependent, gender: e.target.value })}>
                  <MenuItem value="MALE">Male</MenuItem>
                  <MenuItem value="FEMALE">Female</MenuItem>
                  <MenuItem value="OTHER">Other</MenuItem>
                  <MenuItem value="NON_BINARY">Non-binary</MenuItem>
                  <MenuItem value="PREFER_NOT_TO_SAY">Prefer not to say</MenuItem>
                </TextField>
              </Grid>
            </Grid>

            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, mb: 1, display: 'block' }}>
                Home Address *
              </Typography>
              <PhilippineAddressSelector
                onAddressChange={(addr) => {
                  const formatted = `${addr.barangayName}, ${addr.cityName}, ${addr.provinceName}`;
                  setNewDependent({ ...newDependent, address: formatted });
                }}
              />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setShowAddModal(false)} sx={{ fontWeight: 700 }}>Cancel</Button>
          <Button variant="contained" onClick={handleAddDependent} sx={{ fontWeight: 800, borderRadius: 2 }}>Save Member</Button>
        </DialogActions>
      </Dialog>

      {/* View/Edit Dependant Dialog */}
      <Dialog open={showViewModal} onClose={() => setShowViewModal(false)} maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 4 } } }}>
        <DialogTitle sx={{ fontWeight: 900, fontFamily: 'Outfit', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {isEditingDependent ? 'Edit Dependent Profile' : 'Dependent Details'}
          {!isEditingDependent && (
            <Button startIcon={<Edit2 size={16} />} size="small" onClick={() => setIsEditingDependent(true)}>
              Edit Info
            </Button>
          )}
        </DialogTitle>
        <DialogContent>
          {selectedDependent && (
            <Stack spacing={3} sx={{ mt: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, p: 2, borderRadius: 3, bgcolor: 'rgba(59,130,246,0.05)' }}>
                <Avatar src={selectedDependent.profile_picture_url} sx={{ width: 64, height: 64, bgcolor: 'primary.main' }}>
                  {selectedDependent.relationship_to_user === 'SON' ? <Baby size={32} /> : <Smile size={32} />}
                </Avatar>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    {isEditingDependent ? 'Managing Profile' : `${selectedDependent.first_name} ${selectedDependent.last_name}`}
                  </Typography>
                  <Chip
                    label={relationshipLabels[selectedDependent.relationship_to_user] || selectedDependent.relationship_to_user}
                    size="small"
                    sx={{ height: 20, bgcolor: 'primary.main', color: '#fff', fontWeight: 700 }}
                  />
                </Box>
              </Box>

              <Stack spacing={2.5}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 4 }}>
                    <TextField fullWidth label="First Name" size="small" value={editDependentData.first_name} disabled={!isEditingDependent} onChange={(e) => setEditDependentData({ ...editDependentData, first_name: e.target.value })} />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <TextField fullWidth label="Middle Name" size="small" value={editDependentData.middle_name} disabled={!isEditingDependent} onChange={(e) => setEditDependentData({ ...editDependentData, middle_name: e.target.value })} />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <TextField fullWidth label="Last Name" size="small" value={editDependentData.last_name} disabled={!isEditingDependent} onChange={(e) => setEditDependentData({ ...editDependentData, last_name: e.target.value })} />
                  </Grid>
                </Grid>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <TextField fullWidth label="Phone Number" size="small" value={editDependentData.phone_number} disabled={!isEditingDependent} onChange={(e) => setEditDependentData({ ...editDependentData, phone_number: e.target.value })} />
                  </Grid>
                  <Grid size={12}>
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1, display: 'block' }}>
                        Date of Birth
                      </Typography>
                      <Grid container spacing={1}>
                        <Grid size={5}>
                          <TextField select fullWidth label="Month" size="small" disabled={!isEditingDependent} value={editDependentData.dob ? editDependentData.dob.split('T')[0].split('-')[1] || '' : ''} onChange={(e) => {
                            const parts = (editDependentData.dob || '1990-01-01').split('T')[0].split('-');
                            setEditDependentData({ ...editDependentData, dob: `${parts[0] || '1990'}-${e.target.value}-${parts[2] || '01'}` });
                          }}>
                            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => (
                              <MenuItem key={m} value={(i + 1).toString().padStart(2, '0')}>{m}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                        <Grid size={3}>
                          <TextField select fullWidth label="Day" size="small" disabled={!isEditingDependent} value={editDependentData.dob ? editDependentData.dob.split('T')[0].split('-')[2] || '' : ''} onChange={(e) => {
                            const parts = (editDependentData.dob || '1990-01-01').split('T')[0].split('-');
                            setEditDependentData({ ...editDependentData, dob: `${parts[0] || '1990'}-${parts[1] || '01'}-${e.target.value}` });
                          }}>
                            {Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0')).map(d => (
                              <MenuItem key={d} value={d}>{d}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                        <Grid size={4}>
                          <TextField select fullWidth label="Year" size="small" disabled={!isEditingDependent} value={editDependentData.dob ? editDependentData.dob.split('T')[0].split('-')[0] || '' : ''} onChange={(e) => {
                            const parts = (editDependentData.dob || '1990-01-01').split('T')[0].split('-');
                            setEditDependentData({ ...editDependentData, dob: `${e.target.value}-${parts[1] || '01'}-${parts[2] || '01'}` });
                          }}>
                            {Array.from({ length: 100 }, (_, i) => (new Date().getFullYear() - i).toString()).map(y => (
                              <MenuItem key={y} value={y}>{y}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                      </Grid>
                    </Box>
                  </Grid>
                </Grid>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <TextField select fullWidth label="Relationship" size="small" value={editDependentData.relationship} disabled={!isEditingDependent} onChange={(e) => setEditDependentData({ ...editDependentData, relationship: e.target.value })}>
                      {Object.entries(relationshipLabels).filter(([val]) => val !== 'SELF').map(([val, label]) => (
                        <MenuItem key={val} value={val}>{label as string}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <TextField select fullWidth label="Gender" size="small" value={editDependentData.gender} disabled={!isEditingDependent} onChange={(e) => setEditDependentData({ ...editDependentData, gender: e.target.value })}>
                      <MenuItem value="MALE">Male</MenuItem>
                      <MenuItem value="FEMALE">Female</MenuItem>
                      <MenuItem value="OTHER">Other</MenuItem>
                      <MenuItem value="NON_BINARY">Non-binary</MenuItem>
                      <MenuItem value="PREFER_NOT_TO_SAY">Prefer not to say</MenuItem>
                    </TextField>
                  </Grid>
                </Grid>

                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, mb: 1, display: 'block' }}>
                    Home Address {isEditingDependent && '*'}
                  </Typography>
                  {isEditingDependent ? (
                    <PhilippineAddressSelector
                      initialAddressNames={parseAddressParts(editDependentData.address)}
                      onAddressChange={(addr) => {
                        const formatted = `${addr.barangayName}, ${addr.cityName}, ${addr.provinceName}`;
                        setEditDependentData({ ...editDependentData, address: formatted });
                      }}
                    />
                  ) : (
                    <TextField fullWidth multiline rows={2} variant="filled" value={editDependentData.address} disabled />
                  )}
                </Box>
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setShowViewModal(false)} sx={{ fontWeight: 700 }}>Close</Button>
          {isEditingDependent && (
            <Button variant="contained" onClick={handleUpdateDependent} sx={{ fontWeight: 800, borderRadius: 2 }}>
              Save Changes
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog
        open={showPasswordDialog}
        onClose={() => setShowPasswordDialog(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 4, p: 1 } } }}
      >
        <DialogTitle sx={{ fontWeight: 900, display: 'flex', alignItems: 'center', gap: 1.5 }}>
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
            sx={{ fontWeight: 800, borderRadius: 2, px: 3 }}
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

export default PatientProfileScreen;
