import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Typography, Box } from '@mui/material';
import { formatPHP } from '../../../src/services/currencyUtils';

export default function PaymentModal({ open, onClose, onSubmit, cart, products, user, isSubmitting }: {
  open: boolean;
  onClose: () => void;
  onSubmit: (info: { cashReceived: number; changeGiven: number; paymentMethod: string; paymentReference?: string }) => void;
  cart: { [productId: string]: number };
  products: any[];
  user: any;
  isSubmitting: boolean;
}) {
  const [amount, setAmount] = React.useState('');
  const [paymentMethod, setPaymentMethod] = React.useState('cash');
  const [paymentReference, setPaymentReference] = React.useState('');

  // Calculate total from cart and products
  const cartItems = Object.entries(cart)
    .filter(([_, qty]) => qty > 0)
    .map(([productId, qty]) => {
      const product = products.find((p: any) => p.id === productId);
      return product ? { ...product, qty } : null;
    })
    .filter(Boolean);
  const total = cartItems.reduce((sum, item) => sum + (item.qty * item.sell_price), 0);
  const change = Number(amount) > total ? Number(amount) - total : 0;

  React.useEffect(() => {
    if (!open) {
      setAmount('');
      setPaymentReference('');
      setPaymentMethod('cash');
    }
  }, [open]);

  const handleSubmit = () => {
    onSubmit({
      cashReceived: Number(amount),
      changeGiven: change,
      paymentMethod,
      paymentReference: paymentReference || undefined
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Complete Payment</DialogTitle>
      <DialogContent>
        <Box sx={{ my: 2 }}>
          <Typography sx={{ mb: 1 }}>Total Due: <b>{formatPHP(total)}</b></Typography>
          <TextField
            label="Cash Received / Card Ref / GCash Ref"
            fullWidth
            value={amount}
            onChange={e => setAmount(e.target.value)}
            sx={{ mb: 2 }}
            disabled={isSubmitting}
          />
          <Typography>Change Due: <b>{formatPHP(change)}</b></Typography>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSubmitting}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={isSubmitting || !amount || Number(amount) < total}>
          {isSubmitting ? 'Processing...' : 'Submit Payment'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
