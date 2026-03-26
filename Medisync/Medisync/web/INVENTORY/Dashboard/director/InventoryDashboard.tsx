import React from 'react';
import { Box, Typography, Grid, IconButton, Tooltip, Divider, Paper } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import AssignmentLateIcon from '@mui/icons-material/AssignmentLate';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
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
  
  const { 
    actionItems,
    recentOrders,
    totalValue,
    totalUnits,
    stockoutCount,
    expiredCount,
    criticalStockCount,
    lowStockCount,
    loading, 
    error, 
    refetch 
  } = useInventoryDashboard();
  
  const showTotalValue = user?.role === 'SUPERADMIN';
  const statColSize = showTotalValue ? 4 : 2.4; // 3x2 for superadmin (6 total), 5 in ONE row for others (2.4 * 5 = 12)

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
          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
             {/* Total inventory card contents ... */}
             <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 50%, #4338ca 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(79, 70, 229, 0.4), 0 4px 16px rgba(79, 70, 229, 0.2)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, transparent 50%, rgba(255, 255, 255, 0.06) 100%)',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow:
                    '0 12px 40px rgba(79, 70, 229, 0.55), 0 6px 20px rgba(79, 70, 229, 0.35)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.75rem' }}
                  >
                    Total Inventory Value
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '1.5rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    ₱{(totalValue || 0).toLocaleString(undefined, { minimumFractionDigits: 0 })}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                    Current stock valuation
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 2,
                    p: 1.2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <Inventory2Icon sx={{ fontSize: 24 }} />
                </Box>
              </Box>
            </Paper>
          </Grid>
          )}

          {/* Other stat cards ... */}
          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 50%, #0369a1 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(14, 165, 233, 0.4), 0 4px 16px rgba(14, 165, 233, 0.2)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, transparent 50%, rgba(255, 255, 255, 0.06) 100%)',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow:
                    '0 12px 40px rgba(14, 165, 233, 0.5), 0 6px 20px rgba(14, 165, 233, 0.3)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.75rem' }}
                  >
                    Units on Hand
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '1.5rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {Number(totalUnits || 0).toLocaleString()}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                    Across active items
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 2,
                    p: 1.2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <LocalShippingIcon sx={{ fontSize: 24 }} />
                </Box>
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #b91c1c 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(239, 68, 68, 0.4), 0 4px 16px rgba(239, 68, 68, 0.2)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, transparent 50%, rgba(255, 255, 255, 0.06) 100%)',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow:
                    '0 12px 40px rgba(239, 68, 68, 0.5), 0 6px 20px rgba(239, 68, 68, 0.3)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.75rem' }}
                  >
                    Out of Stock
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '1.5rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {stockoutCount}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                    Items unavailable
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 2,
                    p: 1.2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <ErrorOutlineIcon sx={{ fontSize: 24 }} />
                </Box>
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #f97316 0%, #ea580c 50%, #c2410c 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(249, 115, 22, 0.4), 0 4px 16px rgba(249, 115, 22, 0.2)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, transparent 50%, rgba(255, 255, 255, 0.06) 100%)',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow:
                    '0 12px 40px rgba(249, 115, 22, 0.5), 0 6px 20px rgba(249, 115, 22, 0.3)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.75rem' }}
                  >
                    Expired Items
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '1.5rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {expiredCount}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                    Need disposal
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 2,
                    p: 1.2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <ReportProblemIcon sx={{ fontSize: 24 }} />
                </Box>
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #b45309 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(245, 158, 11, 0.4), 0 4px 16px rgba(245, 158, 11, 0.2)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, transparent 50%, rgba(255, 255, 255, 0.06) 100%)',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow:
                    '0 12px 40px rgba(245, 158, 11, 0.5), 0 6px 20px rgba(245, 158, 11, 0.3)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.75rem' }}
                  >
                    Critical Stock
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '1.5rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {criticalStockCount}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                    Reorder soon
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 2,
                    p: 1.2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <WarningAmberIcon sx={{ fontSize: 24 }} />
                </Box>
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={statColSize}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 50%, #a16207 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(234, 179, 8, 0.4), 0 4px 16px rgba(234, 179, 8, 0.2)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, transparent 50%, rgba(255, 255, 255, 0.06) 100%)',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow:
                    '0 12px 40px rgba(234, 179, 8, 0.5), 0 6px 20px rgba(234, 179, 8, 0.3)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="body2"
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.75rem' }}
                  >
                    Low Stock
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '1.5rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {lowStockCount}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '0.65rem' }}>
                    Near threshold
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 2,
                    p: 1.2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <AssignmentLateIcon sx={{ fontSize: 24 }} />
                </Box>
              </Box>
            </Paper>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3, borderColor: 'rgba(226, 232, 240, 0.8)' }} />

        {/* Vertical Actionable Content */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, mb: 3 }}>
          <Box>
            <ActionItemsPanel items={actionItems} />
          </Box>
          <Box>
            <RecentOrdersPanel orders={recentOrders} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
