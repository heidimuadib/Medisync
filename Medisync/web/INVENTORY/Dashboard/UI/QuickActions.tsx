import React from 'react';
import { Box, Button } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import InventoryIcon from '@mui/icons-material/Inventory2';

interface QuickActionsProps {
  onReceiveStock: () => void;
  onAddProduct: () => void;
  onGenerateReport?: () => void;
}

const QuickActions: React.FC<QuickActionsProps> = ({ onReceiveStock, onAddProduct, onGenerateReport }) => (
  <Box sx={{ display: 'flex', gap: 2, mb: 2, p: 2, borderRadius: 4, border: '1px solid rgba(255,255,255,0.25)', bgcolor: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(18px)', boxShadow: '0 12px 40px rgba(59,130,246,0.15)' }}>
    <Button
      variant="contained"
      color="primary"
      size="large"
      startIcon={<InventoryIcon />}
      sx={{ fontWeight: 800, borderRadius: 3, boxShadow: '0 8px 24px rgba(59,130,246,0.4)' }}
      onClick={onReceiveStock}
    >
      + Receive Stock
    </Button>
    <Button
      variant="contained"
      color="success"
      size="large"
      startIcon={<AddIcon />}
      sx={{ fontWeight: 800, borderRadius: 3, boxShadow: '0 8px 24px rgba(16,185,129,0.4)' }}
      onClick={onAddProduct}
    >
      + Add New Product
    </Button>
    <Button
      variant="outlined"
      color="primary"
      size="large"
      onClick={onGenerateReport}
      sx={{ fontWeight: 800, borderRadius: 3 }}
    >
      Generate Report
    </Button>
  </Box>
);

export default QuickActions;
