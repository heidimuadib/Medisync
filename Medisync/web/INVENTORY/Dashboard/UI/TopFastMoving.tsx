import React from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';

interface Item { name: string; qty: number }
interface TopFastMovingProps { 
  items: Item[]; 
  title?: string; 
  showTitle?: boolean;
  headerRight?: React.ReactNode;
}

// Simple bar representation without chart libs
const TopFastMoving: React.FC<TopFastMovingProps> = ({ items, title = 'Top 3 Fast-Moving (7d)', showTitle = true, headerRight }) => {
  const max = Math.max(1, ...items.map(i => i.qty));
  return (
    <Card sx={{ borderRadius: 4, border: '1px solid rgba(255,255,255,0.25)', bgcolor: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(18px)', boxShadow: '0 12px 40px rgba(59,130,246,0.2)' }}>
      <CardContent sx={{ minHeight: 285, display: 'flex', flexDirection: 'column', justifyContent: items.length === 0 ? 'flex-end' : 'flex-start', height: '100%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          {showTitle && (
            <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 1, color: '#0f172a' }}>{title}</Typography>
          )}
          {headerRight}
        </Box>
        {items.length === 0 ? (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'flex-end' }}>
            <Typography variant="body2" sx={{ color: '#64748b' }}>No sales data</Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {items.map((i, idx) => (
              <Box key={idx}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a' }}>{i.name}</Typography>
                  <Typography variant="body2" sx={{ color: '#64748b' }}>{i.qty}</Typography>
                </Box>
                <Box sx={{ height: 8, bgcolor: 'rgba(59,130,246,0.1)', borderRadius: 9999 }}>
                  <Box sx={{ width: `${(i.qty / max) * 100}%`, height: '100%', bgcolor: '#3b82f6', borderRadius: 9999, boxShadow: '0 0 12px rgba(59,130,246,0.6)' }} />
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


