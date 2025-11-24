import React from 'react';
import { Card, CardContent, Typography, List, ListItem, ListItemText, Box } from '@mui/material';

export default function LowInventoryList({ items }: { items: any[] }) {
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '24px',
        background: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.6)',
        boxShadow: '0 4px 6px rgba(0,0,0,0.02)',
        height: '100%'
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 2 }}>
          Low Stock Items
        </Typography>
        <List dense sx={{ p: 0 }}>
          {items.map((item, idx) => (
            <ListItem
              key={idx}
              disableGutters
              sx={{
                py: 1.5,
                borderBottom: idx < items.length - 1 ? '1px solid rgba(226, 232, 240, 0.6)' : 'none'
              }}
            >
              <ListItemText
                primary={item.product}
                primaryTypographyProps={{ fontWeight: 500, color: '#334155' }}
              />
              <Box
                sx={{
                  fontWeight: 700,
                  color: item.stock <= 3 ? '#ef4444' : '#f59e0b',
                  bgcolor: item.stock <= 3 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                  px: 1.5,
                  py: 0.5,
                  borderRadius: '8px',
                  fontSize: '0.875rem'
                }}
              >
                {item.stock} left
              </Box>
            </ListItem>
          ))}
        </List>
      </CardContent>
    </Card>
  );
}

