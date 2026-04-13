import React from 'react';
import { Box, Typography } from '@mui/material';
import { BloodtypeOutlined, FavoriteBorderOutlined, ThermostatOutlined, AirOutlined, ScaleOutlined, HeightOutlined, FavoriteBorder } from '@mui/icons-material';
import { type Vitals } from '../brain/recordsTypes';
import { getPanelStyle } from './glassStyles';

interface Props {
  vitals: Vitals;
  isDark: boolean;
}

export const VitalsPanel: React.FC<Props> = ({ vitals, isDark }) => {
  const panelStyle = getPanelStyle(isDark);

  const VitalRow = ({ label, value, unit, icon, color }: { label: string, value: string | number, unit: string, icon: React.ReactNode, color: string }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
      <Box sx={{ 
        width: 36, 
        height: 36, 
        borderRadius: 2.5, 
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
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', lineHeight: 1 }}>{label}</Typography>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
          <Typography variant="body1" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2, mt: 0.2 }}>{value}</Typography>
          <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>{unit}</Typography>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ ...panelStyle }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ 
            p: 1, 
            borderRadius: 2, 
            bgcolor: 'rgba(239, 68, 68, 0.1)', 
            color: 'error.main',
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
        <VitalRow label="Blood Pressure" value={vitals.bp} unit="mmHg" icon={<BloodtypeOutlined fontSize="small" />} color="220, 38, 38" />
        <VitalRow label="Heart Rate" value={vitals.hr} unit="bpm" icon={<FavoriteBorderOutlined fontSize="small" />} color="225, 29, 72" />
        <VitalRow label="Temperature" value={vitals.temp} unit="°C" icon={<ThermostatOutlined fontSize="small" />} color="217, 119, 6" />
        <VitalRow label="O2 Saturation" value={vitals.o2} unit="%" icon={<AirOutlined fontSize="small" />} color="14, 165, 233" />
        <VitalRow label="Weight" value={vitals.weight} unit="kg" icon={<ScaleOutlined fontSize="small" />} color="71, 85, 105" />
        <VitalRow label="Height" value={vitals.height} unit="cm" icon={<HeightOutlined fontSize="small" />} color="71, 85, 105" />
      </Box>
    </Box>
  );
};
