import React from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { Box, Typography, Grid, CircularProgress, Alert } from '@mui/material';
import { usePOSDashboardStats, useSalesTrends, useRecentTransactions, useSalesByHourToday } from '../brain/POSDashboardBrain';
import POSDashboardCards from '../UI/POSDashboardCards';
import SalesTodayProgress from '../UI/SalesTodayProgress';
import SalesTrendsChart from '../UI/SalesTrendsChart';
import SalesByHourChart from '../UI/SalesByHourChart';
import RecentTransactionsTable from '../UI/RecentTransactionsTable';
import QuickActionsCard from '../UI/QuickActionsCard';
import MonthYearFilter from '../UI/MonthYearFilter';

export default function POSDashboard() {
  const initial = (() => {
    const d = new Date();
    return { month: d.getMonth(), year: d.getFullYear() };
  })();
  const [filter, setFilter] = React.useState(initial);

  const { user } = useAuth();
  const { stats, loading: statsLoading, error: statsError } = usePOSDashboardStats(filter.month, filter.year);
  const { trends, loading: trendsLoading, error: trendsError } = useSalesTrends(); // no params = last 30 days
  const { transactions, loading: txLoading, error: txError } = useRecentTransactions();
  const { data: hourlyData, loading: hourlyLoading } = useSalesByHourToday();

  const isSuperadmin = user?.role === 'SUPERADMIN';

  const isLoading = statsLoading || trendsLoading || txLoading;
  const hasError = statsError || trendsError || txError;

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative', background: '#f0f4f8' }}>
      <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        <Box sx={{ position: 'absolute', top: '-20%', left: '-10%', width: '60%', height: '60%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <Box sx={{ position: 'absolute', bottom: '-20%', right: '-10%', width: '60%', height: '60%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(14,165,233,0.1) 0%, transparent 70%)', filter: 'blur(60px)' }} />
      </Box>

      <Box sx={{ position: 'sticky', top: 0, zIndex: 1000, bgcolor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(0,0,0,0.06)', p: { xs: 2, md: 2.5 }, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>POS Dashboard</Typography>
          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block', mt: -0.5 }}>
            {user?.role === 'ADMIN' || user?.role === 'SUPERADMIN' ? 'Overview of all pharmacy sales' : 'Performance of your processed sales'}
          </Typography>
        </Box>
        <MonthYearFilter month={filter.month} year={filter.year} onChange={setFilter} />
      </Box>

      <Box sx={{ flex: 1, overflow: 'auto', '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none' }}>
        {hasError && (
          <Alert severity="error" sx={{ m: 2 }}>{statsError || trendsError || txError}</Alert>
        )}

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '40vh' }}>
            <CircularProgress />
          </Box>
        ) : (
          <Box sx={{ p: { xs: 2, md: 3 } }}>
            <POSDashboardCards stats={stats} isSuperadmin={isSuperadmin} />
            {!isSuperadmin && (
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} md={4}>
                  <SalesTodayProgress salesToday={stats?.salesToday ?? 0} dailyTarget={stats?.dailyTarget} />
                </Grid>
                <Grid item xs={12} md={8} />
              </Grid>
            )}

            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b', mb: 1.5 }}>Sales Trend (Last 30 Days)</Typography>
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={12} md={8}>
                <SalesTrendsChart data={trends} />
              </Grid>
              <Grid item xs={12} md={4}>
                <QuickActionsCard />
              </Grid>
            </Grid>

            {!isSuperadmin && (
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} md={4}>
                  {!hourlyLoading && <SalesByHourChart data={hourlyData} />}
                </Grid>
                <Grid item xs={12} md={8} />
              </Grid>
            )}

            <RecentTransactionsTable transactions={transactions} />
          </Box>
        )}
      </Box>
    </Box>
  );
}
