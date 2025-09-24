import React from 'react';
import GlassyKPI from './GlassyKPI';

interface ExpiringSoonKPIProps {
  count: number;
  loading?: boolean;
}

export default function ExpiringSoonKPI({ count, loading = false }: ExpiringSoonKPIProps) {
  return (
    <GlassyKPI 
      title="Expiring Soon" 
      value={count} 
      color="#f59e0b" 
      loading={loading} 
      graphData={[5, 8, 6, 7, 9, 6, 8]}
      cardHeight={300}
    />
  );
}


