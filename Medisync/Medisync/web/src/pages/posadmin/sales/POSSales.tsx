import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Grid,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  Button,
  IconButton,
  Chip,
  Menu,
  MenuItem,
  InputAdornment,
  CircularProgress,
  Select,
  FormControl,
  InputLabel,
  LinearProgress,
} from '@mui/material';
import {
  Search as SearchIcon,
  Visibility as ViewIcon,
  Download as DownloadIcon,
  FilterList as FilterIcon,
  History as HistoryIcon,
  TrendingUp as TrendingUpIcon,
  AttachMoney as AttachMoneyIcon,
  Receipt as ReceiptIcon,
  People as PeopleIcon,
} from '@mui/icons-material';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import SaleDetailsModal from '../../../../POS/pos/UI/SaleDetailsModal';
import SalesTrendsChart from '../dashboard/UI/SalesTrendsChart';
import { formatPHP } from '../../../services/currencyUtils';
import InventoryIcon from '@mui/icons-material/Inventory';
import { 
  exportSalesHistoryToPDF, 
  exportSalesHistoryToExcel, 
  exportSalesHistoryToCSV,
  SaleRecord
} from '../reports/utils/exportUtils';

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
    productCode?: string;
    batchNo?: string;
    category?: string;
    quantity: number;
    sellPrice: number;
    costPrice?: number;
  }>;
};

type SalesStats = {
  today: {
    sales: number;
    transactions: number;
  };
  thisMonth: {
    sales: number;
    transactions: number;
  };
  overall: {
    totalSales: number;
    totalTransactions: number;
    averageSale: number;
    minSale: number;
    maxSale: number;
    itemsSold?: number;
  };
  topProducts: Array<{
    productName: string;
    totalQuantity: number;
    totalRevenue: number;
    timesSold: number;
  }>;
  cashierStats: Array<{
    cashierId: string;
    cashierName: string;
    cashierEmail: string;
    transactionCount: number;
    totalSales: number;
  }>;
};

type Cashier = {
  id: string;
  name: string;
  email: string;
};

export default function POSSales() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';

  const [sales, setSales] = useState<Sale[]>([]);
  const [stats, setStats] = useState<SalesStats | null>(null);
  const [cashiers, setCashiers] = useState<Cashier[]>([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  // Set initial dates for This Month
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = d.getMonth();
    const lastDay = new Date(year, month + 1, 0).getDate();
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  });

  const [timePeriod, setTimePeriod] = useState('this-month');
  const [selectedCashier, setSelectedCashier] = useState<string>('');
  const [selectedPaymentType, setSelectedPaymentType] = useState<string>('');
  const [selectedSale, setSelectedSale] = useState<string | null>(null);
  const [exportAnchor, setExportAnchor] = useState<null | HTMLElement>(null);
  const [trends, setTrends] = useState<Array<{ date: string; sales: number }>>([]);

  const fetchSales = async () => {
    // Check if user is authenticated
    if (!user) {
      console.warn('User not authenticated, skipping fetch');
      return;
    }

    setLoading(true);
    try {
      const params: any = {
        page: page + 1,
        limit: rowsPerPage,
      };

      if (searchTerm) params.search = searchTerm;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (isAdmin && selectedCashier) params.cashierId = selectedCashier;
      if (selectedPaymentType) params.paymentType = selectedPaymentType;

      const response = await api.get('/pos/sales', { params });
      // Handle both response formats
      if (Array.isArray(response.data)) {
        setSales(response.data || []);
        setTotal(response.data.length || 0);
      } else {
        setSales(response.data.sales || response.data.data || []);
        setTotal(response.data.total || response.data.pagination?.total || 0);
      }
    } catch (error: any) {
      console.error('Error fetching sales:', error);
      // Don't show alert if it's a 401 - the interceptor will handle redirect
      if (error.response?.status !== 401) {
        alert('Failed to load sales history. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!user) return;
    setStatsLoading(true);
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (selectedCashier) params.cashierId = selectedCashier;

      const response = await api.get('/pos/sales/stats/summary', { params });
      setStats(response.data);
    } catch (error: any) {
      console.error('Error fetching stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchTrends = async () => {
    if (!user) return;
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (selectedCashier) params.cashierId = selectedCashier;

      const res = await api.get('/pos-dashboard/sales-trends', { params });
      setTrends(Array.isArray(res.data) ? res.data : []);
    } catch {
      setTrends([]);
    }
  };

  const fetchCashiers = async () => {
    if (!isAdmin || !user) return;
    try {
      const response = await api.get('/pos/sales/cashiers');
      setCashiers(response.data || []);
    } catch (error: any) {
      console.error('Error fetching cashiers:', error);
    }
  };

  useEffect(() => {
    // Initial fetch for non-filter dependent data
    if (user && isAdmin) {
      fetchCashiers();
    }
  }, [user, isAdmin]);

  useEffect(() => {
    // Global filter synchronization manager
    if (user) {
      const timeoutId = setTimeout(() => {
        fetchSales();
        fetchStats();
        fetchTrends();
      }, 400); // 400ms debounce
      return () => clearTimeout(timeoutId);
    }
  }, [startDate, endDate, selectedCashier, selectedPaymentType, searchTerm, user, page, rowsPerPage]);

  const handleSearch = () => {
    setPage(0);
    fetchSales();
    fetchStats();
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
    setTimePeriod('all-time');
    setSelectedCashier('');
    setPage(0);
    setTimeout(() => {
      fetchSales();
      fetchStats();
    }, 100);
  };

  const updateDatesFromPeriod = (period: string) => {
    const d_now = new Date();
    const formatDate = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    let start = '';
    let end = formatDate(d_now);

    switch (period) {
      case 'today':
        start = end;
        break;
      case 'yesterday': {
        const d = new Date(d_now);
        d.setDate(d.getDate() - 1);
        start = formatDate(d);
        end = start;
        break;
      }
      case 'this-week': {
        const d = new Date(d_now);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
        d.setDate(diff);
        start = formatDate(d);
        break;
      }
      case 'this-month':
        start = formatDate(new Date(d_now.getFullYear(), d_now.getMonth(), 1));
        break;
      case 'this-quarter': {
        const quarter = Math.floor(d_now.getMonth() / 3);
        start = formatDate(new Date(d_now.getFullYear(), quarter * 3, 1));
        break;
      }
      case 'this-year':
        start = formatDate(new Date(d_now.getFullYear(), 0, 1));
        break;
      case 'all-time':
        start = '';
        end = '';
        break;
      default:
        return;
    }
    setStartDate(start);
    setEndDate(end);
    setTimePeriod(period);
  };

  const handleExportExcel = () => {
    exportSalesHistoryToExcel({
      sales,
      startDate,
      endDate,
      cashierName: selectedCashier ? cashiers.find(c => c.id === selectedCashier)?.name : undefined,
      generatedByName: user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : undefined,
      generatedByEmail: user?.email,
      generatedByRole: user?.role
    });
  };

  const handleExportPDF = () => {
    exportSalesHistoryToPDF({
      sales,
      startDate,
      endDate,
      cashierName: selectedCashier ? cashiers.find(c => c.id === selectedCashier)?.name : undefined,
      generatedByName: user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : undefined,
      generatedByEmail: user?.email,
      generatedByRole: user?.role
    });
  };

  const handleExportCSV = () => {
    exportSalesHistoryToCSV({
      sales,
      startDate,
      endDate,
      cashierName: selectedCashier ? cashiers.find(c => c.id === selectedCashier)?.name : undefined,
      generatedByName: user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : undefined,
      generatedByEmail: user?.email,
      generatedByRole: user?.role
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

  const formatCurrency = (amount: number) => {
    return formatPHP(amount);
  };

  const getShortId = (id: string) => {
    return id.substring(0, 8) + '...';
  };

  return (
    <Box sx={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      bgcolor: '#f0f4f8',
      overflow: 'hidden',
      position: 'relative'
    }}>
      {/* Futuristic Animated Background */}
      <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        <Box sx={{
          position: 'absolute',
          top: '-20%',
          left: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59,130,246,0.15) 0%, rgba(59,130,246,0) 70%)',
          filter: 'blur(60px)',
          animation: 'float 20s infinite ease-in-out',
        }} />
        <Box sx={{
          position: 'absolute',
          bottom: '-20%',
          right: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(14,165,233,0.15) 0%, rgba(14,165,233,0) 70%)',
          filter: 'blur(60px)',
          animation: 'float 25s infinite ease-in-out reverse',
        }} />
        <Box sx={{
          position: 'absolute',
          top: '40%',
          left: '40%',
          width: '40%',
          height: '40%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, rgba(139,92,246,0) 70%)',
          filter: 'blur(50px)',
          animation: 'pulse 15s infinite ease-in-out',
        }} />
      </Box>

      <style>
        {`
          @keyframes float {
            0%, 100% { transform: translate(0, 0); }
            50% { transform: translate(30px, 20px); }
          }
          @keyframes pulse {
            0%, 100% { transform: scale(1); opacity: 0.5; }
            50% { transform: scale(1.1); opacity: 0.8; }
          }
        `}
      </style>

      {/* Modern Professional Floating Header */}
      <Box sx={{
        bgcolor: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(20px) saturate(180%)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        borderRadius: '24px',
        mx: { xs: 2, md: 3 },
        mt: 2,
        mb: 2,
        p: { xs: 2.5, md: 3 },
        boxShadow: '0 12px 32px -10px rgba(0, 0, 0, 0.08), 0 4px 12px -5px rgba(0, 0, 0, 0.03)',
        zIndex: 10,
        position: 'relative',
        fontFamily: "'Outfit', 'Inter', sans-serif"
      }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
            <Box sx={{
              width: 52,
              height: 52,
              borderRadius: '16px',
              bgcolor: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 16px -4px rgba(59, 130, 246, 0.4)'
            }}>
              <HistoryIcon sx={{ color: '#ffffff', fontSize: 28 }} />
            </Box>
            <Box>
              <Typography variant="h4" sx={{ 
                fontWeight: 900, 
                color: '#0f172a', 
                letterSpacing: '-0.04em',
                fontFamily: "'Outfit', 'Inter', sans-serif",
                fontSize: { xs: '1.5rem', md: '1.875rem' }
              }}>
                POS Sales
              </Typography>
              <Typography variant="body2" sx={{ 
                color: '#64748b', 
                fontWeight: 600, 
                display: 'flex', 
                alignItems: 'center', 
                gap: 1,
                mt: 0.2,
                fontFamily: "'Outfit', 'Inter', sans-serif"
              }}>
                <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#3b82f6' }} />
                {isAdmin ? 'All transactions across all cashiers' : 'Your sales transactions'}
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

            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Time Period</InputLabel>
              <Select
                value={timePeriod}
                onChange={(e) => updateDatesFromPeriod(e.target.value)}
                label="Time Period"
                sx={{
                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                  borderRadius: 2,
                }}
              >
                <MenuItem value="today">Today</MenuItem>
                <MenuItem value="yesterday">Yesterday</MenuItem>
                <MenuItem value="this-week">This Week</MenuItem>
                <MenuItem value="this-month">This Month</MenuItem>
                <MenuItem value="this-quarter">This Quarter</MenuItem>
                <MenuItem value="this-year">This Year</MenuItem>
                <MenuItem value="all-time">All Time</MenuItem>
              </Select>
            </FormControl>

            <TextField
              size="small"
              type="date"
              label="From"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setTimePeriod('');
              }}
              InputLabelProps={{ shrink: true }}
              sx={{
                width: 150,
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                  borderRadius: 2,
                },
              }}
            />
            <TextField
              size="small"
              type="date"
              label="To"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setTimePeriod('');
              }}
              InputLabelProps={{ shrink: true }}
              sx={{
                width: 150,
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                  borderRadius: 2,
                },
              }}
            />

            {isAdmin && (
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel>Cashier</InputLabel>
                <Select
                  value={selectedCashier}
                  onChange={(e) => setSelectedCashier(e.target.value)}
                  label="Cashier"
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.9)',
                    borderRadius: 2,
                  }}
                >
                  <MenuItem value="">All Cashiers</MenuItem>
                  {cashiers.map((cashier) => (
                    <MenuItem key={cashier.id} value={cashier.id}>
                      {cashier.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Payment Method</InputLabel>
              <Select
                value={selectedPaymentType}
                onChange={(e) => setSelectedPaymentType(e.target.value)}
                label="Payment Method"
                sx={{
                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                  borderRadius: 2,
                }}
              >
                <MenuItem value="">All Payments</MenuItem>
                <MenuItem value="cash">Cash</MenuItem>
                <MenuItem value="credit_card">Credit Card</MenuItem>
                <MenuItem value="online">Online Payment</MenuItem>
              </Select>
            </FormControl>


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
                sx={{ color: '#1e293b', fontWeight: 600 }}
              >
                <DownloadIcon sx={{ mr: 1.5, fontSize: 20, color: '#3b82f6' }} />
                Export to CSV
              </MenuItem>
            </Menu>
          </Box>
        </Box>

        {/* Date Range Filters Display */}
        {(startDate || endDate || (isAdmin && selectedCashier)) && (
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
            {startDate && (
              <Chip
                label={`From: ${new Date(startDate).toLocaleDateString()}`}
                onDelete={() => setStartDate('')}
                sx={{
                  bgcolor: 'rgba(59, 130, 246, 0.1)',
                  color: '#1e40af',
                  fontWeight: 600,
                  '& .MuiChip-deleteIcon': { color: '#3b82f6' },
                }}
              />
            )}
            {endDate && (
              <Chip
                label={`To: ${new Date(endDate).toLocaleDateString()}`}
                onDelete={() => setEndDate('')}
                sx={{
                  bgcolor: 'rgba(59, 130, 246, 0.1)',
                  color: '#1e40af',
                  fontWeight: 600,
                  '& .MuiChip-deleteIcon': { color: '#3b82f6' },
                }}
              />
            )}
            {isAdmin && selectedCashier && (
              <Chip
                label={`Cashier: ${cashiers.find(c => c.id === selectedCashier)?.name || 'Selected'}`}
                onDelete={() => setSelectedCashier('')}
                sx={{
                  bgcolor: 'rgba(59, 130, 246, 0.1)',
                  color: '#1e40af',
                  fontWeight: 600,
                  '& .MuiChip-deleteIcon': { color: '#3b82f6' },
                }}
              />
            )}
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
              Clear All
            </Button>
          </Box>
        )}
      </Box>

      {/* MAIN SCROLLABLE CONTENT */}
      <Box sx={{
        flex: 1,
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        pb: 4
      }}>
        {/* SALES ANALYTICS */}
      {stats && (
        <Box sx={{ 
          p: 3, 
          pt: 2, 
          pb: 2, 
          position: 'relative', 
          zIndex: 10,
          transition: 'all 0.3s ease',
          opacity: statsLoading ? 0.8 : 1,
          filter: statsLoading ? 'blur(2px)' : 'none',
        }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', mb: 2 }}>
            SALES ANALYTICS
          </Typography>
          <Grid container spacing={3}>
            {user?.role !== 'SUPERADMIN' && (
              <Grid item xs={12} sm={6} md={2.4}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 5,
                    background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 50%, #15803d 100%)',
                    color: 'white',
                    boxShadow: '0 8px 32px rgba(34, 197, 94, 0.4), 0 4px 16px rgba(34, 197, 94, 0.2)',
                    position: 'relative',
                    overflow: 'hidden',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'all 0.3s ease',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, transparent 50%, rgba(255, 255, 255, 0.08) 100%)',
                      pointerEvents: 'none',
                    },
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 12px 40px rgba(34, 197, 94, 0.55), 0 6px 20px rgba(34, 197, 94, 0.35)',
                    },
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
                    <Box>
                      <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5, fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Today's Sales
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.4rem' }}>
                        {formatCurrency(stats.today.sales)}
                      </Typography>
                      <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.65rem', fontWeight: 500 }}>
                        {stats.today.transactions} {stats.today.transactions === 1 ? 'transaction' : 'transactions'}
                      </Typography>
                    </Box>
                    <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1, display: 'flex', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.2)' }}>
                      <AttachMoneyIcon sx={{ fontSize: 20 }} />
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            )}

            <Grid item xs={12} sm={6} md={user?.role === 'SUPERADMIN' ? 3 : 2.4}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: 5,
                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 50%, #1d4ed8 100%)',
                  color: 'white',
                  boxShadow: '0 8px 32px rgba(59, 130, 246, 0.4), 0 4px 16px rgba(59, 130, 246, 0.2)',
                  position: 'relative',
                  overflow: 'hidden',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.3s ease',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, transparent 50%, rgba(255, 255, 255, 0.08) 100%)',
                    pointerEvents: 'none',
                  },
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 12px 40px rgba(59, 130, 246, 0.55), 0 6px 20px rgba(59, 130, 246, 0.35)',
                  },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5, fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      This Month
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.4rem' }}>
                      {formatCurrency(stats.thisMonth.sales)}
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.65rem', fontWeight: 500 }}>
                      {stats.thisMonth.transactions} txns
                    </Typography>
                  </Box>
                  <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1, display: 'flex', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.2)' }}>
                    <TrendingUpIcon sx={{ fontSize: 20 }} />
                  </Box>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} sm={6} md={user?.role === 'SUPERADMIN' ? 3 : 2.4}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: 5,
                  background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 50%, #0e7490 100%)',
                  color: 'white',
                  boxShadow: '0 8px 32px rgba(6, 182, 212, 0.4), 0 4px 16px rgba(6, 182, 212, 0.2)',
                  position: 'relative',
                  overflow: 'hidden',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.3s ease',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, transparent 50%, rgba(255, 255, 255, 0.08) 100%)',
                    pointerEvents: 'none',
                  },
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 12px 40px rgba(6, 182, 212, 0.55), 0 6px 20px rgba(6, 182, 212, 0.35)',
                  },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5, fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Transactions
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.4rem' }}>
                      {stats.overall.totalTransactions}
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.62rem', fontWeight: 500, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {formatCurrency(stats.overall.totalSales)} total
                    </Typography>
                  </Box>
                  <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1, display: 'flex', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.2)' }}>
                    <ReceiptIcon sx={{ fontSize: 20 }} />
                  </Box>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} sm={6} md={user?.role === 'SUPERADMIN' ? 3 : 2.4}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: 5,
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 50%, #6d28d9 100%)',
                  color: 'white',
                  boxShadow: '0 8px 32px rgba(139, 92, 246, 0.4), 0 4px 16px rgba(139, 92, 246, 0.2)',
                  position: 'relative',
                  overflow: 'hidden',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.3s ease',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, transparent 50%, rgba(255, 255, 255, 0.08) 100%)',
                    pointerEvents: 'none',
                  },
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 12px 40px rgba(139, 92, 246, 0.55), 0 6px 20px rgba(139, 92, 246, 0.35)',
                  },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5, fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Average Sale
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.4rem' }}>
                      {formatCurrency(stats.overall.averageSale)}
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.62rem', fontWeight: 500, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      Range: {formatCurrency(stats.overall.minSale)}-{formatCurrency(stats.overall.maxSale)}
                    </Typography>
                  </Box>
                  <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1, display: 'flex', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.2)' }}>
                    <TrendingUpIcon sx={{ fontSize: 20 }} />
                  </Box>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} sm={6} md={user?.role === 'SUPERADMIN' ? 3 : 2.4}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: 5,
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #b45309 100%)',
                  color: 'white',
                  boxShadow: '0 8px 32px rgba(245, 158, 11, 0.4), 0 4px 16px rgba(245, 158, 11, 0.2)',
                  position: 'relative',
                  overflow: 'hidden',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.3s ease',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, transparent 50%, rgba(255, 255, 255, 0.08) 100%)',
                    pointerEvents: 'none',
                  },
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 12px 40px rgba(245, 158, 11, 0.55), 0 6px 20px rgba(245, 158, 11, 0.35)',
                  },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5, fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Items Sold
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.4rem' }}>
                      {(stats.overall.itemsSold ?? 0).toLocaleString()} <Typography component="span" variant="caption" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>units</Typography>
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.65rem', fontWeight: 500 }}>
                      In selected period
                    </Typography>
                  </Box>
                  <Box sx={{ bgcolor: 'rgba(255, 255, 255, 0.24)', borderRadius: 2, p: 1, display: 'flex', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.2)' }}>
                    <InventoryIcon sx={{ fontSize: 20 }} />
                  </Box>
                </Box>
              </Paper>
            </Grid>
          </Grid>

          {/* Sales Insights: Top Products & Cashier Performance */}
          {(stats.topProducts.length > 0 || (isAdmin && stats.cashierStats.length > 0)) && (
            <Box sx={{ mt: 3, mb: 4 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <PeopleIcon sx={{ color: '#3b82f6' }} /> Sales Insights & Performance
              </Typography>
              <Grid container spacing={3}>
                {/* Cashier Stats (Admin Only) */}
                {isAdmin && stats.cashierStats.length > 0 && (
                  <Grid item xs={12} md={stats.topProducts.length > 0 ? 6 : 12}>
                    <Paper
                      elevation={0}
                      sx={{
                        p: 3,
                        borderRadius: 5,
                        background: 'rgba(255, 255, 255, 0.7)',
                        backdropFilter: 'blur(20px) saturate(180%)',
                        border: '1px solid rgba(255, 255, 255, 0.5)',
                        boxShadow: '0 8px 32px rgba(31, 38, 135, 0.07)',
                        height: '100%',
                        transition: 'all 0.3s ease',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                        <Box sx={{ p: 1, borderRadius: '12px', bgcolor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', display: 'flex' }}>
                          <PeopleIcon sx={{ fontSize: 22 }} />
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '0.85rem' }}>
                            Cashier Performance
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                            Transactions & sales per staff
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                        {stats.cashierStats.map((cashier, index) => (
                          <Box
                            key={cashier.cashierId}
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              p: 2,
                              borderRadius: 3,
                              bgcolor: index === 0 ? 'rgba(139, 92, 246, 0.05)' : 'rgba(255, 255, 255, 0.3)',
                              border: index === 0 ? '1px solid rgba(139, 92, 246, 0.2)' : '1px solid rgba(0, 0, 0, 0.02)',
                              transition: 'all 0.2s ease',
                              '&:hover': {
                                transform: 'translateX(4px)'
                              }
                            }}
                          >
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 800, color: '#1e293b' }}>
                                {cashier.cashierName}
                              </Typography>
                              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                                {cashier.transactionCount} txns • {cashier.cashierEmail}
                              </Typography>
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 900, color: '#3b82f6', fontSize: '1rem' }}>
                              {formatCurrency(cashier.totalSales)}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    </Paper>
                  </Grid>
                )}

                {/* Top Products */}
                {stats.topProducts.length > 0 && (
                  <Grid item xs={12} md={isAdmin && stats.cashierStats.length > 0 ? 6 : 12}>
                    <Paper
                      elevation={0}
                      sx={{
                        p: 3,
                        borderRadius: 5,
                        background: 'rgba(255, 255, 255, 0.7)',
                        backdropFilter: 'blur(20px) saturate(180%)',
                        border: '1px solid rgba(255, 255, 255, 0.5)',
                        boxShadow: '0 8px 32px rgba(31, 38, 135, 0.07)',
                        height: '100%',
                        transition: 'all 0.3s ease',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                        <Box sx={{ p: 1, borderRadius: '12px', bgcolor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', display: 'flex' }}>
                          <TrendingUpIcon sx={{ fontSize: 22 }} />
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '0.85rem' }}>
                            Top Selling Products
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                            Best performing items
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                        {stats.topProducts.map((product, index) => (
                          <Box
                            key={index}
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              p: 2,
                              borderRadius: 3,
                              bgcolor: index === 0 ? 'rgba(59, 130, 246, 0.05)' : 'rgba(255, 255, 255, 0.3)',
                              border: index === 0 ? '1px solid rgba(59, 130, 246, 0.2)' : '1px solid rgba(0, 0, 0, 0.02)',
                              transition: 'all 0.2s ease',
                              '&:hover': {
                                transform: 'translateX(4px)'
                              }
                            }}
                          >
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 800, color: '#1e293b' }}>
                                {product.productName}
                              </Typography>
                              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                                {product.totalQuantity} units • {product.timesSold} sales
                              </Typography>
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 900, color: '#059669', fontSize: '1rem' }}>
                              {formatCurrency(product.totalRevenue)}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    </Paper>
                  </Grid>
                )}
              </Grid>
            </Box>
          )}

          {/* Sales Trend Chart */}
          {trends.length > 0 && (
            <Box sx={{ mt: 3, mb: 4 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b', mb: 2 }}>Revenue Trend Analysis</Typography>
              <SalesTrendsChart data={trends} />
            </Box>
          )}
        </Box>
      )}

      {/* TRANSACTIONS */}
      <Box sx={{
        px: 3,
        pb: 2,
      }}>
        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', mb: 1.5, mt: 2 }}>TRANSACTIONS</Typography>
        <TableContainer
          component={Paper}
          sx={{
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
            border: '1px solid rgba(0, 0, 0, 0.1)',
            borderRadius: 2,
            overflow: 'hidden',
            bgcolor: 'rgba(255, 255, 255, 0.8)',
            backdropFilter: 'blur(20px)',
            position: 'relative'
          }}
        >
          {loading && (
            <Box sx={{ 
              position: 'absolute', 
              top: 0, 
              left: 0, 
              right: 0, 
              height: 2, 
              zIndex: 20 
            }}>
              <LinearProgress color="primary" sx={{ height: 2 }} />
            </Box>
          )}
          
          <Box sx={{ 
            transition: 'all 0.3s ease',
            opacity: loading && sales.length > 0 ? 0.75 : 1,
            filter: loading && sales.length > 0 ? 'blur(1.5px)' : 'none',
            minHeight: 400
          }}>
            {sales.length === 0 ? (
              loading ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: 400, gap: 2 }}>
                  <CircularProgress size={32} thickness={5} sx={{ color: '#3b82f6' }} />
                  <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600, animate: 'pulse 1.5s infinite' }}>
                    Loading transactions...
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ p: 6, textAlign: 'center' }}>
                  <Typography variant="h6" sx={{ color: '#1e293b', mb: 1, fontWeight: 700 }}>
                    No sales found
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748b' }}>
                    {searchTerm || startDate || endDate || selectedPaymentType || (isAdmin && selectedCashier)
                      ? 'Try adjusting your filters or search terms'
                      : 'Sales will appear here once transactions are completed'}
                  </Typography>
                </Box>
              )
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
                    Date & Time
                  </TableCell>
                  {isAdmin && (
                    <TableCell sx={{
                      fontWeight: 800,
                      bgcolor: '#f8fafc',
                      color: '#475569',
                      fontSize: '0.875rem',
                      borderBottom: '2px solid rgba(0, 0, 0, 0.1)',
                    }}>
                      Cashier
                    </TableCell>
                  )}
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
                      <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 500 }}>
                        {formatDate(sale.saleDate)}
                      </Typography>
                    </TableCell>
                    {isAdmin && (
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
                    )}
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
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Box>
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

        </Box>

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
