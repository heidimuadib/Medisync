import React from 'react';
import { Card, CardContent, Typography, List, ListItem, ListItemText, Box } from '@mui/material';

interface ExpiringSoonCardProps {
  items: any[];
}

const ExpiringSoonCard: React.FC<ExpiringSoonCardProps> = ({ items = [] }) => (
  <Card sx={{ mb: 2, borderRadius: 4, border: '1px solid rgba(255,255,255,0.25)', bgcolor: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(18px)', boxShadow: '0 12px 40px rgba(245,158,11,0.2)' }}>
    <CardContent>
      <Typography variant="overline" sx={{ color: '#b45309', fontWeight: 800, mb: 1, letterSpacing: 1 }}>
        Items Expiring Soon
      </Typography>
      {items.length === 0 ? (
        <Typography variant="body2" sx={{ color: '#64748b' }}>No batches expiring soon.</Typography>
      ) : (
        <List dense sx={{ mt: 0.5 }}>
          {items.map((item, idx) => (
            <ListItem key={idx} sx={{ py: 0.75, borderRadius: 2, '&:hover': { bgcolor: 'rgba(245,158,11,0.06)' } }}>
              <ListItemText
                primary={<Box sx={{ fontWeight: 700, color: '#0f172a' }}>{(item.productName || item.name || 'Item')} (Batch: {item.batchNumber || item.batch_no || '-'})</Box>}
                secondary={<Box sx={{ color: '#64748b' }}>Expiry: {item.expiryDate || item.expiry_date || '-'}</Box>}
              />
            </ListItem>
          ))}
        </List>
      )}
    </CardContent>
  </Card>
);

export default ExpiringSoonCard;
