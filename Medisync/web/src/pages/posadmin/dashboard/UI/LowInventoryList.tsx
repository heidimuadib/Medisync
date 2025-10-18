import React from 'react';
import { Card, CardContent, Typography, List, ListItem, ListItemText, Box } from '@mui/material';

export default function LowInventoryList({ items }) {
  return (
    <Card sx={{ borderRadius: 3, boxShadow: 1 }}>
      <CardContent>
        <Typography variant="subtitle1" sx={{ color: '#64748b', mb: 2 }}>Low Stock Items</Typography>
        <List dense>
          {items.map((item, idx) => (
            <ListItem key={idx} disableGutters>
              <ListItemText primary={item.product} />
              <Box sx={{ fontWeight: 600, color: item.stock<=3 ? '#DC2626' : '#F59E42' }}>Stock: {item.stock}</Box>
            </ListItem>
          ))}
        </List>
      </CardContent>
    </Card>
  );
}

