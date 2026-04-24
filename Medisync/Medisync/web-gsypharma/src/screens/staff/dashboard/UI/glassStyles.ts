import { alpha } from '@mui/material';

export const getGlassStyle = (isDark: boolean) => ({
  background: isDark 
    ? 'rgba(15, 23, 42, 0.65)' 
    : 'rgba(255, 255, 255, 0.75)',
  backdropFilter: 'blur(24px) saturate(200%)',
  WebkitBackdropFilter: 'blur(24px) saturate(200%)',
  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(148, 163, 184, 0.2)'}`,
  borderRadius: 6,
  boxShadow: isDark 
    ? '0 12px 40px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.05)'
    : '0 12px 40px rgba(148, 163, 184, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
});

export const getSubtle = (isDark: boolean, opacity: number) => 
  isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`;

export const getGlow = (color: string) => ({
  boxShadow: `0 0 20px ${alpha(color, 0.3)}`,
});
