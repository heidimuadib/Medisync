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
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', p: { xs: 2, md: 3 } }}>
      {/* Fixed Header Container */}
      <Box sx={{ 
        position: 'sticky', 
        top: 0, 
        zIndex: 1000, 
        bgcolor: 'rgba(255,255,255,0.96)',
        backdropFilter: 'blur(2px)',
        borderRadius: '12px',
        p: { xs: 2, md: 3 },
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 2,
        boxShadow: 2,
        mb: 2
      }}>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>POS Dashboard</Typography>
        <MonthYearFilter month={filter.month} year={filter.year} onChange={setFilter} />
      </Box>

      {/* Scrollable Content Area */}
      <Box sx={{ 
        flex: 1, 
        overflow: 'auto'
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
            <POSDashboardCards stats={stats} />
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid item xs={12} md={7}>
                <SalesTrendsChart data={trends} />
              </Grid>
              <Grid item xs={12} md={5}>
                <QuickActionsCard />
              </Grid>
              <Grid item xs={12}>
                <RecentTransactionsTable transactions={transactions} />
              </Grid>
            </Grid>
          </>
        )}
      </Box>
    </Box>
  );
}
