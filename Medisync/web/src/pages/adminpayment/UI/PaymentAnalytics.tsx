import React from 'react';
import { Box, Grid, Paper, Typography } from '@mui/material';
import { TrendingUp, Pending, Receipt } from '@mui/icons-material';

export default function PaymentAnalytics({
  analytics,
  isLoading
}: {
  analytics: any;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <Paper sx={{ p: 3, border: '1px solid #e2e8f0' }}>
        <Typography>Loading analytics...</Typography>
      </Paper>
    );
  }

  if (!analytics) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="h6" sx={{ fontWeight: 600 }}>Payment Analytics</Typography>
      
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 2, border: '1px solid #e2e8f0', textAlign: 'center' }}>
            <Box sx={{ color: '#10b981', mb: 1 }}>
              <TrendingUp fontSize="large" />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {formatCurrency(analytics.totalRevenue || 0)}
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Total Revenue
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 2, border: '1px solid #e2e8f0', textAlign: 'center' }}>
            <Box sx={{ color: '#f59e0b', mb: 1 }}>
              <Pending fontSize="large" />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {formatCurrency(analytics.pendingAmount || 0)}
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Pending Amount
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 2, border: '1px solid #e2e8f0', textAlign: 'center' }}>
            <Box sx={{ color: '#ef4444', mb: 1 }}>
              <Receipt fontSize="large" />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {formatCurrency(analytics.refundedAmount || 0)}
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Refunded Amount
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 2, border: '1px solid #e2e8f0', textAlign: 'center' }}>
            <Box sx={{ color: '#3b82f6', mb: 1 }}>
              <TrendingUp fontSize="large" />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {analytics.monthlyRevenue?.length || 0}
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Monthly Data Points
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
