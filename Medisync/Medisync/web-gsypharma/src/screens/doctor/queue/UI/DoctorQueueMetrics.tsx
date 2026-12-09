import React from 'react';
import { Box, Typography, TextField, MenuItem, InputAdornment, Stack, Button } from '@mui/material';
import { Search } from 'lucide-react';
import type { DoctorQueueStats } from '../brain/doctorQueueTypes';

/**
 * Doctor queue figures — one plain list. The numbers are counted from
 * the fetched queue in useDoctorQueue; nothing here is invented. Each
 * row is a filter button; the active filter is bold with a blue edge,
 * never a colour.
 */

interface Props {
  stats: DoctorQueueStats;
  currentFilter: string;
  onFilterStatus: (status: string) => void;
  searchQuery: string;
  setSearchQuery: (s: string) => void;
  filterType: string;
  setFilterType: (t: string) => void;
}

export const DoctorQueueMetrics: React.FC<Props> = ({
  stats, currentFilter, onFilterStatus, searchQuery, setSearchQuery, filterType, setFilterType
}) => {
  const metrics = [
    { key: 'ALL', label: 'All', value: stats.all },
    { key: 'ACTIVE', label: 'Active', value: stats.active },
    { key: 'SERVING', label: 'Serving', value: stats.serving },
    { key: 'DONE', label: 'Done', value: stats.done },
  ];

  return (
    <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', p: 3 }}>
      <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 2 }}>
        Live statistics
      </Typography>

      <Box
        component="ul"
        aria-label="Queue figures"
        sx={{ listStyle: 'none', m: 0, p: 0, mb: 3 }}
      >
        {metrics.map((m) => {
          const isActive = currentFilter === m.key;
          return (
            <Box
              component="li"
              key={m.key}
              sx={{ borderBottom: '1px solid #e2e8f0', '&:last-child': { borderBottom: 'none' } }}
            >
              <Button
                fullWidth
                aria-pressed={isActive}
                onClick={() => onFilterStatus(currentFilter === m.key ? 'ALL' : m.key)}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  py: 1,
                  px: 0.5,
                  borderLeft: isActive ? '3px solid #3b82f6' : '3px solid transparent',
                  borderRadius: '6px',
                  color: 'text.primary',
                  textTransform: 'none',
                  fontWeight: isActive ? 800 : 400,
                }}
              >
                <Typography component="span" sx={{ fontWeight: isActive ? 800 : 400 }}>
                  {m.label}
                </Typography>
                <Typography
                  component="span"
                  sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}
                >
                  {m.value}
                </Typography>
              </Button>
            </Box>
          );
        })}
      </Box>

      <Box sx={{ pt: 2, borderTop: '1px solid #e2e8f0' }}>
        <Stack spacing={1.5}>
          <TextField
            fullWidth
            size="small"
            label="Search patient"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={16} />
                  </InputAdornment>
                ),
              },
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                backgroundColor: '#ffffff',
                borderRadius: '6px',
              },
            }}
          />
          <TextField
            select
            fullWidth
            label="Queue type"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            size="small"
            sx={{
              '& .MuiOutlinedInput-root': {
                backgroundColor: '#ffffff',
                borderRadius: '6px',
              },
            }}
          >
            <MenuItem value="ALL">All types</MenuItem>
            <MenuItem value="walk-in">Walk-in only</MenuItem>
            <MenuItem value="scheduled">Scheduled only</MenuItem>
          </TextField>
        </Stack>
      </Box>
    </Box>
  );
};
