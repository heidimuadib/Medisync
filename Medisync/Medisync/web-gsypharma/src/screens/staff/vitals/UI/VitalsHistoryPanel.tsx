import React from 'react';
import {
  Box, Typography,
  Select, MenuItem, FormControl,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
} from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import { type VitalsHistoryRecord } from '../brain/useVitalsState';

interface Props {
  history: VitalsHistoryRecord[];
  loading: boolean;
  filter: 'today' | 'week' | 'month' | 'all';
  onFilterChange: (v: 'today' | 'week' | 'month' | 'all') => void;
}

const StatusLabels = { normal: 'Normal', elevated: 'Elevated', critical: 'Critical' };

/**
 * Vitals history — a plain table (spec §4.18), not expandable cards
 * with coloured value tiles. Status is plain text. Loading is a plain
 * line, not a skeleton pulse.
 */
export const VitalsHistoryPanel: React.FC<Props> = React.memo(({ history, loading, filter, onFilterChange }) => {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{
        p: 2.5, pb: 1.5,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: '1px solid rgba(0,0,0,0.06)',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <HistoryIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Vitals History</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {history.length} record{history.length !== 1 ? 's' : ''}
            </Typography>
          </Box>
        </Box>

        <FormControl size="small">
          <Select
            value={filter}
            onChange={(e) => onFilterChange(e.target.value as any)}
            aria-label="History period"
            sx={{
              fontSize: '0.75rem', borderRadius: '6px',
              bgcolor: '#f8fafc',
              '& fieldset': { borderColor: 'rgba(0,0,0,0.08)' },
            }}
          >
            <MenuItem value="today">Today</MenuItem>
            <MenuItem value="week">This Week</MenuItem>
            <MenuItem value="month">This Month</MenuItem>
            <MenuItem value="all">All Time</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Box sx={{ p: 2 }}>
        {loading ? (
          <Typography variant="body2" sx={{ color: 'text.secondary', p: 2 }}>
            Loading history…
          </Typography>
        ) : history.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center', opacity: 0.4 }}>
            <HistoryIcon sx={{ fontSize: 48, mb: 1.5, color: 'primary.main' }} />
            <Typography variant="body2" sx={{ fontWeight: 700 }}>No records yet</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              Save vitals to see the history here
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table aria-label="Vitals history" size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>BP</TableCell>
                  <TableCell>HR</TableCell>
                  <TableCell>Temp</TableCell>
                  <TableCell>SpO2</TableCell>
                  <TableCell>Resp. rate</TableCell>
                  <TableCell>Weight</TableCell>
                  <TableCell>Height</TableCell>
                  <TableCell>BMI</TableCell>
                  <TableCell>Recorded by</TableCell>
                  <TableCell>Notes</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {history.map((record) => {
                  const dateObj = new Date(record.recordedAt);
                  const isToday = dateObj.toDateString() === new Date().toDateString();
                  const dateLabel = isToday
                    ? `Today, ${dateObj.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}`
                    : dateObj.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                  return (
                    <TableRow key={record.id}>
                      <TableCell>{dateLabel}</TableCell>
                      <TableCell>{record.bp || '--'}</TableCell>
                      <TableCell>{record.hr > 0 ? String(record.hr) : '--'}</TableCell>
                      <TableCell>{record.temp > 0 ? `${record.temp}°C` : '--'}</TableCell>
                      <TableCell>{record.spo2 > 0 ? `${record.spo2}%` : '--'}</TableCell>
                      <TableCell>{record.rr > 0 ? String(record.rr) : '--'}</TableCell>
                      <TableCell>{record.weight > 0 ? `${record.weight}kg` : '--'}</TableCell>
                      <TableCell>{record.height > 0 ? `${record.height}cm` : '--'}</TableCell>
                      <TableCell>{record.bmi > 0 ? record.bmi.toFixed(1) : '--'}</TableCell>
                      <TableCell>{record.recordedBy}</TableCell>
                      <TableCell>{record.notes || '--'}</TableCell>
                      <TableCell>{StatusLabels[record.overallStatus]}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>
    </Box>
  );
});

export default VitalsHistoryPanel;
