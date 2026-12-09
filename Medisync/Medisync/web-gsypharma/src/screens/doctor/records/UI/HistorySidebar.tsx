import React from 'react';
import { Box, Typography, Stack, Divider, IconButton } from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { type PastVisit } from '../brain/recordsTypes';
// Plain white surfaces (spec §3).
const panelSx = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
  boxShadow: 'none',
  padding: 3,
  position: 'relative',
  overflow: 'hidden',
} as const;


interface Props {
  history: PastVisit[];
  isDark: boolean;
}

export const HistorySidebar: React.FC<Props> = ({ history }) => {

  return (
    <Box sx={{ ...panelSx, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <Box sx={{
          p: 1,
          borderRadius: '6px',
          bgcolor: '#f8fafc',
          border: '1px solid #e2e8f0',
          color: 'primary.main',
          display: 'flex'
        }}>
          <HistoryIcon />
        </Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Visit History</Typography>
      </Box>

      <Stack spacing={2} sx={{ overflowY: 'auto', flex: 1, pr: 1, '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(15,23,42,0.1)' } }}>
        {history.map((visit, idx) => (
          <Box key={visit.id}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>
                {visit.date}
              </Typography>
              <IconButton size="small" sx={{ p: 0 }}>
                <ChevronRightIcon fontSize="small" />
              </IconButton>
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
              {visit.diagnosis}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
              By {visit.doctor}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {visit.notesSummary}
            </Typography>
            
            {idx < history.length - 1 && (
              <Divider sx={{ mt: 2, borderColor: '#e2e8f0' }} />
            )}
          </Box>
        ))}
      </Stack>
    </Box>
  );
};
