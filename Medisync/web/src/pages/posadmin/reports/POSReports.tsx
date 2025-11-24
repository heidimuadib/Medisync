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
  TextField,
  Button,
  Tabs,
  Tab,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  CircularProgress,
  IconButton,
} from '@mui/material';
import {
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
  Timeline as TimelineIcon,
  FilterList as FilterIcon,
  Download as DownloadIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';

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

type CategoryReport = {
  category: string;
  transactionCount: number;
  productCount: number;
  totalQuantity: number;
  totalRevenue: number;
  avgTransactionValue: number;
};

type TimePeriodReport = {
  periodStart: string;
  periodLabel: string;
  transactionCount: number;
  totalRevenue: number;
  avgTransactionValue: number;
  cashierCount: number;
};

type SubcategoryReport = {
  subcategory: string;
  transactionCount: number;
  productCount: number;
  totalQuantity: number;
  totalRevenue: number;
};

export default function POSReports() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);

  // Date filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Product reports
  const [products, setProducts] = useState<ProductReport[]>([]);
  const [productLimit, setProductLimit] = useState(50);

  // Category reports
  const [categories, setCategories] = useState<CategoryReport[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [subcategories, setSubcategories] = useState<SubcategoryReport[]>([]);

  // Time period reports
  const [timePeriod, setTimePeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [timePeriods, setTimePeriods] = useState<TimePeriodReport[]>([]);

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
      if (error.response?.status !== 401) {
        alert('Failed to load product sales data');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchSalesByCategory = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await api.get('/pos/reports/sales-by-category', { params });
      setCategories(response.data || []);
    } catch (error: any) {
      console.error('Error fetching sales by category:', error);
      if (error.response?.status !== 401) {
        alert('Failed to load category sales data');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchSalesBySubcategory = async (category: string) => {
    if (!user || !category) return;
    setLoading(true);
    try {
      const params: any = { category };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await api.get('/pos/reports/sales-by-subcategory', { params });
      setSubcategories(response.data || []);
    } catch (error: any) {
      console.error('Error fetching sales by subcategory:', error);
      if (error.response?.status !== 401) {
        alert('Failed to load subcategory data');
      }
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
      if (error.response?.status !== 401) {
        alert('Failed to load time period data');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      if (activeTab === 0) fetchSalesByProduct();
      else if (activeTab === 1) fetchSalesByCategory();
      else if (activeTab === 2) fetchSalesByTimePeriod();
    }
  }, [activeTab, user, startDate, endDate, timePeriod, productLimit]);

  useEffect(() => {
    if (selectedCategory) {
      fetchSalesBySubcategory(selectedCategory);
    } else {
      setSubcategories([]);
    }
  }, [selectedCategory, startDate, endDate, user]);

  const formatCurrency = (amount: number) => `₱${amount.toFixed(2)}`;

  const handleRefresh = () => {
    if (activeTab === 0) fetchSalesByProduct();
    else if (activeTab === 1) fetchSalesByCategory();
    else if (activeTab === 2) fetchSalesByTimePeriod();
  };

  const handleExport = () => {
    alert('Export feature coming soon!');
  };

  const totalRevenue = (items: any[]) =>
    items.reduce((sum, item) => sum + (item.totalRevenue || 0), 0);

  return (
    <Box sx={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      bgcolor: '#f8fafc',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <Box sx={{
        bgcolor: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
        p: 3,
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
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
              <BarChartIcon sx={{ color: '#ffffff', fontSize: 24 }} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b', mb: 0.5 }}>
                POS Reports
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
                Sales analytics by product, category, and time periods
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <IconButton
              onClick={handleRefresh}
              sx={{
                bgcolor: 'rgba(59, 130, 246, 0.1)',
                color: '#3b82f6',
                '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.2)' },
              }}
            >
              <RefreshIcon />
            </IconButton>
            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={handleExport}
              sx={{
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
          </Box>
        </Box>

        {/* Filters */}
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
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
                bgcolor: 'rgba(255, 255, 255, 0.9)',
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
                bgcolor: 'rgba(255, 255, 255, 0.9)',
                borderRadius: 2,
              },
            }}
          />
          {activeTab === 2 && (
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Period</InputLabel>
              <Select
                value={timePeriod}
                onChange={(e) => setTimePeriod(e.target.value as 'daily' | 'weekly' | 'monthly')}
                label="Period"
                sx={{
                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                  borderRadius: 2,
                }}
              >
                <MenuItem value="daily">Daily</MenuItem>
                <MenuItem value="weekly">Weekly</MenuItem>
                <MenuItem value="monthly">Monthly</MenuItem>
              </Select>
            </FormControl>
          )}
          {(startDate || endDate) && (
            <Button
              variant="outlined"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              size="small"
              sx={{
                borderRadius: 2,
                borderColor: 'rgba(0, 0, 0, 0.1)',
                color: '#475569',
                fontWeight: 600,
              }}
            >
              Clear Filters
            </Button>
          )}
        </Box>
      </Box>

      {/* Tabs */}
      <Box sx={{
        bgcolor: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
        px: 3,
      }}>
        <Tabs
          value={activeTab}
          onChange={(_, newValue) => setActiveTab(newValue)}
          sx={{
            '& .MuiTab-root': {
              fontWeight: 600,
              textTransform: 'none',
              minHeight: 64,
            },
            '& .Mui-selected': {
              color: '#3b82f6',
            },
          }}
        >
          <Tab icon={<BarChartIcon />} iconPosition="start" label="Sales by Product" />
          <Tab icon={<PieChartIcon />} iconPosition="start" label="Sales by Category" />
          <Tab icon={<TimelineIcon />} iconPosition="start" label="Sales by Time Period" />
        </Tabs>
      </Box>

      {/* Content */}
      <Box sx={{
        flex: 1,
        overflow: 'auto',
        p: 3,
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
            <CircularProgress sx={{ color: '#3b82f6' }} />
          </Box>
        ) : (
          <>
            {/* Sales by Product */}
            {activeTab === 0 && (
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
                    Top Products by Revenue
                  </Typography>
                  <FormControl size="small" sx={{ minWidth: 120 }}>
                    <InputLabel>Limit</InputLabel>
                    <Select
                      value={productLimit}
                      onChange={(e) => setProductLimit(Number(e.target.value))}
                      label="Limit"
                    >
                      <MenuItem value={25}>Top 25</MenuItem>
                      <MenuItem value={50}>Top 50</MenuItem>
                      <MenuItem value={100}>Top 100</MenuItem>
                    </Select>
                  </FormControl>
                </Box>

                <TableContainer
                  component={Paper}
                  sx={{
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                    border: '1px solid rgba(0, 0, 0, 0.1)',
                    borderRadius: 2,
                    bgcolor: 'rgba(255, 255, 255, 0.8)',
                    backdropFilter: 'blur(20px)',
                  }}
                >
                  <Table stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Product</TableCell>
                        <TableCell sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Category</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Times Sold</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Total Qty</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Revenue</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Avg Price</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {products.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                            <Typography sx={{ color: '#64748b' }}>No product sales data found</Typography>
                          </TableCell>
                        </TableRow>
                      ) : (
                        products.map((product, index) => (
                          <TableRow
                            key={product.productId}
                            hover
                            sx={{
                              bgcolor: index % 2 === 0 ? 'white' : 'rgba(248, 250, 252, 0.5)',
                            }}
                          >
                            <TableCell>
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b' }}>
                                  {product.productName}
                                </Typography>
                                {product.genericName && (
                                  <Typography variant="caption" sx={{ color: '#64748b' }}>
                                    {product.genericName}
                                  </Typography>
                                )}
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={product.category || 'Uncategorized'}
                                size="small"
                                sx={{
                                  bgcolor: 'rgba(59, 130, 246, 0.1)',
                                  color: '#1e40af',
                                  fontWeight: 600,
                                  fontSize: '0.75rem',
                                }}
                              />
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 600 }}>
                                {product.timesSold}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ color: '#1e293b' }}>
                                {product.totalQuantity}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ fontWeight: 700, color: '#059669' }}>
                                {formatCurrency(product.totalRevenue)}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ color: '#475569' }}>
                                {formatCurrency(product.avgSellPrice)}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>

                {products.length > 0 && (
                  <Box sx={{ mt: 2, textAlign: 'right' }}>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
                      Total Revenue: {formatCurrency(totalRevenue(products))}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}

            {/* Sales by Category */}
            {activeTab === 1 && (
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TableContainer
                    component={Paper}
                    sx={{
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                      border: '1px solid rgba(0, 0, 0, 0.1)',
                      borderRadius: 2,
                      bgcolor: 'rgba(255, 255, 255, 0.8)',
                      backdropFilter: 'blur(20px)',
                      mb: 2,
                    }}
                  >
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Category</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Transactions</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Revenue</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {categories.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                              <Typography sx={{ color: '#64748b' }}>No category data found</Typography>
                            </TableCell>
                          </TableRow>
                        ) : (
                          categories.map((category, index) => (
                            <TableRow
                              key={category.category}
                              hover
                              onClick={() => setSelectedCategory(category.category === selectedCategory ? '' : category.category)}
                              sx={{
                                cursor: 'pointer',
                                bgcolor: selectedCategory === category.category
                                  ? 'rgba(59, 130, 246, 0.1)'
                                  : index % 2 === 0 ? 'white' : 'rgba(248, 250, 252, 0.5)',
                              }}
                            >
                              <TableCell>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b' }}>
                                  {category.category}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#64748b' }}>
                                  {category.productCount} products
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 600 }}>
                                  {category.transactionCount}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#059669' }}>
                                  {formatCurrency(category.totalRevenue)}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>

                {selectedCategory && (
                  <Grid item xs={12} md={6}>
                    <Card sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.8)',
                      backdropFilter: 'blur(20px)',
                      border: '1px solid rgba(0, 0, 0, 0.1)',
                      borderRadius: 2,
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                    }}>
                      <CardContent>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', mb: 2 }}>
                          {selectedCategory} - Subcategories
                        </Typography>
                        {loading ? (
                          <CircularProgress size={24} sx={{ color: '#3b82f6' }} />
                        ) : subcategories.length === 0 ? (
                          <Typography sx={{ color: '#64748b' }}>No subcategory data</Typography>
                        ) : (
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                            {subcategories.map((subcat, index) => (
                              <Box
                                key={subcat.subcategory}
                                sx={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  p: 1.5,
                                  borderRadius: 1.5,
                                  bgcolor: index === 0 ? 'rgba(59, 130, 246, 0.05)' : 'transparent',
                                  border: index === 0 ? '1px solid rgba(59, 130, 246, 0.2)' : 'none',
                                }}
                              >
                                <Box>
                                  <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b' }}>
                                    {subcat.subcategory}
                                  </Typography>
                                  <Typography variant="caption" sx={{ color: '#64748b' }}>
                                    {subcat.transactionCount} transactions
                                  </Typography>
                                </Box>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#059669' }}>
                                  {formatCurrency(subcat.totalRevenue)}
                                </Typography>
                              </Box>
                            ))}
                          </Box>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                )}
              </Grid>
            )}

            {/* Sales by Time Period */}
            {activeTab === 2 && (
              <TableContainer
                component={Paper}
                sx={{
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                  border: '1px solid rgba(0, 0, 0, 0.1)',
                  borderRadius: 2,
                  bgcolor: 'rgba(255, 255, 255, 0.8)',
                  backdropFilter: 'blur(20px)',
                }}
              >
                <Table stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Period</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Transactions</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Revenue</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Avg Transaction</TableCell>
                      {isAdmin && (
                        <TableCell align="right" sx={{ fontWeight: 800, bgcolor: '#f8fafc', color: '#475569' }}>Cashiers</TableCell>
                      )}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {timePeriods.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={isAdmin ? 5 : 4} align="center" sx={{ py: 4 }}>
                          <Typography sx={{ color: '#64748b' }}>No time period data found</Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      timePeriods.map((period, index) => (
                        <TableRow
                          key={period.periodStart}
                          hover
                          sx={{
                            bgcolor: index % 2 === 0 ? 'white' : 'rgba(248, 250, 252, 0.5)',
                          }}
                        >
                          <TableCell>
                            <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b' }}>
                              {period.periodLabel}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 600 }}>
                              {period.transactionCount}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2" sx={{ fontWeight: 700, color: '#059669' }}>
                              {formatCurrency(period.totalRevenue)}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2" sx={{ color: '#475569' }}>
                              {formatCurrency(period.avgTransactionValue)}
                            </Typography>
                          </TableCell>
                          {isAdmin && (
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ color: '#475569' }}>
                                {period.cashierCount}
                              </Typography>
                            </TableCell>
                          )}
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}
