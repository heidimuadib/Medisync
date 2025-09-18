import React from 'react';
import { Box, Typography, Grid } from '@mui/material';
import LowStockCard from '../UI/LowStockCard';
import ExpiringSoonCard from '../UI/ExpiringSoonCard';
import InventoryValueCard from '../UI/InventoryValueCard';
import QuickActions from '../UI/QuickActions';
import { useInventoryDashboard } from '../brain/useInventoryDashboard';

export default function InventoryDashboard() {
  const {
    lowStockItems,
    expiringSoonItems,
    totalInventoryValue,
    loading
  } = useInventoryDashboard();

  // Placeholder navigation handlers
  const handleReceiveStock = () => {
    // TODO: navigate to Receive Stock screen
    alert('Go to Receive Stock');
  };
  const handleAddProduct = () => {
    // TODO: navigate to Add New Product screen
    alert('Go to Add New Product');
  };

  if (loading) {
    return (
      <Box sx={{ width: '100%', p: 3 }}>
        <Typography variant="h6" sx={{ mt: 2 }}>Loading inventory dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b', mb: 1 }}>
        Inventory Dashboard
      </Typography>
      <Typography variant="body1" sx={{ color: '#64748b', mb: 4 }}>
        Overview of your pharmacy inventory
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <LowStockCard items={lowStockItems} />
        </Grid>
        <Grid item xs={12} md={4}>
          <ExpiringSoonCard items={expiringSoonItems} />
        </Grid>
        <Grid item xs={12} md={4}>
          <InventoryValueCard value={totalInventoryValue} />
        </Grid>
      </Grid>

      <QuickActions onReceiveStock={handleReceiveStock} onAddProduct={handleAddProduct} />
    </Box>
  );
}
