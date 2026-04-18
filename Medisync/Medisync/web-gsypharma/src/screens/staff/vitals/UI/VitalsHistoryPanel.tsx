import React from 'react';
import {
  Box, Typography, Stack, Skeleton, Chip, Divider,
  Select, MenuItem, FormControl, Collapse, IconButton
} from '@mui/material';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import BloodtypeIcon from '@mui/icons-material/Bloodtype';
import AirIcon from '@mui/icons-material/Air';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import HistoryIcon from '@mui/icons-material/History';
import PersonIcon from '@mui/icons-material/Person';
import { type VitalsHistoryRecord } from '../brain/useVitalsState';

interface Props {
  history: VitalsHistoryRecord[];
  loading: boolean;
  filter: 'today' | 'week' | 'month' | 'all';
  onFilterChange: (v: 'today' | 'week' | 'month' | 'all') => void;
  isDark: boolean;
}

// ─── Vitals Mini Badge ───────────────────────────────────────────────
const VitalChip: React.FC<{ icon: React.ReactNode; label: string; value: string | number; color: string }> = ({ icon, label, value, color }) => (
  <Box sx={{ textAlign: 'center', minWidth: 48 }}>
    <Box sx={{ color, display: 'flex', justifyContent: 'center', mb: 0.3 }}>{icon}</Box>
    <Typography variant="caption" sx={{ fontWeight: 900, display: 'block', fontSize: '0.75rem', lineHeight: 1 }}>
      {value || '--'}
    </Typography>
    <Typography variant="caption" sx={{ fontSize: '0.58rem', color: 'text.secondary', fontWeight: 700 }}>
      {label}
    </Typography>
  </Box>
);

// ─── Status Dot ──────────────────────────────────────────────────────
const StatusColors = { normal: '#10b981', elevated: '#f59e0b', critical: '#ef4444' };
const StatusLabels = { normal: 'Normal', elevated: 'Elevated', critical: 'Critical' };

// ─── History Item ────────────────────────────────────────────────────
const HistoryItem: React.FC<{ record: VitalsHistoryRecord; isDark: boolean }> = React.memo(({ record, isDark }) => {
  const [expanded, setExpanded] = React.useState(false);

  const dateObj = new Date(record.recordedAt);
  const isToday = dateObj.toDateString() === new Date().toDateString();
  const dateLabel = isToday
    ? `Today, ${dateObj.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}`
    : dateObj.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  const statusColor = StatusColors[record.overallStatus];

  return (
    <Box sx={{
      borderRadius: 3,
      bgcolor: isDark ? 'rgba(255,255,255,0.025)' : '#fafafa',
      border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
      overflow: 'hidden',
      transition: 'box-shadow 0.2s',
      '&:hover': { boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 20px rgba(0,0,0,0.08)' },
    }}>
      {/* Timeline dot + header */}
      <Box
        onClick={() => setExpanded(e => !e)}
        sx={{ p: 2, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 2 }}
      >
        {/* Left accent */}
        <Box sx={{ width: 3, height: 40, borderRadius: 2, bgcolor: statusColor, flexShrink: 0 }} />

        {/* Date + recorded by */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: statusColor, display: 'block' }}>
            {dateLabel}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.3 }}>
            <PersonIcon sx={{ fontSize: 11, color: 'text.secondary' }} />
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.65rem' }}>
              {record.recordedBy}
            </Typography>
          </Box>
        </Box>

        {/* Key vitals snapshot */}
        <Stack direction="row" spacing={1.5} sx={{ flexShrink: 0 }}>
          {record.bp && record.bp !== '--' && (
            <VitalChip icon={<BloodtypeIcon sx={{ fontSize: 13 }} />} label="BP" value={record.bp} color="#ef4444" />
          )}
          {record.temp > 0 && (
            <VitalChip icon={<ThermostatIcon sx={{ fontSize: 13 }} />} label="Temp" value={`${record.temp}°`} color="#f59e0b" />
          )}
          {record.hr > 0 && (
            <VitalChip icon={<MonitorHeartIcon sx={{ fontSize: 13 }} />} label="HR" value={record.hr} color="#f97316" />
          )}
        </Stack>

        {/* Status + expand */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          <Chip
            label={StatusLabels[record.overallStatus]}
            size="small"
            sx={{
              height: 20, fontSize: '0.6rem', fontWeight: 800,
              bgcolor: `${statusColor}15`, color: statusColor,
              '& .MuiChip-label': { px: 0.8 }
            }}
          />
          <ExpandMoreIcon sx={{
            fontSize: 18, color: 'text.secondary',
            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
          }} />
        </Box>
      </Box>

      {/* Expanded full details */}
      <Collapse in={expanded}>
        <Divider sx={{ mx: 2, borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }} />
        <Box sx={{ p: 2, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2 }}>
          {[
            { label: 'Blood Pressure', value: record.bp || '--', unit: 'mmHg', color: '#ef4444', icon: <BloodtypeIcon sx={{ fontSize: 16 }} /> },
            { label: 'Heart Rate', value: record.hr || '--', unit: 'bpm', color: '#f97316', icon: <MonitorHeartIcon sx={{ fontSize: 16 }} /> },
            { label: 'Temperature', value: record.temp ? `${record.temp}°C` : '--', unit: '', color: '#f59e0b', icon: <ThermostatIcon sx={{ fontSize: 16 }} /> },
            { label: 'SpO₂', value: record.spo2 ? `${record.spo2}%` : '--', unit: '', color: '#06b6d4', icon: <WaterDropIcon sx={{ fontSize: 16 }} /> },
            { label: 'Resp. Rate', value: record.rr || '--', unit: 'bpm', color: '#10b981', icon: <AirIcon sx={{ fontSize: 16 }} /> },
            { label: 'Weight', value: record.weight ? `${record.weight}kg` : '--', unit: '', color: '#6366f1', icon: null },
            { label: 'Height', value: record.height ? `${record.height}cm` : '--', unit: '', color: '#6366f1', icon: null },
            { label: 'BMI', value: record.bmi ? record.bmi.toFixed(1) : '--', unit: '', color: '#8b5cf6', icon: null },
          ].map((item) => (
            <Box key={item.label} sx={{
              p: 1.5, borderRadius: 2,
              bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
              border: `1px solid ${item.color}20`,
            }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, fontSize: '0.6rem', display: 'block' }}>
                {item.label.toUpperCase()}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 900, color: item.color, fontSize: '1rem', lineHeight: 1.3 }}>
                {item.value}
              </Typography>
            </Box>
          ))}
        </Box>
        {record.notes && (
          <Box sx={{ mx: 2, mb: 2, p: 1.5, borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', borderLeft: '3px solid #6366f1' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 0.5 }}>NOTES</Typography>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>{record.notes}</Typography>
          </Box>
        )}
      </Collapse>
    </Box>
  );
});

// ─── Skeleton ────────────────────────────────────────────────────────
const HistorySkeleton: React.FC = () => (
  <Stack spacing={1.5}>
    {[...Array(4)].map((_, i) => (
      <Skeleton key={i} variant="rectangular" height={72} sx={{ borderRadius: 3 }} />
    ))}
  </Stack>
);

// ─── Main Component ──────────────────────────────────────────────────
export const VitalsHistoryPanel: React.FC<Props> = React.memo(({ history, loading, filter, onFilterChange, isDark }) => {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{
        p: 2.5, pb: 1.5,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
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
            sx={{
              fontSize: '0.75rem', borderRadius: 2,
              bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
              '& fieldset': { borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' },
            }}
          >
            <MenuItem value="today">Today</MenuItem>
            <MenuItem value="week">This Week</MenuItem>
            <MenuItem value="month">This Month</MenuItem>
            <MenuItem value="all">All Time</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Timeline */}
      <Box sx={{ p: 2 }}>
        {loading ? (
          <HistorySkeleton />
        ) : history.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center', opacity: 0.4 }}>
            <HistoryIcon sx={{ fontSize: 48, mb: 1.5, color: 'primary.main' }} />
            <Typography variant="body2" sx={{ fontWeight: 700 }}>No records yet</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              Save vitals to see the history here
            </Typography>
          </Box>
        ) : (
          <Stack spacing={1.5}>
            {history.map(record => (
              <HistoryItem key={record.id} record={record} isDark={isDark} />
            ))}
          </Stack>
        )}
      </Box>
    </Box>
  );
});

export default VitalsHistoryPanel;
