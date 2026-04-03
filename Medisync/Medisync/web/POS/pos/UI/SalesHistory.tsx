import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  Button,
  Typography,
  IconButton,
  Chip,
  Menu,
  MenuItem,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
} from '@mui/material';
import {
  Search as SearchIcon,
  Visibility as ViewIcon,
  Download as DownloadIcon,
  FilterList as FilterIcon,
  History as HistoryIcon,
  Block as VoidIcon,
} from '@mui/icons-material';
import api from '../../../src/services/api';
import { useSocket } from '../../../src/context/SocketContext';
import { useAuth } from '../../../src/context/AuthContext';
import SaleDetailsModal from './SaleDetailsModal';
import { 
  exportSalesHistoryToPDF, 
  exportSalesHistoryToExcel, 
  exportSalesHistoryToCSV,
  SaleRecord
} from '../../../src/pages/posadmin/reports/utils/exportUtils';

type Sale = {
  id: string;
  saleDate: string;
  totalAmount: number;
  paymentType: string;
  cashReceived: number;
  changeGiven: number;
  status: string;
  cashierId: string;
  cashierName: string;
  cashierEmail: string;
  items?: Array<{
    productName: string;
    genericName?: string;
    quantity: number;
    sellPrice: number;
  }>;
};

export default function SalesHistory() {
  const { user } = useAuth();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedSale, setSelectedSale] = useState<string | null>(null);
  const [filterAnchor, setFilterAnchor] = useState<null | HTMLElement>(null);
  const [exportAnchor, setExportAnchor] = useState<null | HTMLElement>(null);
  const { socket } = useSocket();

  const fetchSales = async () => {
    setLoading(true);
    try {
      const params: any = {
        page: page + 1,
        limit: rowsPerPage,
      };
      
      if (searchTerm) params.search = searchTerm;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      
      const response = await api.get('/pos/sales', { params });
      setSales(response.data.sales || []);
      setTotal(response.data.pagination?.total || 0);
    } catch (error: any) {
      console.error('Error fetching sales:', error);
      alert('Failed to load sales history. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, [page, rowsPerPage]);

  // Real-time: auto-refresh sales list when a new POS transaction completes
  useEffect(() => {
    if (!socket) return;
    const handleRefresh = () => {
      console.log('Real-time sales history refresh triggered');
      fetchSales();
    };
    socket.on('pos:updated', handleRefresh);
    socket.on('inventory:updated', handleRefresh);
    return () => {
      socket.off('pos:updated', handleRefresh);
      socket.off('inventory:updated', handleRefresh);
    };
  }, [socket, page, rowsPerPage, searchTerm, startDate, endDate]);

  const handleSearch = () => {
    setPage(0);
    fetchSales();
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
    setPage(0);
    setTimeout(() => fetchSales(), 100);
  };

  const handleExportExcel = () => {
    exportSalesHistoryToExcel({
      sales: sales.map(s => ({ ...s, cashierEmail: s.cashierEmail || '' })),
      startDate,
      endDate,
      generatedByName: user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : undefined,
      generatedByEmail: user?.email
    });
  };

  const handleExportPDF = () => {
    exportSalesHistoryToPDF({
      sales: sales.map(s => ({ ...s, cashierEmail: s.cashierEmail || '' })),
      startDate,
      endDate,
      generatedByName: user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : undefined,
      generatedByEmail: user?.email
    });
  };

  const handleExportCSV = () => {
    exportSalesHistoryToCSV({
      sales: sales.map(s => ({ ...s, cashierEmail: s.cashierEmail || '' })),
      startDate,
      endDate,
      generatedByName: user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : undefined,
      generatedByEmail: user?.email
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleVoidSale = async (id: string) => {
    if (!confirm('Are you sure you want to VOID this sale? Stock will be restored and the sale will be marked as invalid.')) {
      return;
    }
    
    try {
      await api.delete(`/pos/sales/${id}`);
      alert('Sale voided successfully.');
      fetchSales();
    } catch (error: any) {
      console.error('Error voiding sale:', error);
      alert(error.response?.data?.message || 'Failed to void sale.');
    }
  };

  const formatCurrency = (amount: number) => {
    return `₱${amount.toFixed(2)}`;
  };

  const getShortId = (id: string) => {
    return id.substring(0, 8) + '...';
  };

  return (
    <Box sx={{ 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      bgcolor: '#f8fafc',
      overflow: 'hidden'
    }}>
      {/* Header Section */}
      <Box sx={{
        bgcolor: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
        p: 3,
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{
              width: 48,
              height: 48,
              borderRadius: '12px',
              bgcolor: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
            }}>
              <HistoryIcon sx={{ color: '#ffffff', fontSize: 24 }} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b', mb: 0.5 }}>
                Sales History
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
                {total} {total === 1 ? 'transaction' : 'transactions'} total
              </Typography>
            </Box>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <TextField
              size="small"
              placeholder="Search by Sale ID, Cashier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: '#64748b' }} />
                  </InputAdornment>
                ),
              }}
              sx={{ 
                minWidth: 280,
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                  borderRadius: 2,
                  border: '1px solid rgba(0, 0, 0, 0.1)',
                  '&:hover': {
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                  },
                  '&.Mui-focused': {
                    border: '1px solid #3b82f6',
                    boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)',
                  },
                },
              }}
            />
            
            <Button
              variant="outlined"
              startIcon={<FilterIcon />}
              onClick={(e) => setFilterAnchor(e.currentTarget)}
              sx={{ 
                minWidth: 110,
                borderRadius: 2,
                borderColor: (startDate || endDate) ? '#3b82f6' : 'rgba(0, 0, 0, 0.1)',
                color: (startDate || endDate) ? '#3b82f6' : '#475569',
                fontWeight: 600,
                bgcolor: (startDate || endDate) ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                '&:hover': {
                  borderColor: '#3b82f6',
                  bgcolor: 'rgba(59, 130, 246, 0.04)',
                },
              }}
            >
              Filters
            </Button>
            
            <Menu
              anchorEl={filterAnchor}
              open={Boolean(filterAnchor)}
              onClose={() => setFilterAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
              PaperProps={{
                sx: {
                  borderRadius: 2,
                  mt: 1,
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                  minWidth: 320,
                  p: 2,
                  border: '1px solid rgba(0, 0, 0, 0.05)',
                }
              }}
            >
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1e293b', mb: 0.5 }}>
                  Date Range
                </Typography>
                <TextField
                  size="small"
                  type="date"
                  label="Start Date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                />
                <TextField
                  size="small"
                  type="date"
                  label="End Date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                />
                <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                  <Button
                    variant="contained"
                    onClick={() => {
                      handleSearch();
                      setFilterAnchor(null);
                    }}
                    size="small"
                    fullWidth
                    sx={{
                      bgcolor: '#3b82f6',
                      fontWeight: 700,
                      borderRadius: 2,
                    }}
                  >
                    Apply
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => {
                      handleResetFilters();
                      setFilterAnchor(null);
                    }}
                    size="small"
                    fullWidth
                    sx={{
                      borderRadius: 2,
                      borderColor: 'rgba(0, 0, 0, 0.1)',
                      color: '#475569',
                      fontWeight: 600,
                    }}
                  >
                    Clear
                  </Button>
                </Box>
              </Box>
            </Menu>
            
            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={(e) => setExportAnchor(e.currentTarget)}
              sx={{ 
                minWidth: 110,
                borderRadius: 2,
                borderColor: 'rgba(0, 0, 0, 0.1)',
                color: '#475569',
                fontWeight: 600,
                '&:hover': {
                  borderColor: '#3b82f6',
                  bgcolor: 'rgba(59, 130, 246, 0.04)',
                },
              }}
            >
              Export
            </Button>
            
            <Menu
              anchorEl={exportAnchor}
              open={Boolean(exportAnchor)}
              onClose={() => setExportAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
              PaperProps={{
                sx: {
                  borderRadius: 2,
                  mt: 1,
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                  minWidth: 160,
                  border: '1px solid rgba(0, 0, 0, 0.05)',
                }
              }}
            >
              <MenuItem 
                onClick={() => {
                  handleExportPDF();
                  setExportAnchor(null);
                }} 
                sx={{ color: '#1e293b', fontWeight: 600 }}
              >
                <DownloadIcon sx={{ mr: 1.5, fontSize: 20, color: '#ef4444' }} />
                Export to PDF
              </MenuItem>
              <MenuItem
                onClick={() => {
                  handleExportCSV();
                  setExportAnchor(null);
                }}
                sx={{ color: '#10b981', fontWeight: 600 }}
              >
                <DownloadIcon sx={{ mr: 1.5, fontSize: 20, color: '#059669' }} />
                Export to CSV
              </MenuItem>
            </Menu>
          </Box>
        </Box>

        {/* Date Range Filters */}
        {(startDate || endDate) && (
          <Box sx={{ 
            display: 'flex', 
            gap: 2, 
            alignItems: 'center', 
            flexWrap: 'wrap',
            p: 2,
            bgcolor: 'rgba(248, 250, 252, 0.6)',
            borderRadius: 2,
            border: '1px solid rgba(0, 0, 0, 0.05)'
          }}>
            <TextField
              size="small"
              type="date"
              label="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ 
                minWidth: 180,
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'white',
                  borderRadius: 2,
                },
              }}
            />
            <TextField
              size="small"
              type="date"
              label="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ 
                minWidth: 180,
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'white',
                  borderRadius: 2,
                },
              }}
            />
            <Button 
              variant="contained" 
              onClick={handleSearch} 
              size="small"
              sx={{
                bgcolor: '#3b82f6',
                borderRadius: 2,
                fontWeight: 700,
                px: 2,
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                '&:hover': {
                  bgcolor: '#2563eb',
                  boxShadow: '0 6px 16px rgba(59, 130, 246, 0.4)',
                },
              }}
            >
              Apply
            </Button>
            <Button 
              variant="outlined" 
              onClick={handleResetFilters} 
              size="small"
              sx={{
                borderRadius: 2,
                borderColor: 'rgba(0, 0, 0, 0.1)',
                color: '#475569',
                fontWeight: 600,
                '&:hover': {
                  borderColor: '#64748b',
                  bgcolor: 'rgba(0, 0, 0, 0.02)',
                },
              }}
            >
              Reset
            </Button>
          </Box>
        )}
      </Box>

      {/* Sales Table */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 3, pt: 2 }}>
        <TableContainer 
          component={Paper} 
          sx={{ 
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
            border: '1px solid rgba(0, 0, 0, 0.1)',
            borderRadius: 2,
            overflow: 'hidden',
            bgcolor: 'rgba(255, 255, 255, 0.8)',
            backdropFilter: 'blur(20px)',
          }}
        >
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
              <CircularProgress sx={{ color: '#3b82f6' }} />
            </Box>
          ) : sales.length === 0 ? (
            <Box sx={{ p: 6, textAlign: 'center' }}>
              <Typography variant="h6" sx={{ color: '#1e293b', mb: 1, fontWeight: 700 }}>
                No sales found
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b' }}>
                {searchTerm || startDate || endDate
                  ? 'Try adjusting your filters or search terms'
                  : 'Sales will appear here once transactions are completed'}
              </Typography>
            </Box>
          ) : (
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ 
                    fontWeight: 800, 
                    bgcolor: '#f8fafc',
                    color: '#475569',
                    fontSize: '0.875rem',
                    borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                  }}>
                    Sale ID
                  </TableCell>
                  <TableCell sx={{ 
                    fontWeight: 800, 
                    bgcolor: '#f8fafc',
                    color: '#475569',
                    fontSize: '0.875rem',
                    borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                  }}>
                    Status
                  </TableCell>
                  <TableCell sx={{ 
                    fontWeight: 800, 
                    bgcolor: '#f8fafc',
                    color: '#475569',
                    fontSize: '0.875rem',
                    borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                  }}>
                    Date & Time
                  </TableCell>
                  <TableCell sx={{ 
                    fontWeight: 800, 
                    bgcolor: '#f8fafc',
                    color: '#475569',
                    fontSize: '0.875rem',
                    borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                  }}>
                    Cashier
                  </TableCell>
                  <TableCell align="right" sx={{ 
                    fontWeight: 800, 
                    bgcolor: '#f8fafc',
                    color: '#475569',
                    fontSize: '0.875rem',
                    borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                  }}>
                    Total Amount
                  </TableCell>
                  <TableCell sx={{ 
                    fontWeight: 800, 
                    bgcolor: '#f8fafc',
                    color: '#475569',
                    fontSize: '0.875rem',
                    borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                  }}>
                    Payment
                  </TableCell>
                  <TableCell align="center" sx={{ 
                    fontWeight: 800, 
                    bgcolor: '#f8fafc',
                    color: '#475569',
                    fontSize: '0.875rem',
                    borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                  }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sales.map((sale, index) => (
                  <TableRow 
                    key={sale.id} 
                    hover
                    sx={{
                      bgcolor: index % 2 === 0 ? 'white' : 'rgba(248, 250, 252, 0.5)',
                      '&:hover': {
                        bgcolor: 'rgba(59, 130, 246, 0.04)',
                        cursor: 'pointer',
                      },
                      transition: 'background-color 0.2s ease',
                    }}
                    onClick={() => setSelectedSale(sale.id)}
                  >
                    <TableCell>
                      <Typography variant="body2" sx={{ 
                        fontFamily: 'monospace', 
                        color: '#3b82f6',
                        fontWeight: 600,
                        fontSize: '0.875rem',
                      }}>
                        {getShortId(sale.id)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={(sale.status || 'COMPLETED').toUpperCase()}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          bgcolor: sale.status === 'VOIDED' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                          color: sale.status === 'VOIDED' ? '#b91c1c' : '#047857',
                          border: `1px solid ${sale.status === 'VOIDED' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)'}`,
                          fontSize: '0.7rem',
                          height: 20,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 500 }}>
                        {formatDate(sale.saleDate)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 600 }}>
                          {sale.cashierName}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
                          {sale.cashierEmail}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#059669', fontSize: '0.9375rem' }}>
                        {formatCurrency(sale.totalAmount)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={sale.paymentType.toUpperCase()}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          bgcolor: 'rgba(59, 130, 246, 0.1)',
                          color: '#1e40af',
                          border: '1px solid rgba(59, 130, 246, 0.2)',
                          fontSize: '0.75rem',
                          height: 24,
                        }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSale(sale.id);
                        }}
                        sx={{ 
                          color: '#3b82f6',
                          '&:hover': {
                            bgcolor: 'rgba(59, 130, 246, 0.1)',
                            color: '#2563eb',
                          },
                        }}
                      >
                        <ViewIcon fontSize="small" />
                      </IconButton>
                      {sale.status !== 'VOIDED' && (
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleVoidSale(sale.id);
                          }}
                          sx={{ 
                            color: '#ef4444',
                            '&:hover': {
                              bgcolor: 'rgba(239, 68, 68, 0.1)',
                              color: '#dc2626',
                            },
                          }}
                        >
                          <VoidIcon fontSize="small" />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TableContainer>
      </Box>

      {/* Pagination */}
      {!loading && sales.length > 0 && (
        <Box sx={{
          bgcolor: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(20px)',
          borderTop: '1px solid rgba(0, 0, 0, 0.1)',
          px: 3,
          py: 2,
        }}>
          <TablePagination
            component="div"
            count={total}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[25, 50, 100]}
            sx={{
              '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
                fontWeight: 600,
                color: '#475569',
              },
              '& .MuiIconButton-root': {
                color: '#3b82f6',
                '&:hover': {
                  bgcolor: 'rgba(59, 130, 246, 0.1)',
                },
                '&.Mui-disabled': {
                  color: '#cbd5e1',
                },
              },
            }}
          />
        </Box>
      )}

      {/* Sale Details Modal */}
      {selectedSale && (
        <SaleDetailsModal
          open={Boolean(selectedSale)}
          saleId={selectedSale}
          onClose={() => setSelectedSale(null)}
        />
      )}
    </Box>
  );
}

