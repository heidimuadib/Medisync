import React from 'react';
import GlassyKPI from './GlassyKPI';

interface LowStockKPIProps {
  count: number;
  loading?: boolean;
}

export default function LowStockKPI({ count, loading = false }: LowStockKPIProps) {
  return (
    <GlassyKPI 
      title="Low Stock" 
      value={count} 
      color="#ef4444" 
      loading={loading} 
      graphData={[10, 20, 15, 30, 25, 18, 22]}
      cardHeight={300}
    />
  );
}


