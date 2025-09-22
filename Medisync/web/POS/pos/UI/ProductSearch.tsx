import React from 'react';
import { Box, TextField, FormControl, InputLabel, Select, MenuItem, IconButton, Tooltip, useMediaQuery } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import ClearIcon from '@mui/icons-material/Clear';
import { useTheme } from '@mui/material/styles';

interface ProductSearchProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  stockFilter: string;
  onStockFilterChange: (filter: string) => void;
  supplierFilter: string;
  onSupplierFilterChange: (filter: string) => void;
  suppliers: { id: string; name: string }[];
  onClearFilters: () => void;
}

export default function ProductSearch({ 
  searchTerm, 
  onSearchChange, 
  stockFilter, 
  onStockFilterChange,
  supplierFilter,
  onSupplierFilterChange,
  suppliers,
  onClearFilters
}: ProductSearchProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const hasActiveFilters = stockFilter !== 'all' || supplierFilter !== 'all';

  return (
    <Box sx={{ mb: 2 }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'stretch' : 'center',
          gap: 2,
          width: '100%',
        }}
      >
        {/* Search Bar */}
        <TextField
          fullWidth
          variant="outlined"
          placeholder="Search by brand, generic, SKU..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          InputProps={{ startAdornment: <SearchIcon sx={{ color: '#7bb1d1', mr: 1 }} /> }}
          sx={{ bgcolor: '#fff', borderRadius: 2, fontSize: 18, height: 56, boxShadow: 1, minWidth: 0 }}
        />
        {/* Stock Status Filter */}
        <FormControl size="small" sx={{ minWidth: 120, flexShrink: 0 }}>
          <InputLabel><FilterListIcon sx={{ fontSize: 18, mr: 0.5, verticalAlign: 'middle' }} />Stock</InputLabel>
          <Select
            value={stockFilter}
            label="Stock"
            onChange={(e) => onStockFilterChange(e.target.value)}
            sx={{ 
              bgcolor: '#fff', 
              borderRadius: 2, 
              height: 40,
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: '#d1d5db'
              },
              minWidth: 0
            }}
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="in-stock">In Stock</MenuItem>
            <MenuItem value="out-of-stock">Out of Stock</MenuItem>
          </Select>
        </FormControl>
        {/* Supplier Filter */}
        <FormControl size="small" sx={{ minWidth: 140, flexShrink: 0 }}>
          <InputLabel>Supplier</InputLabel>
          <Select
            value={supplierFilter}
            label="Supplier"
            onChange={(e) => onSupplierFilterChange(e.target.value)}
            sx={{ 
              bgcolor: '#fff', 
              borderRadius: 2, 
              height: 40,
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: '#d1d5db'
              },
              minWidth: 0
            }}
          >
            <MenuItem value="all">All</MenuItem>
            {suppliers.map((supplier) => (
              <MenuItem key={supplier.id} value={supplier.id}>
                {supplier.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {/* Clear Filters Button */}
        {hasActiveFilters && (
          <Tooltip title="Clear all filters">
            <IconButton 
              onClick={onClearFilters}
              sx={{ 
                bgcolor: '#ef4444', 
                color: 'white', 
                height: 40, 
                width: 40,
                ml: isMobile ? 0 : 1,
                alignSelf: isMobile ? 'flex-end' : 'center',
                '&:hover': { bgcolor: '#dc2626' }
              }}
            >
              <ClearIcon />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );
}
