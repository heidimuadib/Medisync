import React from 'react';
import {
  Alert,
  Box,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  TextField,
  Typography,
  Stack,
  Chip,
  Button,
} from '@mui/material';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import HistoryIcon from '@mui/icons-material/History';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import DeviceThermostatIcon from '@mui/icons-material/DeviceThermostat';
import FavoriteIcon from '@mui/icons-material/Favorite';
import BloodtypeIcon from '@mui/icons-material/Bloodtype';

import { AdminPatientVital, AdminVitalsPatient } from '../../../services/adminVitals.service';
import { formatRelativeTime, vitalsMetricRows, VitalsMetricRow } from '../vitalsUtils';
import { getPatientDisplayName, getPatientRelationshipLabel } from '../utils';
import VitalsDetailDrawer from './VitalsDetailDrawer';

export interface VitalsHistoryPanelProps {
  patient: AdminVitalsPatient | undefined;
  vitals: AdminPatientVital[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export default function VitalsHistoryPanel({
  patient,
  vitals,
  loading,
  error,
  onRefresh,
}: VitalsHistoryPanelProps) {
  const [search, setSearch] = React.useState('');
  const [selectedVital, setSelectedVital] = React.useState<AdminPatientVital | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const filteredVitals = React.useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return vitals;
    return vitals.filter((v) => {
      const tokens = [v.notes, v.recorded_by_first_name, v.recorded_by_last_name].map(x => String(x || '').toLowerCase());
      return tokens.some(t => t.includes(term));
    });
  }, [vitals, search]);

  const latestVital = vitals.length > 0 ? vitals[0] : null;
  const historicalVitals = filteredVitals; // We show all in history but highlight latest separately

  if (!patient) {
    return (
      <Paper sx={{ p: 4, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 0, borderRadius: '32px' }}>
        <Box textAlign="center">
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>Select a patient to view vitals</Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>Choose a patient from the list to view measurement history.</Typography>
        </Box>
      </Paper>
    );
  }

  const handleOpenDetail = (vital: AdminPatientVital) => {
    setSelectedVital(vital);
    setDrawerOpen(true);
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 3, minHeight: 0 }}>
      {/* Latest Vitals Card - TOP PRIORITY */}
      {latestVital && (
        <Paper elevation={0} sx={{ 
          p: 3, 
          borderRadius: '32px', 
          background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
          border: '1px solid #e2e8f0',
          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)'
        }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
            <Box>
              <Typography variant="overline" sx={{ color: '#3b82f6', fontWeight: 800, letterSpacing: '0.1em' }}>MOST RECENT SUMMARY</Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>Latest Measurements</Typography>
            </Box>
            <Box sx={{ textAlign: 'right' }}>
              <Chip 
                icon={<RefreshIcon />} 
                label={`Captured ${formatRelativeTime(latestVital.recorded_at || latestVital.created_at)}`} 
                onClick={onRefresh}
                sx={{ bgcolor: '#eff6ff', color: '#3b82f6', fontWeight: 700, borderRadius: '12px' }}
              />
            </Box>
          </Box>

          <Grid container spacing={2}>
            <VitalsSummaryItem 
              label="BP" 
              value={latestVital.systolic_bp && latestVital.diastolic_bp ? `${latestVital.systolic_bp}/${latestVital.diastolic_bp}` : 'N/A'} 
              unit="mmHg" 
              icon={<MonitorHeartIcon />} 
              color="#ef4444" 
              status={latestVital.systolic_bp && latestVital.systolic_bp > 140 ? 'Elevated' : 'Normal'}
            />
            <VitalsSummaryItem 
              label="Temp" 
              value={latestVital.temperature_c ?? 'N/A'} 
              unit="°C" 
              icon={<DeviceThermostatIcon />} 
              color="#f59e0b" 
              status={latestVital.temperature_c && latestVital.temperature_c > 37.5 ? 'Fever' : 'Normal'}
            />
            <VitalsSummaryItem 
              label="BPM" 
              value={latestVital.heart_rate_bpm ?? 'N/A'} 
              unit="bpm" 
              icon={<FavoriteIcon />} 
              color="#ec4899" 
            />
            <VitalsSummaryItem 
              label="Glucose" 
              value={latestVital.blood_glucose ?? 'N/A'} 
              unit="mg/dL" 
              icon={<BloodtypeIcon />} 
              color="#8b5cf6" 
            />
          </Grid>
          
          <Divider sx={{ my: 2.5, opacity: 0.5 }} />
          
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Box>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, display: 'block' }}>RECORDED BY</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#475569' }}>
                  Dr. {[latestVital.recorded_by_first_name, latestVital.recorded_by_last_name].filter(Boolean).join(' ') || 'Staff'}
                </Typography>
              </Box>
            </Box>
            <Button 
              variant="text" 
              endIcon={<ArrowForwardIosIcon sx={{ fontSize: '10px !important' }} />}
              onClick={() => handleOpenDetail(latestVital)}
              sx={{ fontWeight: 800, textTransform: 'none', borderRadius: '12px' }}
            >
              Full Details
            </Button>
          </Box>
        </Paper>
      )}

      {/* Vitals History Timeline */}
      <Paper elevation={0} sx={{ 
        flex: 1, 
        p: 3, 
        borderRadius: '32px', 
        border: '1px solid #e2e8f0', 
        display: 'flex', 
        flexDirection: 'column',
        minHeight: 0,
        overflow: 'hidden'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <HistoryIcon sx={{ color: '#64748b' }} />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>Vitals Audit Trail</Typography>
          <Box sx={{ flex: 1 }} />
          <TextField
            placeholder="Search history..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: <SearchIcon fontSize="small" sx={{ color: '#94a3b8', mr: 1 }} />,
              endAdornment: search && <IconButton size="small" onClick={() => setSearch('')}><ClearIcon fontSize="small" /></IconButton>
            }}
            sx={{ width: 240, '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
          />
        </Box>

        {loading ? (
          <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}><CircularProgress /></Box>
        ) : historicalVitals.length === 0 ? (
          <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', opacity: 0.5 }}>
            <Typography>No historical data recorded</Typography>
          </Box>
        ) : (
          <Box sx={{ 
            flex: 1, 
            overflowY: 'auto', 
            mx: -2, 
            px: 2,
            '&::-webkit-scrollbar': { display: 'none' }
          }}>
            <Stack spacing={1.5}>
              {historicalVitals.map((vital) => (
                <HistoryRow key={vital.id} vital={vital} onClick={() => handleOpenDetail(vital)} />
              ))}
            </Stack>
          </Box>
        )}
      </Paper>

      <VitalsDetailDrawer 
        open={drawerOpen} 
        onClose={() => setDrawerOpen(false)} 
        vital={selectedVital} 
      />
    </Box>
  );
}

function VitalsSummaryItem({ label, value, unit, icon, color, status, trend }: { label: string, value: string | number, unit: string, icon: React.ReactNode, color: string, status?: string, trend?: 'up' | 'down' }) {
  return (
    <Grid item xs={6} sm={3}>
      <Box sx={{ 
        p: 2.5, 
        borderRadius: '24px', 
        bgcolor: '#fff', 
        border: '1px solid #f1f5f9', 
        display: 'flex', 
        flexDirection: 'column', 
        gap: 1.5,
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 12px 20px -5px rgba(0,0,0,0.05)',
          borderColor: color + '40'
        }
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ p: 1, borderRadius: '12px', bgcolor: `${color}10`, color: color, display: 'flex' }}>{icon}</Box>
          {status && (
            <Chip 
              label={status} 
              size="small" 
              sx={{ 
                height: 20, 
                fontSize: '0.65rem', 
                fontWeight: 800, 
                bgcolor: status === 'Normal' ? '#ecfdf5' : '#fff1f2', 
                color: status === 'Normal' ? '#059669' : '#e11d48',
                border: `1px solid ${status === 'Normal' ? '#10b98120' : '#f43f5e20'}`
              }} 
            />
          )}
        </Box>
        
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</Typography>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, mt: 0.5 }}>
            <Typography variant="h4" sx={{ fontWeight: 900, color: '#1e293b', letterSpacing: '-0.02em' }}>{value}</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#94a3b8' }}>{unit}</Typography>
          </Box>
        </Box>
      </Box>
    </Grid>
  );
}

function HistoryRow({ vital, onClick }: { vital: AdminPatientVital, onClick: () => void }) {
  const recordedAt = vital.recorded_at || vital.created_at;
  const dateObj = new Date(recordedAt);
  const recorderName = [vital.recorded_by_first_name, vital.recorded_by_last_name].filter(Boolean).join(' ') || 'Staff';

  return (
    <Paper 
      onClick={onClick}
      elevation={0} 
      sx={{ 
        p: 2.5, 
        borderRadius: '24px', 
        border: '1px solid #f1f5f9', 
        cursor: 'pointer',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        bgcolor: '#fff',
        '&:hover': { 
          bgcolor: '#f8fafc', 
          borderColor: '#3b82f640', 
          transform: 'scale(1.01) translateX(8px)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
        }
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
        {/* Date Marker */}
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          minWidth: 60,
          p: 1.5,
          borderRadius: '16px',
          bgcolor: '#f8fafc',
          border: '1px solid #e2e8f0'
        }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: '#334155', textTransform: 'uppercase' }}>
            {dateObj.toLocaleString('en-US', { month: 'short' })}
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 900, color: '#1e293b', lineHeight: 1 }}>
            {dateObj.getDate()}
          </Typography>
        </Box>

        {/* Content */}
        <Box sx={{ flex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b' }}>
              {vital.systolic_bp}/{vital.diastolic_bp} <Typography component="span" variant="caption" sx={{ fontWeight: 700, color: '#94a3b8' }}>mmHg</Typography>
            </Typography>
            <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: '#cbd5e1' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b' }}>
              {vital.temperature_c}°C
            </Typography>
            <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: '#cbd5e1' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b' }}>
              {vital.heart_rate_bpm} <Typography component="span" variant="caption" sx={{ fontWeight: 700, color: '#94a3b8' }}>bpm</Typography>
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
              Recorded {dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • By Dr. {recorderName}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ 
          width: 32, 
          height: 32, 
          borderRadius: '10px', 
          bgcolor: '#f1f5f9', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          color: '#3b82f6',
          transition: 'all 0.2s'
        }}>
          <ArrowForwardIosIcon sx={{ fontSize: 12 }} />
        </Box>
      </Box>
    </Paper>
  );
}
