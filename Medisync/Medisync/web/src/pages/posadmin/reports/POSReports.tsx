import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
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
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Divider,
  CircularProgress,
  IconButton,
  Menu,
  ListItemIcon,
  ListItemText,
  Stack,
  Chip,
} from '@mui/material';
import { Link } from 'react-router-dom';
import {
  Download as DownloadIcon,
  Refresh as RefreshIcon,
  Receipt,
  TrendingUp,
  ShoppingCart,
  AttachMoney,
  CalendarToday,
  Inventory2,
  PieChart as PieChartIcon,
  Timeline,
  AccessTime,
  Percent,
  WarningAmber,
} from '@mui/icons-material';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { exportToPDF, exportToExcel, exportToCSV } from './utils/exportUtils';
import { formatPHP } from '../../../services/currencyUtils';

type ProductReport = {
  productId: string;
  productName: string;
  genericName: string;
  category: string;
  subcategory: string;
  timesSold: number;
  totalQuantity: number;
  totalRevenue: number;
  totalProfit: number;
  avgSellPrice: number;
  minSellPrice: number;
  maxSellPrice: number;
};

type TimePeriodReport = {
  periodStart: string;
  periodLabel: string;
  transactionCount: number;
  totalRevenue: number;
  totalProfit: number;
  avgTransactionValue: number;
  cashierCount: number;
};

type CategoryReport = {
  category: string;
  transactionCount: number;
  productCount: number;
  totalQuantity: number;
  totalRevenue: number;
  totalProfit: number;
  avgTransactionValue: number;
};

type HourlyReport = {
  hour: number;
  label: string;
  transactionCount: number;
  totalRevenue: number;
};

export default function POSReports() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';

  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [timePeriod, setTimePeriod] = useState<string>('this-month');
  const [selectedCashier, setSelectedCashier] = useState<string>('all');
  const [cashiers, setCashiers] = useState<Array<{ id: string; name: string; email: string }>>([]);
  
  const [products, setProducts] = useState<ProductReport[]>([]);
  const [timePeriods, setTimePeriods] = useState<TimePeriodReport[]>([]);
  const [categories, setCategories] = useState<CategoryReport[]>([]);
  const [hourlyData, setHourlyData] = useState<HourlyReport[]>([]);
  const [inventoryAlerts, setInventoryAlerts] = useState<{ lowStock: any[], nearExpiry: any[] }>({ lowStock: [], nearExpiry: [] });
  const [productLimit, setProductLimit] = useState(20);
  const [exportAnchor, setExportAnchor] = useState<null | HTMLElement>(null);

  const fetchSalesByProduct = async () => {
    if (!user) return;
    try {
      const params: any = { limit: productLimit };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (selectedCashier !== 'all') params.cashierId = selectedCashier;

      const response = await api.get('/pos/reports/sales-by-product', { params });
      setProducts(response.data || []);
    } catch (error: any) {
      console.error('Error fetching sales by product:', error);
    }
  };

  const fetchSalesByTimePeriod = async () => {
    if (!user) return;
    try {
      // Map frontend predefined ranges to backend grouping periods
      let backendPeriod = 'daily';
      if (timePeriod === 'this-quarter') backendPeriod = 'weekly';
      if (timePeriod === 'this-year' || timePeriod === 'all-time') backendPeriod = 'monthly';
      
      const params: any = { period: backendPeriod };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (selectedCashier !== 'all') params.cashierId = selectedCashier;

      const response = await api.get('/pos/reports/sales-by-time-period', { params });
      setTimePeriods(response.data || []);
    } catch (error: any) {
      console.error('Error fetching sales by time period:', error);
    }
  };

  const fetchSalesByCategory = async () => {
    if (!user) return;
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (selectedCashier !== 'all') params.cashierId = selectedCashier;

      const response = await api.get('/pos/reports/sales-by-category', { params });
      setCategories(response.data || []);
    } catch (error: any) {
      console.error('Error fetching sales by category:', error);
    }
  };

  const fetchHourlySales = async () => {
    if (!user) return;
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (selectedCashier !== 'all') params.cashierId = selectedCashier;

      const response = await api.get('/pos/reports/hourly-sales', { params });
      setHourlyData(response.data || []);
    } catch (error: any) {
      console.error('Error fetching hourly sales:', error);
    }
  };

  const fetchInventoryAlerts = async () => {
    if (!user) return;
    try {
      const response = await api.get('/pos/reports/inventory-alerts');
      setInventoryAlerts(response.data || { lowStock: [], nearExpiry: [] });
    } catch (error: any) {
      console.error('Error fetching inventory alerts:', error);
    }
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
  };

  const handlePeriodChange = (newPeriod: string) => {
    setTimePeriod(newPeriod);
    updateDatesFromPeriod(newPeriod);
  };

  useEffect(() => {
    if (user && timePeriod && timePeriod !== 'custom') {
      updateDatesFromPeriod(timePeriod);
    }
  }, []);

  const fetchCashiers = async () => {
    if (!isAdmin) return;
    try {
      const response = await api.get('/pos/sales/cashiers');
      setCashiers(response.data || []);
    } catch (error) {
      console.error('Error fetching cashiers:', error);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setLoading(true);
      await Promise.all([
        fetchSalesByProduct(),
        fetchSalesByTimePeriod(),
        fetchSalesByCategory(),
        fetchHourlySales(),
        fetchInventoryAlerts(),
        isAdmin ? fetchCashiers() : Promise.resolve(),
      ]);
      setLoading(false);
    };

    fetchData();
  }, [user, startDate, endDate, timePeriod, productLimit, selectedCashier]);

  const formatCurrency = (amount: number) => formatPHP(amount);

  const handleRefresh = () => {
    fetchSalesByProduct();
    fetchSalesByTimePeriod();
  };

  const handleExport = (format: 'pdf' | 'excel' | 'csv') => {
    const exportData = {
      products,
      timePeriods,
      summaryStats,
      startDate,
      endDate,
      timePeriod,
      isAdmin,
      selectedCashierName: selectedCashier !== 'all' ? cashiers.find(c => c.id === selectedCashier)?.name : 'All Cashiers',
      generatedByName: user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : undefined,
      generatedByEmail: user?.email,
      generatedByRole: user?.role,
    };

    try {
      switch (format) {
        case 'pdf':
          exportToPDF(exportData);
          break;
        case 'excel':
          exportToExcel(exportData);
          break;
        case 'csv':
          exportToCSV(exportData);
          break;
      }
    } catch (err) {
      console.error('Export failed:', err);
      alert('Export failed. Please try again.');
    }
  };

  const summaryStats = useMemo(() => {
    const totalRevenue = timePeriods.reduce((sum, p) => sum + (p.totalRevenue || 0), 0);
    const totalProfit = timePeriods.reduce((sum, p) => sum + (p.totalProfit || 0), 0);
    const totalTransactions = timePeriods.reduce((sum, p) => sum + (p.transactionCount || 0), 0);
    const totalQuantity = products.reduce((sum, p) => sum + (p.totalQuantity || 0), 0);
    const avgTicket = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;
    const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    return {
      totalRevenue,
      totalProfit,
      totalTransactions,
      totalQuantity,
      avgTicket,
      profitMargin,
      totalProducts: products.length,
    };
  }, [products, timePeriods]);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  return (
    <Box sx={{ 
      height: '100vh', 
      display: 'flex', 
      flexDirection: 'column', 
      overflow: 'hidden', 
      position: 'relative', 
      background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
      fontFamily: "'Outfit', 'Inter', sans-serif"
    }}>
      {/* Modern Background Effects */}
      <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        <style>{`
          @keyframes slide {
            0% { transform: translate(0, 0); }
            100% { transform: translate(40px, 40px); }
          }
          @keyframes breathe {
            0%, 100% { transform: scale(1); opacity: 0.12; }
            50% { transform: scale(1.1); opacity: 0.2; }
          }
        `}</style>
        <Box sx={{ 
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          opacity: 0.08,
          backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          animation: 'slide 60s linear infinite'
        }} />
        <Box sx={{ 
          position: 'absolute', top: '-10%', left: '-5%', width: '50%', height: '50%', 
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.25) 0%, transparent 70%)', 
          filter: 'blur(80px)', animation: 'breathe 15s infinite ease-in-out' 
        }} />
        <Box sx={{ 
          position: 'absolute', bottom: '-10%', right: '-5%', width: '50%', height: '50%', 
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)', 
          filter: 'blur(80px)', animation: 'breathe 18s infinite ease-in-out reverse' 
        }} />
      </Box>

      {/* Modern Professional Floating Header */}
      <Box sx={{ 
        position: 'sticky', 
        top: 20, 
        mx: { xs: 2, md: 3 },
        my: 2,
        zIndex: 1000, 
        bgcolor: 'rgba(255, 255, 255, 0.7)', 
        backdropFilter: 'blur(24px) saturate(180%)', 
        border: '1px solid rgba(255, 255, 255, 0.5)', 
        borderRadius: '24px',
        p: { xs: 2.5, md: 3 }, 
        boxShadow: '0 12px 30px -10px rgba(0, 0, 0, 0.08), 0 4px 12px -5px rgba(0, 0, 0, 0.03)',
        display: 'flex', 
        flexDirection: 'column',
        gap: 2.5
      }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
            <Box sx={{
              width: 52,
              height: 52,
              borderRadius: '16px',
              bgcolor: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 16px -4px rgba(59, 130, 246, 0.4)',
              color: 'white'
            }}>
              <PieChartIcon sx={{ fontSize: 28 }} />
            </Box>
            <Box>
              <Typography variant="h4" sx={{ 
                fontWeight: 900, 
                color: '#0f172a', 
                letterSpacing: '-0.04em',
                fontFamily: "'Outfit', 'Inter', sans-serif",
                fontSize: { xs: '1.5rem', md: '1.875rem' }
              }}>
                POS Sales Reports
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
                <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#10b981' }} />
                {isAdmin ? 'Complete business analytics dashboard' : 'Your personal sales performance and activity'}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <IconButton 
              onClick={handleRefresh} 
              sx={{ 
                bgcolor: 'rgba(59, 130, 246, 0.08)',
                color: '#3b82f6',
                border: '1px solid rgba(59, 130, 246, 0.1)',
                '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.12)' }
              }}
            >
              <RefreshIcon />
            </IconButton>
            <Button
              variant="contained"
              startIcon={<DownloadIcon />}
              onClick={(e) => setExportAnchor(e.currentTarget)}
              sx={{ 
                bgcolor: '#0f172a',
                color: 'white',
                textTransform: 'none',
                fontWeight: 700,
                px: 3,
                borderRadius: '12px',
                height: 44,
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
                '&:hover': { bgcolor: '#1e293b', boxShadow: '0 6px 16px rgba(15, 23, 42, 0.3)' }
              }}
            >
              Export Report
            </Button>
            <Menu
              anchorEl={exportAnchor}
              open={Boolean(exportAnchor)}
              onClose={() => setExportAnchor(null)}
              PaperProps={{
                sx: {
                  borderRadius: 3,
                  boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
                  border: '1px solid rgba(0,0,0,0.05)',
                  mt: 1,
                  p: 1
                }
              }}
            >
              <MenuItem 
                onClick={() => { 
                  handleExport('pdf'); 
                  setExportAnchor(null); 
                }}
                sx={{ borderRadius: 2, py: 1.2, px: 2 }}
              >
                <ListItemIcon>
                  <DownloadIcon sx={{ color: '#ef4444' }} />
                </ListItemIcon>
                <ListItemText 
                  primary="Export as PDF" 
                  primaryTypographyProps={{ fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}
                />
              </MenuItem>
              <MenuItem 
                onClick={() => { 
                  handleExport('csv'); 
                  setExportAnchor(null); 
                }}
                sx={{ borderRadius: 2, py: 1.2, px: 2 }}
              >
                <ListItemIcon>
                  <DownloadIcon sx={{ color: '#3b82f6' }} />
                </ListItemIcon>
                <ListItemText 
                  primary="Export as CSV" 
                  primaryTypographyProps={{ fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}
                />
              </MenuItem>
            </Menu>
          </Box>
        </Box>

        {/* Filters Bar */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            size="small"
            type="date"
            label="Start Date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setTimePeriod('custom');
            }}
            InputLabelProps={{ shrink: true }}
            sx={{ 
              minWidth: 160,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'white',
                borderRadius: '10px',
                '& fieldset': { borderColor: 'rgba(0,0,0,0.08)' },
              },
            }}
          />
          <TextField
            size="small"
            type="date"
            label="End Date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setTimePeriod('custom');
            }}
            InputLabelProps={{ shrink: true }}
            sx={{ 
              minWidth: 160,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'white',
                borderRadius: '10px',
                '& fieldset': { borderColor: 'rgba(0,0,0,0.08)' },
              },
            }}
          />
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Time Period</InputLabel>
            <Select
              value={timePeriod}
              onChange={(e) => handlePeriodChange(e.target.value)}
              label="Time Period"
              sx={{ bgcolor: 'white', borderRadius: '10px' }}
            >
              <MenuItem value="today">Today</MenuItem>
              <MenuItem value="this-week">This Week</MenuItem>
              <MenuItem value="this-month">This Month</MenuItem>
              <MenuItem value="this-quarter">This Quarter</MenuItem>
              <MenuItem value="this-year">This Year</MenuItem>
              <MenuItem value="all-time">All Time</MenuItem>
              <MenuItem value="custom" disabled sx={{ display: 'none' }}>Custom Range</MenuItem>
            </Select>
          </FormControl>

          {isAdmin && (
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Cashier Filter</InputLabel>
              <Select
                value={selectedCashier}
                onChange={(e) => setSelectedCashier(e.target.value as string)}
                label="Cashier Filter"
                sx={{ bgcolor: 'white', borderRadius: '10px' }}
              >
                <MenuItem value="all">All Cashiers</MenuItem>
                {cashiers.map((cashier) => (
                  <MenuItem key={cashier.id} value={cashier.id}>
                    {cashier.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          {(startDate || endDate || selectedCashier !== 'all') && (
            <Button
              variant="text"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setSelectedCashier('all');
              }}
              sx={{ 
                textTransform: 'none',
                color: '#64748b',
                fontWeight: 700,
                fontFamily: "'Outfit', sans-serif"
              }}
            >
              Clear Filters
            </Button>
          )}
        </Box>
      </Box>

      {/* Content */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 3 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* Summary Cards */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6} md={isAdmin ? 2 : 3}>
                <Card 
                  sx={{ 
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: 'white',
                    boxShadow: '0 8px 24px rgba(16, 185, 129, 0.25)',
                    borderRadius: 3,
                    transition: 'transform 0.2s',
                    '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 32px rgba(16, 185, 129, 0.35)' }
                  }}
                >
                  <CardContent sx={{ p: isAdmin ? 2 : 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: isAdmin ? 1 : 2 }}>
                      <Box sx={{
                        width: isAdmin ? 36 : 48,
                        height: isAdmin ? 36 : 48,
                        borderRadius: 2,
                        bgcolor: 'rgba(255, 255, 255, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <AttachMoney sx={{ fontSize: isAdmin ? 20 : 28 }} />
                      </Box>
                      <Timeline sx={{ fontSize: isAdmin ? 16 : 20, opacity: 0.8 }} />
                    </Box>
                    <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}>
                      Total Sales
                    </Typography>
                    <Typography variant={isAdmin ? "h6" : "h4"} sx={{ fontWeight: 800 }}>
                      {formatCurrency(summaryStats.totalRevenue)}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              {!isAdmin ? (
                <>
                  <Grid item xs={12} sm={6} md={3}>
                    <Card 
                      sx={{ 
                        background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                        color: 'white',
                        boxShadow: '0 8px 24px rgba(59, 130, 246, 0.25)',
                        borderRadius: 3,
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 32px rgba(59, 130, 246, 0.35)' }
                      }}
                    >
                      <CardContent sx={{ p: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                          <Box sx={{
                            width: 48,
                            height: 48,
                            borderRadius: 2,
                            bgcolor: 'rgba(255, 255, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <Receipt sx={{ fontSize: 28 }} />
                          </Box>
                          <ShoppingCart sx={{ fontSize: 20, opacity: 0.8 }} />
                        </Box>
                        <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500, mb: 1 }}>
                          Transactions
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800 }}>
                          {summaryStats.totalTransactions.toLocaleString()}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} sm={6} md={3}>
                    <Card 
                      sx={{ 
                        background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                        color: 'white',
                        boxShadow: '0 8px 24px rgba(139, 92, 246, 0.25)',
                        borderRadius: 3,
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 32px rgba(139, 92, 246, 0.35)' }
                      }}
                    >
                      <CardContent sx={{ p: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                          <Box sx={{
                            width: 48,
                            height: 48,
                            borderRadius: 2,
                            bgcolor: 'rgba(255, 255, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <Inventory2 sx={{ fontSize: 28 }} />
                          </Box>
                          <CalendarToday sx={{ fontSize: 20, opacity: 0.8 }} />
                        </Box>
                        <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500, mb: 1 }}>
                          Items Sold
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800 }}>
                          {summaryStats.totalQuantity.toLocaleString()}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} sm={6} md={3}>
                    <Card 
                      sx={{ 
                        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                        color: 'white',
                        boxShadow: '0 8px 24px rgba(245, 158, 11, 0.25)',
                        borderRadius: 3,
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 32px rgba(245, 158, 11, 0.35)' }
                      }}
                    >
                      <CardContent sx={{ p: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                          <Box sx={{
                            width: 48,
                            height: 48,
                            borderRadius: 2,
                            bgcolor: 'rgba(255, 255, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <TrendingUp sx={{ fontSize: 28 }} />
                          </Box>
                          <AttachMoney sx={{ fontSize: 20, opacity: 0.8 }} />
                        </Box>
                        <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500, mb: 1 }}>
                          Avg Ticket
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800 }}>
                          {formatCurrency(summaryStats.avgTicket)}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                </>
              ) : (
                <>
                  <Grid item xs={12} sm={6} md={2}>
                    <Card 
                      sx={{ 
                        background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                        color: 'white',
                        borderRadius: 3,
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-4px)' }
                      }}
                    >
                      <CardContent sx={{ p: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                          <Box sx={{
                            width: 36,
                            height: 36,
                            borderRadius: 2,
                            bgcolor: 'rgba(255, 255, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <TrendingUp sx={{ fontSize: 20 }} />
                          </Box>
                        </Box>
                        <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}>
                          Gross Profit
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>
                          {formatCurrency(summaryStats.totalProfit)}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} sm={6} md={2}>
                    <Card 
                      sx={{ 
                        background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                        color: 'white',
                        borderRadius: 3,
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-4px)' }
                      }}
                    >
                      <CardContent sx={{ p: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                          <Box sx={{
                            width: 36,
                            height: 36,
                            borderRadius: 2,
                            bgcolor: 'rgba(255, 255, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <Percent sx={{ fontSize: 20 }} />
                          </Box>
                        </Box>
                        <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}>
                          Gross Margin
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>
                          {summaryStats.profitMargin.toFixed(1)}%
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} sm={6} md={2}>
                    <Card sx={{ bgcolor: 'white', border: '1px solid #e2e8f0', borderRadius: 3, transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-4px)' } }}>
                      <CardContent sx={{ p: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                          <Box sx={{
                            width: 36,
                            height: 36,
                            borderRadius: 2,
                            bgcolor: '#eff6ff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <Receipt sx={{ fontSize: 20, color: '#3b82f6' }} />
                          </Box>
                        </Box>
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}>
                          Transactions
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
                          {summaryStats.totalTransactions}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} sm={6} md={2}>
                    <Card sx={{ bgcolor: 'white', border: '1px solid #e2e8f0', borderRadius: 3, transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-4px)' } }}>
                      <CardContent sx={{ p: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                          <Box sx={{
                            width: 36,
                            height: 36,
                            borderRadius: 2,
                            bgcolor: '#f5f3ff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <Inventory2 sx={{ fontSize: 20, color: '#8b5cf6' }} />
                          </Box>
                        </Box>
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}>
                          Items Sold
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
                          {summaryStats.totalQuantity}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} sm={6} md={2}>
                    <Card 
                      sx={{ 
                        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                        color: 'white',
                        borderRadius: 3,
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-4px)' }
                      }}
                    >
                      <CardContent sx={{ p: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                          <Box sx={{
                            width: 36,
                            height: 36,
                            borderRadius: 2,
                            bgcolor: 'rgba(255, 255, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <ShoppingCart sx={{ fontSize: 20 }} />
                          </Box>
                        </Box>
                        <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}>
                          Avg Ticket
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>
                          {formatCurrency(summaryStats.avgTicket)}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                </>
              )}
            </Grid>

            {/* Charts Section */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
              {/* Sales Trend Chart */}
              <Grid item xs={12} lg={8}>
                <Paper sx={{ p: 3, borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', height: 400 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>Sales {isAdmin ? '& Profit' : ''} Trend</Typography>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>Revenue {isAdmin ? 'vs. Gross Profit' : ''} performance over time</Typography>
                    </Box>
                    <Timeline sx={{ color: '#3b82f6' }} />
                  </Box>
                  <ResponsiveContainer width="100%" height="80%">
                    <AreaChart data={[...timePeriods].reverse()}>
                      <defs>
                        <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis 
                        dataKey="periodLabel" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#64748b', fontSize: 12 }} 
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        tickFormatter={(value) => formatPHP(value >= 1000 ? `${(value/1000).toFixed(0)}k` : value)}
                      />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                        formatter={(value: any) => [formatCurrency(value), '']}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="totalRevenue" 
                        name="Revenue"
                        stroke="#3b82f6" 
                        strokeWidth={3}
                        fillOpacity={1} 
                        fill="url(#colorRev)" 
                      />
                      {isAdmin && (
                        <Area 
                          type="monotone" 
                          dataKey="totalProfit" 
                          name="Profit"
                          stroke="#10b981" 
                          strokeWidth={3}
                          fillOpacity={1} 
                          fill="url(#colorProfit)" 
                        />
                      )}
                    </AreaChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>

              {/* Category Breakdown */}
              <Grid item xs={12} lg={4}>
                <Paper sx={{ p: 3, borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', height: 400 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>Category Sales</Typography>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>Revenue distribution by category</Typography>
                    </Box>
                    <PieChartIcon sx={{ color: '#8b5cf6' }} />
                  </Box>
                  <ResponsiveContainer width="100%" height="80%">
                    <PieChart>
                      <Pie
                        data={categories}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="totalRevenue"
                        nameKey="category"
                      >
                        {categories.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                        formatter={(value: any) => [formatCurrency(value), 'Revenue']}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>

              {/* Hourly Sales Map */}
              <Grid item xs={12}>
                <Paper sx={{ p: 3, borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>Hourly Sales Density</Typography>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>Transaction frequency throughout the day</Typography>
                    </Box>
                    <AccessTime sx={{ color: '#f59e0b' }} />
                  </Box>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={hourlyData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis 
                        dataKey="label" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#64748b', fontSize: 12 }} 
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#64748b', fontSize: 12 }}
                      />
                      <Tooltip 
                        cursor={{ fill: 'rgba(59, 130, 246, 0.05)' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                      />
                      <Bar 
                        dataKey="totalRevenue" 
                        radius={[4, 4, 0, 0]}
                        fill="#3b82f6"
                        name="Revenue"
                      >
                        {hourlyData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.totalRevenue > (summaryStats.totalRevenue / 24) * 1.5 ? '#2563eb' : '#93c5fd'} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
            </Grid>

            <Grid container spacing={3}>
              {/* Top Products */}
              <Grid item xs={12} lg={7}>
                <Paper 
                  elevation={0} 
                  sx={{ 
                    border: '1px solid rgba(0, 0, 0, 0.08)',
                    borderRadius: 3,
                    overflow: 'hidden',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                  }}
                >
                  <Box sx={{ 
                    p: 3, 
                    background: 'linear-gradient(135deg, #3b82f615 0%, #2563eb15 100%)',
                    borderBottom: '1px solid rgba(0, 0, 0, 0.08)'
                  }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 0.5 }}>
                          Top Products by Revenue
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#64748b' }}>
                          Best performing products
                        </Typography>
                      </Box>
                      <FormControl size="small" sx={{ minWidth: 110 }}>
                        <Select
                          value={productLimit}
                          onChange={(e) => setProductLimit(Number(e.target.value))}
                          sx={{
                            bgcolor: 'white',
                            borderRadius: 2,
                            '& .MuiOutlinedInput-notchedOutline': {
                              borderColor: 'rgba(0, 0, 0, 0.1)',
                            }
                          }}
                        >
                          <MenuItem value={10}>Top 10</MenuItem>
                          <MenuItem value={20}>Top 20</MenuItem>
                          <MenuItem value={50}>Top 50</MenuItem>
                        </Select>
                      </FormControl>
                    </Box>
                  </Box>
                  <TableContainer sx={{ maxHeight: 600 }}>
                    <Table stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, bgcolor: '#f8fafc', color: '#475569', fontSize: '0.875rem' }}>Product</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, bgcolor: '#f8fafc', color: '#475569', fontSize: '0.875rem' }}>Sold</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, bgcolor: '#f8fafc', color: '#475569', fontSize: '0.875rem' }}>Qty</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, bgcolor: '#f8fafc', color: '#475569', fontSize: '0.875rem' }}>Revenue</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {products.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={4} align="center" sx={{ py: 8 }}>
                              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                                <ShoppingCart sx={{ fontSize: 48, color: '#cbd5e1' }} />
                                <Typography sx={{ color: '#64748b', fontWeight: 500 }}>No sales data available</Typography>
                              </Box>
                            </TableCell>
                          </TableRow>
                        ) : (
                          products.map((product, index) => (
                            <TableRow 
                              key={product.productId} 
                              hover
                              sx={{
                                bgcolor: index < 3 ? 'rgba(102, 126, 234, 0.02)' : 'white',
                                transition: 'all 0.2s',
                                '&:hover': {
                                  bgcolor: 'rgba(102, 126, 234, 0.05)',
                                  transform: 'scale(1.001)',
                                }
                              }}
                            >
                              <TableCell sx={{ py: 2 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                  <Box sx={{
                                    width: 32,
                                    height: 32,
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 700,
                                    fontSize: '0.875rem',
                                    ...(index === 0 && {
                                      background: 'linear-gradient(135deg, #ffd700 0%, #ffed4e 100%)',
                                      color: '#92400e',
                                      boxShadow: '0 4px 12px rgba(255, 215, 0, 0.3)',
                                    }),
                                    ...(index === 1 && {
                                      background: 'linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%)',
                                      color: '#475569',
                                      boxShadow: '0 4px 12px rgba(192, 192, 192, 0.3)',
                                    }),
                                    ...(index === 2 && {
                                      background: 'linear-gradient(135deg, #cd7f32 0%, #e6a057 100%)',
                                      color: '#78350f',
                                      boxShadow: '0 4px 12px rgba(205, 127, 50, 0.3)',
                                    }),
                                    ...(index > 2 && {
                                      bgcolor: '#f1f5f9',
                                      color: '#64748b',
                                    })
                                  }}>
                                    {index + 1}
                                  </Box>
                                  <Box>
                                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#1e293b' }}>
                                      {product.productName}
                                    </Typography>
                                    {product.genericName && (
                                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                                        {product.genericName}
                                      </Typography>
                                    )}
                                  </Box>
                                </Box>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#475569' }}>
                                  {product.timesSold}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" sx={{ color: '#64748b' }}>
                                  {product.totalQuantity}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.5 }}>
                                  <TrendingUp sx={{ fontSize: 16, color: '#10b981' }} />
                                  <Typography variant="body2" sx={{ fontWeight: 700, color: '#10b981', fontSize: '0.95rem' }}>
                                    {formatCurrency(product.totalRevenue)}
                                  </Typography>
                                </Box>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              </Grid>

              {/* Inventory Insights (Replacing redundant Sales by Period table) */}
              <Grid item xs={12} lg={5}>
                <Paper 
                  elevation={0} 
                  sx={{ 
                    border: '1px solid rgba(0, 0, 0, 0.08)',
                    borderRadius: 3,
                    overflow: 'hidden',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  <Box sx={{ 
                    p: 3, 
                    background: 'linear-gradient(135deg, #ef444410 0%, #f59e0b10 100%)',
                    borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 0.5 }}>
                        Inventory Insights
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>
                        Critical stock and expiry warnings
                      </Typography>
                    </Box>
                    <WarningAmber sx={{ color: '#ef4444' }} />
                  </Box>
                  <Box sx={{ p: 2, flexGrow: 1, overflowY: 'auto' }}>
                    {/* Low Stock Section */}
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#475569', mb: 1, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                      ⚠️ Low Stock Alert (Threshold &lt; 20)
                    </Typography>
                    <Stack spacing={1} sx={{ mb: 3 }}>
                      {inventoryAlerts.lowStock.length === 0 ? (
                        <Typography variant="body2" sx={{ color: '#94a3b8', fontStyle: 'italic', p: 1 }}>No low-stock items detected.</Typography>
                      ) : (
                        inventoryAlerts.lowStock.map((item: any) => (
                          <Box key={item.id} sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fef2f2', border: '1px solid #fee2e2', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: '#991b1b' }}>{item.name}</Typography>
                              <Typography variant="caption" sx={{ color: '#b91c1c' }}>{item.genericName}</Typography>
                            </Box>
                            <Chip 
                              label={`${item.totalStock} left`} 
                              size="small" 
                              sx={{ bgcolor: '#ef4444', color: 'white', fontWeight: 700 }} 
                            />
                          </Box>
                        ))
                      )}
                    </Stack>

                    {/* Near Expiry Section */}
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#475569', mb: 1, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                      ⏰ Near Expiry (Next 60 Days)
                    </Typography>
                    <Stack spacing={1}>
                      {inventoryAlerts.nearExpiry.length === 0 ? (
                        <Typography variant="body2" sx={{ color: '#94a3b8', fontStyle: 'italic', p: 1 }}>No items expiring soon.</Typography>
                      ) : (
                        inventoryAlerts.nearExpiry.map((item: any, idx: number) => (
                          <Box key={idx} sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fffbeb', border: '1px solid #fef3c7', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: '#92400e' }}>{item.name}</Typography>
                              <Typography variant="caption" sx={{ color: '#a16207' }}>Batch: {item.batchNo}</Typography>
                            </Box>
                            <Box sx={{ textAlign: 'right' }}>
                              <Typography variant="caption" sx={{ display: 'block', fontWeight: 700, color: '#b45309' }}>
                                Exp: {new Date(item.expiryDate).toLocaleDateString()}
                              </Typography>
                              <Typography variant="caption" sx={{ color: '#b45309' }}>Qty: {item.quantity}</Typography>
                            </Box>
                          </Box>
                        ))
                      )}
                    </Stack>
                  </Box>
                  <Button 
                    fullWidth 
                    size="small"
                    component={Link}
                    to="/inventory"
                    sx={{ p: 1.5, borderRadius: 0, color: '#64748b', bgcolor: '#f8fafc', '&:hover': { bgcolor: '#f1f5f9' } }}
                  >
                    Manage Inventory
                  </Button>
                </Paper>
              </Grid>
            </Grid>
          </>
        )}
      </Box>
    </Box>
  );
}
