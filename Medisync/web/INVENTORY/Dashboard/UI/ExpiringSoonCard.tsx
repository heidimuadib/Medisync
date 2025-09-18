import React from 'react';
import { Card, CardContent, Typography, List, ListItem, ListItemText, Box } from '@mui/material';

interface ExpiringBatch {
  productName: string;
  batchNumber: string;
  expiryDate: string;
}

interface ExpiringSoonCardProps {
  items: ExpiringBatch[];
}

const ExpiringSoonCard: React.FC<ExpiringSoonCardProps> = ({ items = [] }) => (
  <Card sx={{ mb: 2, borderLeft: '6px solid #f59e42', bgcolor: '#fffaf3' }}>
    <CardContent>
      <Typography variant="h6" sx={{ color: '#b45309', fontWeight: 700, mb: 1 }}>
        Items Expiring Soon
      </Typography>
      {items.length === 0 ? (
        <Typography variant="body2" color="text.secondary">No batches expiring soon.</Typography>
      ) : (
        <List dense>
          {items.map((item, idx) => (
            <ListItem key={idx} sx={{ py: 0.5 }}>
              <ListItemText
                primary={<Box sx={{ fontWeight: 600 }}>{item.productName} (Batch: {item.batchNumber})</Box>}
                secondary={`Expiry: ${item.expiryDate}`}
              />
            </ListItem>
          ))}
        </List>
      )}
    </CardContent>
  </Card>
);

export default ExpiringSoonCard;
