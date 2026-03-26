import React from 'react';
import { Box, Typography, Select, MenuItem, Stack, IconButton, Tooltip } from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import RefreshIcon from '@mui/icons-material/Refresh';
import DashboardCustomizeIcon from '@mui/icons-material/DashboardCustomize';

interface TopBarProps {
  onRefresh?: () => void;
}

export default function TopBar({ onRefresh }: TopBarProps) {
  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric', 
    year: 'numeric' 
  });

  return (
    <Box sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      p: 2.5,
      borderRadius: '24px',
      background: 'rgba(255, 255, 255, 0.7)',
      backdropFilter: 'blur(20px) saturate(180%)',
      border: '1px solid rgba(255, 255, 255, 0.5)',
      boxShadow: '0 8px 32px rgba(31, 38, 135, 0.07)',
      mb: 1,
    }}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Box sx={{
          p: 1.2,
          borderRadius: '16px',
          background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
          color: 'white',
          display: 'flex',
          boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
        }}>
          <DashboardCustomizeIcon fontSize="medium" />
        </Box>
        <Box>
          <Typography variant="h6" sx={{ 
            fontWeight: 800, 
            letterSpacing: '-0.03em', 
            color: '#1e293b',
            lineHeight: 1.2
          }}>
            Inventory Insights
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
            Real-time analytics & status
          </Typography>
        </Box>
      </Stack>

      <Stack direction="row" spacing={2} alignItems="center">
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 1.5,
          bgcolor: 'rgba(241, 245, 249, 0.8)', 
          px: 2,
          py: 1,
          borderRadius: '16px',
          border: '1px solid #e2e8f0'
        }}>
          <CalendarMonthIcon sx={{ color: '#64748b', fontSize: 20 }} />
          <Typography variant="body2" sx={{ fontWeight: 700, color: '#334155' }}>
            {formattedDate}
          </Typography>
          <Box sx={{ 
            px: 1, 
            py: 0.25, 
            bgcolor: 'rgba(34, 197, 94, 0.1)', 
            color: '#16a34a', 
            borderRadius: '6px',
            fontSize: '0.65rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            ml: 1
          }}>
            Live
          </Box>
        </Box>
        
        {onRefresh && (
          <Tooltip title="Refresh Data">
            <IconButton 
              onClick={onRefresh}
              sx={{ 
                bgcolor: 'white', 
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                '&:hover': { bgcolor: '#f8fafc', transform: 'rotate(45deg)' },
                transition: 'all 0.3s'
              }}
            >
              <RefreshIcon sx={{ color: '#3b82f6' }} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Box>
  );
}


