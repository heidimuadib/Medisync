import React from 'react';
import { Box, Typography } from '@mui/material';

export default function POSDashboard() {
  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 2 }}>POS Dashboard</Typography>
      <Typography variant="body1" sx={{ color: '#475569' }}>
        Overview of POS KPIs such as daily sales, orders, and top products.
      </Typography>
    </Box>
  );
}



