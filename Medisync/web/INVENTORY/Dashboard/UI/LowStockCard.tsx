import React from 'react';
import { Card, CardContent, Typography, List, ListItem, ListItemText, Box } from '@mui/material';

interface LowStockItem {
  productName: string;
  quantity: number;
  reorderPoint: number;
}

interface LowStockCardProps {
  items: LowStockItem[];
}

const LowStockCard: React.FC<LowStockCardProps> = ({ items = [] }) => (
  <Card sx={{ mb: 2, borderLeft: '6px solid #ef4444', bgcolor: '#fff7f7' }}>
    <CardContent>
      <Typography variant="h6" sx={{ color: '#b91c1c', fontWeight: 700, mb: 1 }}>
        Items Low on Stock
      </Typography>
      {items.length === 0 ? (
        <Typography variant="body2" color="text.secondary">All stocks are healthy!</Typography>
      ) : (
        <List dense>
          {items.map((item, idx) => (
            <ListItem key={idx} sx={{ py: 0.5 }} button>
              <ListItemText
                primary={<Box sx={{ fontWeight: 600 }}>{item.productName}</Box>}
                secondary={`Qty: ${item.quantity} (Reorder: ${item.reorderPoint})`}
              />
            </ListItem>
          ))}
        </List>
      )}
    </CardContent>
  </Card>
);

export default LowStockCard;
