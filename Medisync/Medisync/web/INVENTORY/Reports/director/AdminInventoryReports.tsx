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
} from '@mui/icons-material';
import { useAdminReports } from '../brain/useAdminReports';
import { BarChart as ReChartsBar, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RT, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function AdminInventoryReports() {
  const {
    dateFrom, setDateFrom,
    dateTo, setDateTo,
    data, loading, error, fetchReport
  } = useAdminReports();

  if (loading && !data) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <CircularProgress />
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
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh', pb: 10 }}>
      {/* Executive Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, color: '#1e293b', letterSpacing: '-0.02em' }}>
            Inventory Executive MIS
          </Typography>
          <Typography variant="body1" sx={{ color: '#64748b', fontWeight: 500 }}>
            Strategic insights and financial valuation of clinic assets.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            disableElevation
            startIcon={<Refresh />}
            onClick={fetchReport}
            sx={{ borderRadius: 2, bgcolor: '#3b82f6', '&:hover': { bgcolor: '#2563eb' } }}
          >
            Refresh Data
          </Button>
        </Box>
      </Box>

      {/* SECTION 1: Financial Valuation (Core Admin Insight) */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {[
          { label: 'Inventory Cost Value', value: stats.total_cost_value, icon: <Inventory />, color: '#3b82f6', sub: 'Asset Purchase Cost' },
          { label: 'Total Retail Value', value: stats.total_retail_value, icon: <TrendingUp />, color: '#10b981', sub: 'Estimated Market Value' },
          { label: 'Potential Gross Profit', value: potentialProfit, icon: <Analytics />, color: '#8b5cf6', sub: 'Asset Markup Margin' },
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
              <Chip label="Last 6 Months" size="small" variant="outlined" />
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
            <Typography variant="caption" sx={{ mb: 3, color: '#64748b', alignSelf: 'flex-start' }}>Flow of units through the pharmacy (Last 30 Days)</Typography>
            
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

      {/* SECTION 4: Strategic Tables */}
      <Grid container spacing={3}>
        {/* Dead Stock */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 4, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Dead Stock</Typography>
              <Chip label="30 Days Idle" color="error" size="small" variant="outlined" />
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
