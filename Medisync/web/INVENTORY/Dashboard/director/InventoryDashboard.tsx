import React from 'react';
import { Box, Typography, Grid, IconButton, Tooltip, Divider } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import LowStockCard from '../UI/LowStockCard';
import ExpiringSoonCard from '../UI/ExpiringSoonCard';
import InventoryValueCard from '../UI/InventoryValueCard';
import QuickActions from '../UI/QuickActions';
import { useInventoryDashboard } from '../brain/useInventoryDashboard';
import MetricStatCard from '../UI/MetricStatCard';
import CategoryPie from '../UI/CategoryPie';
import TopFastMoving from '../UI/TopFastMoving';

export default function InventoryDashboard() {
  const { lowStock, expiringSoon, totalValue, stockoutCount, totalUnits, categoryBreakdown, loading, error, refetch } = useInventoryDashboard();

  // Placeholder navigation handlers
  const handleReceiveStock = () => {
    // TODO: navigate to Receive Stock screen
    alert('Go to Receive Stock');
  };
  const handleAddProduct = () => {
    // TODO: navigate to Add New Product screen
    alert('Go to Add New Product');
  };

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a' }}>
          Inventory Dashboard
        </Typography>
        <Tooltip title="Refresh">
          <IconButton onClick={refetch}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>
      <Typography variant="body1" sx={{ color: '#64748b', mb: 3 }}>
        Overview of your pharmacy inventory
      </Typography>

      {error && (
        <Box sx={{ mb: 2, color: '#b91c1c', bgcolor: '#fee2e2', border: '1px solid #fecaca', p: 2, borderRadius: 2 }}>
          {error}
        </Box>
      )}

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <MetricStatCard title="Low Stock Items" value={lowStock.length} color="#ef4444" loading={loading} />
        </Grid>
        <Grid item xs={12} md={4}>
          <MetricStatCard title="Expiring Batches" value={expiringSoon.length} color="#f59e0b" loading={loading} />
        </Grid>
        <Grid item xs={12} md={4}>
          <MetricStatCard title="Total Inventory Value" value={`₱${(totalValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`} color="#10b981" loading={loading} />
        </Grid>
      </Grid>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <MetricStatCard title="Stockout Items" value={stockoutCount} color="#ef4444" loading={loading} />
        </Grid>
        <Grid item xs={12} md={4}>
          <MetricStatCard title="Total Units on Hand" value={totalUnits} color="#3b82f6" loading={loading} />
        </Grid>
        <Grid item xs={12} md={4}>
          <CategoryPie data={categoryBreakdown} />
        </Grid>
      </Grid>

      <Divider sx={{ my: 2 }} />

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <LowStockCard items={lowStock} />
        </Grid>
        <Grid item xs={12} md={4}>
          <ExpiringSoonCard items={expiringSoon} />
        </Grid>
        <Grid item xs={12} md={4}>
          <TopFastMoving items={[]} />
        </Grid>
      </Grid>

      <QuickActions onReceiveStock={handleReceiveStock} onAddProduct={handleAddProduct} />
    </Box>
  );
}
