import React from 'react';
import { Box, TextField, Button, Grid } from '@mui/material';

interface ReceiveStockFormProps {
  product: string;
  setProduct: (v: string) => void;
  quantity: number;
  setQuantity: (v: number) => void;
  batchNumber: string;
  setBatchNumber: (v: string) => void;
  expiryDate: string;
  setExpiryDate: (v: string) => void;
  loading: boolean;
  onSubmit: () => void;
}

const ReceiveStockForm: React.FC<ReceiveStockFormProps> = ({
  product, setProduct,
  quantity, setQuantity,
  batchNumber, setBatchNumber,
  expiryDate, setExpiryDate,
  loading, onSubmit
}) => (
  <Box component="form" sx={{ p: 3, bgcolor: '#fff', borderRadius: 2, boxShadow: 1, maxWidth: 500 }}>
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <TextField
          label="Product"
          value={product}
          onChange={e => setProduct(e.target.value)}
          fullWidth
          required
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Quantity Received"
          type="number"
          value={quantity}
          onChange={e => setQuantity(Number(e.target.value))}
          fullWidth
          required
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Batch Number"
          value={batchNumber}
          onChange={e => setBatchNumber(e.target.value)}
          fullWidth
          required
        />
      </Grid>
      <Grid item xs={12}>
        <TextField
          label="Expiry Date"
          type="date"
          value={expiryDate}
          onChange={e => setExpiryDate(e.target.value)}
          fullWidth
          InputLabelProps={{ shrink: true }}
          required
        />
      </Grid>
      <Grid item xs={12}>
        <Button
          variant="contained"
          color="primary"
          fullWidth
          onClick={onSubmit}
          disabled={loading}
          sx={{ fontWeight: 700, borderRadius: 2 }}
        >
          {loading ? 'Adding...' : 'Add to Stock'}
        </Button>
      </Grid>
    </Grid>
  </Box>
);

export default ReceiveStockForm;
