import { alpha } from '@mui/material';

export const getGlassStyle = (isDark: boolean) => ({
  background: isDark 
    ? 'rgba(17, 24, 39, 0.7)' 
    : 'rgba(255, 255, 255, 0.7)',
  backdropFilter: 'blur(16px) saturate(180%)',
  WebkitBackdropFilter: 'blur(16px) saturate(180%)',
  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.4)'}`,
  borderRadius: 4,
  boxShadow: isDark 
    ? '0 8px 32px 0 rgba(0, 0, 0, 0.4)'
    : '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
});

export const getSubtle = (isDark: boolean, opacity: number) => 
  isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`;

export const getGlow = (color: string) => ({
  boxShadow: `0 0 20px ${alpha(color, 0.3)}`,
});
