import React from 'react';
import { Box, Typography, Select, MenuItem, Stack, IconButton, Tooltip } from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import EventIcon from '@mui/icons-material/Event';
import RefreshIcon from '@mui/icons-material/Refresh';
import DashboardCustomizeIcon from '@mui/icons-material/DashboardCustomize';

interface TopBarProps {
  month: number;
  year: number;
  onMonthChange: (m: number) => void;
  onYearChange: (y: number) => void;
  onRefresh?: () => void;
}

export default function TopBar({ month, year, onMonthChange, onYearChange, onRefresh }: TopBarProps) {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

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
        <Stack direction="row" spacing={1} sx={{ 
          bgcolor: 'rgba(241, 245, 249, 0.8)', 
          p: 0.75, 
          borderRadius: '16px',
          border: '1px solid #e2e8f0'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', px: 1.5, gap: 1 }}>
            <CalendarMonthIcon sx={{ color: '#64748b', fontSize: 20 }} />
            <Select
              value={month}
              onChange={(e) => onMonthChange(Number(e.target.value))}
              variant="standard"
              disableUnderline
              sx={{
                fontWeight: 700,
                color: '#334155',
                fontSize: '0.875rem',
                minWidth: 100,
                '& .MuiSelect-select': { py: 0.5 }
              }}
            >
              {months.map((m, idx) => (
                <MenuItem key={m} value={idx + 1}>{m}</MenuItem>
              ))}
            </Select>
          </Box>

          <Box sx={{ width: 1, height: 24, bgcolor: '#cbd5e1', my: 'auto' }} />

          <Box sx={{ display: 'flex', alignItems: 'center', px: 1.5, gap: 1 }}>
            <EventIcon sx={{ color: '#64748b', fontSize: 20 }} />
            <Select
              value={year}
              onChange={(e) => onYearChange(Number(e.target.value))}
              variant="standard"
              disableUnderline
              sx={{
                fontWeight: 700,
                color: '#334155',
                fontSize: '0.875rem',
                minWidth: 70,
                '& .MuiSelect-select': { py: 0.5 }
              }}
            >
              {years.map(y => (
                <MenuItem key={y} value={y}>{y}</MenuItem>
              ))}
            </Select>
          </Box>
        </Stack>
        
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


