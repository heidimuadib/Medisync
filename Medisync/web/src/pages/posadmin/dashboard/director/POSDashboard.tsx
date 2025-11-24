import React from 'react';
import { Box, Typography, Grid, CircularProgress, Alert } from '@mui/material';
import { usePOSDashboardStats, useSalesTrends, useRecentTransactions } from '../brain/POSDashboardBrain';
import POSDashboardCards from '../UI/POSDashboardCards';
import SalesTrendsChart from '../UI/SalesTrendsChart';
import RecentTransactionsTable from '../UI/RecentTransactionsTable';
import QuickActionsCard from '../UI/QuickActionsCard';
import MonthYearFilter from '../UI/MonthYearFilter';

export default function POSDashboard() {
  // Default to current month/year
  const initial = (() => {
    const d = new Date(); return { month: d.getMonth(), year: d.getFullYear() };
  })();
  const [filter, setFilter] = React.useState(initial);

  const { stats, loading: statsLoading, error: statsError } = usePOSDashboardStats(filter.month, filter.year);
  const { trends, loading: trendsLoading, error: trendsError } = useSalesTrends(filter.month, filter.year);
  const { transactions, loading: transactionsLoading, error: transactionsError } = useRecentTransactions();

  const isLoading = statsLoading || trendsLoading || transactionsLoading;
  const hasError = statsError || trendsError || transactionsError;

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative', background: '#f0f4f8' }}>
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

      {/* Fixed Header Container */}
      <Box sx={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        bgcolor: 'rgba(255,255,255,0.8)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255,255,255,0.3)',
        p: { xs: 2, md: 3 },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 2,
        boxShadow: '0 4px 30px rgba(0, 0, 0, 0.03)',
      }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>POS Dashboard</Typography>
        <MonthYearFilter month={filter.month} year={filter.year} onChange={setFilter} />
      </Box>

      {/* Scrollable Content Area */}
      <Box sx={{
        flex: 1,
        overflow: 'auto',
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}>
        {hasError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {statsError || trendsError || transactionsError}
          </Alert>
        )}

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Box sx={{ p: { xs: 2, md: 3 } }}>
              <POSDashboardCards stats={stats} />
              <Grid container spacing={3} sx={{ mt: 1 }}>
                <Grid item xs={12} md={8}>
                  <SalesTrendsChart data={trends} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <QuickActionsCard />
                </Grid>
                <Grid item xs={12}>
                  <RecentTransactionsTable transactions={transactions} />
                </Grid>
              </Grid>
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
}
