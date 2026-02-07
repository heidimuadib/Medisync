import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ReceiveStockForm from './ReceiveStockForm';
import { ReceiveItemDraft } from '../brain/useReceiveStock';

interface ReceiveStockModalProps {
  open: boolean;
  onClose: () => void;
  // header
  supplierId: string;
  setSupplierId: (v: string) => void;
  suppliers: Array<{ id: string; name: string }>;
  referenceNo: string;
  setReferenceNo: (v: string) => void;
  receiveDate: string;
  setReceiveDate: (v: string) => void;
  remarks: string;
  setRemarks: (v: string) => void;
  // items
  items: ReceiveItemDraft[];
  products: Array<{ id: string; brand_name: string }>;
  updateItem: (index: number, patch: Partial<ReceiveItemDraft>) => void;
  addItem: () => void;
  removeItem: (index: number) => void;
  // status
  totalCost: number;
  loading: boolean;
  error?: string | null;
  successMessage?: string | null;
  // actions
  onSubmit: () => void;
}

export default function ReceiveStockModal({
  open,
  onClose,
  supplierId,
  setSupplierId,
  suppliers,
  referenceNo,
  setReferenceNo,
  receiveDate,
  setReceiveDate,
  remarks,
  setRemarks,
  items,
  products,
  updateItem,
  addItem,
  removeItem,
  totalCost,
  loading,
  error,
  successMessage,
  onSubmit,
}: ReceiveStockModalProps) {
  const handleSubmit = () => {
    onSubmit();
    // Note: Modal will close automatically via hook after successful save
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          maxHeight: '90vh',
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box component="span" sx={{ fontWeight: 700, fontSize: '1.25rem' }}>
          New Receiving Transaction
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#64748b' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ overflowY: 'auto' }}>
        <Box sx={{ py: 2 }}>
          <ReceiveStockForm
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
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid #e2e8f0' }}>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading}
          sx={{ fontWeight: 700 }}
        >
          {loading ? 'Saving...' : 'Save Receiving'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

