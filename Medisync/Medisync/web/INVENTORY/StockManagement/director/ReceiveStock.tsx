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
    <Box sx={{ bgcolor: '#f0f4f8', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Sticky Modern Header Container */}
      <Box sx={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        px: 3,
        pt: 3,
        pb: 1,
        background: 'rgba(240, 244, 248, 0.8)',
        backdropFilter: 'blur(12px)',
      }}>
        <Box sx={{
          px: 3,
          py: 2,
          borderRadius: '24px',
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 8px 32px rgba(31, 38, 135, 0.07)',
          display: 'flex',
          flexDirection: 'column',
          gap: 2
        }}>
          {/* Top Row: Title & Action Button */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 3,
                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 14px rgba(59, 130, 246, 0.25)',
                }}
              >
                <ReceiptIcon sx={{ color: '#fff', fontSize: 24 }} />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                  Receive Stock
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                  Manage stock receiving transactions
                </Typography>
              </Box>
            </Box>

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={openModal}
              sx={{
                fontWeight: 700,
                borderRadius: 2,
                px: 3,
                py: 1.2,
                whiteSpace: 'nowrap',
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                boxShadow: '0 4px 14px rgba(59, 130, 246, 0.25)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)',
                  boxShadow: '0 6px 20px rgba(59, 130, 246, 0.35)',
                  transform: 'translateY(-1px)',
                },
                transition: 'all 0.2s ease',
              }}
            >
              Add New Receiving
            </Button>
          </Box>

          {/* Bottom Row: Filters */}
          <ReceiveStockFilters
            filters={filters}
            onFiltersChange={setFilters}
            suppliers={suppliers}
          />
        </Box>
      </Box>

      {/* Main Content Area (Scrollable flex) */}
      <Box sx={{ px: 3, pb: 0, pt: 1, flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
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
    </Box>
  );
}
