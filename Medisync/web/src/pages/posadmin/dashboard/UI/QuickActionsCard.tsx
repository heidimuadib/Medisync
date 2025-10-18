import React from 'react';
import { Card, CardContent, Typography, Button, Stack } from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import AssessmentIcon from '@mui/icons-material/Assessment';

export default function QuickActionsCard() {
  return (
    <Card sx={{ borderRadius: 3, boxShadow: 1 }}>
      <CardContent>
        <Typography variant="subtitle1" sx={{ color: '#64748b', mb: 2 }}>
          Quick Actions
        </Typography>
        <Stack direction="column" spacing={2}>
          <Button variant="contained" color="primary" startIcon={<AddShoppingCartIcon />} fullWidth>
            Create Order
          </Button>
          <Button variant="outlined" color="success" startIcon={<AddCircleIcon />} fullWidth>
            Add Product
          </Button>
          <Button variant="outlined" color="secondary" startIcon={<AssessmentIcon />} fullWidth>
            Run Report
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

