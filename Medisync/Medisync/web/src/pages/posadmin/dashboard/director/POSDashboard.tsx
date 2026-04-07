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
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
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
          opacity: 0.1,
          backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          animation: 'slide 60s linear infinite'
        }} />
        <Box sx={{ 
          position: 'absolute', top: '-10%', left: '-5%', width: '50%', height: '50%', 
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.3) 0%, transparent 70%)', 
          filter: 'blur(80px)', animation: 'breathe 15s infinite ease-in-out' 
        }} />
        <Box sx={{ 
          position: 'absolute', bottom: '-10%', right: '-5%', width: '50%', height: '50%', 
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 70%)', 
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
        backdropFilter: 'blur(20px) saturate(180%)', 
        border: '1px solid rgba(255, 255, 255, 0.5)', 
        borderRadius: '24px',
        p: { xs: 2, md: 3 }, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        flexWrap: 'wrap', 
        gap: 3,
        boxShadow: '0 12px 30px -10px rgba(0, 0, 0, 0.08), 0 4px 12px -5px rgba(0, 0, 0, 0.03)'
      }}>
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
            <TrendingUpIcon sx={{ fontSize: 28 }} />
          </Box>
          <Box>
            <Typography variant="h4" sx={{ 
              fontWeight: 900, 
              color: '#0f172a', 
              letterSpacing: '-0.04em',
              fontFamily: "'Outfit', 'Inter', sans-serif",
              fontSize: { xs: '1.5rem', md: '1.875rem' }
            }}>
              POS Dashboard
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
              {user?.role === 'ADMIN' || user?.role === 'SUPERADMIN' ? 'Overview of all pharmacy sales' : 'Performance of your processed sales'}
            </Typography>
          </Box>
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
