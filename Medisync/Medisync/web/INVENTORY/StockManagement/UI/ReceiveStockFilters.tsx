import React, { useState } from 'react';
import {
  Box,
  Paper,
  TextField,
  MenuItem,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Collapse,
  Autocomplete,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import ClearIcon from '@mui/icons-material/Clear';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';

export interface ReceiveStockFilters {
  search: string;
  supplierId: string;
  dateFrom: string;
  dateTo: string;
}

interface ReceiveStockFiltersProps {
  filters: ReceiveStockFilters;
  onFiltersChange: (filters: ReceiveStockFilters) => void;
  suppliers: Array<{ id: string; name: string }>;
}

export default function ReceiveStockFilters({
  filters,
  onFiltersChange,
  suppliers,
}: ReceiveStockFiltersProps) {
  const [expanded, setExpanded] = useState(false);
  const hasActiveFilters = filters.search || filters.supplierId || filters.dateFrom || filters.dateTo;

  const handleFilterChange = (key: keyof ReceiveStockFilters, value: string) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const handleQuickDate = (range: string) => {
    const today = new Date();
    const formatDate = (date: Date) => date.toISOString().split('T')[0];

    switch (range) {
      case 'today':
        handleFilterChange('dateFrom', formatDate(today));
        handleFilterChange('dateTo', formatDate(today));
        break;
      case 'last7days':
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        handleFilterChange('dateFrom', formatDate(weekAgo));
        handleFilterChange('dateTo', formatDate(today));
        break;
      case 'last30days':
        const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
        handleFilterChange('dateFrom', formatDate(monthAgo));
        handleFilterChange('dateTo', formatDate(today));
        break;
      case 'last90days':
        const quarterAgo = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000);
        handleFilterChange('dateFrom', formatDate(quarterAgo));
        handleFilterChange('dateTo', formatDate(today));
        break;
      case 'thisMonth':
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        handleFilterChange('dateFrom', formatDate(firstDay));
        handleFilterChange('dateTo', formatDate(lastDay));
        break;
      case 'lastMonth':
        const lastMonthFirst = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const lastMonthLast = new Date(today.getFullYear(), today.getMonth(), 0);
        handleFilterChange('dateFrom', formatDate(lastMonthFirst));
        handleFilterChange('dateTo', formatDate(lastMonthLast));
        break;
    }
  };

  const clearFilters = () => {
    onFiltersChange({
      search: '',
      supplierId: '',
      dateFrom: '',
      dateTo: '',
    });
  };

  return (
    <Paper
      sx={{
        p: 2,
        mb: 3,
        borderRadius: 3,
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        border: '1px solid #e2e8f0',
      }}
    >
      {/* Search and Quick Actions */}
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder="Search by reference number..."
          value={filters.search}
          onChange={(e) => handleFilterChange('search', e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: '#94a3b8' }} />
              </InputAdornment>
            ),
          }}
          sx={{
            flex: 1,
            minWidth: 250,
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
            },
          }}
        />

        <Button
          variant={expanded ? 'contained' : 'outlined'}
          startIcon={<FilterListIcon />}
          endIcon={expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          onClick={() => setExpanded(!expanded)}
          sx={{ borderRadius: 2 }}
        >
          Filters
        </Button>

        {hasActiveFilters && (
          <Button
            variant="outlined"
            startIcon={<ClearIcon />}
            onClick={clearFilters}
            sx={{ borderRadius: 2, color: '#64748b', borderColor: '#cbd5e1' }}
          >
            Clear
          </Button>
        )}
      </Box>

      {/* Active Filters Chips */}
      {hasActiveFilters && (
        <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
          {filters.search && (
            <Chip
              label={`Search: ${filters.search}`}
              onDelete={() => handleFilterChange('search', '')}
              size="small"
              sx={{ bgcolor: '#e0e7ff', color: '#3730a3' }}
            />
          )}
          {filters.supplierId && (
            <Chip
              label={`Supplier: ${suppliers.find((s) => s.id === filters.supplierId)?.name || 'Unknown'}`}
              onDelete={() => handleFilterChange('supplierId', '')}
              size="small"
              sx={{ bgcolor: '#e0e7ff', color: '#3730a3' }}
            />
          )}
          {filters.dateFrom && filters.dateTo && (
            <Chip
              label={`Date: ${new Date(filters.dateFrom).toLocaleDateString()} - ${new Date(filters.dateTo).toLocaleDateString()}`}
              onDelete={() => {
                handleFilterChange('dateFrom', '');
                handleFilterChange('dateTo', '');
              }}
              size="small"
              sx={{ bgcolor: '#e0e7ff', color: '#3730a3' }}
            />
          )}
        </Box>
      )}

      {/* Expanded Filters */}
      <Collapse in={expanded}>
        <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #e2e8f0' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2 }}>
            {/* Supplier Filter */}
            <Autocomplete
              size="small"
              options={suppliers || []}
              getOptionLabel={(option) => option.name || ''}
              value={suppliers?.find(s => s.id === filters.supplierId) || null}
              onChange={(_, newValue) => handleFilterChange('supplierId', newValue ? newValue.id : '')}
              isOptionEqualToValue={(option, value) => option.id === value?.id}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Supplier"
                  placeholder="Seach supplier..."
                />
              )}
              sx={{ minWidth: 200 }}
            />

            {/* Date From */}
            <TextField
              type="date"
              size="small"
              label="Date From"
              value={filters.dateFrom}
              onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ minWidth: 150 }}
            />

            {/* Date To */}
            <TextField
              type="date"
              size="small"
              label="Date To"
              value={filters.dateTo}
              onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ minWidth: 150 }}
            />

            {/* Quick Date Ranges */}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleQuickDate('today')}
                sx={{ borderRadius: 2, fontSize: '0.75rem' }}
              >
                Today
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleQuickDate('last7days')}
                sx={{ borderRadius: 2, fontSize: '0.75rem' }}
              >
                7 Days
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleQuickDate('last30days')}
                sx={{ borderRadius: 2, fontSize: '0.75rem' }}
              >
                30 Days
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleQuickDate('thisMonth')}
                sx={{ borderRadius: 2, fontSize: '0.75rem' }}
              >
                This Month
              </Button>
            </Box>
          </Box>
        </Box>
      </Collapse>
    </Paper>
  );
}

