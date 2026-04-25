import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Checkbox,
  Paper,
  Alert,
} from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import { formatPHP } from '../../../src/services/currencyUtils';

interface BatchMismatchWarning {
  item_index: number;
  batch_no: string;
  existing_cost: number;
  new_cost: number;
  existing_quantity: number;
  product_id: string;
  suggested_sub_batch?: string;
}

interface BatchMismatchModalProps {
  open: boolean;
  warnings: BatchMismatchWarning[];
  products: Array<{ id: string; brand_name: string }>;
  onConfirm: (createSubBatches: boolean[]) => void;
  onCancel: () => void;
}

export default function BatchMismatchModal({
  open,
  warnings,
  products,
  onConfirm,
  onCancel,
}: BatchMismatchModalProps) {
  const [selected, setSelected] = useState<boolean[]>([]);

  // Reset selected state when modal opens or warnings change
  useEffect(() => {
    if (open && warnings.length > 0) {
      const initial = warnings.map(() => true); // Default: create sub-batches for all
      console.log('Resetting selected state:', { warningsCount: warnings.length, initial });
      setSelected(initial);
    }
  }, [open, warnings.length]);

  const getProductName = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product?.brand_name || productId;
  };

  const handleToggle = (index: number) => {
    setSelected(prev => {
      const newState = prev.map((val, i) => (i === index ? !val : val));
      console.log('Checkbox toggled:', { index, oldValue: prev[index], newValue: newState[index], allSelected: newState });
      return newState;
    });
  };

  const handleConfirm = () => {
    console.log('Modal confirm clicked:', { 
      selected, 
      selectedLength: selected.length,
      warningsCount: warnings.length,
      allTrue: selected.every(v => v === true),
      allFalse: selected.every(v => v === false)
    });
    // Ensure we have the same length as warnings
    if (selected.length !== warnings.length) {
      console.error('Selected array length mismatch!', { selectedLength: selected.length, warningsLength: warnings.length });
      // Reset to all true if mismatch
      const fixed = warnings.map(() => true);
      setSelected(fixed);
      onConfirm(fixed);
    } else {
      onConfirm(selected);
    }
  };

  return (
    <Dialog open={open} onClose={onCancel} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningIcon sx={{ color: '#f59e0b', fontSize: 28 }} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Batch Cost Mismatch Detected
          </Typography>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 3 }}>
          Some batches already exist with different cost prices. Would you like to create sub-batches for these items?
        </Alert>

        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">Create Sub-Batch</TableCell>
                <TableCell>Product</TableCell>
                <TableCell>Existing Batch</TableCell>
                <TableCell align="right">Existing Cost</TableCell>
                <TableCell align="right">New Cost</TableCell>
                <TableCell>Sub-Batch Name</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {warnings.map((warning, idx) => (
                <TableRow key={idx} hover>
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={selected[idx]}
                      onChange={() => handleToggle(idx)}
                      color="primary"
                    />
                  </TableCell>
                  <TableCell>{getProductName(warning.product_id)}</TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                      {warning.batch_no}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" color="text.secondary">
                      {formatPHP(warning.existing_cost)}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" fontWeight={600} color="primary">
                      {formatPHP(warning.new_cost)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {selected[idx] ? (
                      <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'success.main', fontWeight: 600 }}>
                        {warning.batch_no}-1
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Will update existing
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" color="text.secondary">
            <strong>Note:</strong> Sub-batches will be created automatically with sequential numbering 
            (e.g., {warnings[0]?.batch_no || 'BATCH'}-1, {warnings[0]?.batch_no || 'BATCH'}-2, etc.) 
            if the first one already exists.
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2.5, borderTop: '1px solid #e2e8f0' }}>
        <Button onClick={onCancel} color="inherit">
          Cancel
        </Button>
        <Button
          onClick={handleConfirm}
          variant="contained"
          sx={{
            fontWeight: 700,
            borderRadius: 2,
            px: 3,
            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
            '&:hover': {
              background: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)',
            },
          }}
        >
          Continue with Selected Options
        </Button>
      </DialogActions>
    </Dialog>
  );
}

