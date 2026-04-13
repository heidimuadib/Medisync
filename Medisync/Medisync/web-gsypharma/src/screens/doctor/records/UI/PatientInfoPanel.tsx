import React from 'react';
import { Box, Typography, Stack, Divider, Chip } from '@mui/material';
import { PersonOutlined, BadgeOutlined, CakeOutlined, BloodtypeOutlined, PhoneOutlined } from '@mui/icons-material';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import { type PatientRecord } from '../brain/recordsTypes';
import { getPanelStyle } from './glassStyles';

interface Props {
  patient: PatientRecord;
  isDark: boolean;
}

export const PatientInfoPanel: React.FC<Props> = ({ patient, isDark }) => {
  const panelStyle = getPanelStyle(isDark);

  const InfoRow = ({ label, value, icon, color }: { label: string, value: React.ReactNode, icon: React.ReactNode, color: string }) => (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 1.5, gap: 1.5 }}>
      <Box sx={{ 
        width: 32, 
        height: 32, 
        borderRadius: 2, 
        bgcolor: isDark ? `rgba(${color}, 0.15)` : `rgba(${color}, 0.1)`, 
        color: `rgb(${color})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}>
        {icon}
      </Box>
      <Box>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', lineHeight: 1.2 }}>{label}</Typography>
        <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary', mt: 0.2 }}>{value}</Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ ...panelStyle }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <Box sx={{ 
          p: 1, 
          borderRadius: 2, 
          bgcolor: 'rgba(59, 130, 246, 0.1)', 
          color: 'primary.main',
          display: 'flex'
        }}>
          <PersonOutlined />
        </Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Profile Summary</Typography>
      </Box>

      <Stack spacing={0}>
        <InfoRow label="Patient ID" value={patient.id} icon={<BadgeOutlined fontSize="small" />} color="59, 130, 246" />
        <InfoRow label="Patient Name" value={patient.name} icon={<PersonOutlined fontSize="small" />} color="139, 92, 246" />
        <InfoRow label="Age & Gender" value={`${patient.age} Y / ${patient.gender}`} icon={<CakeOutlined fontSize="small" />} color="236, 72, 153" />
        <InfoRow label="Blood Type" value={patient.bloodType} icon={<BloodtypeOutlined fontSize="small" />} color="239, 68, 68" />
        <InfoRow label="Contact Number" value={patient.contact} icon={<PhoneOutlined fontSize="small" />} color="16, 185, 129" />
      </Stack>

      <Divider sx={{ my: 2, borderColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }} />
      
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <VerifiedUserOutlinedIcon fontSize="small" color="error" />
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>ALLERGIES</Typography>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
        {patient.allergies.length > 0 ? (
          patient.allergies.map((allergy, i) => (
             <Chip key={i} label={allergy} size="small" color="error" variant="outlined" sx={{ borderRadius: 1 }} />
          ))
        ) : (
          <Typography variant="body2" color="text.secondary">No known allergies</Typography>
        )}
      </Box>
    </Box>
  );
};
