import React from 'react';
import { Box, Typography, Grid, IconButton, Tooltip, Divider, Fab } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import AddIcon from '@mui/icons-material/Add';
import BoltIcon from '@mui/icons-material/Bolt';
import QuickActions from '../UI/QuickActions';
import { useInventoryDashboard } from '../brain/useInventoryDashboard';
import StockStats from '../UI/StockStats';
import FastMovingPanel from '../UI/FastMovingPanel';
import SlowMovingPanel from '../UI/SlowMovingPanel';
import TopBar from '../UI/TopBar';
import AIInsights from '../UI/AIInsights';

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

  return (
    <Box sx={{ bgcolor: 'linear-gradient(180deg, #eff6ff, #ffffff)', minHeight: '100vh' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 1000, bgcolor: 'linear-gradient(180deg, #eff6ff, #ffffff)', p: 3, pb: 0 }}>
        <TopBar darkMode={darkMode} onToggleDarkMode={() => setDarkMode(v => !v)} onSearch={setSearch} notifications={3} />
      </Box>
      <Box sx={{ p: 3, pt: 2 }}>
        <Box>

      {error && (
        <Box sx={{ mb: 2, color: '#b91c1c', bgcolor: '#fee2e2', border: '1px solid #fecaca', p: 2, borderRadius: 2 }}>
          {error}
        </Box>
      )}

      {/* KPI + Actions Row */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { md: '2.5fr 1fr', xs: '1fr' }, gap: 3, mb: 3 }}>
        {/* Left: Stock Statistics */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <StockStats 
            lowStock={lowStock}
            totalUnits={totalUnits}
            stockoutCount={stockoutCount}
            expiringSoon={expiringSoon}
            loading={loading}
          />
        </Box>
        {/* Right: Column with (Top row) Total Inventory Value + Quick Actions, (Below) Fast/Slow panels */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
          <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'stretch', justifyContent: 'center', gap: 2, width: '100%' }}>
            <Box sx={{ p: 4, borderRadius: 4, border: '1px solid #10b98133', bgcolor: 'rgba(16,185,129,0.08)', boxShadow: '0 4px 24px rgba(16,185,129,0.10)', minWidth: 220, textAlign: 'center', height: 300, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <Typography variant="overline" sx={{ color: '#10b981', fontWeight: 900, fontSize: 18, letterSpacing: 2 }}>Total Inventory Value</Typography>
              <Typography variant="h3" sx={{ color: '#0f172a', fontWeight: 900, mt: 2 }}>
                ₱{(totalValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </Typography>
            </Box>
            <Box sx={{ flex: 0, width: 280, maxWidth: 300, height: 300 }}>
              <QuickActions onReceiveStock={handleReceiveStock} onAddProduct={handleAddProduct} onGenerateReport={() => alert('Downloading report...')} />
            </Box>
          </Box>
          <Box sx={{ borderRadius: 4, border: '1px solid rgba(59,130,246,0.2)', bgcolor: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(10px)', boxShadow: '0 8px 24px rgba(59,130,246,0.08)', p: 2 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1fr 1fr', xs: '1fr' }, gap: 2 }}>
              <FastMovingPanel items={[]} defaultRange="30d" embedded />
              <SlowMovingPanel items={[]} defaultRange="30d" embedded />
            </Box>
          </Box>
        </Box>
      </Box>

      <Divider sx={{ my: 2, borderColor: 'rgba(59,130,246,0.2)' }} />

      {/* Additional analytics rows can go below if needed */}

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

      {/* Floating quick actions */}
      <Box sx={{ position: 'fixed', right: 24, bottom: 24, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Fab color="primary" sx={{ boxShadow: '0 10px 24px rgba(59,130,246,0.4)' }} onClick={handleAddProduct}>
          <AddIcon />
        </Fab>
        <Fab color="secondary" sx={{ bgcolor: '#0ea5e9', '&:hover': { bgcolor: '#0284c7' }, boxShadow: '0 10px 24px rgba(14,165,233,0.4)' }} onClick={handleReceiveStock}>
          <BoltIcon />
        </Fab>
      </Box>
        </Box>
      </Box>
    </Box>
  );
}
