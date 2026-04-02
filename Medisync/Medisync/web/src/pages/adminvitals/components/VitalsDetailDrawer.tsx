import React from 'react';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Drawer,
  IconButton,
  Divider,
  Stack,
  Chip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import PersonIcon from '@mui/icons-material/Person';
import HistoryEduIcon from '@mui/icons-material/HistoryEdu';
import HistoryIcon from '@mui/icons-material/History';
import InfoIcon from '@mui/icons-material/Info';

import { AdminPatientVital } from '../../../services/adminVitals.service';
import { vitalsMetricRows, VitalsMetricRow } from '../vitalsUtils';

interface VitalsDetailDrawerProps {
  open: boolean;
  onClose: () => void;
  vital: AdminPatientVital | null;
}

export default function VitalsDetailDrawer({ open, onClose, vital }: VitalsDetailDrawerProps) {
  if (!vital) return null;

  const recordedAt = vital.recorded_at || vital.created_at;
  const recordedDate = new Date(recordedAt);
  const recorderName = [vital.recorded_by_first_name, vital.recorded_by_last_name]
    .filter(Boolean)
    .join(' ');

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: { 
          width: { xs: '100%', sm: 500 },
          bgcolor: '#f8fafc',
          borderLeft: '1px solid #e2e8f0',
          boxShadow: '-20px 0 60px rgba(0,0,0,0.1)'
        }
      }}
    >
      <Box sx={{ p: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Box sx={{ 
          p: 3, 
          background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
          color: 'white',
          position: 'relative'
        }}>
          <IconButton 
            onClick={onClose} 
            sx={{ position: 'absolute', right: 16, top: 16, color: 'white', bgcolor: 'rgba(255,255,255,0.1)', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' } }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
          
          <Typography variant="overline" sx={{ opacity: 0.8, fontWeight: 700, letterSpacing: '0.1em' }}>
            Detailed Audit View
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5 }}>
            Vitals Report
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.7, mt: 0.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <CalendarTodayIcon sx={{ fontSize: 14 }} /> {recordedDate.toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}
          </Typography>
        </Box>

        <Box sx={{ p: 4, flex: 1, overflowY: 'auto' }}>
          {/* Metadata Section */}
          <Stack spacing={2} sx={{ mb: 4 }}>
            <Paper elevation={0} sx={{ p: 2, borderRadius: '16px', bgcolor: 'white', border: '1px solid #e2e8f0' }}>
              <Stack spacing={2}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <AvatarBox icon={<PersonIcon />} color="#3b82f6" />
                  <Box>
                    <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block' }}>RECORDED BY</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: '#1e293b' }}>
                      {recorderName || 'N/A'}
                      {vital.recorded_by_role && (
                        <Chip label={vital.recorded_by_role} size="small" sx={{ ml: 1, height: 20, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#f1f5f9' }} />
                      )}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <AvatarBox icon={<HistoryEduIcon />} color="#8b5cf6" />
                  <Box>
                    <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block' }}>LINKED MEDICAL RECORD</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: '#1e293b' }}>
                      {/* Case linking info would go here if available in the vital object */}
                      No medical record linked
                    </Typography>
                  </Box>
                </Box>
              </Stack>
            </Paper>
          </Stack>

          {/* Vitals Grid */}
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <InfoIcon sx={{ color: '#3b82f6', fontSize: 20 }} /> Measurements
          </Typography>

          <Grid container spacing={2}>
            {vitalsMetricRows(vital).map((metric: VitalsMetricRow) => (
              <Grid key={metric.label} item xs={6}>
                <Paper elevation={0} sx={{ 
                  p: 2, 
                  borderRadius: '16px', 
                  bgcolor: 'white', 
                  border: '1px solid #e2e8f0',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center'
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                    <Box sx={{ color: '#64748b', display: 'flex' }}>{metric.icon}</Box>
                    <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                      {metric.label}
                    </Typography>
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', ml: 4 }}>
                    {metric.value}
                    {metric.unit && <Typography component="span" variant="caption" sx={{ ml: 0.5, color: '#94a3b8', fontWeight: 700 }}>{metric.unit}</Typography>}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* Notes Section */}
          {vital.notes && (
            <Box sx={{ mt: 4 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b', mb: 2 }}>Clinical Notes</Typography>
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: '16px', bgcolor: '#fff', border: '1px solid #e2e8f0', lineBreak: 'anywhere' }}>
                <Typography variant="body2" sx={{ color: '#334155', lineHeight: 1.6 }}>
                  {vital.notes}
                </Typography>
              </Paper>
            </Box>
          )}

          {/* Audit Metadata */}
          <Box sx={{ mt: 6, p: 2, borderRadius: '16px', bgcolor: 'rgba(226, 232, 240, 0.4)', border: '1px dashed #cbd5e1' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: '#64748b' }}>
              <HistoryIcon fontSize="small" />
              <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase' }}>Audit Metadata</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>CREATED AT</Typography>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>{new Date(vital.created_at).toLocaleString()}</Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>LAST UPDATED</Typography>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>{new Date(vital.updated_at).toLocaleString()}</Typography>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Drawer>
  );
}

function AvatarBox({ icon, color }: { icon: React.ReactNode, color: string }) {
  return (
    <Box sx={{ 
      width: 40, 
      height: 40, 
      borderRadius: '12px', 
      bgcolor: `${color}15`, 
      color: color, 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center' 
    }}>
      {icon}
    </Box>
  );
}
