import React, { useState, useCallback, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  TextField,
  MenuItem,
  IconButton,
  Tooltip,
  LinearProgress,
  Alert
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Warning,
  CheckCircle,
  Download,
  Refresh,
  FilterList,
  Analytics,
  Inventory,
  Timeline,
  Assessment,
  AttachMoney,
  Inventory2,
  ErrorOutline,
  LocalShipping,
  Assignment
} from '@mui/icons-material';
import { formatPHP } from '../../../src/services/currencyUtils';
import ReportFilters from '../UI/ReportFilters';
import ReportVisualization from '../UI/ReportVisualization';
import ReportTable from '../UI/ReportTable';
import { useReports } from '../brain/useReports';
import { useAuth } from '../../../src/context/AuthContext';
import StaffInventoryReports from './StaffInventoryReports';
import AdminInventoryReports from './AdminInventoryReports';
import { exportToPDF, exportToExcel, exportToCSV } from '../utils/exportUtils';

export default function Reports() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'SUPERADMIN';
  const kpiColSize = isSuperadmin ? 3 : 4;
  const [viewMode, setViewMode] = useState<'analytics' | 'operational'>(isSuperadmin ? 'analytics' : 'operational');
  const {
    reportType, setReportType,
    dateFrom, setDateFrom,
    dateTo, setDateTo,
    selectedCategory, setSelectedCategory,
    selectedSupplier, setSelectedSupplier,
    data, loading, error, fetchReport,
    categories, suppliers,
    kpiData
  } = useReports();

  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchReport();
    setRefreshing(false);
  }, [fetchReport]);

  const handleExport = useCallback((format: 'pdf' | 'excel' | 'csv') => {
    const exportData = {
      reportType,
      data,
      dateFrom,
      dateTo,
      kpiData: isSuperadmin ? kpiData : { ...kpiData, totalStockValue: undefined }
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
  }, [reportType, data, dateFrom, dateTo, kpiData, isSuperadmin]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  if (viewMode === 'operational') {
    return (
      <Box sx={{ position: 'relative' }}>
        <StaffInventoryReports />
        {isSuperadmin && (
          <Button 
            onClick={() => setViewMode('analytics')}
            sx={{ 
              position: 'fixed', 
              bottom: 24, 
              right: 24, 
              zIndex: 100,
              bgcolor: 'white',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
              borderRadius: 3,
              px: 3,
              fontWeight: 700,
              color: '#3b82f6',
              '&:hover': { bgcolor: '#f8fafc' }
            }}
            startIcon={<Analytics />}
          >
            Switch to Admin MIS
          </Button>
        )}
      </Box>
    );
  }

  // Handle Admin MIS View or Legacy Analytics dependening on requirements, 
  // but based on user prompt, superadmin should see the powerful new MIS first.
  if (isSuperadmin && viewMode === 'analytics') {
    return (
      <Box sx={{ position: 'relative' }}>
        <AdminInventoryReports />
        <Button 
          onClick={() => setViewMode('operational')}
          sx={{ 
            position: 'fixed', 
            bottom: 24, 
            right: 24, 
            zIndex: 100,
            bgcolor: 'white',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            borderRadius: 3,
            px: 3,
            fontWeight: 700,
            color: '#3b82f6',
            '&:hover': { bgcolor: '#f8fafc' }
          }}
          startIcon={<Assignment />}
        >
          Switch to Operational View
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#f0f4f8', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Sticky Modern Header Container */}
      <Box sx={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        px: 3,
        pt: 3,
        pb: 1,
        background: 'rgba(240, 244, 248, 0.8)',
        backdropFilter: 'blur(12px)',
      }}>
        <Box sx={{
          px: 3,
          py: 2,
          borderRadius: '24px',
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 8px 32px rgba(31, 38, 135, 0.07)',
          display: 'flex',
          flexDirection: 'column',
          gap: 2
        }}>
          {/* Top Row: Title & Export Buttons */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 3,
                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 14px rgba(59, 130, 246, 0.25)',
                }}
              >
                <Analytics sx={{ color: '#fff', fontSize: 24 }} />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                  Inventory Reports
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                  Analyze trends and inventory health
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 1 }}>
              <Tooltip title="Switch to Operational View">
                <Button 
                  size="small" 
                  onClick={() => setViewMode('operational')}
                  sx={{ color: '#3b82f6', fontWeight: 600, mr: 2 }}
                  startIcon={<Assignment />}
                >
                  Operational View
                </Button>
              </Tooltip>
              <Tooltip title="Export PDF">
                <IconButton
                  onClick={() => handleExport('pdf')}
                  sx={{
                    bgcolor: 'rgba(239,68,68,0.1)',
                    borderRadius: 2,
                    '&:hover': { bgcolor: 'rgba(239,68,68,0.2)' }
                  }}
                >
                  <Download sx={{ color: '#ef4444' }} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Export Excel">
                <IconButton
                  onClick={() => handleExport('excel')}
                  sx={{
                    bgcolor: 'rgba(16,185,129,0.1)',
                    borderRadius: 2,
                    '&:hover': { bgcolor: 'rgba(16,185,129,0.2)' }
                  }}
                >
                  <Download sx={{ color: '#10b981' }} />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>

          {/* Bottom Row: Report Controls */}
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={3}>
              <TextField
                label="From Date"
                type="date"
                fullWidth
                size="small"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    bgcolor: 'rgba(255, 255, 255, 0.9)'
                  }
                }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                label="To Date"
                fullWidth
                type="date"
                size="small"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    bgcolor: 'rgba(255, 255, 255, 0.9)'
                  }
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Button
                variant="contained"
                fullWidth
                onClick={() => fetchReport()}
                startIcon={<Refresh />}
                sx={{
                  fontWeight: 700,
                  borderRadius: 2,
                  bgcolor: '#3b82f6',
                  py: 1,
                  boxShadow: '0 4px 14px rgba(59,130,246,0.25)',
                  '&:hover': {
                    bgcolor: '#2563eb',
                    boxShadow: '0 6px 20px rgba(59,130,246,0.35)',
                    transform: 'translateY(-1px)'
                  },
                  transition: 'all 0.2s ease',
                }}
              >
                GENERATE REPORT
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Box>

      {/* Main Scrollable Content */}
      <Box sx={{ px: 3, pb: 4, pt: 2, flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', overflowX: 'hidden' }}>

      {/* Loading State */}
      {loading && (
        <Box sx={{ mb: 3 }}>
          <LinearProgress sx={{
            height: 6,
            borderRadius: 3,
            bgcolor: 'rgba(59,130,246,0.1)',
            '& .MuiLinearProgress-bar': {
              bgcolor: '#3b82f6',
              borderRadius: 3
            }
          }} />
          <Typography variant="body2" sx={{ mt: 1, color: '#64748b', textAlign: 'center' }}>
            Generating report insights...
          </Typography>
        </Box>
      )}

      {/* Error State */}
      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
          {error}
        </Alert>
      )}

      {/* KPI Cards */}
      {!loading && !error && kpiData && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={kpiColSize}>
            <Card sx={{
              borderRadius: 3,
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              color: 'white'
            }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Inventory2 sx={{ fontSize: 32, mr: 2 }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Total Products
                  </Typography>
                </Box>
                <Typography variant="h3" sx={{ fontWeight: 800, mb: 1 }}>
                  {kpiData.totalProducts || 0}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  Active inventory items
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {isSuperadmin && (
            <Grid item xs={12} sm={6} md={kpiColSize}>
              <Card sx={{
                borderRadius: 3,
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: 'white'
              }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <AttachMoney sx={{ fontSize: 32, mr: 2 }} />
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      Total Stock Value
                    </Typography>
                  </Box>
                  <Typography variant="h3" sx={{ fontWeight: 800, mb: 1 }}>
                    {formatPHP(kpiData.totalStockValue || 0)}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Current inventory value
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          )}

          <Grid item xs={12} sm={6} md={kpiColSize}>
            <Card sx={{
              borderRadius: 3,
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: 'white'
            }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Warning sx={{ fontSize: 32, mr: 2 }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Low Stock Items
                  </Typography>
                </Box>
                <Typography variant="h3" sx={{ fontWeight: 800, mb: 1 }}>
                  {kpiData.lowStockItems || 0}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  Items below reorder point
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={kpiColSize}>
            <Card sx={{
              borderRadius: 3,
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
              background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
              color: 'white'
            }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <ErrorOutline sx={{ fontSize: 32, mr: 2 }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Out of Stock Items
                  </Typography>
                </Box>
                <Typography variant="h3" sx={{ fontWeight: 800, mb: 1 }}>
                  {kpiData.outOfStockItems || 0}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  Items with zero stock
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Charts Section */}
      {!loading && !error && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} lg={8}>
            <Card sx={{
              borderRadius: 3,
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
              height: 400
            }}>
              <CardContent sx={{ p: 3, height: '100%' }}>
                {(() => {
                  const effectiveReportType =
                    !isSuperadmin && reportType === 'inventoryValue'
                      ? 'stockouts'
                      : reportType;

                  return (
                    <ReportVisualization
                      reportType={effectiveReportType}
                      data={data}
                      dateFrom={dateFrom}
                      dateTo={dateTo}
                    />
                  );
                })()}
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} lg={4}>
            <Card sx={{
              borderRadius: 3,
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
              height: 400
            }}>
              <CardContent sx={{ p: 3, height: '100%' }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#0f172a', mb: 3 }}>
                  Top 5 Fast-Moving Products
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {[
                    { name: 'Product A', percentage: 26 },
                    { name: 'Product B', percentage: 22 },
                    { name: 'Product C', percentage: 17 },
                    { name: 'Product D', percentage: 12 },
                    { name: 'Product E', percentage: 10 }
                  ].map((item, index) => (
                    <Box key={index}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {item.name}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#3b82f6' }}>
                          {item.percentage}%
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={item.percentage}
                        sx={{
                          height: 8,
                          borderRadius: 4,
                          bgcolor: 'rgba(59,130,246,0.1)',
                          '& .MuiLinearProgress-bar': {
                            bgcolor: '#3b82f6',
                            borderRadius: 4
                          }
                        }}
                      />
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Tables Section */}
      {!loading && !error && (
        <Grid container spacing={3}>
          <Grid item xs={12} lg={6}>
            <Card sx={{
              borderRadius: 3,
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
            }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#0f172a', mb: 3 }}>
                  Low Stock / Out of Stock
                </Typography>
                <Box sx={{ overflow: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                        <th style={{ textAlign: 'left', padding: '12px 8px', fontWeight: 600, color: '#374151' }}>Product Name</th>
                        <th style={{ textAlign: 'left', padding: '12px 8px', fontWeight: 600, color: '#374151' }}>Category</th>
                        <th style={{ textAlign: 'left', padding: '12px 8px', fontWeight: 600, color: '#374151' }}>Stock</th>
                        <th style={{ textAlign: 'left', padding: '12px 8px', fontWeight: 600, color: '#374151' }}>Low Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data && data.length > 0 ? (
                        data.slice(0, 10).map((item, index) => (
                          <tr key={index} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{ padding: '12px 8px', color: '#374151' }}>{item.product || item.name}</td>
                            <td style={{ padding: '12px 8px', color: '#6b7280' }}>{item.category}</td>
                            <td style={{ padding: '12px 8px', color: '#374151', fontWeight: 600 }}>{item.current_stock || item.stock}</td>
                            <td style={{ padding: '12px 8px' }}>
                              {(item.current_stock || item.stock) === 0 ? (
                                <Box sx={{
                                  width: 20,
                                  height: 20,
                                  bgcolor: '#ef4444',
                                  borderRadius: '50%',
                                  display: 'inline-block'
                                }} />
                              ) : (
                                <Box sx={{
                                  width: 20,
                                  height: 20,
                                  bgcolor: '#f59e0b',
                                  borderRadius: '50%',
                                  display: 'inline-block'
                                }} />
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
                            No relevant items found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} lg={6}>
            <Card sx={{
              borderRadius: 3,
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
            }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#0f172a', mb: 3 }}>
                  👉 Expiring Medicines
                </Typography>
                <Box sx={{ overflow: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                        <th style={{ textAlign: 'left', padding: '12px 8px', fontWeight: 600, color: '#374151' }}>Product Name</th>
                        <th style={{ textAlign: 'left', padding: '12px 8px', fontWeight: 600, color: '#374151' }}>Days to Expiry</th>
                        <th style={{ textAlign: 'left', padding: '12px 8px', fontWeight: 600, color: '#374151' }}>Risk Level</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data && data.length > 0 && reportType === 'expiry' ? (
                        data.slice(0, 10).map((item, index) => (
                          <tr key={index} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{ padding: '12px 8px', color: '#374151' }}>{item.product}</td>
                            <td style={{ padding: '12px 8px', color: '#374151', fontWeight: 600 }}>{item.days_to_expiry} days</td>
                            <td style={{ padding: '12px 8px' }}>
                              <Box sx={{
                                px: 1.5,
                                py: 0.5,
                                borderRadius: 1,
                                display: 'inline-block',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                bgcolor: item.risk === 'High' ? '#fee2e2' : item.risk === 'Medium' ? '#fef3c7' : '#dcfce7',
                                color: item.risk === 'High' ? '#ef4444' : item.risk === 'Medium' ? '#f59e0b' : '#10b981'
                              }}>
                                {item.risk} Risk
                              </Box>
                            </td>
                          </tr>
                        ))
                      ) : (
                        [
                          { name: 'Vitamin C 1000mg', days: 15, risk: 'High' },
                          { name: 'Antibiotic Cream', days: 33, risk: 'Medium' },
                          { name: 'Pain Relief Gel', days: 72, risk: 'Low' },
                          { name: 'Multivitamin Tabs', days: 25, risk: 'Medium' }
                        ].map((item, index) => (
                          <tr key={index} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{ padding: '12px 8px', color: '#374151' }}>{item.name}</td>
                            <td style={{ padding: '12px 8px', color: '#374151', fontWeight: 600 }}>{item.days} days</td>
                            <td style={{ padding: '12px 8px' }}>
                              <Box sx={{
                                px: 1.5,
                                py: 0.5,
                                borderRadius: 1,
                                display: 'inline-block',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                bgcolor: item.risk === 'High' ? '#fee2e2' : item.risk === 'Medium' ? '#fef3c7' : '#dcfce7',
                                color: item.risk === 'High' ? '#ef4444' : item.risk === 'Medium' ? '#f59e0b' : '#10b981'
                              }}>
                                {item.risk} Risk
                              </Box>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      </Box>
    </Box>
  );
}