import React from 'react';
import { Box, Typography } from '@mui/material';
import { BloodtypeOutlined, FavoriteBorderOutlined, ThermostatOutlined, AirOutlined, ScaleOutlined, HeightOutlined, FavoriteBorder } from '@mui/icons-material';
import { type Vitals } from '../brain/recordsTypes';
// Plain white surfaces (spec §3).
const panelSx = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
  boxShadow: 'none',
  padding: 3,
  position: 'relative',
  overflow: 'hidden',
} as const;


interface Props {
  vitals: Vitals;
  isDark: boolean;
}

export const VitalsPanel: React.FC<Props> = ({ vitals }) => {

  const VitalRow = ({ label, value, unit, icon }: { label: string, value: string | number, unit: string, icon: React.ReactNode }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
      <Box sx={{
        width: 36,
        height: 36,
        borderRadius: '6px',
        bgcolor: '#f8fafc',
        border: '1px solid #e2e8f0',
        color: 'primary.main',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}>
        {icon}
      </Box>
      <Box>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', lineHeight: 1 }}>{label}</Typography>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
          <Typography variant="body1" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2, mt: 0.2 }}>{value}</Typography>
          <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>{unit}</Typography>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ ...panelSx }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{
            p: 1,
            borderRadius: '6px',
            bgcolor: '#f8fafc',
            border: '1px solid #e2e8f0',
            color: 'primary.main',
            display: 'flex'
          }}>
            <FavoriteBorder />
          </Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Triage Vitals</Typography>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          READ-ONLY
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <VitalRow label="Blood Pressure" value={vitals.bp} unit="mmHg" icon={<BloodtypeOutlined fontSize="small" />} />
        <VitalRow label="Heart Rate" value={vitals.hr} unit="bpm" icon={<FavoriteBorderOutlined fontSize="small" />} />
        <VitalRow label="Temperature" value={vitals.temp} unit="°C" icon={<ThermostatOutlined fontSize="small" />} />
        <VitalRow label="O2 Saturation" value={vitals.o2} unit="%" icon={<AirOutlined fontSize="small" />} />
        <VitalRow label="Weight" value={vitals.weight} unit="kg" icon={<ScaleOutlined fontSize="small" />} />
        <VitalRow label="Height" value={vitals.height} unit="cm" icon={<HeightOutlined fontSize="small" />} />
      </Box>
    </Box>
  );
};
