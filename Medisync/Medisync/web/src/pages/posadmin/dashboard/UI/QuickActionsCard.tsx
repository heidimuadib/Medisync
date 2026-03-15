import React from 'react';
import { Card, CardContent, Typography, Button, Stack } from '@mui/material';
import { Link } from 'react-router-dom';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import HistoryIcon from '@mui/icons-material/History';
import InventoryIcon from '@mui/icons-material/Inventory';

export default function QuickActionsCard() {
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '16px',
        background: 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.6)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        height: '100%',
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b', mb: 2 }}>
          Quick Actions
        </Typography>
        <Stack direction="column" spacing={1.5}>
          <Button
            component={Link}
            to="/pos"
            variant="contained"
            startIcon={<AddShoppingCartIcon />}
            fullWidth
            sx={{
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              textTransform: 'none',
              fontWeight: 600,
              py: 1.25,
              boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)',
              '&:hover': { background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)' },
            }}
          >
            + New Sale
          </Button>
          <Button
            component={Link}
            to="/pos-admin/sales"
            variant="outlined"
            startIcon={<HistoryIcon />}
            fullWidth
            sx={{
              borderRadius: '12px',
              borderColor: 'rgba(34, 197, 94, 0.5)',
              color: '#16a34a',
              textTransform: 'none',
              fontWeight: 600,
              py: 1.25,
              '&:hover': { borderColor: '#16a34a', bgcolor: 'rgba(34, 197, 94, 0.05)' },
            }}
          >
            View Sales
          </Button>
          <Button
            component={Link}
            to="/inventory/dashboard"
            variant="outlined"
            startIcon={<InventoryIcon />}
            fullWidth
            sx={{
              borderRadius: '12px',
              borderColor: 'rgba(147, 51, 234, 0.5)',
              color: '#9333ea',
              textTransform: 'none',
              fontWeight: 600,
              py: 1.25,
              '&:hover': { borderColor: '#9333ea', bgcolor: 'rgba(147, 51, 234, 0.05)' },
            }}
          >
            Inventory
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
