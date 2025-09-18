import React from 'react';
import { Box, Typography } from '@mui/material';
import ReceiveStockForm from '../UI/ReceiveStockForm';
import { useReceiveStock } from '../brain/useReceiveStock';

export default function ReceiveStock() {
  const {
    product, setProduct,
    quantity, setQuantity,
    batchNumber, setBatchNumber,
    expiryDate, setExpiryDate,
    loading, error, handleSubmit
  } = useReceiveStock();

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b', mb: 3 }}>
        Receive Stock
      </Typography>
      <ReceiveStockForm
        product={product}
        setProduct={setProduct}
        quantity={quantity}
        setQuantity={setQuantity}
        batchNumber={batchNumber}
        setBatchNumber={setBatchNumber}
        expiryDate={expiryDate}
        setExpiryDate={setExpiryDate}
        loading={loading}
        onSubmit={handleSubmit}
      />
      {error && <Typography color="error" sx={{ mt: 2 }}>{error}</Typography>}
    </Box>
  );
}
