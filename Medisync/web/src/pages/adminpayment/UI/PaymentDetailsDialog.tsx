import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography, Divider, Grid } from '@mui/material';
import { AdminPayment } from '../logic/useAdminPayments';

export default function PaymentDetailsDialog({
  open,
  onClose,
  payment
}: {
  open: boolean;
  onClose: () => void;
  payment: AdminPayment | null;
}) {
  if (!payment) return null;

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Payment Details</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {/* Patient Information */}
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>Patient Information</Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" sx={{ color: '#64748b' }}>Name</Typography>
                <Typography variant="body1">{payment.patient_name}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" sx={{ color: '#64748b' }}>Email</Typography>
                <Typography variant="body1">{payment.patient_email}</Typography>
              </Grid>
            </Grid>
          </Box>

          <Divider />

          {/* Payment Information */}
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>Payment Information</Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" sx={{ color: '#64748b' }}>Amount</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {formatCurrency(payment.amount, payment.currency)}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" sx={{ color: '#64748b' }}>Status</Typography>
                <Typography variant="body1" sx={{ textTransform: 'capitalize' }}>
                  {payment.status.toLowerCase()}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" sx={{ color: '#64748b' }}>Payment Method</Typography>
                <Typography variant="body1">
                  {payment.payment_method.replace('_', ' ')}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" sx={{ color: '#64748b' }}>Transaction ID</Typography>
                <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
                  {payment.transaction_id || 'N/A'}
                </Typography>
              </Grid>
            </Grid>
          </Box>

          <Divider />

          {/* Timestamps */}
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>Timestamps</Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" sx={{ color: '#64748b' }}>Created</Typography>
                <Typography variant="body1">{formatDate(payment.created_at)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" sx={{ color: '#64748b' }}>Updated</Typography>
                <Typography variant="body1">{formatDate(payment.updated_at)}</Typography>
              </Grid>
            </Grid>
          </Box>

          {/* Description */}
          {payment.description && (
            <>
              <Divider />
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>Description</Typography>
                <Typography variant="body1">{payment.description}</Typography>
              </Box>
            </>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
