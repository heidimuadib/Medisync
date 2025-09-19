import React from 'react';
import { Box, TextField, Button } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';

export default function ProductSearch() {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
      <TextField
        fullWidth
        variant="outlined"
        placeholder="Search by brand, generic, SKU, or scan..."
        InputProps={{ startAdornment: <SearchIcon sx={{ color: '#7bb1d1', mr: 1 }} /> }}
        sx={{ bgcolor: '#fff', borderRadius: 2, fontSize: 18, height: 56, boxShadow: 1 }}
      />
      <Button variant="outlined" startIcon={<QrCodeScannerIcon />} sx={{ ml: 2, height: 56, borderRadius: 2 }}>
        Scan Barcode
      </Button>
    </Box>
  );
}
