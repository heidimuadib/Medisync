import type { SxProps, Theme } from '@mui/material/styles';

/**
 * Glass Styles — Performance-Optimized
 * 
 * backdrop-filter: blur() is one of the most expensive CSS properties.
 * Each blurred element creates a new compositing layer and requires the browser
 * to sample and blur ALL pixels behind it on every repaint.
 * 
 * Optimization:
 * - Reduced blur from 20px → 8px (4x less pixel sampling)
 * - Removed backdrop-filter from INPUT styles entirely (dozens of inputs on page)
 * - Use solid semi-transparent backgrounds instead of heavy blur compositing
 * - Cached style objects (functions return stable references when isDark doesn't change)
 */

// Cache to prevent re-creating style objects on every render
const styleCache = new Map<string, SxProps<Theme>>();

export const getGlassStyle = (isDark: boolean): SxProps<Theme> => {
  const key = `glass-${isDark}`;
  if (styleCache.has(key)) return styleCache.get(key)!;
  
  const style: SxProps<Theme> = {
    background: isDark 
      ? 'rgba(15, 23, 42, 0.65)'
      : 'rgba(255, 255, 255, 0.7)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.4)'}`,
    borderRadius: 4,
    boxShadow: isDark 
      ? '0 4px 16px 0 rgba(0, 0, 0, 0.25)'
      : '0 4px 16px 0 rgba(148, 163, 184, 0.12)',
  };
  styleCache.set(key, style);
  return style;
};

export const getPanelStyle = (isDark: boolean): SxProps<Theme> => {
  const key = `panel-${isDark}`;
  if (styleCache.has(key)) return styleCache.get(key)!;

  const style: SxProps<Theme> = {
    ...getGlassStyle(isDark),
    padding: 3,
    position: 'relative',
    overflow: 'hidden',
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: '3px',
      background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
      opacity: 0.5,
    }
  };
  styleCache.set(key, style);
  return style;
};

export const getInputStyle = (isDark: boolean): SxProps<Theme> => {
  const key = `input-${isDark}`;
  if (styleCache.has(key)) return styleCache.get(key)!;

  // NO backdrop-filter on inputs — there can be 15+ on screen at once
  const style: SxProps<Theme> = {
    '& .MuiOutlinedInput-root': {
      backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)',
      borderRadius: 3,
      transition: 'border-color 0.15s ease', // Only transition border, not "all"
      '& fieldset': {
        borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
      },
      '&:hover fieldset': {
        borderColor: 'primary.main',
      },
      '&.Mui-focused fieldset': {
        borderWidth: '2px',
      },
    },
    '& .MuiInputLabel-root': {
      fontFamily: 'Outfit, sans-serif',
      fontWeight: 600,
    },
  };
  styleCache.set(key, style);
  return style;
};
