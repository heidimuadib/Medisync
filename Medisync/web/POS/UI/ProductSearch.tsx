import React from 'react';
import { Box, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

interface ProductSearchProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
}

export default function ProductSearch({ searchTerm, onSearchChange }: ProductSearchProps) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
      <TextField
        fullWidth
        variant="outlined"
        placeholder="Search by brand, generic, SKU..."
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
        InputProps={{ startAdornment: <SearchIcon sx={{ color: '#7bb1d1', mr: 1 }} /> }}
        sx={{ bgcolor: '#fff', borderRadius: 2, fontSize: 18, height: 56, boxShadow: 1 }}
      />
    </Box>
  );
}
