export const getDoctorGlassStyle = (isDark: boolean) => ({
  background: isDark ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255, 255, 255, 0.7)',
  backdropFilter: 'blur(24px)',
  WebkitBackdropFilter: 'blur(24px)',
  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.15)'}`,
  borderRadius: 5,
  boxShadow: isDark 
    ? '0 12px 40px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.05)' 
    : '0 12px 40px rgba(148, 163, 184, 0.06), inset 0 1px 0 rgba(255,255,255,0.5)',
  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
});

export const getSubtle = (isDark: boolean, o: number) => isDark ? `rgba(255,255,255,${o})` : `rgba(15, 23, 42, ${o})`;
