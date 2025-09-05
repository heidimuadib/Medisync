import React from 'react';
import { Container, Box, TextField, InputAdornment, Typography } from '@mui/material';
import { Search } from '@mui/icons-material';
import { useAdminPayments } from '../logic/useAdminPayments';
import PaymentFilters from '../UI/PaymentFilters';
import PaymentList from '../UI/PaymentList';
import PaymentAnalytics from '../UI/PaymentAnalytics';
import PaymentDetailsDialog from '../UI/PaymentDetailsDialog';
import RefundDialog from '../UI/RefundDialog';

export default function AdminPayment() {
  const {
    payments,
    analytics,
    loadingPayments,
    loadingAnalytics,
    filters,
    selectedPayment,
    isDetailsOpen,
    isRefundOpen,
    searchTerm,
    refundMutation,
    setSearchTerm,
    handleFilterChange,
    handleClearFilters,
    handleViewDetails,
    handleRefund,
    handleCloseDetails,
    handleCloseRefund,
  } = useAdminPayments();

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h4" sx={{ fontWeight: 600 }}>Payment Management</Typography>
          <TextField
            placeholder="Search payments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              )
            }}
            sx={{ minWidth: 300 }}
          />
        </Box>

        {/* Analytics */}
        <PaymentAnalytics analytics={analytics} isLoading={loadingAnalytics} />

        {/* Filters */}
        <PaymentFilters
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
        />

        {/* Payment List */}
        <PaymentList
          payments={payments}
          onViewDetails={handleViewDetails}
          onRefund={handleRefund}
        />

        {/* Dialogs */}
        <PaymentDetailsDialog
          open={isDetailsOpen}
          onClose={handleCloseDetails}
          payment={selectedPayment}
        />

        <RefundDialog
          open={isRefundOpen}
          onClose={handleCloseRefund}
          payment={selectedPayment}
          onConfirm={(data) => refundMutation.mutate(data)}
          isLoading={refundMutation.isPending}
        />
      </Box>
    </Container>
  );
}
