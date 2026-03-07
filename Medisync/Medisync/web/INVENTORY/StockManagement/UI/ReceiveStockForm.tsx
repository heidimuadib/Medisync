import React from 'react';
import { Box, TextField, Button, Grid, Typography, IconButton, Divider, Autocomplete } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { ReceiveItemDraft } from '../brain/useReceiveStock';

interface ReceiveStockFormProps {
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
  products: Array<{ id: string; brand_name: string; generic_name?: string }>;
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

const ReceiveStockForm: React.FC<ReceiveStockFormProps> = ({
  supplierId, setSupplierId, suppliers,
  referenceNo, setReferenceNo,
  receiveDate, setReceiveDate,
  remarks, setRemarks,
  items, products, updateItem, addItem, removeItem,
  totalCost, loading, error, successMessage,
  onSubmit
}) => {
  // Calculate subtotal for each item
  const calculateSubtotal = (qty: number, cost: number) => {
    return (Number(qty) || 0) * (Number(cost) || 0);
  };

  // Get today's date for default
  const today = new Date().toISOString().split('T')[0];

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      {/* Header Card */}
      <Box sx={{ p: 3, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, color: '#1e293b' }}>Receiving Details</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Autocomplete
              options={suppliers || []}
              getOptionLabel={(option) => option.name || ''}
              value={suppliers?.find(s => s.id === supplierId) || null}
              onChange={(_, newValue) => setSupplierId(newValue ? newValue.id : '')}
              isOptionEqualToValue={(option, value) => option.id === value?.id}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Supplier"
                  size="small"
                  placeholder="Type to search supplier..."
                  required
                />
              )}
              fullWidth
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              label="Reference No."
              value={referenceNo}
              onChange={e => setReferenceNo(e.target.value)}
              fullWidth
              size="small"
              placeholder="e.g., INV-2025-001"
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              label="Receive Date"
              type="date"
              value={receiveDate || today}
              onChange={e => setReceiveDate(e.target.value)}
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Remarks"
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              fullWidth
              size="small"
              multiline
              minRows={2}
              placeholder="Optional notes or comments"
            />
          </Grid>
        </Grid>
      </Box>

      {/* Items Card */}
      <Box sx={{ p: 3, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>Items</Typography>
          <Button
            startIcon={<AddIcon />}
            variant="contained"
            onClick={addItem}
            disabled={loading}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
            }}
          >
            Add Item
          </Button>
        </Box>

        {/* Table Header for Items */}
        {items.length > 0 && (
          <Box sx={{ mb: 2, display: { xs: 'none', md: 'grid' }, gridTemplateColumns: 'minmax(200px, 3fr) 1.5fr 1.5fr 1fr 1fr 1.5fr auto', gap: 2, px: 2, py: 1.5, bgcolor: '#f8fafc', borderRadius: 2 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', textTransform: 'uppercase', fontSize: '0.7rem' }}>Product</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', textTransform: 'uppercase', fontSize: '0.7rem' }}>Batch No.</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', textTransform: 'uppercase', fontSize: '0.7rem' }}>Expiry Date</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', textTransform: 'uppercase', fontSize: '0.7rem', textAlign: 'right' }}>Qty</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', textTransform: 'uppercase', fontSize: '0.7rem', textAlign: 'right' }}>Cost</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', textTransform: 'uppercase', fontSize: '0.7rem', textAlign: 'right' }}>Subtotal</Typography>
            <Box /> {/* Spacer for delete button */}
          </Box>
        )}

        <Box sx={{ display: 'grid', gap: 2 }}>
          {items.map((it, idx) => {
            const subtotal = calculateSubtotal(it.quantity, it.cost_price);
            return (
              <Box
                key={it.product_id || idx}
                sx={{
                  p: 2,
                  borderRadius: 2,
                  border: '1px solid #e2e8f0',
                  bgcolor: idx % 2 === 0 ? '#fff' : '#f8fafc',
                  transition: 'all 0.2s',
                  '&:hover': {
                    borderColor: '#3b82f6',
                    boxShadow: '0 2px 8px rgba(59,130,246,0.1)',
                  }
                }}
              >
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} md={3}>
                    <Autocomplete
                      options={products || []}
                      getOptionLabel={(option) => {
                        const brand = option.brand_name || '';
                        const generic = option.generic_name ? ` (${option.generic_name})` : '';
                        return `${brand}${generic}`;
                      }}
                      value={products?.find(p => p.id === it.product_id) || null}
                      onChange={(_, newValue) => updateItem(idx, { product_id: newValue ? newValue.id : '' })}
                      isOptionEqualToValue={(option, value) => option.id === value?.id}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Product"
                          size="small"
                          placeholder="Type to search product..."
                          required
                        />
                      )}
                      fullWidth
                    />
                  </Grid>
                  <Grid item xs={6} md={1.5}>
                    <TextField
                      label="Batch No."
                      value={it.batch_no || ''}
                      onChange={e => updateItem(idx, { batch_no: e.target.value })}
                      fullWidth
                      size="small"
                      placeholder="Auto-generated if empty"
                      helperText="Leave empty to auto-generate"
                      FormHelperTextProps={{ sx: { fontSize: '0.7rem', mt: 0.5 } }}
                    />
                  </Grid>
                  <Grid item xs={6} md={1.5}>
                    <TextField
                      label="Expiry Date"
                      type="date"
                      value={it.expiry_date || ''}
                      onChange={e => updateItem(idx, { expiry_date: e.target.value })}
                      InputLabelProps={{ shrink: true }}
                      fullWidth
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={6} md={1}>
                    <TextField
                      label="Qty"
                      type="number"
                      value={it.quantity || ''}
                      onChange={e => {
                        const val = e.target.value === '' ? 0 : Number(e.target.value);
                        updateItem(idx, { quantity: Math.max(0, val) });
                      }}
                      fullWidth
                      size="small"
                      inputProps={{ min: 0, step: 1 }}
                    />
                  </Grid>
                  <Grid item xs={6} md={1}>
                    <TextField
                      label="Cost"
                      type="number"
                      value={it.cost_price || ''}
                      onChange={e => {
                        const val = e.target.value === '' ? 0 : Number(e.target.value);
                        updateItem(idx, { cost_price: Math.max(0, val) });
                      }}
                      fullWidth
                      size="small"
                      inputProps={{ min: 0, step: 0.01 }}
                    />
                  </Grid>
                  <Grid item xs={12} md={1.5}>
                    <Box sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: '#f0f9ff',
                      border: '1px solid #bae6fd',
                      textAlign: 'right'
                    }}>
                      <Typography variant="caption" sx={{ color: '#0369a1', fontWeight: 600, display: 'block', mb: 0.5 }}>
                        Subtotal
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#0c4a6e' }}>
                        ₱{subtotal.toFixed(2)}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} md={'auto' as any}>
                    <IconButton
                      aria-label="remove"
                      color="error"
                      onClick={() => removeItem(idx)}
                      disabled={loading || items.length === 1}
                      sx={{
                        '&:hover': {
                          bgcolor: '#fee2e2',
                        }
                      }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Grid>
                </Grid>
              </Box>
            );
          })}
        </Box>

        <Divider sx={{ my: 3 }} />

        {/* Total Summary */}
        <Box sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          p: 2,
          bgcolor: '#f0f9ff',
          borderRadius: 2,
          border: '2px solid #3b82f6'
        }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>
            Total Cost:
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#2563eb' }}>
            ₱{totalCost.toFixed(2)}
          </Typography>
        </Box>

        {error && (
          <Box sx={{ mt: 2, p: 2, bgcolor: '#fee2e2', borderRadius: 2, border: '1px solid #fca5a5' }}>
            <Typography color="error" sx={{ fontWeight: 600 }}>
              {error}
            </Typography>
          </Box>
        )}
        {successMessage && (
          <Box sx={{ mt: 2, p: 2, bgcolor: '#d1fae5', borderRadius: 2, border: '1px solid #86efac' }}>
            <Typography color="success.main" sx={{ fontWeight: 600 }}>
              {successMessage}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default ReceiveStockForm;
