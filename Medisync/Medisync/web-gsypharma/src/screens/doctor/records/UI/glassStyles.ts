export const getGlassStyle = (isDark: boolean = true) => ({
  background: isDark ? '#0f172a' : '#ffffff',
  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0'}`,
  borderRadius: 4, // 16px roughly for web
  boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 12px rgba(0,0,0,0.03)'
});

export const getPanelStyle = (isDark: boolean = true) => ({
  backgroundColor: isDark ? '#1e293b' : '#ffffff',
  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0'}`,
  borderRadius: 4,
  p: 3,
  boxShadow: isDark ? 'none' : '0 2px 8px rgba(0,0,0,0.02)'
});

export const getInputStyle = (isDark: boolean = true) => ({
  '& .MuiOutlinedInput-root': {
    backgroundColor: isDark ? '#0f172a' : '#f8fafc',
    borderRadius: 3, // slightly less rounded than panel
    transition: 'all 0.2s',
    '& fieldset': {
      borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'
    },
    '&:hover fieldset': {
      borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'
    },
    '&.Mui-focused fieldset': {
      borderColor: 'primary.main',
      borderWidth: '1px'
    }
  },
  '& .MuiInputBase-input': {
    color: isDark ? '#f8fafc' : '#0f172a',
    fontSize: '0.95rem',
    lineHeight: 1.6
  }
});
