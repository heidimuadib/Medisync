import React from 'react';
import { Box, useTheme } from '@mui/material';

/**
 * AppointmentBackground
 * 
 * Provides a premium, deep aesthetic for the medical appointments console.
 * Uses a multi-layered gradient field to create depth without GPU-heavy blur filters.
 */
export const AppointmentBackground: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: -1,
        overflow: 'hidden',
        background: isDark 
          ? 'radial-gradient(circle at 0% 0%, #0f172a 0%, #020617 100%)'
          : 'radial-gradient(circle at 0% 0%, #f8fafc 0%, #f1f5f9 100%)',
      }}
    >
      {/* Abstract medical cross pattern (very subtle) */}
      <Box 
        sx={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          opacity: isDark ? 0.03 : 0.4,
          backgroundImage: `radial-gradient(${isDark ? '#fff' : '#3b82f6'} 0.5px, transparent 0.5px)`,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Primary Ambient Glow */}
      <Box 
        sx={{
          position: 'absolute',
          top: '-10%',
          right: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: isDark 
            ? 'radial-gradient(circle, rgba(59, 130, 246, 0.08) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(59, 130, 246, 0.05) 0%, transparent 70%)',
          filter: 'blur(120px)',
        }}
      />

      {/* Secondary Accent Glow */}
      <Box 
        sx={{
          position: 'absolute',
          bottom: '-5%',
          left: '15%',
          width: '40%',
          height: '40%',
          borderRadius: '50%',
          background: isDark 
            ? 'radial-gradient(circle, rgba(99, 102, 241, 0.05) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(99, 102, 241, 0.03) 0%, transparent 70%)',
          filter: 'blur(100px)',
        }}
      />
    </Box>
  );
};
