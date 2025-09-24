import React from 'react';
import GlassyKPI from './GlassyKPI';

interface StockoutsKPIProps {
  count: number;
  loading?: boolean;
}

export default function StockoutsKPI({ count, loading = false }: StockoutsKPIProps) {
  return (
    <GlassyKPI 
      title="Stockouts" 
      value={count} 
      color="#ef4444" 
      loading={loading} 
      graphData={[2, 3, 1, 4, 2, 3, 2]}
      cardHeight={300}
    />
  );
}


