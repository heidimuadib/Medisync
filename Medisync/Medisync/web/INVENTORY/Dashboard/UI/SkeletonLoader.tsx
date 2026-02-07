import React from 'react';
import { Box, Skeleton } from '@mui/material';

export const DashboardSkeleton = () => (
  <Box sx={{ p: 3 }}>
    {/* Top Bar Skeleton */}
    <Box sx={{ mb: 3 }}>
      <Skeleton variant="rectangular" height={60} sx={{ borderRadius: 2, mb: 2 }} />
    </Box>

    {/* Main Grid Skeleton */}
    <Box sx={{ display: 'grid', gridTemplateColumns: { md: '2.5fr 1fr', xs: '1fr' }, gap: 3, mb: 3 }}>
      {/* Left: Stock Statistics */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 2 }} />
      </Box>
      
      {/* Right: Value + Actions */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Skeleton variant="rectangular" height={300} width={220} sx={{ borderRadius: 2 }} />
          <Skeleton variant="rectangular" height={300} width={280} sx={{ borderRadius: 2 }} />
        </Box>
        <Skeleton variant="rectangular" height={318} sx={{ borderRadius: 2 }} />
      </Box>
    </Box>

    {/* AI Insights Skeleton */}
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 3 }}>
      <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 2 }} />
    </Box>
  </Box>
);

export const StockStatsSkeleton = () => (
  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 2 }}>
    {[1, 2, 3, 4].map((i) => (
      <Skeleton key={i} variant="rectangular" height={120} sx={{ borderRadius: 2 }} />
    ))}
  </Box>
);

export const QuickActionsSkeleton = () => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
    {[1, 2, 3].map((i) => (
      <Skeleton key={i} variant="rectangular" height={60} sx={{ borderRadius: 2 }} />
    ))}
  </Box>
);
