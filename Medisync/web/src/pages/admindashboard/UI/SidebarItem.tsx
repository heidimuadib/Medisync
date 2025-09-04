import React from 'react';
import { Box, Typography } from '@mui/material';

export default function SidebarItem({ icon, label, active, collapsed, onClick }: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  collapsed: boolean;
  onClick: () => void;
}) {
  return (
    <Box
      onClick={onClick}
      className={`mb-1 ${active ? 'text-white' : 'text-slate-400'}`}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        p: 2,
        borderRadius: 2,
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        bgcolor: active ? '#3b82f6' : 'transparent',
        '&:hover': { bgcolor: active ? '#2563eb' : '#334155', color: 'white' },
      }}
    >
      {icon}
      {!collapsed && (
        <Typography variant="body2" sx={{ fontWeight: 500 }}>
          {label}
        </Typography>
      )}
    </Box>
  );
}


