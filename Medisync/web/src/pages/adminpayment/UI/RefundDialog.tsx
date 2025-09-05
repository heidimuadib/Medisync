import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Box, Typography } from '@mui/material';
import { AdminPayment, RefundData } from '../logic/useAdminPayments';

export default function RefundDialog({
  open,
  onClose,
  payment,
  onConfirm,
  isLoading
}: {
  open: boolean;
  onClose: () => void;
  payment: AdminPayment | null;
  onConfirm: (data: RefundData) => void;
  isLoading: boolean;
}) {
  const [amount, setAmount] = React.useState('');
  const [reason, setReason] = React.useState('');

  React.useEffect(() => {
    if (payment) {
      setAmount(payment.amount.toString());
    }
  }, [payment]);

  const handleSubmit = () => {
    if (!payment || !amount || !reason) return;
    
    onConfirm({
      payment_id: payment.id,
      amount: parseFloat(amount),
      reason
    });
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Process Refund</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
          {payment && (
            <Box sx={{ p: 2, backgroundColor: '#f8fafc', borderRadius: 1 }}>
              <Typography variant="body2" sx={{ color: '#64748b' }}>Original Payment</Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {formatCurrency(payment.amount, payment.currency)}
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b' }}>
                {payment.patient_name} • {payment.payment_method.replace('_', ' ')}
              </Typography>
            </Box>
          )}

          <TextField
            label="Refund Amount"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            fullWidth
            required
            helperText="Enter the amount to refund"
          />

          <TextField
            label="Reason for Refund"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            fullWidth
            multiline
            rows={3}
            required
            helperText="Please provide a reason for this refund"
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isLoading}>Cancel</Button>
        <Button 
          variant="contained" 
          onClick={handleSubmit}
          disabled={!amount || !reason || isLoading}
        >
          {isLoading ? 'Processing...' : 'Process Refund'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
