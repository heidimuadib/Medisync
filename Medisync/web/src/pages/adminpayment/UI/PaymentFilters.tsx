import React from 'react';
import { Box, TextField, MenuItem, Paper, Button, Grid } from '@mui/material';
import { Clear } from '@mui/icons-material';
import type { PaymentFilters } from '../logic/useAdminPayments';

export default function PaymentFilters({
  filters,
  onFilterChange,
  onClearFilters
}: {
  filters: PaymentFilters;
  onFilterChange: (filters: Partial<PaymentFilters>) => void;
  onClearFilters: () => void;
}) {
  return (
    <Paper sx={{ p: 2, border: '1px solid #e2e8f0', mb: 2 }}>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} sm={6} md={2}>
          <TextField
            select
            size="small"
            label="Status"
            value={filters.status || ''}
            onChange={(e) => onFilterChange({ status: e.target.value || undefined })}
            fullWidth
          >
            <MenuItem value="">All Status</MenuItem>
            <MenuItem value="PENDING">Pending</MenuItem>
            <MenuItem value="COMPLETED">Completed</MenuItem>
            <MenuItem value="FAILED">Failed</MenuItem>
            <MenuItem value="REFUNDED">Refunded</MenuItem>
            <MenuItem value="CANCELLED">Cancelled</MenuItem>
          </TextField>
        </Grid>
        
        <Grid item xs={12} sm={6} md={2}>
          <TextField
            select
            size="small"
            label="Payment Method"
            value={filters.payment_method || ''}
            onChange={(e) => onFilterChange({ payment_method: e.target.value || undefined })}
            fullWidth
          >
            <MenuItem value="">All Methods</MenuItem>
            <MenuItem value="CARD">Card</MenuItem>
            <MenuItem value="CASH">Cash</MenuItem>
            <MenuItem value="BANK_TRANSFER">Bank Transfer</MenuItem>
            <MenuItem value="OTHER">Other</MenuItem>
          </TextField>
        </Grid>
        
        <Grid item xs={12} sm={6} md={2}>
          <TextField
            type="date"
            size="small"
            label="From Date"
            InputLabelProps={{ shrink: true }}
            value={filters.date_from || ''}
            onChange={(e) => onFilterChange({ date_from: e.target.value || undefined })}
            fullWidth
          />
        </Grid>
        
        <Grid item xs={12} sm={6} md={2}>
          <TextField
            type="date"
            size="small"
            label="To Date"
            InputLabelProps={{ shrink: true }}
            value={filters.date_to || ''}
            onChange={(e) => onFilterChange({ date_to: e.target.value || undefined })}
            fullWidth
          />
        </Grid>
        
        <Grid item xs={12} sm={6} md={2}>
          <Button
            variant="outlined"
            startIcon={<Clear />}
            onClick={onClearFilters}
            fullWidth
          >
            Clear Filters
          </Button>
        </Grid>
      </Grid>
    </Paper>
  );
}
