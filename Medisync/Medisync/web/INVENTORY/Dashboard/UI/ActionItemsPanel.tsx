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
  // Filter out any data quality issues like "baw"
  const cleanItems = items.filter(item => item.name.toLowerCase() !== 'baw');

  // Group items by issue
  const grouped = cleanItems.reduce((acc, item) => {
    if (!acc[item.issue]) acc[item.issue] = [];
    acc[item.issue].push(item);
    return acc;
  }, {} as Record<string, ActionItem[]>);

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
      p: 2.5, 
      borderRadius: '24px', 
      height: '100%', 
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
      border: '1px solid rgba(226, 232, 240, 0.8)',
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(20px)',
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Box sx={{ 
            p: 1, 
            borderRadius: 2, 
            bgcolor: 'rgba(239, 68, 68, 0.1)', 
            mr: 1.5,
            display: 'flex'
          }}>
            <ErrorOutlineIcon sx={{ color: '#ef4444', fontSize: 20 }} />
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1.2 }}>
              Needs Action
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
              Prioritized pharmaceutical task list
            </Typography>
          </Box>
        </Box>
        <Chip 
          label={`${cleanItems.length} Issues`} 
          size="small" 
          sx={{ fontWeight: 800, color: '#ef4444', bgcolor: 'rgba(239, 68, 68, 0.05)', height: 24 }} 
        />
      </Box>

      {cleanItems.length === 0 ? (
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center',
          py: 8,
          flex: 1,
          opacity: 0.6
        }}>
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#475569' }}>
            All clear! ✨
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b' }}>
            No critical action items found.
          </Typography>
        </Box>
      ) : (
        <>
          <Box sx={{ overflowY: 'auto', flex: 1, pr: 0.5 }}>
            <Stack spacing={3}>
              {Object.entries(grouped).map(([issue, issueItems], groupIdx) => {
                const style = getIssueStyle(issue);
                return (
                  <Box key={issue}>
                    <Typography 
                      variant="caption" 
                      sx={{ 
                        color: style.color, 
                        fontWeight: 900, 
                        letterSpacing: '0.05em', 
                        fontSize: '0.65rem',
                        mb: 1,
                        display: 'block',
                        textTransform: 'uppercase'
                      }}
                    >
                      {issue} ({issueItems.length})
                    </Typography>
                    <Stack spacing={1}>
                      {issueItems.map((item, idx) => (
                        <Grow in timeout={300 + (idx * 50)} key={idx}>
                          <Box sx={{ 
                            px: 1.5,
                            py: 1, 
                            borderRadius: 2, 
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
                              borderColor: `${style.color}40`,
                            }
                          }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, overflow: 'hidden' }}>
                              <Box sx={{ 
                                minWidth: 28, width: 28, height: 28, 
                                borderRadius: '50%', 
                                bgcolor: style.bg, 
                                color: style.color,
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                              }}>
                                {style.icon}
                              </Box>
                              <Box sx={{ overflow: 'hidden' }}>
                                <Typography noWrap sx={{ fontWeight: 700, fontSize: '0.8rem', color: '#1e293b', lineHeight: 1.2 }}>
                                  {item.name}
                                </Typography>
                                <Typography noWrap variant="caption" sx={{ color: '#64748b', fontWeight: 500, fontSize: '0.7rem' }}>
                                  {item.detail}
                                </Typography>
                              </Box>
                            </Box>
                          </Box>
                        </Grow>
                      ))}
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          </Box>
        </>
      )}
    </Paper>
  );
}
