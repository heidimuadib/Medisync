import React, { useState } from 'react';
import { Box, Typography, Button } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ReceiptIcon from '@mui/icons-material/Receipt';
import ReceiveStockList from '../UI/ReceiveStockList';
import ReceiveStockModal from '../UI/ReceiveStockModal';
import ReceiveStockFilters from '../UI/ReceiveStockFilters';
import BatchMismatchModal from '../UI/BatchMismatchModal';
import ReceiveStockDetailsModal from '../UI/ReceiveStockDetailsModal';
import { useReceiveStock } from '../brain/useReceiveStock';

export default function ReceiveStock() {
  const {
    modalOpen, openModal, closeModal,
    receives, listLoading,
    filters, setFilters,
    supplierId, setSupplierId,
    referenceNo, setReferenceNo,
    receiveDate, setReceiveDate,
    remarks, setRemarks,
    items, updateItem, addItem, removeItem,
    suppliers, products,
    totalCost,
    loading, error, successMessage,
    handleSubmit,
    batchMismatchWarnings,
    showBatchMismatchModal,
    setShowBatchMismatchModal,
    handleBatchMismatchConfirm,
  } = useReceiveStock();

  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedReceiveId, setSelectedReceiveId] = useState<string | null>(null);

  const handleViewDetails = (id: string) => {
    setSelectedReceiveId(id);
    setDetailsModalOpen(true);
  };

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(59, 130, 246, 0.25)',
            }}
          >
            <ReceiptIcon sx={{ color: '#fff', fontSize: 28 }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1.2 }}>
        Receive Stock
      </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
              Manage stock receiving transactions
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openModal}
            sx={{
              fontWeight: 700,
              borderRadius: 2,
              px: 3,
              py: 1.5,
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 4px 14px rgba(59, 130, 246, 0.25)',
              '&:hover': {
                background: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)',
                boxShadow: '0 6px 20px rgba(59, 130, 246, 0.35)',
              },
            }}
          >
            Add New Receiving
          </Button>
        </Box>
      </Box>

      {/* Filters */}
      <ReceiveStockFilters
        filters={filters}
        onFiltersChange={setFilters}
        suppliers={suppliers}
      />

      {/* List */}
      <ReceiveStockList
        items={receives}
        onViewDetails={handleViewDetails}
        loading={listLoading}
      />

      {/* Modal */}
      <ReceiveStockModal
        open={modalOpen}
        onClose={closeModal}
        supplierId={supplierId}
        setSupplierId={setSupplierId}
        suppliers={suppliers}
        referenceNo={referenceNo}
        setReferenceNo={setReferenceNo}
        receiveDate={receiveDate}
        setReceiveDate={setReceiveDate}
        remarks={remarks}
        setRemarks={setRemarks}
        items={items}
        products={products}
        updateItem={updateItem}
        addItem={addItem}
        removeItem={removeItem}
        totalCost={totalCost}
        loading={loading}
        error={error}
        successMessage={successMessage}
        onSubmit={handleSubmit}
      />

      {/* Batch Cost Mismatch Modal */}
      <BatchMismatchModal
        open={showBatchMismatchModal}
        warnings={batchMismatchWarnings}
        products={products}
        onConfirm={handleBatchMismatchConfirm}
        onCancel={() => setShowBatchMismatchModal(false)}
      />

      {/* View Details Modal */}
      <ReceiveStockDetailsModal
        open={detailsModalOpen}
        receiveId={selectedReceiveId}
        onClose={() => {
          setDetailsModalOpen(false);
          setSelectedReceiveId(null);
        }}
      />
    </Box>
  );
}
