import React from 'react';
import { Box } from '@mui/material';
import LowStockKPI from './LowStockKPI';
import UnitsOnHandKPI from './UnitsOnHandKPI';
import StockoutsKPI from './StockoutsKPI';
import ExpiringSoonKPI from './ExpiringSoonKPI';

interface StockStatsProps {
  lowStock: any[];
  totalUnits: number;
  stockoutCount: number;
  expiringSoon: any[];
  loading?: boolean;
}

export default function StockStats({
  lowStock,
  totalUnits,
  stockoutCount,
  expiringSoon,
  loading = false
}: StockStatsProps) {
  return (
    <Box sx={{
      p: 3,
      borderRadius: '24px',
      border: '1px solid rgba(255, 255, 255, 0.6)',
      background: 'rgba(255, 255, 255, 0.7)',
      backdropFilter: 'blur(12px)',
      boxShadow: '0 8px 24px rgba(59, 130, 246, 0.08)',
      mb: 2,
      width: '100%',
      maxWidth: '100%',
      transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
      '&:hover': {
        boxShadow: '0 12px 32px rgba(59, 130, 246, 0.12)',
      }
    }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}>
        <LowStockKPI count={lowStock.length} loading={loading} />
        <UnitsOnHandKPI totalUnits={totalUnits} loading={loading} />
        <StockoutsKPI count={stockoutCount} loading={loading} />
        <ExpiringSoonKPI count={expiringSoon.length} loading={loading} />
      </Box>
    </Box>
  );
}
