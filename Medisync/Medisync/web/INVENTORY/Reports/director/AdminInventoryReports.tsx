import React from 'react';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Button,
  Divider,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Tooltip,
} from '@mui/material';
import {
  Download,
  Refresh,
  TrendingUp,
  TrendingDown,
  Inventory,
  Warning,
  Category,
  LocalShipping,
  Assignment,
  BarChart,
  Analytics,
  PictureAsPdf,
} from '@mui/icons-material';
import { useAdminReports } from '../brain/useAdminReports';
import { BarChart as ReChartsBar, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RT, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { exportAdminMISReportToPDF, exportAdminMISReportToCSV } from '../utils/exportUtils';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function AdminInventoryReports() {
  const {
    dateFrom, setDateFrom,
    dateTo, setDateTo,
    data, loading, error, fetchReport
  } = useAdminReports();

  if (loading && !data) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', gap: 2 }}>
        <CircularProgress size={60} thickness={5} sx={{ color: '#3b82f6' }} />
        <Typography sx={{ color: '#64748b', fontWeight: 600 }}>Analyzing Clinic Data...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="error" variant="h6">{error}</Typography>
        <Button onClick={fetchReport} startIcon={<Refresh />} sx={{ mt: 2 }}>Retry</Button>
      </Box>
    );
  }

  if (!data) return null;

  const { stats, movement, categories, top_moving, dead_stock, trend, low_stock, expiring } = data;
  const potentialProfit = stats.total_retail_value - stats.total_cost_value;

  const formatDate = (dateStr: string) => {
     if (!dateStr) return 'N/A';
     return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const viewModeLabel = `Period: ${formatDate(dateFrom)} - ${formatDate(dateTo)}`;

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh', pb: 10, position: 'relative' }}>
      {/* Loading Overlay for re-fetching */}
      {loading && (
        <Box sx={{ 
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, 
          zIndex: 50, bgcolor: 'rgba(248, 250, 252, 0.4)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center'
        }}>
          <CircularProgress />
        </Box>
      )}
      {/* Executive Header Container */}
      <Paper 
        sx={{ 
          p: 3, 
          mb: 4, 
          borderRadius: '24px',
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 8px 32px rgba(31, 38, 135, 0.07)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
          <Box 
            sx={{ 
              p: 2, 
              borderRadius: 4, 
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 8px 16px rgba(59, 130, 246, 0.2)',
              color: '#fff',
              display: 'flex'
            }}
          >
            <BarChart sx={{ fontSize: 32 }} />
          </Box>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, color: '#1e293b', letterSpacing: '-0.02em', mb: 0.2 }}>
              Inventory Executive MIS
            </Typography>
            <Typography variant="body1" sx={{ color: '#64748b', fontWeight: 600 }}>
              Strategic insights and financial valuation of clinic assets.
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          {/* Preset Time Period Select */}
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#94a3b8', ml: 1 }}>TIME PERIOD</Typography>
            <Paper 
              variant="outlined" 
              sx={{ 
                px: 1, 
                py: 0.5, 
                borderRadius: 2, 
                borderColor: '#e2e8f0',
                display: 'flex',
                alignItems: 'center',
                bgcolor: '#fff'
              }}
            >
              <select 
                value={(() => {
                  const today = new Date().toISOString().split('T')[0];
                  if (dateFrom === today) return 'today';
                  // Simple check for other periods can be added here or via state
                  return 'custom';
                })()}
                onChange={(e) => {
                  const val = e.target.value;
                  const now = new Date();
                  let from = new Date();
                  
                  if (val === 'today') {
                    from = now;
                  } else if (val === 'week') {
                    from.setDate(now.getDate() - 7);
                  } else if (val === 'month') {
                    from.setMonth(now.getMonth() - 1);
                  } else if (val === '3months') {
                    from.setMonth(now.getMonth() - 3);
                  } else if (val === 'all') {
                    from = new Date(2020, 0, 1);
                  }
                  
                  setDateFrom(from.toISOString().split('T')[0]);
                  setDateTo(now.toISOString().split('T')[0]);
                }}
                style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: '0.875rem', fontWeight: 600, color: '#475569', cursor: 'pointer', padding: '2px 8px' }}
              >
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="3months">Last 3 Months</option>
                <option value="all">All Time</option>
                <option value="custom">Custom Range</option>
              </select>
            </Paper>
          </Box>

          {/* Date Filters integrated into header */}
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Box>
              <Typography variant="caption" sx={{ fontWeight: 800, color: '#94a3b8', ml: 1 }}>FROM</Typography>
              <Paper variant="outlined" sx={{ px: 1.5, py: 0.5, borderRadius: 2, borderColor: '#e2e8f0' }}>
                <input 
                  type="date" 
                  value={dateFrom} 
                  onChange={(e) => setDateFrom(e.target.value)}
                  style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: '0.875rem', fontWeight: 600, color: '#475569', cursor: 'pointer' }} 
                />
              </Paper>
            </Box>
            <Box>
              <Typography variant="caption" sx={{ fontWeight: 800, color: '#94a3b8', ml: 1 }}>TO</Typography>
              <Paper variant="outlined" sx={{ px: 1.5, py: 0.5, borderRadius: 2, borderColor: '#e2e8f0' }}>
                <input 
                  type="date" 
                  value={dateTo} 
                  onChange={(e) => setDateTo(e.target.value)}
                  style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: '0.875rem', fontWeight: 600, color: '#475569', cursor: 'pointer' }} 
                />
              </Paper>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1, ml: 1 }}>
            <Tooltip title="Refresh Analysis">
              <Button
                variant="outlined"
                onClick={fetchReport}
                disabled={loading}
                sx={{ 
                  minWidth: 48,
                  width: 48,
                  height: 48,
                  borderRadius: 3, 
                  borderColor: '#e2e8f0',
                  color: '#64748b',
                  '&:hover': { bgcolor: '#f8fafc', borderColor: '#cbd5e1' } 
                }}
              >
                <Refresh />
              </Button>
            </Tooltip>

            <Tooltip title="Export PDF Report">
              <Button
                variant="contained"
                disableElevation
                onClick={() => exportAdminMISReportToPDF(data, dateFrom, dateTo)}
                disabled={loading || !data}
                sx={{ 
                  minWidth: 48,
                  width: 48,
                  height: 48,
                  borderRadius: 3, 
                  bgcolor: '#ef4444', 
                  '&:hover': { bgcolor: '#dc2626' } 
                }}
              >
                <PictureAsPdf />
              </Button>
            </Tooltip>
            
            <Tooltip title="Export CSV Data">
              <Button
                variant="contained"
                disableElevation
                onClick={() => exportAdminMISReportToCSV(data)}
                disabled={loading || !data}
                sx={{ 
                  minWidth: 48,
                  width: 48,
                  height: 48,
                  borderRadius: 3, 
                  bgcolor: '#3b82f6', 
                  '&:hover': { bgcolor: '#2563eb' } 
                }}
              >
                <Download />
              </Button>
            </Tooltip>
          </Box>
        </Box>
      </Paper>

      {/* SECTION 1: Financial Valuation (Live Snapshot) */}
      <Box sx={{ mb: 2, px: 1 }}>
         <Typography variant="overline" sx={{ fontWeight: 800, color: '#94a3b8', letterSpacing: '0.1em' }}>LIVE INVENTORY SNAPSHOT (AS OF NOW)</Typography>
      </Box>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {[
          { label: 'Inventory Cost Value', value: stats.total_cost_value, icon: <Inventory />, color: '#3b82f6', sub: 'Calculated from Purchase Price' },
          { label: 'Total Retail Value', value: stats.total_retail_value, icon: <TrendingUp />, color: '#10b981', sub: 'Expected Return on Sales' },
          { label: 'Potential Gross Profit', value: potentialProfit, icon: <Analytics />, color: '#8b5cf6', sub: 'Total Asset Profit Margin' },
        ].map((kpi, index) => (
          <Grid item xs={12} md={4} key={index}>
            <Paper sx={{ p: 3, borderRadius: 4, background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.5)', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Box sx={{ p: 1, borderRadius: 2, bgcolor: `${kpi.color}15`, color: kpi.color }}>
                  {kpi.icon}
                </Box>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#94a3b8' }}>{kpi.sub}</Typography>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 900, color: '#1e293b', mb: 0.5 }}>
                ₱{Number(kpi.value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>{kpi.label}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* SECTION 2: Operational Health Snapshot */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3, borderRadius: 4, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Units Sold vs Expiry Trends</Typography>
              <Chip label={`Period: ${formatDate(dateFrom)} - ${formatDate(dateTo)}`} size="small" variant="outlined" />
            </Box>
            <ResponsiveContainer width="100%" height={300}>
              <ReChartsBar data={trend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <RT contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }} />
                <Legend />
                <Bar dataKey="units_sold" name="Units Sold" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expired" name="Expired batches" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </ReChartsBar>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 4, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>Executive Alerts</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
              {[
                { label: `${stats.stockout_count} items out of stock`, severity: stats.stockout_count > 0 ? 'error' : 'success', icon: <Warning /> },
                { label: `${stats.low_stock_count} items below threshold`, severity: stats.low_stock_count > 0 ? 'warning' : 'success', icon: <Inventory /> },
                { label: `${stats.expiring_30_days} batches expiring (30d)`, severity: stats.expiring_30_days > 0 ? 'warning' : 'success', icon: <TrendingDown /> },
                { label: `${stats.expired_count} expired batches found`, severity: stats.expired_count > 0 ? 'error' : 'success', icon: <ErrorOutline /> },
              ].map((alert, idx) => (
                <Box key={idx} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: 3, bgcolor: alert.severity === 'error' ? '#fef2f2' : alert.severity === 'warning' ? '#fffbeb' : '#f0fdf4', color: alert.severity === 'error' ? '#b91c1c' : alert.severity === 'warning' ? '#b45309' : '#15803d' }}>
                  {alert.icon}
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{alert.label}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* SECTION 3: Stock Movement & Category Distribution */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 4 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>Category Distribution</Typography>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={categories} dataKey="count" nameKey="category" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5}>
                  {categories.map((entry, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <RT />
                <Legend layout="horizontal" align="center" verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 4, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 1, alignSelf: 'flex-start' }}>Net Stock Movement</Typography>
            <Typography variant="caption" sx={{ mb: 3, color: '#64748b', alignSelf: 'flex-start' }}>Flow of units through the pharmacy (Selected Period)</Typography>
            
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h2" sx={{ fontWeight: 900, color: movement.stock_in - movement.stock_out >= 0 ? '#10b981' : '#ef4444' }}>
                {movement.stock_in - movement.stock_out > 0 ? '+' : ''}{movement.stock_in - movement.stock_out}
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Net Units</Typography>
            </Box>
            
            <Box sx={{ display: 'flex', width: '100%', mt: 4, gap: 2 }}>
              <Box sx={{ flex: 1, p: 2, borderRadius: 3, bgcolor: '#f0fdf4', textAlign: 'center' }}>
                <Typography variant="h5" sx={{ fontWeight: 900, color: '#15803d' }}>+{movement.stock_in}</Typography>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#166534' }}>Stock In</Typography>
              </Box>
              <Box sx={{ flex: 1, p: 2, borderRadius: 3, bgcolor: '#fef2f2', textAlign: 'center' }}>
                <Typography variant="h5" sx={{ fontWeight: 900, color: '#b91c1c' }}>-{movement.stock_out}</Typography>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#991b1b' }}>Stock Out</Typography>
              </Box>
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 4, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Fast-Moving Products</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                     <TableCell sx={{ fontWeight: 800, color: '#64748b' }}>Product</TableCell>
                     <TableCell align="right" sx={{ fontWeight: 800, color: '#64748b' }}>Sold</TableCell>
                     <TableCell align="right" sx={{ fontWeight: 800, color: '#64748b' }}>Stock</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {top_moving.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell sx={{ fontWeight: 600 }}>{row.brand_name}</TableCell>
                      <TableCell align="right" sx={{ color: '#10b981', fontWeight: 800 }}>{row.units_sold}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{row.current_stock}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* SECTION 4: Strategic Tables (Period Performance) */}
      <Box sx={{ mb: 2, px: 1 }}>
         <Typography variant="overline" sx={{ fontWeight: 800, color: '#94a3b8', letterSpacing: '0.1em' }}>PERIOD PERFORMANCE ANALYSIS (FILTERED)</Typography>
      </Box>
      <Grid container spacing={3}>
        {/* Dead Stock */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 4, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Dead Stock</Typography>
              <Chip label="No Sales in Period" color="error" size="small" variant="outlined" />
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                     <TableCell sx={{ fontWeight: 800, color: '#64748b' }}>Product</TableCell>
                     <TableCell align="right" sx={{ fontWeight: 800, color: '#64748b' }}>Stock</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {dead_stock.length > 0 ? dead_stock.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell sx={{ fontWeight: 600 }}>{row.brand_name}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{row.current_stock}</TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', py: 3, color: '#94a3b8' }}>
                         All inventory is currently moving.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        {/* Expiring (90 days) */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 4, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Expiring Soon (90d)</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                     <TableCell sx={{ fontWeight: 800, color: '#64748b' }}>Product</TableCell>
                     <TableCell align="right" sx={{ fontWeight: 800, color: '#64748b' }}>Expiry</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {expiring.length > 0 ? expiring.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell sx={{ fontWeight: 600 }}>{row.brand_name}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#ef4444' }}>{formatDate(row.expiry_date)}</TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', py: 3, color: '#94a3b8' }}>
                         No immediate expiry risks detected.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        {/* Low Stock Items */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 4, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Low Stock Items</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                     <TableCell sx={{ fontWeight: 800, color: '#64748b' }}>Product</TableCell>
                     <TableCell align="right" sx={{ fontWeight: 800, color: '#64748b' }}>Stock</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {low_stock.length > 0 ? low_stock.map((row, idx) => (
                    <TableRow key={idx}>
                       <TableCell sx={{ fontWeight: 600 }}>{row.brand_name}</TableCell>
                       <TableCell align="right" sx={{ color: '#f59e0b', fontWeight: 800 }}>{row.stock}</TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', py: 3, color: '#10b981', fontWeight: 600 }}>
                        Inventory levels are stable — no low stock items.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

// Supporting Icons
function ErrorOutline({ sx, color }: any) {
  return <Assignment sx={{ ...sx, color }} />;
}
