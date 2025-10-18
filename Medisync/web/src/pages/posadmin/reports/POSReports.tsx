import React from 'react';
import { Box, Typography } from '@mui/material';

export default function POSReports() {
  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 2 }}>POS Reports</Typography>
      <Typography variant="body1" sx={{ color: '#475569' }}>
        Reporting for POS: sales by product, category, and time periods.
      </Typography>
    </Box>
  );
}



