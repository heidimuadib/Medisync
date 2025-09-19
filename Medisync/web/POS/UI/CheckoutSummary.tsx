import React from 'react';
import { Paper, Typography, Box, Button, ToggleButtonGroup, ToggleButton, Divider, List, ListItem, ListItemText } from '@mui/material';

const orderedItems = [
  { name: 'Pasta with Roast Beef', qty: 2, price: 20 },
  { name: 'Shrimp Rice Bowl', qty: 2, price: 6 },
  { name: 'Apple Stuffed Pancake', qty: 1, price: 35 },
  { name: 'Vegetable Shrimp', qty: 1, price: 10 },
];

export default function CheckoutSummary({ onConfirmSale }: { onConfirmSale: () => void }) {
  const [payment, setPayment] = React.useState('card');
  const subtotal = orderedItems.reduce((sum, i) => sum + i.qty * i.price, 0);
  const tax = 4;
  const donation = 1;
  const total = subtotal + tax + donation;
  return (
    <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2, bgcolor: '#fff', minWidth: 320, maxWidth: 400, mx: 'auto' }}>
      <Typography sx={{ fontWeight: 700, fontSize: 18, mb: 2 }}>Order Summary</Typography>
      <List dense disablePadding sx={{ mb: 2 }}>
        {orderedItems.map((item) => (
          <ListItem key={item.name} disableGutters sx={{ py: 0.5 }}>
            <ListItemText
              primary={<>
                <Typography component="span" sx={{ fontWeight: 500 }}>{item.qty}x {item.name}</Typography>
              </>}
              secondary={null}
            />
            <Typography sx={{ fontWeight: 500 }}>
              ₱{(item.qty * item.price).toFixed(2)}
            </Typography>
          </ListItem>
        ))}
      </List>
      <Divider sx={{ my: 1 }} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
        <Typography color="text.secondary">Subtotal</Typography>
        <Typography>₱{subtotal.toFixed(2)}</Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
        <Typography color="text.secondary">Tax</Typography>
        <Typography>₱{tax.toFixed(2)}</Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
        <Typography color="text.secondary">Donation for Palestine</Typography>
        <Typography>₱{donation.toFixed(2)}</Typography>
      </Box>
      <Divider sx={{ my: 1 }} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
        <Typography sx={{ fontWeight: 700 }}>Total Payable</Typography>
        <Typography sx={{ fontWeight: 700, fontSize: 18 }}>₱{total.toFixed(2)}</Typography>
      </Box>
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <Button variant={payment === 'cash' ? 'contained' : 'outlined'} onClick={() => setPayment('cash')} sx={{ flex: 1, borderRadius: 2 }}>Cash</Button>
        <Button variant={payment === 'card' ? 'contained' : 'outlined'} onClick={() => setPayment('card')} sx={{ flex: 1, borderRadius: 2 }}>Card</Button>
        <Button variant={payment === 'scan' ? 'contained' : 'outlined'} onClick={() => setPayment('scan')} sx={{ flex: 1, borderRadius: 2 }}>Scan</Button>
      </Box>
      <Button variant="contained" color="primary" size="large" sx={{ width: '100%', fontWeight: 700, fontSize: 16, borderRadius: 2, py: 1.5 }} onClick={onConfirmSale}>
        Place Order
      </Button>
    </Paper>
  );
}
