import React, { useState, useCallback } from 'react';
import { 
  Box, 
  Button, 
  MenuItem, 
  TextField, 
  Chip,
  IconButton,
  Tooltip,
  Menu,
  ListItemIcon,
  ListItemText,
  Typography
} from '@mui/material';
import { 
  Download, 
  FilterList, 
  CalendarToday,
  Category,
  Business,
  Refresh
} from '@mui/icons-material';
import { ReportType } from '../brain/useReports';

interface ReportFiltersProps {
  reportType: ReportType;
  setReportType: (t: ReportType) => void;
  dateFrom: string;
  setDateFrom: (d: string) => void;
  dateTo: string;
  setDateTo: (d: string) => void;
  selectedCategory: string;
  setSelectedCategory: (c: string) => void;
  selectedSupplier: string;
  setSelectedSupplier: (s: string) => void;
  categories: string[];
  suppliers: string[];
  onFetch: () => void;
  onExport: (format: 'pdf' | 'excel' | 'csv') => void;
}

const REPORT_OPTIONS = [
  { 
    value: 'inventoryValue', 
    label: '📊 Inventory Value Report',
    description: 'Current stock valuation and trends',
    color: '#3b82f6'
  },
  { 
    value: 'stockouts', 
    label: '⚠️ Low Stock & Stockouts',
    description: 'Historical stockouts and predictive analysis',
    color: '#ef4444'
  },
  { 
    value: 'expiry', 
    label: '⏳ Expiry & Shelf-Life',
    description: 'Expired vs sold items and forecasts',
    color: '#f59e0b'
  },
  { 
    value: 'fastSlowMovers', 
    label: '📦 Fast/Slow Movers',
    description: 'Product performance ranking and analysis',
    color: '#10b981'
  },
  { 
    value: 'supplierPerformance', 
    label: '🤝 Supplier Performance',
    description: 'Delivery metrics and cost analysis',
    color: '#8b5cf6'
  },
  { 
    value: 'inventoryTurnover', 
    label: '📈 Inventory Turnover',
    description: 'ITR, carrying costs, and efficiency metrics',
    color: '#06b6d4'
  },
];

const ReportFilters: React.FC<ReportFiltersProps> = ({
  reportType, setReportType, 
  dateFrom, setDateFrom, 
  dateTo, setDateTo,
  selectedCategory, setSelectedCategory,
  selectedSupplier, setSelectedSupplier,
  categories, suppliers,
  onFetch, onExport
}) => {
  const [exportAnchor, setExportAnchor] = useState<null | HTMLElement>(null);
  const [quickDateRange, setQuickDateRange] = useState<string>('');

  const handleExportClick = useCallback((event: React.MouseEvent<HTMLElement>) => {
    setExportAnchor(event.currentTarget);
  }, []);

  const handleExportClose = useCallback(() => {
    setExportAnchor(null);
  }, []);

  const handleQuickDateRange = useCallback((range: string) => {
    const today = new Date();
    const formatDate = (date: Date) => date.toISOString().split('T')[0];
    
    switch (range) {
      case 'last7days':
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        setDateFrom(formatDate(weekAgo));
        setDateTo(formatDate(today));
        break;
      case 'last30days':
        const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
        setDateFrom(formatDate(monthAgo));
        setDateTo(formatDate(today));
        break;
      case 'last90days':
        const quarterAgo = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000);
        setDateFrom(formatDate(quarterAgo));
        setDateTo(formatDate(today));
        break;
      case 'last12months':
        const yearAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
        setDateFrom(formatDate(yearAgo));
        setDateTo(formatDate(today));
        break;
    }
    setQuickDateRange(range);
  }, [setDateFrom, setDateTo]);

  const selectedReport = REPORT_OPTIONS.find(r => r.value === reportType);

  return (
    <Box>
      {/* Report Type Selection */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <FilterList sx={{ color: '#3b82f6', fontSize: 18 }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#0f172a' }}>
            Report Configuration
          </Typography>
        </Box>
        
        <TextField
          select
          fullWidth
          label="Report Type"
          value={reportType}
          onChange={e => setReportType(e.target.value as ReportType)}
          sx={{ 
            mb: 2,
            '& .MuiOutlinedInput-root': {
              borderRadius: 3,
              bgcolor: '#f8fafc',
              '&:hover': { bgcolor: '#f1f5f9' }
            }
          }}
        >
          {REPORT_OPTIONS.map(opt => (
            <MenuItem key={opt.value} value={opt.value} sx={{ py: 1.5 }}>
              <Box>
                <Typography variant="body1" sx={{ fontWeight: 600, color: '#0f172a' }}>
                  {opt.label}
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.85rem' }}>
                  {opt.description}
                </Typography>
              </Box>
            </MenuItem>
          ))}
        </TextField>

        {/* Selected Report Info */}
        {selectedReport && (
          <Box sx={{ 
            p: 2, 
            borderRadius: 3, 
            bgcolor: `${selectedReport.color}10`,
            border: `1px solid ${selectedReport.color}30`,
            mb: 2
          }}>
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
              {selectedReport.description}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Date Range Selection */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <CalendarToday sx={{ color: '#3b82f6', fontSize: 18 }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#0f172a' }}>
            Date Range
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
          <TextField
            label="From Date"
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ 
              minWidth: 150,
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: '#f8fafc'
              }
            }}
          />
          <TextField
            label="To Date"
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ 
              minWidth: 150,
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: '#f8fafc'
              }
            }}
          />
        </Box>

        {/* Quick Date Range Buttons */}
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {[
            { label: 'Last 7 Days', value: 'last7days' },
            { label: 'Last 30 Days', value: 'last30days' },
            { label: 'Last 90 Days', value: 'last90days' },
            { label: 'Last 12 Months', value: 'last12months' }
          ].map(range => (
            <Chip
              key={range.value}
              label={range.label}
              onClick={() => handleQuickDateRange(range.value)}
              variant={quickDateRange === range.value ? 'filled' : 'outlined'}
              sx={{
                fontSize: '0.8rem',
                height: 28,
                bgcolor: quickDateRange === range.value ? '#3b82f6' : 'transparent',
                color: quickDateRange === range.value ? 'white' : '#3b82f6',
                borderColor: '#3b82f6',
                '&:hover': {
                  bgcolor: quickDateRange === range.value ? '#2563eb' : 'rgba(59,130,246,0.1)'
                }
              }}
            />
          ))}
        </Box>
      </Box>

      {/* Category and Supplier Filters */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Category sx={{ color: '#3b82f6', fontSize: 18 }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#0f172a' }}>
            Filters
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField
            select
            label="Category"
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            sx={{ 
              minWidth: 180,
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: '#f8fafc'
              }
            }}
          >
            <MenuItem value="">All Categories</MenuItem>
            {categories.map(cat => (
              <MenuItem key={cat} value={cat}>{cat}</MenuItem>
            ))}
          </TextField>
          
          <TextField
            select
            label="Supplier"
            value={selectedSupplier}
            onChange={e => setSelectedSupplier(e.target.value)}
            sx={{ 
              minWidth: 180,
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: '#f8fafc'
              }
            }}
          >
            <MenuItem value="">All Suppliers</MenuItem>
            {suppliers.map(supplier => (
              <MenuItem key={supplier} value={supplier}>{supplier}</MenuItem>
            ))}
          </TextField>
        </Box>
      </Box>

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button 
          variant="contained" 
          onClick={onFetch}
          startIcon={<Refresh />}
          sx={{ 
            fontWeight: 700, 
            borderRadius: 3,
            bgcolor: '#3b82f6',
            px: 3,
            py: 1,
            boxShadow: '0 4px 20px rgba(59,130,246,0.3)',
            '&:hover': { 
              bgcolor: '#2563eb',
              boxShadow: '0 6px 25px rgba(59,130,246,0.4)'
            }
          }}
        >
          Generate Report
        </Button>
        
        <Button 
          variant="outlined"
          onClick={handleExportClick}
          startIcon={<Download />}
          sx={{ 
            fontWeight: 700, 
            borderRadius: 3,
            borderColor: '#10b981',
            color: '#10b981',
            px: 3,
            py: 1,
            '&:hover': { 
              borderColor: '#059669',
              bgcolor: 'rgba(16,185,129,0.1)'
            }
          }}
        >
          Export
        </Button>

        {/* Export Menu */}
        <Menu
          anchorEl={exportAnchor}
          open={Boolean(exportAnchor)}
          onClose={handleExportClose}
          PaperProps={{
            sx: {
              borderRadius: 3,
              boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
              border: '1px solid rgba(0,0,0,0.1)'
            }
          }}
        >
          <MenuItem onClick={() => { onExport('pdf'); handleExportClose(); }}>
            <ListItemIcon>
              <Download sx={{ color: '#ef4444' }} />
            </ListItemIcon>
            <ListItemText primary="Export as PDF" />
          </MenuItem>
          <MenuItem onClick={() => { onExport('excel'); handleExportClose(); }}>
            <ListItemIcon>
              <Download sx={{ color: '#10b981' }} />
            </ListItemIcon>
            <ListItemText primary="Export as Excel" />
          </MenuItem>
          <MenuItem onClick={() => { onExport('csv'); handleExportClose(); }}>
            <ListItemIcon>
              <Download sx={{ color: '#3b82f6' }} />
            </ListItemIcon>
            <ListItemText primary="Export as CSV" />
          </MenuItem>
        </Menu>
      </Box>
    </Box>
  );
};

export default ReportFilters;