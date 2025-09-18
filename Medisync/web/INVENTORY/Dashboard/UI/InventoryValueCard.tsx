import React from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';

interface InventoryValueCardProps {
  value: number;
}

const InventoryValueCard: React.FC<InventoryValueCardProps> = ({ value = 0 }) => (
  <Card sx={{ mb: 2, borderLeft: '6px solid #10b981', bgcolor: '#f0fdf4' }}>
    <CardContent>
      <Typography variant="h6" sx={{ color: '#047857', fontWeight: 700, mb: 1 }}>
        Total Inventory Value
      </Typography>
      <Box sx={{ fontSize: 28, fontWeight: 700, color: '#047857' }}>
        ₱{value.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </Box>
    </CardContent>
  </Card>
);

export default InventoryValueCard;
