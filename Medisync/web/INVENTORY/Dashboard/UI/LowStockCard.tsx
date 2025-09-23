import React from 'react';
import { Card, CardContent, Typography, List, ListItem, ListItemText, Box } from '@mui/material';

interface LowStockCardProps {
  items: any[];
}

const LowStockCard: React.FC<LowStockCardProps> = ({ items = [] }) => (
  <Card sx={{ 
    mb: 2,
    borderRadius: 4,
    border: '1px solid rgba(255,255,255,0.25)',
    bgcolor: 'rgba(255,255,255,0.25)',
    backdropFilter: 'blur(18px)',
    boxShadow: '0 12px 40px rgba(239,68,68,0.2)'
  }}>
    <CardContent>
      <Typography variant="overline" sx={{ color: '#b91c1c', fontWeight: 800, mb: 1, letterSpacing: 1 }}>
        Items Low on Stock
      </Typography>
      {items.length === 0 ? (
        <Typography variant="body2" sx={{ color: '#64748b' }}>All stocks are healthy!</Typography>
      ) : (
        <List dense sx={{ mt: 0.5 }}>
          {items.map((item, idx) => (
            <ListItem key={idx} sx={{ py: 0.75, borderRadius: 2, '&:hover': { bgcolor: 'rgba(239,68,68,0.06)' } }} button>
              <ListItemText
                primary={<Box sx={{ fontWeight: 700, color: '#0f172a' }}>{item.productName || item.name || 'Item'}</Box>}
                secondary={<Box sx={{ color: '#64748b' }}>Qty: {item.quantity ?? item.qty ?? '-'} (Reorder: {item.reorderPoint ?? item.reorder_point ?? '-'})</Box>}
              />
            </ListItem>
          ))}
        </List>
      )}
    </CardContent>
  </Card>
);

export default LowStockCard;
