import React from 'react';
import { Box, Typography, Grid, IconButton, Tooltip, Divider, Fab } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import AddIcon from '@mui/icons-material/Add';
import BoltIcon from '@mui/icons-material/Bolt';
import ExpiringSoonCard from '../UI/ExpiringSoonCard';
import QuickActions from '../UI/QuickActions';
import { useInventoryDashboard } from '../brain/useInventoryDashboard';
import GlassyKPI from '../UI/GlassyKPI';
import TopFastMoving from '../UI/TopFastMoving';
import SlowMoving from '../UI/SlowMoving';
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
    <Box sx={{ p: 3, bgcolor: 'linear-gradient(180deg, #eff6ff, #ffffff)', minHeight: '100vh' }}>
      <TopBar darkMode={darkMode} onToggleDarkMode={() => setDarkMode(v => !v)} onSearch={setSearch} notifications={3} />
      <Box sx={{ mt: 2 }}>
        <Box>

      {error && (
        <Box sx={{ mb: 2, color: '#b91c1c', bgcolor: '#fee2e2', border: '1px solid #fecaca', p: 2, borderRadius: 2 }}>
          {error}
        </Box>
      )}

      {/* KPI + Graph Row */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1.5fr 2fr', xs: '1fr' }, gap: 3, mb: 3 }}>
        {/* Left: KPIs in 2x2 grid inside a parent container, then graph below */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {/* Parent container for KPIs */}
          <Box sx={{ p: 2, borderRadius: 4, border: '1px solid #e0e7ef', bgcolor: 'rgba(255,255,255,0.7)', boxShadow: '0 4px 24px rgba(59,130,246,0.06)', mb: 2 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <GlassyKPI title="Low Stock" value={lowStock.length} color="#ef4444" loading={loading} graphData={[10, 20, 15, 30, 25, 18, 22]} />
              <GlassyKPI title="Units on Hand" value={totalUnits} color="#3b82f6" loading={loading} graphData={[40, 38, 42, 45, 43, 41, 44]} />
              <GlassyKPI title="Stockouts" value={stockoutCount} color="#ef4444" loading={loading} graphData={[2, 3, 1, 4, 2, 3, 2]} />
              <GlassyKPI title="Expiring Soon" value={expiringSoon.length} color="#f59e0b" loading={loading} graphData={[5, 8, 6, 7, 9, 6, 8]} />
            </Box>
          </Box>
        </Box>
        {/* Right: Total Inventory Value and Quick Actions side by side */}
        <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 3, width: '100%' }}>
          <Box sx={{ p: 4, borderRadius: 4, border: '1px solid #10b98133', bgcolor: 'rgba(16,185,129,0.08)', boxShadow: '0 4px 24px rgba(16,185,129,0.10)', minWidth: 220, textAlign: 'center' }}>
            <Typography variant="overline" sx={{ color: '#10b981', fontWeight: 900, fontSize: 18, letterSpacing: 2 }}>Total Inventory Value</Typography>
            <Typography variant="h3" sx={{ color: '#0f172a', fontWeight: 900, mt: 2 }}>
              ₱{(totalValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </Typography>
          </Box>
          <Box sx={{ flex: 1, minWidth: 220 }}>
            <QuickActions onReceiveStock={handleReceiveStock} onAddProduct={handleAddProduct} onGenerateReport={() => alert('Downloading report...')} />
          </Box>
        </Box>
      </Box>

      <Divider sx={{ my: 2, borderColor: 'rgba(59,130,246,0.2)' }} />

      <Box sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 3,
        mb: 4
      }}>
        <Box sx={{ height: '100%' }}>
          <ExpiringSoonCard items={expiringSoon} />
        </Box>
        <Box sx={{ height: '100%' }}>
          <TopFastMoving items={[]} title="Top 5 Fast-Moving (30d)" />
        </Box>
      </Box>

      <Box sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 3,
        mb: 4
      }}>
        <Box sx={{ height: '100%' }}>
          <SlowMoving items={[]} />
        </Box>
        <Box sx={{ height: '100%' }}>
          <TopFastMoving items={[]} title="Top 5 Fast-Moving (7d)" />
        </Box>
      </Box>

      <Box sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: 3,
        mb: 3
      }}>
        <Box sx={{ height: '100%' }}>
          <AIInsights suggestions={[{ text: 'Reorder Paracetamol 500mg: 120 units (7-day forecast)' }, { text: 'Increase safety stock for Amoxicillin 500mg by 20%' }]} />
        </Box>
        <Box sx={{ height: '100%' }}>
          <QuickActions onReceiveStock={handleReceiveStock} onAddProduct={handleAddProduct} onGenerateReport={() => alert('Downloading report...')} />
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
