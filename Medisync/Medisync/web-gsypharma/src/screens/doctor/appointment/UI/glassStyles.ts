export const getDoctorGlassStyle = (isDark: boolean) => ({
  background: isDark ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.8)',
  backdropFilter: 'blur(32px) saturate(200%)',
  WebkitBackdropFilter: 'blur(32px) saturate(200%)',
  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(148, 163, 184, 0.25)'}`,
  borderRadius: 6,
  boxShadow: isDark 
    ? '0 20px 50px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.05)' 
    : '0 20px 50px rgba(148, 163, 184, 0.1), inset 0 1px 0 rgba(255,255,255,0.6)',
  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
});

export const getSubtle = (isDark: boolean, o: number) => isDark ? `rgba(255,255,255,${o})` : `rgba(15, 23, 42, ${o})`;
