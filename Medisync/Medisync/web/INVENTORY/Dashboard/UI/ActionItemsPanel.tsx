import React from 'react';
import { Box, Paper, Typography, Stack, Chip, Grow } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import AssignmentLateIcon from '@mui/icons-material/AssignmentLate';

interface ActionItem {
  name: string;
  issue: string;
  detail: string;
  priority: number;
}

export default function ActionItemsPanel({ items }: { items: ActionItem[] }) {
  const getIssueStyle = (issue: string) => {
    switch (issue) {
      case 'OUT OF STOCK':
      case 'EXPIRED':
        return { color: '#ef4444', icon: <ErrorOutlineIcon fontSize="small" />, bg: 'rgba(239, 68, 68, 0.1)' };
      case 'CRITICAL STOCK':
      case 'EXPIRING SOON':
        return { color: '#f59e0b', icon: <WarningAmberIcon fontSize="small" />, bg: 'rgba(245, 158, 11, 0.1)' };
      case 'LOW STOCK':
        return { color: '#eab308', icon: <AssignmentLateIcon fontSize="small" />, bg: 'rgba(234, 179, 8, 0.1)' };
      default:
        return { color: '#64748b', icon: <WarningAmberIcon fontSize="small" />, bg: 'rgba(100, 116, 139, 0.1)' };
    }
  };

  return (
    <Paper sx={{ 
      p: 3, 
      borderRadius: '24px', 
      height: '100%', 
      boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
      border: '1px solid rgba(226, 232, 240, 0.8)',
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(20px)',
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Box sx={{ 
          p: 1.2, 
          borderRadius: 2, 
          bgcolor: 'rgba(239, 68, 68, 0.1)', 
          mr: 2,
          display: 'flex'
        }}>
          <ErrorOutlineIcon sx={{ color: '#ef4444' }} />
        </Box>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
            Needs Action
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
            Prioritized task list based on stock risks
          </Typography>
        </Box>
      </Box>

      {items.length === 0 ? (
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center',
          py: 6,
          opacity: 0.6
        }}>
          <Typography variant="body1" sx={{ fontWeight: 600, color: '#475569' }}>
            All clear! ✨
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            No critical action items found.
          </Typography>
        </Box>
      ) : (
        <Stack spacing={2}>
          {items.map((item, idx) => {
            const style = getIssueStyle(item.issue);
            return (
              <Grow in timeout={500 + (idx * 100)} key={idx}>
                <Box sx={{ 
                  p: 2, 
                  borderRadius: 3, 
                  bgcolor: '#ffffff',
                  border: '1px solid #f1f5f9',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s',
                  '&:hover': {
                    transform: 'translateX(4px)',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{ 
                      width: 40, height: 40, 
                      borderRadius: '50%', 
                      bgcolor: style.bg, 
                      color: style.color,
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      {style.icon}
                    </Box>
                    <Box>
                      <Typography sx={{ fontWeight: 700, color: '#1e293b', lineHeight: 1.2 }}>
                        {item.name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                        {item.detail}
                      </Typography>
                    </Box>
                  </Box>
                  <Chip 
                    label={item.issue} 
                    size="small" 
                    sx={{ 
                      fontWeight: 700, 
                      fontSize: '0.7rem',
                      bgcolor: style.bg,
                      color: style.color,
                      border: `1px solid ${style.color}40`
                    }} 
                  />
                </Box>
              </Grow>
            );
          })}
        </Stack>
      )}
    </Paper>
  );
}
