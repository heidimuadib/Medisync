import React from 'react';
import { Box, Typography } from '@mui/material';

export default function SystemHealthFooter() {
  return (
    <Box 
      className="bg-white border border-slate-200 rounded"
      sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2, boxShadow: 1 }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981' }} />
          <Typography variant="body2" sx={{ color: '#64748b' }}>Database: Healthy</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981' }} />
          <Typography variant="body2" sx={{ color: '#64748b' }}>API: Online</Typography>
        </Box>
      </Box>
      <Typography variant="body2" sx={{ color: '#64748b' }}>Last Backup: 2 hours ago</Typography>
    </Box>
  );
}


