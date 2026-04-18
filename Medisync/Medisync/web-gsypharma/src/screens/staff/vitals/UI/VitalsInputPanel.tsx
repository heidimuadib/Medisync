import React from 'react';
import {
  Box, Typography, TextField, Button, Grid, Chip,
  Avatar, InputAdornment, CircularProgress
} from '@mui/material';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import AirIcon from '@mui/icons-material/Air';
import BloodtypeIcon from '@mui/icons-material/Bloodtype';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import ScaleIcon from '@mui/icons-material/Scale';
import HeightIcon from '@mui/icons-material/Height';
import CalculateIcon from '@mui/icons-material/Calculate';
import SaveIcon from '@mui/icons-material/Save';
import ClearAllIcon from '@mui/icons-material/ClearAll';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { type VitalsForm, type VitalsPatient, type VitalStatus, getVitalStatus } from '../brain/useVitalsState';


interface Props {
  patient: VitalsPatient | null;
  form: VitalsForm;
  bmi: string;
  bmiStatus: VitalStatus;
  onChange: (field: keyof VitalsForm, value: string) => void;
  onSave: () => void;
  onClear: () => void;
  saving: boolean;
  isDark: boolean;
}

// ─── Status Badge ────────────────────────────────────────────────────
const StatusBadge: React.FC<{ status: VitalStatus }> = ({ status }) => (
  <Chip
    label={status.label}
    size="small"
    sx={{
      height: 20, fontSize: '0.6rem', fontWeight: 800,
      bgcolor: `${status.color}20`,
      color: status.color,
      border: `1px solid ${status.color}40`,
      '& .MuiChip-label': { px: 1 },
    }}
  />
);

// ─── Vitals Input Field ──────────────────────────────────────────────
interface VitalsFieldProps {
  label: string;
  field: keyof VitalsForm;
  placeholder: string;
  hint: string;
  icon: React.ReactNode;
  status: VitalStatus;
  value: string;
  unit: string;
  onChange: (field: keyof VitalsForm, value: string) => void;
  isDark: boolean;
  readOnly?: boolean;
}

const VitalsField: React.FC<VitalsFieldProps> = React.memo(({
  label, field, placeholder, hint, icon, status, value, unit, onChange, isDark, readOnly
}) => {

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 0.3 }}>
          {label}
        </Typography>
        <StatusBadge status={status} />
      </Box>
      <TextField
        fullWidth
        size="small"
        placeholder={placeholder}
        value={readOnly ? value || '' : value}
        onChange={readOnly ? undefined : (e) => onChange(field, e.target.value)}
        slotProps={{
          htmlInput: { readOnly },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Box sx={{ color: status.label !== '--' ? status.color : 'text.secondary', display: 'flex' }}>
                  {icon}
                </Box>
              </InputAdornment>
            ),
            endAdornment: unit ? (
              <InputAdornment position="end">
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                  {unit}
                </Typography>
              </InputAdornment>
            ) : undefined,
          }
        }}
      />
      <Typography variant="caption" sx={{
        color: status.color,
        fontWeight: 700,
        opacity: status.label === '--' ? 0.4 : 1,
        fontSize: '0.65rem',
        mt: 0.5,
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        transition: 'all 0.3s ease'
      }}>
        {status.label !== '--' && (
          <Box sx={{ 
            width: 6, height: 6, borderRadius: '50%', 
            bgcolor: 'currentColor', flexShrink: 0 
          }} />
        )}
        {hint}
      </Typography>
    </Box>
  );
});

// ─── Main Component ──────────────────────────────────────────────────
export const VitalsInputPanel: React.FC<Props> = React.memo(({
  patient, form, bmi, bmiStatus, onChange, onSave, onClear, saving, isDark
}) => {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' });

  if (!patient) {
    return (
      <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 6 }}>
        <Box sx={{ textAlign: 'center', opacity: 0.4 }}>
          <MonitorHeartIcon sx={{ fontSize: 64, mb: 2, color: 'primary.main' }} />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>Select a patient</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Choose a patient from the left panel to start recording vitals
          </Typography>
        </Box>
      </Box>
    );
  }

  const bpStatus = getVitalStatus.bp(form.bp);
  const hrStatus = getVitalStatus.hr(form.hr);
  const rrStatus = getVitalStatus.rr(form.rr);
  const tempStatus = getVitalStatus.temp(form.temp);
  const spo2Status = getVitalStatus.spo2(form.spo2);
  const weightStatus: VitalStatus = { label: '--', color: isDark ? '#94a3b8' : '#64748b' };
  const heightStatus: VitalStatus = { label: '--', color: isDark ? '#94a3b8' : '#64748b' };

  // Calculate Progress
  const requiredFields = ['bp', 'hr', 'temp', 'rr', 'spo2'];
  const filledFields = requiredFields.filter(f => !!(form as any)[f]).length;
  const progress = (filledFields / requiredFields.length) * 100;

  const handleBPChange = (val: string) => {
    // Auto-format BP: 12080 -> 120/80
    let cleaned = val.replace(/[^\d/]/g, '');
    if (cleaned.length === 3 && !cleaned.includes('/') && val.length > form.bp.length) {
      cleaned += '/';
    }
    onChange('bp', cleaned);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {/* Patient Header Card — More compact */}
      <Box sx={{
        px: 3, py: 1.5,
        background: isDark
          ? 'linear-gradient(135deg, rgba(59,130,246,0.12) 0%, rgba(139,92,246,0.08) 100%)'
          : 'linear-gradient(135deg, rgba(59,130,246,0.06) 0%, rgba(139,92,246,0.03) 100%)',
        borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{
              width: 40, height: 40, fontSize: '0.85rem', fontWeight: 900,
              bgcolor: 'primary.main', color: '#fff',
            }}>
              {patient?.avatarInitials || 'P'}
            </Avatar>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.1 }}>
                {patient?.name || 'No Patient Selected'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                {patient ? `${patient.ticketNumber} · ${patient.age} yrs · ${patient.gender}` : 'Select a patient from the list to start'}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, justifyContent: 'flex-end', color: 'text.secondary' }}>
              <AccessTimeIcon sx={{ fontSize: 12 }} />
              <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.7rem' }}>{timeStr}</Typography>
            </Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', opacity: 0.7, fontSize: '0.65rem', display: 'block' }}>
              {dateStr}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Vitals Form */}
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
          <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, display: 'block' }}>
            Clinical Parameters
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: progress === 100 ? 'success.main' : 'text.secondary' }}>
              {Math.round(progress)}% Complete
            </Typography>
            <Box sx={{ width: 60, height: 4, bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderRadius: 2, overflow: 'hidden' }}>
              <Box sx={{
                width: `${progress}%`, height: '100%',
                bgcolor: progress === 100 ? 'success.main' : 'primary.main',
                transition: 'width 0.4s ease, background-color 0.4s ease'
              }} />
            </Box>
          </Box>
        </Box>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <VitalsField
              label="Blood Pressure" field="bp" placeholder="120/80" unit="mmHg"
              hint={bpStatus.label !== '--' ? `Status: ${bpStatus.label}` : "Normal: 90–120 / 60–80"}
              icon={<BloodtypeIcon sx={{ fontSize: 16 }} />}
              status={bpStatus} value={form.bp}
              onChange={(f, v) => handleBPChange(v)}
              isDark={isDark}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <VitalsField
              label="Heart Rate" field="hr" placeholder="72" unit="bpm"
              hint="Normal: 60–100 bpm"
              icon={<MonitorHeartIcon sx={{ fontSize: 16 }} />}
              status={hrStatus} value={form.hr} onChange={onChange} isDark={isDark}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <VitalsField
              label="Temperature" field="temp" placeholder="36.5" unit="°C"
              hint="Normal: 36.1–37.2 °C"
              icon={<ThermostatIcon sx={{ fontSize: 16 }} />}
              status={tempStatus} value={form.temp} onChange={onChange} isDark={isDark}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <VitalsField
              label="Respiratory Rate" field="rr" placeholder="16" unit="bpm"
              hint="Normal: 12–20 breaths/min"
              icon={<AirIcon sx={{ fontSize: 16 }} />}
              status={rrStatus} value={form.rr} onChange={onChange} isDark={isDark}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <VitalsField
              label="Oxygen Saturation" field="spo2" placeholder="98" unit="%"
              hint="Normal: ≥ 95%"
              icon={<WaterDropIcon sx={{ fontSize: 16 }} />}
              status={spo2Status} value={form.spo2} onChange={onChange} isDark={isDark}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
              <VitalsField
                label="Weight" field="weight" placeholder="65" unit="kg"
                hint="" icon={<ScaleIcon sx={{ fontSize: 16 }} />}
                status={weightStatus} value={form.weight} onChange={onChange} isDark={isDark}
              />
              <VitalsField
                label="Height" field="height" placeholder="165" unit="cm"
                hint="" icon={<HeightIcon sx={{ fontSize: 16 }} />}
                status={heightStatus} value={form.height} onChange={onChange} isDark={isDark}
              />
            </Box>
          </Grid>

          {/* BMI auto-calculated */}
          {(form.weight || form.height) && (
            <Grid size={{ xs: 12, sm: 4 }}>
              <Box sx={{
                p: 1.5, borderRadius: 3, display: 'flex', alignItems: 'center', gap: 1.5,
                bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                border: `1px solid ${bmiStatus.color}30`,
                height: '100%',
                boxSizing: 'border-box'
              }}>
                <CalculateIcon sx={{ color: bmiStatus.color, fontSize: 18 }} />
                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, fontSize: '0.65rem' }}>BMI (Auto)</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 900, color: bmiStatus.color, lineHeight: 1 }}>
                    {bmi || '--'}
                  </Typography>
                </Box>
                <StatusBadge status={bmiStatus} />
              </Box>
            </Grid>
          )}

          {/* Notes */}
          <Grid size={{ xs: 12, sm: 8 }}>
            <TextField
              fullWidth multiline rows={1}
              placeholder="Notes/Observations..."
              value={form.notes}
              onChange={(e) => onChange('notes', e.target.value)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 3,
                  bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                  fontSize: '0.85rem'
                }
              }}
              label="Notes (Optional)"
            />
          </Grid>
        </Grid>
      </Box>

      {/* Action Footer */}
      <Box sx={{
        p: 2.5, pt: 2,
        borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
        display: 'flex', gap: 2,
      }}>
        <Button
          variant="contained"
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
          onClick={onSave}
          disabled={saving}
          fullWidth
          sx={{
            py: 1.4, borderRadius: 3, fontWeight: 900, fontSize: '0.9rem',
            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
            boxShadow: '0 4px 20px rgba(59,130,246,0.4)',
            '&:hover': { boxShadow: '0 6px 28px rgba(59,130,246,0.55)', transform: 'translateY(-1px)' },
            transition: 'all 0.2s ease',
          }}
        >
          {saving ? 'Saving...' : 'Save Vitals'}
        </Button>
        <Button
          variant="outlined"
          startIcon={<ClearAllIcon />}
          onClick={onClear}
          disabled={saving}
          sx={{
            py: 1.4, borderRadius: 3, fontWeight: 700, minWidth: 100,
            borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)',
            '&:hover': { borderColor: 'error.main', color: 'error.main' },
          }}
        >
          Clear
        </Button>
      </Box>
    </Box>
  );
});

export default VitalsInputPanel;
