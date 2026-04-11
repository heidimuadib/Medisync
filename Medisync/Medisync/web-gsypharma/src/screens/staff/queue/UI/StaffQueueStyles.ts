export const getGlassCard = (isDark: boolean) => ({
  background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.55)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(255,255,255,0.7)',
  borderRadius: 4,
  boxShadow: isDark
    ? '0 8px 32px rgba(0,0,0,0.2), 0 0 0 1px rgba(255,255,255,0.03)'
    : '0 8px 32px rgba(148,163,184,0.12), inset 0 1px 0 rgba(255,255,255,0.6)',
  transition: 'all 0.3s ease',
});

export const getGlassCardHover = (isDark: boolean) => ({
  '&:hover': {
    border: isDark ? '1px solid rgba(59,130,246,0.12)' : '1px solid rgba(255,255,255,0.9)',
    boxShadow: isDark
      ? '0 8px 40px rgba(0,0,0,0.25), 0 0 20px rgba(59,130,246,0.06)'
      : '0 12px 40px rgba(148,163,184,0.18), 0 0 0 1px rgba(59,130,246,0.08)',
    transform: 'translateY(-2px)',
  }
});
