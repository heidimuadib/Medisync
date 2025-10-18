import React from 'react';
import { Box, Typography } from '@mui/material';

export default function POSSales() {
  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 2 }}>POS Sales</Typography>
      <Typography variant="body1" sx={{ color: '#475569' }}>
        Sales list, filters, and quick insights for POS transactions.
      </Typography>
    </Box>
  );
}



