import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import InventoryIcon from '@mui/icons-material/Inventory2';
import FlashOnIcon from '@mui/icons-material/FlashOn';

interface QuickActionsProps {
  onReceiveStock: () => void;
  onAddProduct: () => void;
  onGenerateReport?: () => void;
}

const QuickActions: React.FC<QuickActionsProps> = ({ onReceiveStock, onAddProduct, onGenerateReport }) => (
  <Box sx={{ 
    display: 'flex', 
    flexDirection: 'column', 
    gap: 2, 
    mb: 2, 
    p: 3, 
    borderRadius: 4, 
    border: '1px solid rgba(255,255,255,0.25)', 
    bgcolor: 'rgba(255,255,255,0.25)', 
    backdropFilter: 'blur(18px)', 
    boxShadow: '0 12px 40px rgba(59,130,246,0.15)',
    minWidth: 280
  }}>
    {/* Aesthetic Title */}
    <Box sx={{ 
      display: 'flex', 
      alignItems: 'center', 
      gap: 1.5, 
      mb: 2,
      pb: 2,
      borderBottom: '1px solid rgba(59,130,246,0.2)'
    }}>
      <FlashOnIcon sx={{ 
        color: '#3b82f6', 
        fontSize: 28,
        filter: 'drop-shadow(0 0 8px rgba(59,130,246,0.4))'
      }} />
      <Typography 
        variant="h6" 
        sx={{ 
          color: '#0f172a', 
          fontWeight: 900, 
          letterSpacing: 1.2,
          background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          textShadow: '0 2px 4px rgba(59,130,246,0.3)'
        }}
      >
        QUICK ACTIONS
      </Typography>
    </Box>

    {/* Vertical Action Buttons */}
    <Button
      variant="contained"
      color="primary"
      size="large"
      startIcon={<InventoryIcon />}
      sx={{ 
        fontWeight: 800, 
        borderRadius: 3, 
        boxShadow: '0 8px 24px rgba(59,130,246,0.4)',
        py: 1.5,
        fontSize: '1rem',
        textTransform: 'none',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 12px 32px rgba(59,130,246,0.5)',
        },
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
      onClick={onReceiveStock}
    >
      Receive Stock
    </Button>
    <Button
      variant="contained"
      color="success"
      size="large"
      startIcon={<AddIcon />}
      sx={{ 
        fontWeight: 800, 
        borderRadius: 3, 
        boxShadow: '0 8px 24px rgba(16,185,129,0.4)',
        py: 1.5,
        fontSize: '1rem',
        textTransform: 'none',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 12px 32px rgba(16,185,129,0.5)',
        },
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
      onClick={onAddProduct}
    >
      Add New Product
    </Button>
    <Button
      variant="outlined"
      color="primary"
      size="large"
      onClick={onGenerateReport}
      sx={{ 
        fontWeight: 800, 
        borderRadius: 3,
        py: 1.5,
        fontSize: '1rem',
        textTransform: 'none',
        borderWidth: 2,
        '&:hover': {
          transform: 'translateY(-2px)',
          borderWidth: 2,
          boxShadow: '0 8px 24px rgba(59,130,246,0.3)',
        },
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
    >
      Generate Report
    </Button>
  </Box>
);

export default QuickActions;
