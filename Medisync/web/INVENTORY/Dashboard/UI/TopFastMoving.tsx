import React from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';

interface Item { name: string; qty: number }
interface TopFastMovingProps { items: Item[]; }

// Simple bar representation without chart libs
const TopFastMoving: React.FC<TopFastMovingProps> = ({ items }) => {
  const max = Math.max(1, ...items.map(i => i.qty));
  return (
    <Card sx={{ border: '1px solid #e5e7eb', borderRadius: 3, boxShadow: 'none' }}>
      <CardContent>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Top 3 Fast-Moving (7d)</Typography>
        {items.length === 0 ? (
          <Typography variant="body2" color="text.secondary">No sales data</Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {items.map((i, idx) => (
              <Box key={idx}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{i.name}</Typography>
                  <Typography variant="body2" sx={{ color: '#64748b' }}>{i.qty}</Typography>
                </Box>
                <Box sx={{ height: 8, bgcolor: '#e5e7eb', borderRadius: 9999 }}>
                  <Box sx={{ width: `${(i.qty / max) * 100}%`, height: '100%', bgcolor: '#3b82f6', borderRadius: 9999 }} />
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default TopFastMoving;


