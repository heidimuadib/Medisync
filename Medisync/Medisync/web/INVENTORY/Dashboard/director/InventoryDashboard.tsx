import React from 'react';
import { Box, Typography, Grid, IconButton, Tooltip, Divider, Paper } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useNavigate } from 'react-router-dom';
import { useInventoryDashboard } from '../brain/useInventoryDashboard';
import FastMovingPanel from '../UI/FastMovingPanel';
import SlowMovingPanel from '../UI/SlowMovingPanel';
import TopBar from '../UI/TopBar';
import { DashboardSkeleton } from '../UI/SkeletonLoader';
import { useAuth } from '../../../src/context/AuthContext';

export default function InventoryDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = React.useState(now.getMonth() + 1);
  const [year, setYear] = React.useState(now.getFullYear());
  const { 
    lowStock, 
    expiringSoon, 
    totalValue, 
    stockoutCount, 
    totalUnits, 
    categoryBreakdown, 
    fastMoving,
    slowMoving,
    loading, 
    error, 
    refetch 
  } = useInventoryDashboard(month, year);
  
  const [categoryFilter, setCategoryFilter] = React.useState<string | null>(null);

  const showTotalValue = user?.role === 'SUPERADMIN';
  const statColSize = showTotalValue ? 3 : 4;

  const totalCategoryValue = (categoryBreakdown || []).reduce((sum, c) => sum + (c.value || 0), 0);
  const totalRiskCount = (lowStock || []).length + (expiringSoon || []).length;
  const stockoutRatio = Math.min(stockoutCount || 0, 20) / 20; // clamp at 20 events

  // Placeholder navigation handlers
  const handleReceiveStock = () => {
    // TODO: navigate to Receive Stock screen
    navigate('/inventory/receive');
  };
  const handleAddProduct = () => {
    // TODO: navigate to Add New Product screen
    navigate('/inventory/products');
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

      {/* Removed separate sticky header container */}

      {/* Steady Integrated Header */}
      <Box sx={{ p: 3, pb: 0, position: 'relative', zIndex: 20 }}>
        <TopBar 
          month={month} 
          year={year} 
          onMonthChange={setMonth} 
          onYearChange={setYear} 
          onRefresh={refetch}
        />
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

        {/* High-Level Snapshot Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          {showTotalValue && (
          <Grid item xs={12} sm={6} md={statColSize}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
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
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}
                  >
                    Total Inventory Value
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '2rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    ₱{(totalValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.9, fontSize: '0.75rem' }}>
                    Current stock valuation
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 2,
                    p: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
                  }}
                >
                  <Inventory2Icon sx={{ fontSize: 32 }} />
                </Box>
              </Box>
            </Paper>
          </Grid>
          )}
          <Grid item xs={12} sm={6} md={statColSize}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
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
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}
                  >
                    Units on Hand
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '2rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {Number(totalUnits || 0).toLocaleString()}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.9, fontSize: '0.75rem' }}>
                    Across all active items
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 2,
                    p: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
                  }}
                >
                  <LocalShippingIcon sx={{ fontSize: 32 }} />
                </Box>
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={statColSize}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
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
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}
                  >
                    Low Stock Items
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '2rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {lowStock.length}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.9, fontSize: '0.75rem' }}>
                    Below reorder point
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 2,
                    p: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
                  }}
                >
                  <WarningAmberIcon sx={{ fontSize: 32 }} />
                </Box>
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={statColSize}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
                background: 'linear-gradient(135deg, #ec4899 0%, #db2777 50%, #be185d 100%)',
                color: 'white',
                boxShadow: '0 8px 32px rgba(236, 72, 153, 0.4), 0 4px 16px rgba(236, 72, 153, 0.2)',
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
                    '0 12px 40px rgba(236, 72, 153, 0.5), 0 6px 20px rgba(236, 72, 153, 0.3)',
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
                    sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}
                  >
                    Expiring Soon
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 900,
                      mb: 0.5,
                      fontSize: '2rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {expiringSoon.length}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.9, fontSize: '0.75rem' }}>
                    Batches nearing expiry
                  </Typography>
                </Box>
                <Box
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 2,
                    p: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
                  }}
                >
                  <AccessTimeIcon sx={{ fontSize: 32 }} />
                </Box>
              </Box>
            </Paper>
          </Grid>
        </Grid>

        {/* Movement Panels Row - horizontal layout */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { lg: '1fr 1fr', md: '1fr 1fr', xs: '1fr' },
            gap: 3,
            mb: 3,
            alignItems: 'stretch',
          }}
        >
          <FastMovingPanel items={fastMoving} defaultRange="month" />
          <SlowMovingPanel items={slowMoving} defaultRange="month" />
        </Box>

        <Divider sx={{ my: 3, borderColor: 'rgba(226, 232, 240, 0.8)' }} />

        {/* Analytics & Trends */}
        <Box sx={{ mb: 3 }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: '#1e293b',
              mb: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <Box sx={{ width: 4, height: 24, bgcolor: '#3b82f6', borderRadius: 1 }} />
            Analytics & Trends
          </Typography>

          <Grid container spacing={3}>
            {/* Category mix - stacked horizontal bar */}
            <Grid item xs={12} md={6}>
              <Paper
                sx={{
                  p: 3,
                  borderRadius: 3,
                  bgcolor: 'white',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
                  height: '100%',
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#475569', mb: 1 }}>
                  Category Mix
                </Typography>
                {totalCategoryValue > 0 && (categoryBreakdown || []).length > 0 ? (
                  <>
                    <Box
                      sx={{
                        mt: 1,
                        mb: 1.5,
                        display: 'flex',
                        borderRadius: '999px',
                        overflow: 'hidden',
                        height: 16,
                        bgcolor: '#e5e7eb',
                      }}
                    >
                      {(categoryBreakdown || []).map((c, idx) => {
                        const width = ((c.value || 0) / totalCategoryValue) * 100;
                        const colors = ['#3b82f6', '#10b981', '#f97316', '#6366f1', '#14b8a6'];
                        return (
                          <Box
                            key={c.category + idx}
                            sx={{
                              width: `${width}%`,
                              bgcolor: colors[idx % colors.length],
                              transition: 'width 0.3s ease',
                            }}
                          />
                        );
                      })}
                    </Box>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {(categoryBreakdown || []).slice(0, 4).map((c, idx) => {
                        const colors = ['#3b82f6', '#10b981', '#f97316', '#6366f1', '#14b8a6'];
                        return (
                          <Box
                            key={c.category + idx}
                            sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
                          >
                            <Box
                              sx={{
                                width: 10,
                                height: 10,
                                borderRadius: '50%',
                                bgcolor: colors[idx % colors.length],
                              }}
                            />
                            <Typography variant="caption" sx={{ color: '#64748b' }}>
                              {c.category}
                            </Typography>
                          </Box>
                        );
                      })}
                    </Box>
                  </>
                ) : (
                  <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                    No category analytics available yet.
                  </Typography>
                )}
              </Paper>
            </Grid>

            {/* Risk snapshot - dual progress bars */}
            <Grid item xs={12} md={6}>
              <Paper
                sx={{
                  p: 3,
                  borderRadius: 3,
                  bgcolor: 'white',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
                  height: '100%',
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#475569', mb: 1 }}>
                  Risk Snapshot
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b', mb: 1.5 }}>
                  Visual breakdown of items at risk of stockout or expiry.
                </Typography>

                <Box sx={{ mb: 1.5 }}>
                  <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                    Low stock
                  </Typography>
                  <Box
                    sx={{
                      mt: 0.5,
                      height: 10,
                      borderRadius: 999,
                      bgcolor: '#e5e7eb',
                      overflow: 'hidden',
                    }}
                  >
                    <Box
                      sx={{
                        width: `${totalRiskCount > 0 ? ((lowStock.length || 0) / totalRiskCount) * 100 : 0}%`,
                        bgcolor: '#f97316',
                        height: '100%',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </Box>
                  <Typography variant="caption" sx={{ color: '#64748b', mt: 0.5, display: 'block' }}>
                    {lowStock.length} items
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                    Expiring soon
                  </Typography>
                  <Box
                    sx={{
                      mt: 0.5,
                      height: 10,
                      borderRadius: 999,
                      bgcolor: '#e5e7eb',
                      overflow: 'hidden',
                    }}
                  >
                    <Box
                      sx={{
                        width: `${totalRiskCount > 0 ? ((expiringSoon.length || 0) / totalRiskCount) * 100 : 0}%`,
                        bgcolor: '#ec4899',
                        height: '100%',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </Box>
                  <Typography variant="caption" sx={{ color: '#64748b', mt: 0.5, display: 'block' }}>
                    {expiringSoon.length} batches
                  </Typography>
                </Box>
              </Paper>
            </Grid>

            {/* Stockout intensity bar */}
            <Grid item xs={12}>
              <Paper
                sx={{
                  p: 3,
                  borderRadius: 3,
                  bgcolor: 'white',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#475569', mb: 1 }}>
                  Stockout Intensity
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b', mb: 1 }}>
                  Relative level of stockout events (0–20 scale).
                </Typography>
                <Box
                  sx={{
                    mt: 0.5,
                    height: 14,
                    borderRadius: 999,
                    bgcolor: '#e5e7eb',
                    overflow: 'hidden',
                  }}
                >
                  <Box
                    sx={{
                      width: `${Math.max(0, Math.min(stockoutRatio, 1)) * 100}%`,
                      bgcolor: stockoutCount > 0 ? '#ef4444' : '#22c55e',
                      height: '100%',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </Box>
                <Typography variant="caption" sx={{ color: '#64748b', mt: 0.5, display: 'block' }}>
                  {stockoutCount || 0} events recorded
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      </Box>
    </Box>
  );
}
