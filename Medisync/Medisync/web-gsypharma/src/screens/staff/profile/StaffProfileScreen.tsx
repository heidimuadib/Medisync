import React, { useState } from 'react';
import { Box, Typography, Stack, Grid, Avatar, Button, Chip, TextField, IconButton, useTheme } from '@mui/material';
import { Mail, Phone, MapPin, BadgeCent, Edit2, Shield, Activity, User as UserIcon, Calendar, Lock } from 'lucide-react';

// Common subtle/glass helpers
const getGlassStyle = (isDark: boolean) => ({
  background: isDark ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.65)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.2)'}`,
  borderRadius: 5,
  boxShadow: isDark 
    ? '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.05)' 
    : '0 8px 32px rgba(148, 163, 184, 0.08), inset 0 1px 0 rgba(255,255,255,0.6)',
  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
});
const subtle = (isDark: boolean, o: number) => isDark ? `rgba(255,255,255,${o})` : `rgba(0,0,0,${o})`;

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
  permissions: ['Queue Management', 'Vitals Entry', 'Appointment Moderation'],
  assignedDoctors: ['Dr. Sarah Jenkins (Cardiology)', 'Dr. Michael Chen (Dermatology)'],
  recentActivity: [
    { action: 'Recorded Vitals for Queue A-021', time: '10 mins ago' },
    { action: 'Approved Appointment Request #829', time: '1 hour ago' },
    { action: 'Called Patient to Room 3', time: '2 hours ago' },
  ]
};

export const StaffProfileScreen: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glassStyle = getGlassStyle(isDark);
  
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: MOCK_PROFILE.firstName,
    lastName: MOCK_PROFILE.lastName,
    phone: MOCK_PROFILE.phone,
    gender: MOCK_PROFILE.gender,
  });

  const handleSave = () => {
    setIsEditing(false);
    // Real implementation would API call here
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: 'auto', position: 'relative' }}>
      
      {/* Background glow effects */}
      {isDark && (
        <Box sx={{ 
          position: 'absolute', top: 0, left: '20%', width: 500, height: 500, 
          background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 60%)', 
          pointerEvents: 'none', zIndex: -1 
        }} />
      )}

      {/* --- Page Header --- */}
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 5 }}>
        <Box>
           <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -1, mb: 1 }}>My Profile</Typography>
           <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>Manage your staff identity and clinical permissions.</Typography>
        </Box>
        <Button 
          variant={isEditing ? "contained" : "outlined"}
          onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          startIcon={isEditing ? <Lock size={18} /> : <Edit2 size={18} />}
          sx={{ borderRadius: 3, fontWeight: 800, px: 3, py: 1 }}
        >
          {isEditing ? 'Save Changes' : 'Edit Profile'}
        </Button>
      </Stack>

      <Grid container spacing={4}>
        {/* --- Left Column: Identity & Contact --- */}
        <Grid xs={12} md={7}>
          <Stack spacing={4}>
            
            {/* Identity Card */}
            <Box sx={{ ...glassStyle, p: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
               <Avatar sx={{ width: 100, height: 100, bgcolor: 'primary.main', fontSize: '2.5rem', fontWeight: 800 }}>
                 {formData.firstName[0]}{formData.lastName[0]}
               </Avatar>
               <Box>
                 <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
                   {formData.firstName} {formData.lastName}
                 </Typography>
                 <Typography variant="subtitle1" sx={{ color: 'primary.main', fontWeight: 700, mb: 1 }}>
                   {MOCK_PROFILE.role} • {MOCK_PROFILE.department}
                 </Typography>
                 <Chip label="Active Account" size="small" sx={{ bgcolor: 'rgba(16,185,129,0.1)', color: '#10b981', fontWeight: 800 }} />
               </Box>
            </Box>

            {/* Editing / Contact Form */}
            <Box sx={{ ...glassStyle, p: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>Personal Information</Typography>
              <Grid container spacing={3}>
                 <Grid xs={12} sm={6}>
                   <TextField 
                     fullWidth label="First Name" 
                     value={formData.firstName} 
                     onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                     disabled={!isEditing} 
                   />
                 </Grid>
                 <Grid xs={12} sm={6}>
                   <TextField 
                     fullWidth label="Last Name" 
                     value={formData.lastName} 
                     onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                     disabled={!isEditing} 
                   />
                 </Grid>
                 <Grid xs={12} sm={6}>
                   <TextField fullWidth label="Gender" value={formData.gender} disabled={!isEditing} onChange={(e) => setFormData({...formData, gender: e.target.value})} />
                 </Grid>
                 <Grid xs={12} sm={6}>
                   <TextField fullWidth label="Phone Number" value={formData.phone} disabled={!isEditing} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
                 </Grid>
                 <Grid xs={12}>
                   <TextField 
                    fullWidth label="Work Email" 
                    value={MOCK_PROFILE.email} 
                    disabled 
                    helperText="Please contact IT to change your official work email." 
                   />
                 </Grid>
              </Grid>
            </Box>

            {/* Credentials / Branch */}
            <Box sx={{ ...glassStyle, p: 4 }}>
               <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>Employment Details</Typography>
               <Stack spacing={2.5}>
                 <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                   <Box sx={{ p: 1, borderRadius: 2, bgcolor: 'rgba(59,130,246,0.1)', color: '#3b82f6' }}><BadgeCent size={20} /></Box>
                   <Box>
                     <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>Employee ID</Typography>
                     <Typography variant="body1" sx={{ fontWeight: 800 }}>{MOCK_PROFILE.employeeId}</Typography>
                   </Box>
                 </Stack>
                 <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                   <Box sx={{ p: 1, borderRadius: 2, bgcolor: 'rgba(59,130,246,0.1)', color: '#3b82f6' }}><MapPin size={20} /></Box>
                   <Box>
                     <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>Primary Branch</Typography>
                     <Typography variant="body1" sx={{ fontWeight: 800 }}>{MOCK_PROFILE.branch}</Typography>
                   </Box>
                 </Stack>
               </Stack>
            </Box>

          </Stack>
        </Grid>

        {/* --- Right Column: Roles & Activity --- */}
        <Grid xs={12} md={5}>
          <Stack spacing={4}>
            
            {/* Roles & Permissions */}
            <Box sx={{ ...glassStyle, p: 4, border: `1px solid ${isDark ? 'rgba(139,92,246,0.3)' : 'rgba(139,92,246,0.4)'}` }}>
               <Typography variant="h6" sx={{ fontWeight: 800, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                 <Shield size={20} style={{ color: '#8b5cf6' }} /> System Permissions
               </Typography>
               <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                 Your current role automatically grants you access to the following clinical modules.
               </Typography>
               
               <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
                 {MOCK_PROFILE.permissions.map((perm, i) => (
                   <Chip key={i} label={perm} sx={{ bgcolor: 'rgba(139,92,246,0.1)', color: '#8b5cf6', fontWeight: 800 }} />
                 ))}
               </Stack>
            </Box>

            {/* Assigned Scope */}
            <Box sx={{ ...glassStyle, p: 4 }}>
               <Typography variant="h6" sx={{ fontWeight: 800, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                 <UserIcon size={20} style={{ color: '#3b82f6' }} /> Scope of Assignment
               </Typography>
               <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                 You are currently prioritizing patients for the following physicians:
               </Typography>

               <Stack spacing={2}>
                 {MOCK_PROFILE.assignedDoctors.map((doc, i) => (
                   <Box key={i} sx={{ p: 2, borderRadius: 3, bgcolor: subtle(isDark, 0.03), border: `1px solid ${subtle(isDark, 0.06)}` }}>
                     <Typography variant="body2" sx={{ fontWeight: 800 }}>{doc}</Typography>
                   </Box>
                 ))}
               </Stack>
            </Box>

            {/* Audit / Recent Activity */}
            <Box sx={{ ...glassStyle, p: 4 }}>
               <Typography variant="h6" sx={{ fontWeight: 800, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                 <Activity size={20} style={{ color: '#10b981' }} /> Recent Activity
               </Typography>
               
               <Stack spacing={3}>
                 {MOCK_PROFILE.recentActivity.map((act, i) => (
                   <Box key={i} sx={{ position: 'relative', pl: 3, '&::before': { content: '""', position: 'absolute', left: 0, top: 4, bottom: -20, width: 2, bgcolor: i === MOCK_PROFILE.recentActivity.length - 1 ? 'transparent' : subtle(isDark, 0.08) } }}>
                     <Box sx={{ position: 'absolute', left: -4, top: 4, width: 10, height: 10, borderRadius: '50%', bgcolor: '#10b981' }} />
                     <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>{act.action}</Typography>
                     <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>{act.time}</Typography>
                   </Box>
                 ))}
               </Stack>
            </Box>

          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
};

export default StaffProfileScreen;
