import React from 'react';
import { Paper, Typography, Box, Button, ToggleButtonGroup, ToggleButton, Divider, List, ListItem, ListItemText } from '@mui/material';
import { Product } from '../../INVENTORY/Products/brain/useProductList';

interface CheckoutSummaryProps {
  onConfirmSale: () => void;
  onCancel: () => void;
  cart: { [productId: string]: number };
  products: Product[];
}

export default function CheckoutSummary({ onConfirmSale, onCancel, cart, products }: CheckoutSummaryProps) {
  const [payment, setPayment] = React.useState('card');
  
  // Get cart items with product details
  const cartItems = Object.entries(cart)
    .filter(([_, qty]) => qty > 0)
    .map(([productId, qty]) => {
      const product = products.find(p => p.id === productId);
      return product ? { ...product, qty } : null;
    })
    .filter(Boolean);

  const subtotal = cartItems.reduce((sum, item) => sum + (item!.qty * item!.selling_price), 0);
  const tax = subtotal * 0.12; // 12% VAT
  const total = subtotal + tax;

  // Show empty state if no items
  if (cartItems.length === 0) {
    return (
      <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2, bgcolor: '#fff', minWidth: 320, maxWidth: 400, mx: 'auto' }}>
        <Typography sx={{ fontWeight: 700, fontSize: 18, mb: 2, textAlign: 'center' }}>Cart is Empty</Typography>
        <Typography sx={{ textAlign: 'center', color: '#64748b' }}>Add products to start your order</Typography>
      </Paper>
    );
  }
  return (
    <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2, bgcolor: '#fff', minWidth: 320, maxWidth: 400, mx: 'auto' }}>
      <Typography sx={{ fontWeight: 700, fontSize: 18, mb: 2 }}>Order Summary</Typography>
      <List dense disablePadding sx={{ mb: 2 }}>
        {cartItems.map((item) => (
          <ListItem key={item!.id} disableGutters sx={{ py: 0.5 }}>
            <ListItemText
              primary={<>
                <Typography component="span" sx={{ fontWeight: 500 }}>{item!.qty}x {item!.product_name}</Typography>
              </>}
              secondary={null}
            />
            <Typography sx={{ fontWeight: 500 }}>
              ₱{(item!.qty * item!.selling_price).toFixed(2)}
            </Typography>
          </ListItem>
        ))}
      </List>
      <Divider sx={{ my: 1 }} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
        <Typography color="text.secondary">Subtotal</Typography>
        <Typography>₱{subtotal.toFixed(2)}</Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
        <Typography color="text.secondary">VAT (12%)</Typography>
        <Typography>₱{tax.toFixed(2)}</Typography>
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
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button variant="outlined" color="error" size="large" sx={{ flex: 1, fontWeight: 700, fontSize: 16, borderRadius: 2, py: 1.5 }} onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="contained" color="primary" size="large" sx={{ flex: 1, fontWeight: 700, fontSize: 16, borderRadius: 2, py: 1.5 }} onClick={onConfirmSale}>
          Place Order
        </Button>
      </Box>
    </Paper>
  );
}
