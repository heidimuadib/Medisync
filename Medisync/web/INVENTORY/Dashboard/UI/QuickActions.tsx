import React from 'react';
import { Box, Button } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import InventoryIcon from '@mui/icons-material/Inventory2';

interface QuickActionsProps {
  onReceiveStock: () => void;
  onAddProduct: () => void;
}

const QuickActions: React.FC<QuickActionsProps> = ({ onReceiveStock, onAddProduct }) => (
  <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
    <Button
      variant="contained"
      color="primary"
      size="large"
      startIcon={<InventoryIcon />}
      sx={{ fontWeight: 700, borderRadius: 2, boxShadow: 2 }}
      onClick={onReceiveStock}
    >
      + Receive Stock
    </Button>
    <Button
      variant="contained"
      color="success"
      size="large"
      startIcon={<AddIcon />}
      sx={{ fontWeight: 700, borderRadius: 2, boxShadow: 2 }}
      onClick={onAddProduct}
    >
      + Add New Product
    </Button>
  </Box>
);

export default QuickActions;
