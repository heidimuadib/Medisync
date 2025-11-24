import React from 'react';
import { Card, CardContent, Typography, Button, Stack } from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import AssessmentIcon from '@mui/icons-material/Assessment';

export default function QuickActionsCard() {
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '24px',
        background: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.6)',
        boxShadow: '0 4px 6px rgba(0,0,0,0.02)',
        height: '100%'
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 3 }}>
          Quick Actions
        </Typography>
        <Stack direction="column" spacing={2}>
          <Button
            variant="contained"
            startIcon={<AddShoppingCartIcon />}
            fullWidth
            sx={{
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
              textTransform: 'none',
              fontWeight: 600,
              py: 1.5,
              '&:hover': {
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                boxShadow: '0 6px 16px rgba(59, 130, 246, 0.4)',
              }
            }}
          >
            Create Order
          </Button>
          <Button
            variant="outlined"
            startIcon={<AddCircleIcon />}
            fullWidth
            sx={{
              borderRadius: '12px',
              borderColor: 'rgba(34, 197, 94, 0.5)',
              color: '#16a34a',
              textTransform: 'none',
              fontWeight: 600,
              py: 1.5,
              '&:hover': {
                borderColor: '#16a34a',
                bgcolor: 'rgba(34, 197, 94, 0.05)'
              }
            }}
          >
            Add Product
          </Button>
          <Button
            variant="outlined"
            startIcon={<AssessmentIcon />}
            fullWidth
            sx={{
              borderRadius: '12px',
              borderColor: 'rgba(147, 51, 234, 0.5)',
              color: '#9333ea',
              textTransform: 'none',
              fontWeight: 600,
              py: 1.5,
              '&:hover': {
                borderColor: '#9333ea',
                bgcolor: 'rgba(147, 51, 234, 0.05)'
              }
            }}
          >
            Run Report
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

