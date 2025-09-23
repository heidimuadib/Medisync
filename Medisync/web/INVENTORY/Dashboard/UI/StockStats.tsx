import React from 'react';
import { Box } from '@mui/material';
import GlassyKPI from './GlassyKPI';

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
      height: 280, 
      width: '100%', 
      maxWidth: '100%' 
    }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
        <Box sx={{ height: 120 }}>
          <GlassyKPI 
            title="Low Stock" 
            value={lowStock.length} 
            color="#ef4444" 
            loading={loading} 
            graphData={[10, 20, 15, 30, 25, 18, 22]} 
          />
        </Box>
        <Box sx={{ height: 120 }}>
          <GlassyKPI 
            title="Units on Hand" 
            value={totalUnits} 
            color="#3b82f6" 
            loading={loading} 
            graphData={[40, 38, 42, 45, 43, 41, 44]} 
          />
        </Box>
        <Box sx={{ height: 120 }}>
          <GlassyKPI 
            title="Stockouts" 
            value={stockoutCount} 
            color="#ef4444" 
            loading={loading} 
            graphData={[2, 3, 1, 4, 2, 3, 2]} 
          />
        </Box>
        <Box sx={{ height: 120 }}>
          <GlassyKPI 
            title="Expiring Soon" 
            value={expiringSoon.length} 
            color="#f59e0b" 
            loading={loading} 
            graphData={[5, 8, 6, 7, 9, 6, 8]} 
          />
        </Box>
      </Box>
    </Box>
  );
}
