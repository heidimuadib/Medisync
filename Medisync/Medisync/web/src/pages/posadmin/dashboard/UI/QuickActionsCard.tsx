import React from 'react';
import { Paper, CardContent, Typography, Button, Stack, Box } from '@mui/material';
import { Link } from 'react-router-dom';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import HistoryIcon from '@mui/icons-material/History';
import InventoryIcon from '@mui/icons-material/Inventory';
import BoltIcon from '@mui/icons-material/Bolt';

export default function QuickActionsCard() {
  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: 5,
        background: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(20px) saturate(180%)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 8px 32px rgba(31, 38, 135, 0.07)',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 12px 40px rgba(31, 38, 135, 0.12)',
        },
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
          <Box sx={{ p: 1, borderRadius: '12px', bgcolor: 'rgba(234, 179, 8, 0.1)', color: '#ca8a04', display: 'flex' }}>
            <BoltIcon sx={{ fontSize: 22 }} />
          </Box>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '0.85rem' }}>
              Quick Actions
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
              Efficiency utilities
            </Typography>
          </Box>
        </Box>

        <Stack direction="column" spacing={2}>
          <Button
            component={Link}
            to="/pos"
            variant="contained"
            startIcon={<AddShoppingCartIcon />}
            fullWidth
            sx={{
              borderRadius: 3,
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              textTransform: 'none',
              fontWeight: 800,
              py: 1.5,
              fontSize: '0.9rem',
              boxShadow: '0 4px 14px rgba(59, 130, 246, 0.3)',
              '&:hover': { 
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                boxShadow: '0 6px 20px rgba(59, 130, 246, 0.4)',
                transform: 'translateY(-2px)'
              },
              transition: 'all 0.2s ease',
            }}
          >
            Terminal View
          </Button>
          
          <Button
            component={Link}
            to="/pos-admin/sales"
            variant="outlined"
            startIcon={<HistoryIcon />}
            fullWidth
            sx={{
              borderRadius: 3,
              border: '2px solid rgba(34, 197, 94, 0.2)',
              color: '#16a34a',
              textTransform: 'none',
              fontWeight: 700,
              py: 1.5,
              fontSize: '0.9rem',
              '&:hover': { 
                border: '2px solid #16a34a', 
                bgcolor: 'rgba(34, 197, 94, 0.05)',
                transform: 'translateY(-2px)'
              },
              transition: 'all 0.2s ease',
            }}
          >
            Transaction History
          </Button>

          <Button
            component={Link}
            to="/inventory/dashboard"
            variant="outlined"
            startIcon={<InventoryIcon />}
            fullWidth
            sx={{
              borderRadius: 3,
              border: '2px solid rgba(147, 51, 234, 0.2)',
              color: '#9333ea',
              textTransform: 'none',
              fontWeight: 700,
              py: 1.5,
              fontSize: '0.9rem',
              '&:hover': { 
                border: '2px solid #9333ea', 
                bgcolor: 'rgba(147, 51, 234, 0.05)',
                transform: 'translateY(-2px)'
              },
              transition: 'all 0.2s ease',
            }}
          >
            Inventory Control
          </Button>
        </Stack>
      </CardContent>
    </Paper>
  );
}
