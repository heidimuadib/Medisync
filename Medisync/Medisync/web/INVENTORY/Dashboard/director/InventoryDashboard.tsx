import React from 'react';
import { Box, Typography, Grid, IconButton, Tooltip, Divider, Paper, Stack, Chip } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import AssignmentLateIcon from '@mui/icons-material/AssignmentLate';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import { formatPHP } from '../../../src/services/currencyUtils';
import { useNavigate } from 'react-router-dom';
import { useInventoryDashboard } from '../brain/useInventoryDashboard';
import ActionItemsPanel from '../UI/ActionItemsPanel';
import RecentOrdersPanel from '../UI/RecentOrdersPanel';
import TopBar from '../UI/TopBar';
import { DashboardSkeleton } from '../UI/SkeletonLoader';
import { useAuth } from '../../../src/context/AuthContext';

export default function InventoryDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedIssue, setSelectedIssue] = React.useState<string | null>(null);
  
  const { 
    actionItems,
    recentOrders,
    totalValue,
    retailValue,
    totalUnits,
    totalProducts,
    monthly,
    expiring30Days,
    expiring60Days,
    categories,
    topMoving,
    deadStock,
    loading, 
    error, 
    refetch 
  } = useInventoryDashboard();
  
  const showTotalValue = user?.role === 'SUPERADMIN';
  const statColSize = showTotalValue ? 4 : 2.4; // 3x2 for superadmin (6 total), 5 in ONE row for others (2.4 * 5 = 12)

  // Derive accurate counts from the actionItems list to ensure perfect card-to-list consistency
  const cleanActionItems = actionItems.filter(i => i.name && i.name.toLowerCase() !== 'baw');
  const activeStockouts = cleanActionItems.filter(i => i.issue === 'OUT OF STOCK').length;
  const activeExpired = cleanActionItems.filter(i => i.issue === 'EXPIRED').length;
  const activeCritical = cleanActionItems.filter(i => i.issue === 'CRITICAL STOCK').length;
  const activeLow = cleanActionItems.filter(i => i.issue === 'LOW STOCK').length;

  const filteredActionItems = selectedIssue 
    ? cleanActionItems.filter(item => item.issue === selectedIssue)
    : cleanActionItems;

  const handleCardClick = (issue: string) => {
    setSelectedIssue(prev => prev === issue ? null : issue);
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
      {/* (Floating backgrounds unchanged) */}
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

      {/* removed sticky header container */}

      {/* Steady Integrated Header */}
      <Box sx={{ p: 3, pb: 0, position: 'relative', zIndex: 20 }}>
        <TopBar onRefresh={refetch} />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 1, mt: 1 }}>
          <AccessTimeIcon sx={{ fontSize: 12, color: '#64748b' }} />
          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
            Last Updated: Just now
          </Typography>
        </Box>
      </Box>

      {/* Main Content (Scrolling Area) */}
      <Box sx={{ p: 3, pt: 1.5, position: 'relative', zIndex: 10, flex: 1, overflow: 'auto' }}>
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

        <Grid container spacing={2} sx={{ mb: 3 }}>
          {showTotalValue && (
            <Grid item xs={12} md={statColSize}>
              <Paper
                sx={{
                  p: 2.5,
                  borderRadius: 4,
                  background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                  color: 'white',
                  boxShadow: '0 8px 32px rgba(15, 23, 42, 0.4)',
                  position: 'relative',
                  overflow: 'hidden',
                  height: '100%',
                  minHeight: 160,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: -20,
                    right: -20,
                    width: 100,
                    height: 100,
                    background: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: '50%',
                  }
                }}
              >
                <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700, fontSize: '0.65rem', textTransform: 'uppercase', mb: 1.5, position: 'relative', zIndex: 1 }}>
                  Financial Breakdown
                </Typography>
                <Stack spacing={1} sx={{ position: 'relative', zIndex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.7rem' }}>Cost Value</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, fontSize: '1rem' }}>{formatPHP(totalValue || 0)}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.7rem' }}>Retail Value</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, fontSize: '1rem' }}>{formatPHP(retailValue || 0)}</Typography>
                  </Box>
                </Stack>
                <Inventory2Icon sx={{ position: 'absolute', bottom: -10, right: -10, fontSize: 80, opacity: 0.05 }} />
              </Paper>
            </Grid>
          )}

          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #0ea5e9 0%, #0369a1 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(14, 165, 233, 0.4)',
                position: 'relative',
                overflow: 'hidden',
                height: '100%',
                minHeight: 160,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center'
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700, fontSize: '0.65rem', textTransform: 'uppercase', mb: 0.5 }}>
                    Inventory Volume
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '1.75rem' }}>
                    {Number(totalUnits || 0).toLocaleString()}
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 700, opacity: 0.9, fontSize: '0.7rem' }}>
                    {totalProducts} Active Products
                  </Typography>
                </Box>
                <LocalShippingIcon sx={{ fontSize: 32, opacity: 0.5 }} />
              </Box>
              <Box sx={{ width: '100%', height: 4, bgcolor: 'rgba(255,255,255,0.2)', borderRadius: 2, mt: 2, overflow: 'hidden' }}>
                <Box sx={{ width: '70%', height: '100%', bgcolor: 'white', opacity: 0.8 }} />
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(239, 68, 68, 0.4)',
                position: 'relative',
                overflow: 'hidden',
                height: '100%',
                minHeight: 160,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                cursor: 'pointer',
                outline: selectedIssue === 'OUT OF STOCK' ? '3px solid white' : 'none',
                outlineOffset: '2px',
                transition: 'all 0.2s ease',
                '&:hover': { transform: 'translateY(-4px)' }
              }}
              onClick={() => handleCardClick('OUT OF STOCK')}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700, fontSize: '0.65rem', textTransform: 'uppercase', mb: 0.5 }}>
                    Out of Stock
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '2rem' }}>
                    {activeStockouts}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 700, fontSize: '0.65rem' }}>
                    Replenishment Required
                  </Typography>
                </Box>
                <ErrorOutlineIcon sx={{ fontSize: 32, opacity: 0.5 }} />
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #f97316 0%, #c2410c 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(249, 115, 22, 0.4)',
                position: 'relative',
                overflow: 'hidden',
                height: '100%',
                minHeight: 160,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                cursor: 'pointer',
                outline: selectedIssue === 'EXPIRED' ? '3px solid white' : 'none',
                outlineOffset: '2px',
                transition: 'all 0.2s ease',
                '&:hover': { transform: 'translateY(-4px)' }
              }}
              onClick={() => handleCardClick('EXPIRED')}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                   <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700, fontSize: '0.65rem', textTransform: 'uppercase', mb: 0.5 }}>
                    Expired Items
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '2rem' }}>
                    {activeExpired}
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Chip label={`30d: ${expiring30Days}`} size="small" sx={{ height: 16, fontSize: '0.55rem', fontWeight: 800, bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }} />
                    <Chip label={`60d: ${expiring60Days}`} size="small" sx={{ height: 16, fontSize: '0.55rem', fontWeight: 800, bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }} />
                  </Stack>
                </Box>
                <ReportProblemIcon sx={{ fontSize: 32, opacity: 0.5 }} />
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(245, 158, 11, 0.4)',
                position: 'relative',
                overflow: 'hidden',
                height: '100%',
                minHeight: 160,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                cursor: 'pointer',
                outline: selectedIssue === 'CRITICAL STOCK' ? '3px solid white' : 'none',
                outlineOffset: '2px',
                transition: 'all 0.2s ease',
                '&:hover': { transform: 'translateY(-4px)' }
              }}
              onClick={() => handleCardClick('CRITICAL STOCK')}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700, fontSize: '0.65rem', textTransform: 'uppercase', mb: 0.5 }}>
                    Critical Stock
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '2rem' }}>
                    {activeCritical}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 700, fontSize: '0.65rem' }}>
                    Emergency Restock
                  </Typography>
                </Box>
                <WarningAmberIcon sx={{ fontSize: 32, opacity: 0.5 }} />
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #eab308 0%, #a16207 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(234, 179, 8, 0.4)',
                position: 'relative',
                overflow: 'hidden',
                height: '100%',
                minHeight: 160,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                cursor: 'pointer',
                outline: selectedIssue === 'LOW STOCK' ? '3px solid white' : 'none',
                outlineOffset: '2px',
                transition: 'all 0.2s ease',
                '&:hover': { transform: 'translateY(-4px)' }
              }}
              onClick={() => handleCardClick('LOW STOCK')}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 700, fontSize: '0.65rem', textTransform: 'uppercase', mb: 0.5 }}>
                    Low Stock
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '2rem' }}>
                    {activeLow}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 700, fontSize: '0.65rem' }}>
                    Plan Procurement
                  </Typography>
                </Box>
                <AssignmentLateIcon sx={{ fontSize: 32, opacity: 0.5 }} />
              </Box>
            </Paper>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3, borderColor: 'rgba(226, 232, 240, 0.8)' }} />

        {/* Vertical Actionable Content */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, mb: 3 }}>
          <Box>
            <ActionItemsPanel items={filteredActionItems} />
          </Box>
          <Box>
            <RecentOrdersPanel orders={recentOrders} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
