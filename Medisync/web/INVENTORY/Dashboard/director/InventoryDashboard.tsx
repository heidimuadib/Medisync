import React from 'react';
import { Box, Typography, Grid, IconButton, Tooltip, Divider } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import QuickActions from '../UI/QuickActions';
import { useInventoryDashboard } from '../brain/useInventoryDashboard';
import StockStats from '../UI/StockStats';
import FastMovingPanel from '../UI/FastMovingPanel';
import SlowMovingPanel from '../UI/SlowMovingPanel';
import TopBar from '../UI/TopBar';
import AIInsights from '../UI/AIInsights';
import { DashboardSkeleton } from '../UI/SkeletonLoader';

export default function InventoryDashboard() {
  const { lowStock, expiringSoon, totalValue, stockoutCount, totalUnits, categoryBreakdown, loading, error, refetch } = useInventoryDashboard();
  const [darkMode, setDarkMode] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState<string | null>(null);

  // Placeholder navigation handlers
  const handleReceiveStock = () => {
    // TODO: navigate to Receive Stock screen
    alert('Go to Receive Stock');
  };
  const handleAddProduct = () => {
    // TODO: navigate to Add New Product screen
    alert('Go to Add New Product');
  };

  // Show skeleton loader while loading
  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      position: 'relative',
      background: '#f0f4f8'
    }}>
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

      {/* Sticky Header */}
      <Box sx={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        bgcolor: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.3)',
        p: 3,
        pb: 2,
        boxShadow: '0 4px 30px rgba(0, 0, 0, 0.03)'
      }}>
        <TopBar darkMode={darkMode} onToggleDarkMode={() => setDarkMode(v => !v)} onSearch={setSearch} notifications={3} />
      </Box>

      {/* Main Content */}
      <Box sx={{ p: 3, pt: 2, position: 'relative', zIndex: 10, flex: 1, overflow: 'auto' }}>
        {error && (
          <Box sx={{
            mb: 2,
            color: '#b91c1c',
            bgcolor: 'rgba(254, 226, 226, 0.8)',
            backdropFilter: 'blur(8px)',
            border: '1px solid #fecaca',
            p: 2,
            borderRadius: '16px',
            boxShadow: '0 4px 12px rgba(185, 28, 28, 0.1)'
          }}>
            {error}
          </Box>
        )}

        {/* KPI Row (Horizontal) */}
        <Box sx={{ mb: 3 }}>
          <StockStats
            lowStock={lowStock}
            totalUnits={totalUnits}
            stockoutCount={stockoutCount}
            expiringSoon={expiringSoon}
            loading={false}
          />
        </Box>

        {/* Main Content Grid */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { lg: '1fr 1fr', xs: '1fr' }, gap: 3, mb: 3 }}>
          {/* Left Column: Total Value + Quick Actions */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', sm: 'row' } }}>
              {/* Total Inventory Value */}
              <Box sx={{
                flex: 1,
                p: 4,
                borderRadius: '24px',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(16, 185, 129, 0.02) 100%)',
                backdropFilter: 'blur(12px)',
                boxShadow: '0 8px 24px rgba(16, 185, 129, 0.12)',
                textAlign: 'center',
                minHeight: 300,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 12px 32px rgba(16, 185, 129, 0.18)',
                }
              }}>
                <Typography variant="overline" sx={{ color: '#10b981', fontWeight: 900, fontSize: 14, letterSpacing: 2 }}>
                  Total Inventory Value
                </Typography>
                <Typography variant="h3" sx={{ color: '#0f172a', fontWeight: 900, mt: 2 }}>
                  ₱{(totalValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </Typography>
              </Box>

              {/* Quick Actions */}
              <Box sx={{ flex: 1, minHeight: 300 }}>
                <QuickActions onReceiveStock={handleReceiveStock} onAddProduct={handleAddProduct} onGenerateReport={() => alert('Downloading report...')} />
              </Box>
            </Box>
          </Box>

          {/* Right Column: Fast/Slow Moving Panels */}
          <Box sx={{
            borderRadius: '24px',
            border: '1px solid rgba(255, 255, 255, 0.6)',
            background: 'rgba(255, 255, 255, 0.7)',
            backdropFilter: 'blur(12px)',
            boxShadow: '0 8px 24px rgba(59, 130, 246, 0.08)',
            p: 3,
            height: '100%',
            minHeight: 300
          }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 2, height: '100%' }}>
              <FastMovingPanel items={[]} defaultRange="30d" embedded />
              <SlowMovingPanel items={[]} defaultRange="30d" embedded />
            </Box>
          </Box>
        </Box>

        <Divider sx={{ my: 3, borderColor: 'rgba(226, 232, 240, 0.8)' }} />

        {/* AI Insights */}
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 3,
          mb: 3
        }}>
          <Box sx={{ height: '100%' }}>
            <AIInsights suggestions={[{ text: 'Reorder Paracetamol 500mg: 120 units (7-day forecast)' }, { text: 'Increase safety stock for Amoxicillin 500mg by 20%' }]} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
