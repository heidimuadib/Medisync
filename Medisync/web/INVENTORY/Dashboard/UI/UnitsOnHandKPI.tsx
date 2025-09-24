import React from 'react';
import GlassyKPI from './GlassyKPI';

interface UnitsOnHandKPIProps {
  totalUnits: number;
  loading?: boolean;
}

export default function UnitsOnHandKPI({ totalUnits, loading = false }: UnitsOnHandKPIProps) {
  return (
    <GlassyKPI 
      title="Units on Hand" 
      value={totalUnits} 
      color="#3b82f6" 
      loading={loading} 
      graphData={[40, 38, 42, 45, 43, 41, 44]}
      cardHeight={300}
    />
  );
}


