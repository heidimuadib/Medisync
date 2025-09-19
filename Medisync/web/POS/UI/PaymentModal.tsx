import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Typography, Box } from '@mui/material';

export default function PaymentModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [amount, setAmount] = React.useState('');
  const total = 575;
  const change = Number(amount) > total ? Number(amount) - total : 0;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Complete Payment</DialogTitle>
      <DialogContent>
        <Box sx={{ my: 2 }}>
          <Typography sx={{ mb: 1 }}>Total Due: <b>₱{total.toFixed(2)}</b></Typography>
          <TextField
            label="Cash Received / Card Ref / GCash Ref"
            fullWidth
            value={amount}
            onChange={e => setAmount(e.target.value)}
            sx={{ mb: 2 }}
          />
          <Typography>Change Due: <b>₱{change.toFixed(2)}</b></Typography>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={onClose}>Submit Payment</Button>
      </DialogActions>
    </Dialog>
  );
}
