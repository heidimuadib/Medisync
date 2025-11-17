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
      sx={{
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        flex: 1,
        minHeight: 0,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>{patientName || 'Unnamed Patient'}</Typography>
          {relationshipText && (
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
              {relationshipText}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <IconButton onClick={onRefresh} color="primary" size="small">
            <RefreshIcon fontSize="small" />
          </IconButton>
          <Button variant="contained" startIcon={<AddIcon />} onClick={onAddVitals}>
            Record Vitals
          </Button>
        </Box>
      </Box>
      <Box sx={{ mt: 1 }}>
        <TextField
          placeholder="Search vitals by metric, value, or notes…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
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
        />
      </Box>
      {error ? (
        <Alert severity="error">{error}</Alert>
      ) : null}
      <Divider />
      {loading ? (
        <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <CircularProgress />
        </Box>
      ) : vitals.length === 0 ? (
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 1 }}>
          <MonitorHeartIcon sx={{ fontSize: 48, color: '#94a3b8' }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>No vitals recorded yet</Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            Click "Record Vitals" to capture the first set of measurements for this patient.
          </Typography>
        </Box>
      ) : filteredVitals.length === 0 ? (
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 1 }}>
          <MonitorHeartIcon sx={{ fontSize: 48, color: '#94a3b8' }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>No vitals match your search</Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            Try a different keyword or clear the search.
          </Typography>
        </Box>
      ) : (
        <Box sx={{ flex: 1, overflowY: 'auto', pr: 1, minHeight: 0 }}>
          {filteredVitals.map((vital) => {
            const recordedAt = vital.recorded_at || vital.created_at;
            const recordedDate = recordedAt ? new Date(recordedAt) : null;
            const formattedDate = recordedDate ? recordedDate.toLocaleString() : 'Unknown time';
            const relative = formatRelativeTime(recordedAt);
            const recorderName = [vital.recorded_by_first_name, vital.recorded_by_last_name]
              .filter(Boolean)
              .join(' ');

            return (
              <Paper key={vital.id} sx={{ p: 2.5, mb: 2, borderRadius: 2, border: '1px solid rgba(148,163,184,0.25)' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      Recorded {formattedDate}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                      {relative}
                    </Typography>
                  </Box>
                  {recorderName && (
                    <Typography variant="body2" sx={{ color: '#475569' }}>
                      By {recorderName}
                      {vital.recorded_by_role ? ` (${vital.recorded_by_role})` : ''}
                    </Typography>
                  )}
                </Box>
                <Divider sx={{ my: 1.5 }} />
                <Grid container spacing={2}>
                  {vitalsMetricRows(vital).map((metric: VitalsMetricRow) => (
                    <Grid key={metric.label} item xs={12} sm={6} md={4}>
                      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                        <Box sx={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          bgcolor: 'rgba(59,130,246,0.08)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          {metric.icon}
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                            {metric.label}
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            {metric.value}
                            {metric.unit ? ` ${metric.unit}` : ''}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
                {vital.notes ? (
                  <Box sx={{ mt: 2.5, p: 2, borderRadius: 2, bgcolor: 'rgba(148,163,184,0.12)' }}>
                    <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Notes
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 0.5, color: '#1f2937' }}>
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
