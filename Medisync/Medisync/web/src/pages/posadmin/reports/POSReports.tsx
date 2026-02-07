import React, { useState, useEffect, useMemo } from 'react';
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
} from '@mui/material';
import {
  Download as DownloadIcon,
  Refresh as RefreshIcon,
  Receipt,
  TrendingUp,
  ShoppingCart,
  AttachMoney,
  CalendarToday,
  Inventory2,
} from '@mui/icons-material';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { exportToPDF, exportToExcel, exportToCSV } from './utils/exportUtils';

type ProductReport = {
  productId: string;
  productName: string;
  genericName: string;
  category: string;
  subcategory: string;
  timesSold: number;
  totalQuantity: number;
  totalRevenue: number;
  avgSellPrice: number;
  minSellPrice: number;
  maxSellPrice: number;
};

type TimePeriodReport = {
  periodStart: string;
  periodLabel: string;
  transactionCount: number;
  totalRevenue: number;
  avgTransactionValue: number;
  cashierCount: number;
};

export default function POSReports() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';

  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [timePeriod, setTimePeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  
  const [products, setProducts] = useState<ProductReport[]>([]);
  const [timePeriods, setTimePeriods] = useState<TimePeriodReport[]>([]);
  const [productLimit, setProductLimit] = useState(20);
  const [exportAnchor, setExportAnchor] = useState<null | HTMLElement>(null);

  const fetchSalesByProduct = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const params: any = { limit: productLimit };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await api.get('/pos/reports/sales-by-product', { params });
      setProducts(response.data || []);
    } catch (error: any) {
      console.error('Error fetching sales by product:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSalesByTimePeriod = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const params: any = { period: timePeriod };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await api.get('/pos/reports/sales-by-time-period', { params });
      setTimePeriods(response.data || []);
    } catch (error: any) {
      console.error('Error fetching sales by time period:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchSalesByProduct();
      fetchSalesByTimePeriod();
    }
  }, [user, startDate, endDate, timePeriod, productLimit]);

  const formatCurrency = (amount: number) => `₱${amount.toFixed(2)}`;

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
    const totalRevenue = products.reduce((sum, p) => sum + p.totalRevenue, 0);
    const totalTransactions = products.reduce((sum, p) => sum + p.timesSold, 0);
    const totalQuantity = products.reduce((sum, p) => sum + p.totalQuantity, 0);
    const avgTicket = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

    return {
      totalRevenue,
      totalTransactions,
      totalQuantity,
      avgTicket,
      totalProducts: products.length,
    };
  }, [products]);

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#f8fafc' }}>
      {/* Header */}
      <Paper 
        elevation={0} 
        sx={{ 
          p: 3, 
          background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
          color: 'white',
          boxShadow: '0 4px 20px rgba(59, 130, 246, 0.3)'
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{
              width: 56,
              height: 56,
              borderRadius: 3,
              bgcolor: 'rgba(255, 255, 255, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backdropFilter: 'blur(10px)',
            }}>
              <Receipt sx={{ fontSize: 32 }} />
            </Box>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>
                POS Sales Reports
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500 }}>
                Sales performance and analytics dashboard
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <IconButton 
              onClick={handleRefresh} 
              sx={{ 
                bgcolor: 'rgba(255, 255, 255, 0.2)',
                color: 'white',
                '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.3)' }
              }}
            >
              <RefreshIcon />
            </IconButton>
            <Button
              variant="contained"
              startIcon={<DownloadIcon />}
              onClick={(e) => setExportAnchor(e.currentTarget)}
              sx={{ 
                bgcolor: 'rgba(255, 255, 255, 0.95)',
                color: '#1e3a8a',
                textTransform: 'none',
                fontWeight: 600,
                px: 3,
                '&:hover': { bgcolor: 'white' }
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
                  borderRadius: 2,
                  boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
                  border: '1px solid rgba(0,0,0,0.1)',
                  mt: 1
                }
              }}
            >
              <MenuItem 
                onClick={() => { 
                  handleExport('pdf'); 
                  setExportAnchor(null); 
                }}
                sx={{ py: 1.5, px: 2 }}
              >
                <ListItemIcon>
                  <DownloadIcon sx={{ color: '#ef4444' }} />
                </ListItemIcon>
                <ListItemText 
                  primary="Export as PDF" 
                  primaryTypographyProps={{ fontWeight: 600 }}
                />
              </MenuItem>
              <MenuItem 
                onClick={() => { 
                  handleExport('excel'); 
                  setExportAnchor(null); 
                }}
                sx={{ py: 1.5, px: 2 }}
              >
                <ListItemIcon>
                  <DownloadIcon sx={{ color: '#10b981' }} />
                </ListItemIcon>
                <ListItemText 
                  primary="Export as Excel" 
                  primaryTypographyProps={{ fontWeight: 600 }}
                />
              </MenuItem>
              <MenuItem 
                onClick={() => { 
                  handleExport('csv'); 
                  setExportAnchor(null); 
                }}
                sx={{ py: 1.5, px: 2 }}
              >
                <ListItemIcon>
                  <DownloadIcon sx={{ color: '#3b82f6' }} />
                </ListItemIcon>
                <ListItemText 
                  primary="Export as CSV" 
                  primaryTypographyProps={{ fontWeight: 600 }}
                />
              </MenuItem>
            </Menu>
          </Box>
        </Box>

        {/* Filters */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField
            size="small"
            type="date"
            label="Start Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ 
              minWidth: 160,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'rgba(255, 255, 255, 0.15)',
                color: 'white',
                backdropFilter: 'blur(10px)',
                '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.3)' },
                '&:hover fieldset': { borderColor: 'rgba(255, 255, 255, 0.5)' },
                '&.Mui-focused fieldset': { borderColor: 'white' },
              },
              '& .MuiInputLabel-root': { color: 'rgba(255, 255, 255, 0.8)' },
              '& .MuiInputLabel-root.Mui-focused': { color: 'white' },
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
              minWidth: 160,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'rgba(255, 255, 255, 0.15)',
                color: 'white',
                backdropFilter: 'blur(10px)',
                '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.3)' },
                '&:hover fieldset': { borderColor: 'rgba(255, 255, 255, 0.5)' },
                '&.Mui-focused fieldset': { borderColor: 'white' },
              },
              '& .MuiInputLabel-root': { color: 'rgba(255, 255, 255, 0.8)' },
              '& .MuiInputLabel-root.Mui-focused': { color: 'white' },
            }}
          />
          <FormControl 
            size="small" 
            sx={{ 
              minWidth: 140,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'rgba(255, 255, 255, 0.15)',
                color: 'white',
                backdropFilter: 'blur(10px)',
                '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.3)' },
                '&:hover fieldset': { borderColor: 'rgba(255, 255, 255, 0.5)' },
                '&.Mui-focused fieldset': { borderColor: 'white' },
              },
              '& .MuiInputLabel-root': { color: 'rgba(255, 255, 255, 0.8)' },
              '& .MuiInputLabel-root.Mui-focused': { color: 'white' },
              '& .MuiSvgIcon-root': { color: 'white' },
            }}
          >
            <InputLabel>Time Period</InputLabel>
            <Select
              value={timePeriod}
              onChange={(e) => setTimePeriod(e.target.value as 'daily' | 'weekly' | 'monthly')}
              label="Time Period"
            >
              <MenuItem value="daily">Daily</MenuItem>
              <MenuItem value="weekly">Weekly</MenuItem>
              <MenuItem value="monthly">Monthly</MenuItem>
            </Select>
          </FormControl>
          {(startDate || endDate) && (
            <Button
              variant="outlined"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              sx={{ 
                textTransform: 'none',
                borderColor: 'rgba(255, 255, 255, 0.5)',
                color: 'white',
                fontWeight: 600,
                '&:hover': {
                  borderColor: 'white',
                  bgcolor: 'rgba(255, 255, 255, 0.1)',
                }
              }}
            >
              Clear Dates
            </Button>
          )}
        </Box>
      </Paper>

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
              <Grid item xs={12} sm={6} md={3}>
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
                        <AttachMoney sx={{ fontSize: 28 }} />
                      </Box>
                      <TrendingUp sx={{ fontSize: 20, opacity: 0.8 }} />
                    </Box>
                    <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500, mb: 1 }}>
                      Total Sales
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 800 }}>
                      {formatCurrency(summaryStats.totalRevenue)}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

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
                    background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
                    color: 'white',
                    boxShadow: '0 8px 24px rgba(6, 182, 212, 0.25)',
                    borderRadius: 3,
                    transition: 'transform 0.2s',
                    '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 32px rgba(6, 182, 212, 0.35)' }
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

              {/* Sales by Time Period */}
              <Grid item xs={12} lg={5}>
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
                    background: 'linear-gradient(135deg, #4facfe15 0%, #00f2fe15 100%)',
                    borderBottom: '1px solid rgba(0, 0, 0, 0.08)'
                  }}>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 0.5 }}>
                      Sales by {timePeriod === 'daily' ? 'Day' : timePeriod === 'weekly' ? 'Week' : 'Month'}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#64748b' }}>
                      Recent {timePeriod} performance
                    </Typography>
                  </Box>
                  <TableContainer sx={{ maxHeight: 600 }}>
                    <Table stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, bgcolor: '#f8fafc', color: '#475569', fontSize: '0.875rem' }}>Period</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, bgcolor: '#f8fafc', color: '#475569', fontSize: '0.875rem' }}>Sales</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, bgcolor: '#f8fafc', color: '#475569', fontSize: '0.875rem' }}>Txns</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {timePeriods.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={3} align="center" sx={{ py: 8 }}>
                              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                                <CalendarToday sx={{ fontSize: 48, color: '#cbd5e1' }} />
                                <Typography sx={{ color: '#64748b', fontWeight: 500 }}>No time period data available</Typography>
                              </Box>
                            </TableCell>
                          </TableRow>
                        ) : (
                          timePeriods.slice(0, 10).map((period, index) => (
                            <TableRow 
                              key={period.periodStart} 
                              hover
                              sx={{
                                bgcolor: index === 0 ? 'rgba(79, 172, 254, 0.02)' : 'white',
                                transition: 'all 0.2s',
                                '&:hover': {
                                  bgcolor: 'rgba(79, 172, 254, 0.05)',
                                  transform: 'scale(1.001)',
                                }
                              }}
                            >
                              <TableCell sx={{ py: 2 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                  <Box sx={{
                                    width: 32,
                                    height: 32,
                                    borderRadius: 2,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    bgcolor: index === 0 ? 'rgba(79, 172, 254, 0.15)' : '#f1f5f9',
                                    border: index === 0 ? '2px solid rgba(79, 172, 254, 0.3)' : 'none',
                                  }}>
                                    <CalendarToday sx={{ 
                                      fontSize: 16, 
                                      color: index === 0 ? '#4facfe' : '#64748b' 
                                    }} />
                                  </Box>
                                  <Typography variant="body2" sx={{ fontWeight: 600, color: '#1e293b' }}>
                                    {period.periodLabel}
                                  </Typography>
                                </Box>
                              </TableCell>
                              <TableCell align="right">
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.5 }}>
                                  <TrendingUp sx={{ fontSize: 16, color: '#10b981' }} />
                                  <Typography variant="body2" sx={{ fontWeight: 700, color: '#10b981', fontSize: '0.95rem' }}>
                                    {formatCurrency(period.totalRevenue)}
                                  </Typography>
                                </Box>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#475569' }}>
                                  {period.transactionCount}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              </Grid>
            </Grid>
          </>
        )}
      </Box>
    </Box>
  );
}
