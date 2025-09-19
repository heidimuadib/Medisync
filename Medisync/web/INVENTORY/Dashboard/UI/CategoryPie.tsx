import React from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';

interface CategoryPieProps {
  data: { category: string; value: number }[];
}

// Lightweight textual pie substitute to avoid adding heavy chart libs now
const CategoryPie: React.FC<CategoryPieProps> = ({ data }) => {
  const total = data.reduce((s, d) => s + (d.value || 0), 0) || 1;
  const sorted = [...data].sort((a, b) => (b.value || 0) - (a.value || 0));

  return (
    <Card sx={{ border: '1px solid #e5e7eb', borderRadius: 3, boxShadow: 'none' }}>
      <CardContent>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Category Breakdown</Typography>
        {sorted.length === 0 ? (
          <Typography variant="body2" color="text.secondary">No data</Typography>
        ) : (
          <Box>
            {sorted.map((d, i) => {
              const pct = Math.round(((d.value || 0) / total) * 100);
              return (
                <Box key={i} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6'][i % 5], mr: 1.5 }} />
                  <Typography variant="body2" sx={{ flex: 1 }}>{d.category || 'Uncategorized'}</Typography>
                  <Typography variant="body2" sx={{ color: '#64748b' }}>{pct}%</Typography>
                </Box>
              );
            })}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default CategoryPie;


