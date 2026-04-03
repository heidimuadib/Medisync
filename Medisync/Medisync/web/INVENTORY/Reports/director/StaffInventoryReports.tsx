import React from 'react';
import {
  Box,
  Typography,
  Grid,
  Paper,
  TextField,
  Button,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Alert,
  Divider,
  Tooltip,
} from '@mui/material';
import {
  Inventory,
  Warning,
  ErrorOutline,
  Update,
  History,
  TrendingUp,
  Download,
  Refresh,
  Assignment,
  PictureAsPdf,
} from '@mui/icons-material';
import { useStaffReports } from '../brain/useStaffReports';
import { exportOperationalReportToPDF, exportOperationalReportToCSV } from '../utils/exportUtils';

export default function StaffInventoryReports() {
  const {
    data,
    loading,
    error,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    fetchReport
  } = useStaffReports();

  const handleExport = (format: 'pdf' | 'csv') => {
    if (!data) return;

    const exportData = {
      ...data,
      dateFrom,
      dateTo
    };

    if (format === 'pdf') {
      exportOperationalReportToPDF(exportData);
    } else {
      exportOperationalReportToCSV(exportData);
    }
  };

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
          {/* Top Row: Title & Action Button */}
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
                <Assignment sx={{ color: '#fff', fontSize: 24 }} />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                  Operational Reports
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                  Manage stock levels and identifying critical items
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 1.5 }}>
              <Button
                variant="outlined"
                startIcon={<PictureAsPdf />}
                onClick={() => handleExport('pdf')}
                disabled={loading || !data}
                sx={{
                  borderRadius: 2,
                  fontWeight: 600,
                  borderColor: '#fee2e2',
                  color: '#ef4444',
                  '&:hover': { borderColor: '#fca5a5', bgcolor: 'rgba(239, 68, 68, 0.05)' }
                }}
              >
                Export PDF
              </Button>
              <Button
                variant="outlined"
                startIcon={<Download />}
                onClick={() => handleExport('csv')}
                disabled={loading || !data}
                sx={{
                  borderRadius: 2,
                  fontWeight: 600,
                  borderColor: '#cbd5e1',
                  color: '#64748b',
                  '&:hover': { borderColor: '#94a3b8', bgcolor: 'rgba(0,0,0,0.02)' }
                }}
              >
                Export CSV
              </Button>
              <Button
                variant="contained"
                startIcon={<Refresh />}
                onClick={fetchReport}
                disabled={loading}
                sx={{
                  fontWeight: 700,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  boxShadow: '0 4px 14px rgba(59, 130, 246, 0.25)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)',
                    boxShadow: '0 6px 20px rgba(59, 130, 246, 0.35)',
                    transform: 'translateY(-1px)',
                  },
                  transition: 'all 0.2s ease',
                }}
              >
                Refresh Data
              </Button>
            </Box>
          </Box>

          <Divider />

          {/* Bottom Row: Filters */}
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4} md={3}>
              <TextField
                label="From Date"
                type="date"
                fullWidth
                size="small"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
            </Grid>
            <Grid item xs={12} sm={4} md={3}>
              <TextField
                label="To Date"
                type="date"
                fullWidth
                size="small"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
            </Grid>
            <Grid item xs={false} md={6} />
          </Grid>
        </Box>
      </Box>

      {/* Main Content Area */}
      <Box sx={{ px: 3, py: 3, flex: 1, overflowY: 'auto' }}>
        {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>{error}</Alert>}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
            <CircularProgress size={40} sx={{ color: '#3b82f6' }} />
          </Box>
        ) : data ? (
          <>
            {/* SECTION 1 - CURRENT INVENTORY STATUS */}
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, color: '#1e293b' }}>
              Current Status (as of latest update)
            </Typography>
            <Grid container spacing={2} sx={{ mb: 4 }}>
              {[
                { label: 'Total Products', icon: <Inventory />, color: '#3b82f6', value: data.stats.total_products, desc: 'Active items' },
                { label: 'Low Stock', icon: <Warning />, color: '#f59e0b', value: data.stats.low_stock_count, desc: 'Needs attention' },
                { label: 'Out of Stock', icon: <ErrorOutline />, color: '#ef4444', value: data.stats.stockout_count, desc: 'Needs reorder' },
                { label: 'Expiring in 30 Days', icon: <Update />, color: '#dc2626', value: data.stats.expiring_30_days, desc: 'High Risk' },
                { label: 'Expiring in 60 Days', icon: <Update />, color: '#ea580c', value: data.stats.expiring_60_days, desc: 'Medium Risk' },
                { label: 'Expired Items', icon: <ErrorOutline />, color: '#991b1b', value: data.stats.expired_count, desc: 'Audit required' },
              ].map((kpi, idx) => (
                <Grid item xs={12} sm={4} md={2} key={idx}>
                  <Card sx={{ borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.04)', height: '100%', border: `1px solid ${kpi.color}15` }}>
                    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, color: kpi.color }}>
                        {React.cloneElement(kpi.icon as React.ReactElement, { sx: { fontSize: 20, mr: 1 } })}
                        <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          {kpi.label}
                        </Typography>
                      </Box>
                      <Typography variant="h4" sx={{ fontWeight: 900, color: '#0f172a', mb: 0.2 }}>
                        {kpi.value.toLocaleString()}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                        {kpi.desc}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            <Grid container spacing={3}>
              {/* SECTION 2 - LOW / OUT OF STOCK ITEMS */}
              <Grid item xs={12} lg={6}>
                <Paper sx={{ p: 3, borderRadius: 4, height: '100%', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 3, color: '#1e293b', display: 'flex', alignItems: 'center' }}>
                    <Warning sx={{ mr: 1.5, color: '#f59e0b' }} />
                    Low / Out of Stock Items
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Product Name</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Category</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#64748b' }}>Stock</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#64748b' }}>Reorder</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 700, color: '#64748b' }}>Status</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.low_stock.length > 0 ? (
                          data.low_stock.map((item, i) => (
                            <TableRow key={i} hover>
                              <TableCell sx={{ fontWeight: 600 }}>{item.brand_name}</TableCell>
                              <TableCell>{item.category}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700, color: item.status === 'OUT OF STOCK' ? '#ef4444' : '#f59e0b' }}>
                                {item.stock}
                              </TableCell>
                              <TableCell align="right">{item.reorder_point}</TableCell>
                              <TableCell align="center">
                                <Chip
                                  label={item.status}
                                  size="small"
                                  sx={{
                                    fontWeight: 800,
                                    fontSize: '0.65rem',
                                    bgcolor: item.status === 'OUT OF STOCK' ? '#fee2e2' : '#fef3c7',
                                    color: item.status === 'OUT OF STOCK' ? '#ef4444' : '#d97706',
                                    border: `1px solid ${item.status === 'OUT OF STOCK' ? '#ef444433' : '#d9770633'}`
                                  }}
                                />
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={5} align="center" sx={{ py: 4, color: '#94a3b8' }}>
                              No low or out-of-stock items.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              </Grid>

              {/* SECTION 3 - EXPIRING MEDICINES */}
              <Grid item xs={12} lg={6}>
                <Paper sx={{ p: 3, borderRadius: 4, height: '100%', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 3, color: '#1e293b', display: 'flex', alignItems: 'center' }}>
                    <Update sx={{ mr: 1.5, color: '#ef4444' }} />
                    Expiring Medicines
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Product Name</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Expiry Date</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#64748b' }}>Days Left</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 700, color: '#64748b' }}>Risk Level</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.expiring.length > 0 ? (
                          data.expiring.map((item, i) => (
                            <TableRow key={i} hover>
                              <TableCell sx={{ fontWeight: 600 }}>{item.brand_name}</TableCell>
                              <TableCell>{new Date(item.expiry_date).toLocaleDateString()}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>{item.days_to_expiry}</TableCell>
                              <TableCell align="center">
                                <Chip
                                  label={`${item.risk_level} Risk`}
                                  size="small"
                                  sx={{
                                    fontWeight: 800,
                                    fontSize: '0.65rem',
                                    bgcolor: item.risk_level === 'High' ? '#fee2e2' : item.risk_level === 'Medium' ? '#fef3c7' : '#dcfce7',
                                    color: item.risk_level === 'High' ? '#ef4444' : item.risk_level === 'Medium' ? '#d97706' : '#10b981',
                                  }}
                                />
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={4} align="center" sx={{ py: 4, color: '#94a3b8' }}>
                              No items expiring soon.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              </Grid>

              {/* SECTION 4 - RECENT STOCK ACTIVITY */}
              <Grid item xs={12} lg={8}>
                <Paper sx={{ p: 3, borderRadius: 4, height: '100%', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 3, color: '#1e293b', display: 'flex', alignItems: 'center' }}>
                    <History sx={{ mr: 1.5, color: '#3b82f6' }} />
                    Recent Stock Activity
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Date</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Product / Reference</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Type</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#64748b' }}>Quantity</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Supplier</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.activity.length > 0 ? (
                          data.activity.map((item, i) => (
                            <TableRow key={i} hover>
                              <TableCell>{new Date(item.date).toLocaleDateString()}</TableCell>
                              <TableCell sx={{ fontWeight: 500 }}>{item.activity}</TableCell>
                              <TableCell>
                                <Chip
                                  label={item.type}
                                  size="small"
                                  sx={{
                                    fontWeight: 700,
                                    fontSize: '0.65rem',
                                    bgcolor: '#eff6ff',
                                    color: '#3b82f6',
                                    borderRadius: 1
                                  }}
                                />
                              </TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>{item.quantity}</TableCell>
                              <TableCell sx={{ color: '#64748b' }}>{item.supplier || '-'}</TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={5} align="center" sx={{ py: 4, color: '#94a3b8' }}>
                              No data available for selected period.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              </Grid>

              {/* SECTION 5 - TOP FAST-MOVING */}
              <Grid item xs={12} lg={4}>
                <Paper sx={{ p: 3, borderRadius: 4, height: '100%', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 3, color: '#1e293b', display: 'flex', alignItems: 'center' }}>
                    <TrendingUp sx={{ mr: 1.5, color: '#10b981' }} />
                    Top Fast-Moving (30d)
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {data.top_moving.length > 0 ? (
                      data.top_moving.map((item, i) => (
                        <Box key={i} sx={{ p: 2, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                            <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b' }}>
                              {item.brand_name}
                            </Typography>
                            <Typography variant="body2" sx={{ fontWeight: 800, color: '#10b981' }}>
                              {item.sold} units
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="caption" sx={{ color: '#64748b' }}>
                              Current Stock: {item.current_stock}
                            </Typography>
                            <Typography variant="caption" sx={{ fontWeight: 600, color: item.current_stock < 50 ? '#ef4444' : '#64748b' }}>
                              {item.current_stock < 50 ? 'Low Stock!' : 'Healthy'}
                            </Typography>
                          </Box>
                        </Box>
                      ))
                    ) : (
                      <Box sx={{ textAlign: 'center', py: 4, color: '#94a3b8' }}>
                         No sales data available.
                      </Box>
                    )}
                  </Box>
                </Paper>
              </Grid>
            </Grid>
          </>
        ) : null}
      </Box>
    </Box>
  );
}
