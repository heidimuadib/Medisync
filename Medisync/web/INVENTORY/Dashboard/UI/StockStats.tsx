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
      p: 2, 
      borderRadius: 4, 
      border: '1px solid #e0e7ef', 
      bgcolor: 'rgba(255,255,255,0.7)', 
      boxShadow: '0 4px 24px rgba(59,130,246,0.06)', 
      mb: 2, 
      width: '100%', 
      maxWidth: '100%'
    }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
        <LowStockKPI count={lowStock.length} loading={loading} />
        <UnitsOnHandKPI totalUnits={totalUnits} loading={loading} />
        <StockoutsKPI count={stockoutCount} loading={loading} />
        <ExpiringSoonKPI count={expiringSoon.length} loading={loading} />
      </Box>
    </Box>
  );
}
