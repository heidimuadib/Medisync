import React from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';

import { AdminPatientVital, AdminVitalsPatient } from '../../../services/adminVitals.service';
import { formatRelativeTime, vitalsMetricRows, VitalsMetricRow } from '../vitalsUtils';
import { getPatientDisplayName, getPatientRelationshipLabel } from '../utils';

export interface VitalsHistoryPanelProps {
  patient: AdminVitalsPatient | undefined;
  vitals: AdminPatientVital[];
  loading: boolean;
  error: string | null;
  onAddVitals: () => void;
  onRefresh: () => void;
}

export default function VitalsHistoryPanel({
  patient,
  vitals,
  loading,
  error,
  onAddVitals,
  onRefresh,
}: VitalsHistoryPanelProps) {
  const [search, setSearch] = React.useState('');

  const filteredVitals = React.useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return vitals;
    const dateTokens = (value?: string | null) => {
      if (!value) return [] as string[];
      const d = new Date(value);
      if (isNaN(d.getTime())) return [] as string[];
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const m = String(d.getMonth() + 1);
      const dd = String(d.getDate()).padStart(2, '0');
      const d1 = String(d.getDate());
      const yyyy = d.getFullYear();
      const shortMonth = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(d); // Nov
      const longMonth = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(d); // November
      return [
        `${mm}/${dd}/${yyyy}`, // 11/16/2025
        `${m}/${d1}/${yyyy}`,  // 11/6/2025
        `${shortMonth} ${d1}, ${yyyy}`, // Nov 16, 2025
        `${shortMonth} ${d1} ${yyyy}`,  // Nov 16 2025
        `${longMonth} ${d1}, ${yyyy}`,  // November 16, 2025
        `${longMonth} ${d1} ${yyyy}`,   // November 16 2025
        `${yyyy}-${mm}-${dd}`,          // 2025-11-16
      ].map((s) => s.toLowerCase());
    };
    return vitals.filter((v) => {
      const tokens = [
        v.notes,
        v.recorded_by_first_name,
        v.recorded_by_last_name,
        // raw timestamps
        v.recorded_at,
        v.created_at,
        v.updated_at,
        v.weight_kg,
        v.height_cm,
        v.systolic_bp,
        v.diastolic_bp,
        v.temperature_c,
        v.heart_rate_bpm,
        v.respiratory_rate_bpm,
        v.oxygen_saturation_pct,
      ]
        .map((x) => (x == null ? '' : String(x)));

      // Add friendly date formats for search
      dateTokens(v.recorded_at).forEach((s) => tokens.push(s));
      dateTokens(v.created_at).forEach((s) => tokens.push(s));
      dateTokens(v.updated_at).forEach((s) => tokens.push(s));

      const blob = tokens.join(' ').toLowerCase();
      return blob.includes(term);
    });
  }, [vitals, search]);

  if (!patient) {
    return (
      <Paper sx={{ p: 4, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 0 }}>
        <Box textAlign="center">
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            Select a patient to view vitals
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            Choose a patient from the list to view recorded vitals and add new measurements.
          </Typography>
        </Box>
      </Paper>
    );
  }

  const patientName = getPatientDisplayName(patient);
  const relationshipText = getPatientRelationshipLabel(patient);

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '32px',
        border: '1px solid rgba(255, 255, 255, 0.4)',
        background: 'rgba(255, 255, 255, 0.3)',
        backdropFilter: 'blur(24px)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.05)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a' }}>
            {patientName ? `${patientName}'s Vitals` : 'Vitals History'}
          </Typography>
          {relationshipText && (
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500, mt: 0.5 }}>
              {relationshipText}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <IconButton
            onClick={onRefresh}
            size="small"
            sx={{
              bgcolor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(4px)',
              border: '1px solid rgba(255, 255, 255, 0.6)',
              borderRadius: '12px',
              transition: 'all 0.2s',
              '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.8)', borderColor: '#cbd5e1' }
            }}
          >
            <RefreshIcon fontSize="small" sx={{ color: '#64748b' }} />
          </IconButton>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onAddVitals}
            sx={{
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
              textTransform: 'none',
              fontWeight: 700,
              px: 3,
              py: 1,
              border: '1px solid rgba(255, 255, 255, 0.2)',
              '&:hover': {
                boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4)',
                transform: 'translateY(-1px)'
              }
            }}
          >
            Record Vitals
          </Button>
        </Box>
      </Box>

      <Divider sx={{ mb: 3, borderColor: 'rgba(255, 255, 255, 0.4)' }} />

      <Box sx={{ mb: 3 }}>
        <TextField
          placeholder="Search vitals by metric, value, or notes…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: '#94a3b8' }} />
              </InputAdornment>
            ),
            endAdornment: search ? (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setSearch('')}>
                  <ClearIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : undefined,
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '20px',
              bgcolor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              border: '1px solid rgba(255,255,255,0.6)',
              transition: 'all 0.3s ease',
              '& fieldset': { border: 'none' },
              '&:hover': {
                bgcolor: 'rgba(255, 255, 255, 0.7)',
                boxShadow: '0 6px 16px rgba(0,0,0,0.06)',
              },
              '&.Mui-focused': {
                bgcolor: 'rgba(255, 255, 255, 0.9)',
                boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.5)',
              },
            }
          }}
        />
      </Box>

      {error ? (
        <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>{error}</Alert>
      ) : null}

      {loading ? (
        <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <CircularProgress />
        </Box>
      ) : vitals.length === 0 ? (
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 2, opacity: 0.7 }}>
          <Box sx={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(241, 245, 249, 0.8) 0%, rgba(241, 245, 249, 0.4) 100%)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.6)'
          }}>
            <MonitorHeartIcon sx={{ fontSize: 40, color: '#94a3b8' }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>No vitals recorded yet</Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Click "Record Vitals" to capture the first set of measurements.
            </Typography>
          </Box>
        </Box>
      ) : filteredVitals.length === 0 ? (
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 2 }}>
          <Box sx={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            bgcolor: 'rgba(59, 130, 246, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <SearchIcon sx={{ fontSize: 40, color: '#3b82f6' }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>No vitals match your search</Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Try a different keyword or clear the search.
            </Typography>
          </Box>
        </Box>
      ) : (
        <Box sx={{
          flex: 1,
          overflowY: 'auto',
          pr: 1,
          mx: -1,
          px: 1,
          minHeight: 0,
          '&::-webkit-scrollbar': { display: 'none' },
          scrollbarWidth: 'none',
          msOverflowStyle: 'none'
        }}>
          {filteredVitals.map((vital) => {
            const recordedAt = vital.recorded_at || vital.created_at;
            const recordedDate = recordedAt ? new Date(recordedAt) : null;
            const formattedDate = recordedDate ? recordedDate.toLocaleString() : 'Unknown time';
            const relative = formatRelativeTime(recordedAt);
            const recorderName = [vital.recorded_by_first_name, vital.recorded_by_last_name]
              .filter(Boolean)
              .join(' ');

            return (
              <Paper
                key={vital.id}
                elevation={0}
                sx={{
                  p: 3,
                  mb: 2.5,
                  borderRadius: '24px',
                  border: '1px solid rgba(255, 255, 255, 0.6)',
                  bgcolor: 'rgba(255, 255, 255, 0.5)',
                  backdropFilter: 'blur(12px)',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.02)',
                  '&:hover': {
                    boxShadow: '0 20px 40px -5px rgba(0, 0, 0, 0.05)',
                    transform: 'translateY(-4px) scale(1.005)',
                    borderColor: 'rgba(59, 130, 246, 0.4)',
                    bgcolor: 'rgba(255, 255, 255, 0.8)',
                  }
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b' }}>
                      Recorded {formattedDate}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                      {relative}
                    </Typography>
                  </Box>
                  {recorderName && (
                    <Typography variant="body2" sx={{ color: '#64748b', bgcolor: 'rgba(255, 255, 255, 0.5)', px: 1.5, py: 0.5, borderRadius: '12px', height: 'fit-content', border: '1px solid rgba(226, 232, 240, 0.8)' }}>
                      By {recorderName}
                      {vital.recorded_by_role ? ` (${vital.recorded_by_role})` : ''}
                    </Typography>
                  )}
                </Box>

                <Grid container spacing={2}>
                  {vitalsMetricRows(vital).map((metric: VitalsMetricRow) => (
                    <Grid key={metric.label} item xs={12} sm={6} md={4}>
                      <Box sx={{
                        display: 'flex',
                        gap: 2,
                        alignItems: 'center',
                        p: 1.5,
                        borderRadius: '16px',
                        bgcolor: 'rgba(255, 255, 255, 0.4)',
                        border: '1px solid rgba(255, 255, 255, 0.6)',
                        transition: 'all 0.2s',
                        '&:hover': {
                          bgcolor: 'rgba(255, 255, 255, 0.8)',
                          transform: 'translateY(-1px)',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
                        }
                      }}>
                        <Box sx={{
                          width: 44,
                          height: 44,
                          borderRadius: '14px',
                          background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#3b82f6',
                          boxShadow: '0 2px 8px rgba(59, 130, 246, 0.15)'
                        }}>
                          {metric.icon}
                        </Box>
                        <Box>
                          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                            {metric.label}
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1.2 }}>
                            {metric.value}
                            {metric.unit ? <Typography component="span" variant="caption" sx={{ ml: 0.5, color: '#94a3b8', fontWeight: 600 }}>{metric.unit}</Typography> : ''}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
                {vital.notes ? (
                  <Box sx={{ mt: 2.5, p: 2, borderRadius: '16px', bgcolor: 'rgba(248, 250, 252, 0.6)', border: '1px solid rgba(226, 232, 240, 0.8)' }}>
                    <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 1 }}>
                      Notes
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 0.5, color: '#334155', lineHeight: 1.6 }}>
                      {vital.notes}
                    </Typography>
                  </Box>
                ) : null}
              </Paper>
            );
          })}
        </Box>
      )}
    </Paper>
  );
}
