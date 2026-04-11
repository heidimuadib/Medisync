import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Button,
  Avatar,
  Chip,
  Stack,
  IconButton,
  Divider,
  Fade,
  styled,
  useTheme,
  alpha,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  CircularProgress,
  Snackbar,
  Alert
} from '@mui/material';
import {
  Play,
  Square,
  ClipboardList,
  User,
  Clock,
  Mic,
  ArrowRight,
  MoreVertical,
  Activity,
  Heart,
  Droplets,
  Thermometer,
  X,
  UserCheck,
  ChevronRight,
  Stethoscope
} from 'lucide-react';
import api from '../../api';
import socket from '../../socket';

// --- Types ---
interface Patient {
  id: string; // queue entry id
  patient_id: string; 
  queueNumber: string;
  name: string;
  age: number;
  gender: string;
  status: 'WAITING' | 'ARRIVED' | 'CALLING' | 'SERVING' | 'DONE' | 'SKIPPED';
  reason: string;
  checkInTime: string;
  vitals?: {
    bp: string;
    hr: string;
    temp: string;
    spo2: string;
  };
}

// --- Styled Components ---
const GlassCard = styled(Paper)(({ theme }) => ({
  background: alpha(theme.palette.background.paper, 0.05),
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
  borderRadius: 24,
  overflow: 'hidden',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  position: 'relative',
}));

const GlowBox = styled(Box)(({ color }: { color: string }) => ({
  position: 'absolute',
  width: '300px',
  height: '300px',
  background: `radial-gradient(circle, ${alpha(color, 0.15)} 0%, transparent 70%)`,
  filter: 'blur(60px)',
  pointerEvents: 'none',
  zIndex: 0,
}));

const StatCard = styled(Box)(({ theme }) => ({
  flex: 1,
  padding: theme.spacing(2.5),
  borderRadius: 20,
  background: alpha(theme.palette.divider, 0.03),
  border: `1px solid ${alpha(theme.palette.divider, 0.05)}`,
  display: 'flex',
  flexDirection: 'column',
  gap: 8
}));

export const DoctorQueueScreen: React.FC = () => {
  const theme = useTheme();
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPatientEntry, setSelectedPatientEntry] = useState<any | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [statsData, setStatsData] = useState<any>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean, message: string, severity: 'success' | 'error' | 'info' | 'warning' }>({ 
    open: false, 
    message: '', 
    severity: 'success' 
  });

  const handleCloseSnackbar = () => setSnackbar(prev => ({ ...prev, open: false }));

  const currentPatientEntry = queue.find(q => q.status?.toUpperCase() === 'SERVING') || null;
  const nextInLine = queue.filter(q => ['WAITING', 'ARRIVED', 'CALLING'].includes(q.status?.toUpperCase()));
  
  const stats = {
    waiting: statsData?.waiting || 0,
    arrived: statsData?.arrived || 0,
    completed: statsData?.done || 0,
    cancelled: statsData?.cancelled || 0
  };
  const loadQueue = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const myId = user.doctor_id || user.id || user.uid;

      // 1. Fetch from the specific mobile-aligned queue endpoint which returns BOTH queue and accurate daily stats
      const response = await api.get(`/queue/doctor/${myId}`);
      const drDataRaw = response.data;
      
      // The queue array only contains active patients from the backend
      let finalQueue = drDataRaw?.queue || (Array.isArray(drDataRaw) ? drDataRaw : []);

      // 2. Local date safety filter (just to ensure no stale data ghosts)
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      finalQueue = finalQueue.filter((q: any) => {
        const targetDateString = q.queue_date || q.created_at;
        let isToday = false;
        
        if (targetDateString) {
          const targetDate = new Date(targetDateString);
          isToday = targetDate >= startOfToday;
        } else {
          isToday = true;
        }

        const isActiveState = ['WAITING', 'ARRIVED', 'CALLING', 'SERVING'].includes(q.status?.toUpperCase());
        return isToday || isActiveState;
      });

      setQueue(finalQueue);

      // 3. Directly use the perfectly calculated stats from the backend database!
      // This solves the 'DONE dropping to 0' issue because the backend calculates this from the full database history,
      // unaffected by the active-only queue list.
      if (drDataRaw?.stats) {
        setStatsData({
          waiting: drDataRaw.stats.waiting || 0,
          arrived: drDataRaw.stats.arrived || drDataRaw.stats.calling || 0,
          done: drDataRaw.stats.done || 0,
          cancelled: (drDataRaw.stats.cancelled || 0) + (drDataRaw.stats.skipped || 0) + (drDataRaw.stats.noShow || 0)
        });
      } else {
        // Fallback if stats object is completely missing (should not happen on the new endpoint)
        setStatsData({
          waiting: finalQueue.filter((q: any) => q.status?.toUpperCase() === 'WAITING').length,
          arrived: finalQueue.filter((q: any) => ['ARRIVED', 'CALLING'].includes(q.status?.toUpperCase())).length,
          done: 0, 
          cancelled: finalQueue.filter((q: any) => ['SKIPPED', 'CANCELLED', 'NO_SHOW', 'CANCEL'].includes(q.status?.toUpperCase())).length
        });
      }

    } catch (err) {
      console.error('Master sync error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
    socket.connect();
    
    const handleUpdate = () => loadQueue();
    
    socket.on('queue:updated', handleUpdate);
    socket.on('queue:patient_updated', handleUpdate);
    socket.on('queue:global_update', handleUpdate);
    socket.on('queue:status_update', handleUpdate);
    socket.on('queue:patient_joined', handleUpdate);
    socket.on('queue:patient:joined', handleUpdate);
    socket.on('queue:update', handleUpdate);

    // Polling safety fallback
    const interval = setInterval(loadQueue, 15000);
    
    return () => {
      clearInterval(interval);
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:patient_updated', handleUpdate);
      socket.off('queue:global_update', handleUpdate);
      socket.off('queue:status_update', handleUpdate);
      socket.off('queue:patient_joined', handleUpdate);
      socket.off('queue:patient:joined', handleUpdate);
      socket.off('queue:update', handleUpdate);
      socket.disconnect();
    };
  }, []);

  const handleStartServing = async (queueId: string) => {
    setIsActionLoading(true);
    try {
      await api.post(`/doctor/queue/${queueId}/start-serving`);
      await loadQueue();
      setSelectedPatientEntry(null);
    } catch (err) {
      console.error('Failed to start serving:', err);
      setSnackbar({
        open: true,
        message: 'Could not start consultation. Please try again.',
        severity: 'error'
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleMarkDone = async (queueId: string) => {
    setIsActionLoading(true);
    try {
      await api.post(`/doctor/queue/${queueId}/mark-done`);
      await loadQueue();
      setSelectedPatientEntry(null);
      setSnackbar({
        open: true,
        message: 'Consultation marked as finished.',
        severity: 'success'
      });
    } catch (err) {
      console.error('Failed to mark done:', err);
      setSnackbar({
        open: true,
        message: 'Could not finish consultation.',
        severity: 'error'
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  const calculateAge = (dob: any) => {
    if (!dob) return 'N/A';
    try {
      const birthDate = new Date(dob);
      if (isNaN(birthDate.getTime())) return 'N/A';
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
      return age;
    } catch {
      return 'N/A';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'WAITING': return '#f59e0b';
      case 'ARRIVED': return '#3b82f6';
      case 'CALLING': return '#8b5cf6';
      case 'SERVING': return '#ef4444';
      case 'DONE': return '#10b981';
      default: return '#64748b';
    }
  };

  const renderVitals = (vitals: any) => {
    if (!vitals) return null;
    return (
      <Grid container spacing={2} sx={{ mt: 1 }}>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ p: 1, borderRadius: 2, bgcolor: alpha('#ef4444', 0.1), color: '#ef4444' }}>
              <Heart size={16} />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>BP</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{vitals.bp}</Typography>
            </Box>
          </Box>
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ p: 1, borderRadius: 2, bgcolor: alpha('#3b82f6', 0.1), color: '#3b82f6' }}>
              <Activity size={16} />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Heart Rate</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{vitals.hr}</Typography>
            </Box>
          </Box>
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ p: 1, borderRadius: 2, bgcolor: alpha('#f59e0b', 0.1), color: '#f59e0b' }}>
              <Thermometer size={16} />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Temp</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{vitals.temp}</Typography>
            </Box>
          </Box>
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ p: 1, borderRadius: 2, bgcolor: alpha('#10b981', 0.1), color: '#10b981' }}>
              <Droplets size={16} />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>SpO2</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{vitals.spo2}</Typography>
            </Box>
          </Box>
        </Grid>
      </Grid>
    );
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress sx={{ color: '#3b82f6' }} />
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', position: 'relative' }}>
      <Grid container spacing={3}>
        {/* Left Section: Overview & Metrics */}
        <Grid size={{ xs: 12, lg: 3 }}>
          <Stack spacing={4}>
            {/* Quick Metrics */}
            <GlassCard sx={{ p: 4 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1.5, display: 'block', mb: 3 }}>
                QUEUE OVERVIEW
              </Typography>
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 6 }}>
                  <StatCard sx={{ p: 1.5, gap: 0.5 }}>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: '#f59e0b', fontFamily: '"Outfit", sans-serif' }}>{stats.waiting}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, fontSize: '0.55rem' }}>WAITING</Typography>
                  </StatCard>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <StatCard sx={{ p: 1.5, gap: 0.5 }}>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: '#3b82f6', fontFamily: '"Outfit", sans-serif' }}>{stats.arrived}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, fontSize: '0.55rem' }}>ARRIVED</Typography>
                  </StatCard>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <StatCard sx={{ p: 1.5, gap: 0.5 }}>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: '#10b981', fontFamily: '"Outfit", sans-serif' }}>{stats.completed}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, fontSize: '0.55rem' }}>DONE</Typography>
                  </StatCard>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <StatCard sx={{ p: 1.5, gap: 0.5 }}>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: '#ef4444', fontFamily: '"Outfit", sans-serif' }}>{stats.cancelled}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, fontSize: '0.55rem' }}>CANCELLED</Typography>
                  </StatCard>
                </Grid>
              </Grid>
            </GlassCard>

            {/* Next in Line */}
            <GlassCard sx={{ p: 4, flex: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 2 }}>
                  NEXT IN LINE
                </Typography>
                <Chip label={`${nextInLine.length} Patients`} size="small" sx={{ bgcolor: alpha('#3b82f6', 0.1), color: '#3b82f6', fontWeight: 700 }} />
              </Box>
              
              <Stack spacing={2}>
                {nextInLine.length > 0 ? nextInLine.map((entry, index) => (
                  <Box 
                    key={entry.id} 
                    onClick={() => setSelectedPatientEntry(entry)}
                    sx={{ 
                      p: 2.5, 
                      borderRadius: 4, 
                      bgcolor: alpha(theme.palette.divider, 0.03),
                      border: `1px solid ${alpha(theme.palette.divider, 0.05)}`,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        bgcolor: alpha(theme.palette.divider, 0.06),
                        transform: 'translateX(4px)',
                        borderColor: alpha('#3b82f6', 0.3)
                      },
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Box sx={{ 
                        width: 48, height: 48, borderRadius: 3, 
                        bgcolor: alpha(getStatusColor(entry.status), 0.1),
                        color: getStatusColor(entry.status),
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 900, fontSize: '1rem'
                      }}>
                        {entry.queue_number}
                      </Box>
                      <Box>
                        <Typography variant="body1" sx={{ fontWeight: 800, color: '#fff' }}>{entry.patient_name}</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Clock size={12} /> {entry.check_in_time ? new Date(entry.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'} • {entry.patient?.gender || 'N/A'}
                        </Typography>
                      </Box>
                    </Box>
                    <IconButton 
                      size="small" 
                      sx={{ color: '#3b82f6' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        // Handle voice call alert logic here if needed
                      }}>
                      <Mic size={18} />
                    </IconButton>
                  </Box>
                )) : (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                      No patients in queue yet.
                    </Typography>
                  </Box>
                )}
              </Stack>

              <Button fullWidth sx={{ mt: 3, py: 1.5, borderRadius: 3, color: 'text.secondary', textTransform: 'none', fontWeight: 600 }}>
                View Full Queue
              </Button>
            </GlassCard>
          </Stack>
        </Grid>

        {/* Right Section: Now Serving (Main Focus) */}
        <Grid size={{ xs: 12, lg: 9 }}>
          {currentPatientEntry ? (
            <GlassCard sx={{ 
              p: 0, 
              height: '100%', 
              minHeight: 400, 
              display: 'flex', 
              flexDirection: 'column',
              border: `1px solid ${alpha('#ef4444', 0.2)}`,
              boxShadow: `0 32px 64px ${alpha('#000', 0.4)}`
            }}>
              <GlowBox color="#ef4444" sx={{ top: -100, right: -100 }} />
              <GlowBox color="#3b82f6" sx={{ bottom: -100, left: -100 }} />
              
              <Box sx={{ p: 5, flex: 1, position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 6 }}>
                  <Box>
                    <Chip 
                      label="NOW SERVING" 
                      sx={{ 
                        bgcolor: alpha('#ef4444', 0.1), 
                        color: '#ef4444', 
                        fontWeight: 900, 
                        letterSpacing: 2,
                        px: 2,
                        mb: 2,
                        fontSize: '0.75rem'
                      }} 
                    />
                    <Typography variant="h2" sx={{ fontWeight: 900, fontFamily: '"Outfit", sans-serif', color: '#fff', fontSize: { xs: '3rem', md: '4.5rem' }, lineHeight: 1 }}>
                      {currentPatientEntry.queue_number}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="body1" sx={{ fontWeight: 800, color: '#fff' }}>Room 204</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>General Clinical Suite</Typography>
                  </Box>
                </Box>

                <Grid container spacing={4} sx={{ mb: 6 }}>
                  <Grid size={{ xs: 12, md: 7 }}>
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 1 }}>
                        PATIENT DETAILS
                      </Typography>
                      <Typography variant="h3" sx={{ fontWeight: 800, color: '#fff', mb: 1.5, fontSize: { xs: '1.75rem', md: '2.5rem' } }}>
                        {currentPatientEntry.patient_name}
                      </Typography>
                      <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
                        <Chip icon={<User size={14} />} label={`${calculateAge(currentPatientEntry.patient?.dateOfBirth)} Years • ${currentPatientEntry.patient?.gender || 'N/A'}`} sx={{ bgcolor: alpha(theme.palette.divider, 0.1), color: '#fff', fontWeight: 600 }} />
                        <Chip icon={<Clock size={14} />} label={`Served since ${currentPatientEntry.consultation_start_time ? new Date(currentPatientEntry.consultation_start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '---'}`} sx={{ bgcolor: alpha(theme.palette.divider, 0.1), color: '#fff', fontWeight: 600 }} />
                      </Stack>
                      
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 1 }}>
                        REASON FOR VISIT
                      </Typography>
                      <Typography variant="body1" sx={{ color: 'text.primary', lineHeight: 1.6, bgcolor: alpha(theme.palette.divider, 0.03), p: 3, borderRadius: 4, borderLeft: '4px solid #ef4444' }}>
                        {currentPatientEntry.reason_for_visit}
                      </Typography>
                    </Box>
                  </Grid>
                  
                  <Grid size={{ xs: 12, md: 5 }}>
                    <Box sx={{ bgcolor: alpha(theme.palette.divider, 0.02), p: 3, borderRadius: 4, border: `1px solid ${alpha(theme.palette.divider, 0.05)}` }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 2 }}>
                        LATEST VITALS
                      </Typography>
                      {currentPatientEntry.vitals ? (
                        <Stack spacing={2.5}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>Blood Pressure</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 800, color: '#ef4444' }}>{currentPatientEntry.vitals.bp}</Typography>
                          </Box>
                          <LinearProgress variant="determinate" value={75} sx={{ height: 4, borderRadius: 2, bgcolor: alpha('#ef4444', 0.1), '& .MuiLinearProgress-bar': { bgcolor: '#ef4444' } }} />
                          
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>Heart Rate</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 800, color: '#3b82f6' }}>{currentPatientEntry.vitals.hr}</Typography>
                          </Box>
                          <LinearProgress variant="determinate" value={60} sx={{ height: 4, borderRadius: 2, bgcolor: alpha('#3b82f6', 0.1), '& .MuiLinearProgress-bar': { bgcolor: '#3b82f6' } }} />

                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>SpO2</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 800, color: '#10b981' }}>{currentPatientEntry.vitals.spo2}</Typography>
                          </Box>
                          <LinearProgress variant="determinate" value={98} sx={{ height: 4, borderRadius: 2, bgcolor: alpha('#10b981', 0.1), '& .MuiLinearProgress-bar': { bgcolor: '#10b981' } }} />
                        </Stack>
                      ) : (
                        <Box sx={{ py: 4, textAlign: 'center' }}>
                          <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                            Waiting for vitals entry...
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </Grid>
                </Grid>

                <Box sx={{ mt: 'auto', display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
                  <Button 
                    fullWidth 
                    variant="contained" 
                    size="large"
                    disabled={isActionLoading}
                    onClick={() => handleMarkDone(currentPatientEntry.id)}
                    startIcon={isActionLoading ? <CircularProgress size={20} color="inherit" /> : <Square size={20} />}
                    sx={{ 
                      py: 2, 
                      borderRadius: 4, 
                      bgcolor: '#ef4444',
                      fontSize: '1rem',
                      fontWeight: 800,
                      '&:hover': { bgcolor: '#dc2626' },
                      boxShadow: '0 10px 30px rgba(239,68,68,0.3)'
                    }}>
                    End Consultation
                  </Button>
                  <Button 
                    fullWidth 
                    variant="outlined" 
                    size="large"
                    startIcon={<ClipboardList size={20} />}
                    sx={{ 
                      py: 2, 
                      borderRadius: 4, 
                      color: '#fff', 
                      borderColor: alpha('#fff', 0.2),
                      fontSize: '1rem',
                      fontWeight: 800,
                      '&:hover': { bgcolor: alpha('#fff', 0.05), borderColor: alpha('#fff', 0.4) }
                    }}>
                    Open Medical Record
                  </Button>
                </Box>
              </Box>
            </GlassCard>
          ) : (
            <GlassCard sx={{ 
              p: 8, 
              height: '100%', 
              minHeight: 600, 
              display: 'flex', 
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              textAlign: 'center',
              border: `1px dashed ${alpha(theme.palette.divider, 0.2)}`,
            }}>
              <Box sx={{ 
                width: 120, height: 120, borderRadius: '50%', 
                bgcolor: alpha('#3b82f6', 0.1), color: '#3b82f6',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                mb: 4, border: `1px solid ${alpha('#3b82f6', 0.2)}`
              }}>
                <Stethoscope size={60} />
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 900, color: '#fff', mb: 2 }}>Ready for the next patient?</Typography>
              <Typography variant="body1" sx={{ color: 'text.secondary', maxWidth: 400, mb: 6 }}>
                Select a patient from the "Next in Line" list to begin their physical examination and consultation.
              </Typography>
              {nextInLine.length > 0 && (
                <Button 
                  variant="contained" 
                  size="large"
                  onClick={() => handleStartServing(nextInLine[0].id)}
                  startIcon={<Play size={20} />}
                  sx={{ 
                    py: 2, px: 6, borderRadius: 4, 
                    bgcolor: '#10b981', fontWeight: 800,
                    '&:hover': { bgcolor: '#059669' }
                  }}>
                  Serve Next: {nextInLine[0].queue_number}
                </Button>
              )}
            </GlassCard>
          )}
        </Grid>
      </Grid>

      {/* Patient Detail Modal */}
      <Dialog 
        open={!!selectedPatientEntry} 
        onClose={() => setSelectedPatientEntry(null)}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              background: '#1e293b',
              backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.05))',
              borderRadius: 6,
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 24px 70px rgba(0,0,0,0.5)'
            }
          }
        }}>
        <DialogTitle sx={{ p: 4, pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ 
              width: 56, height: 56, borderRadius: 3, 
              bgcolor: alpha(getStatusColor(selectedPatientEntry?.status || ''), 0.1),
              color: getStatusColor(selectedPatientEntry?.status || ''),
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 900, fontSize: '1.2rem'
            }}>
              {selectedPatientEntry?.queue_number}
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 900, color: '#fff' }}>{selectedPatientEntry?.patient_name}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {calculateAge(selectedPatientEntry?.patient?.dateOfBirth)}Y • {selectedPatientEntry?.patient?.gender}
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={() => setSelectedPatientEntry(null)} sx={{ color: 'text.secondary' }}>
            <X size={20} />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 4 }}>
          <Stack spacing={4}>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 1.5 }}>
                EXPECTED VISIT DETAILS
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.primary', bgcolor: alpha('#fff', 0.02), p: 3, borderRadius: 4, border: '1px solid rgba(255,255,255,0.05)' }}>
                {selectedPatientEntry?.reason_for_visit || "No reason specified."}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 2 }}>
                QUICK SUMMARY
              </Typography>
              <Grid container spacing={2}>
                <Grid xs={6}>
                  <Box sx={{ p: 2, borderRadius: 3, bgcolor: alpha('#fff', 0.02), border: '1px solid rgba(255,255,255,0.05)' }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Relationship</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#fff' }}>{selectedPatientEntry?.patient?.relationshipToUser || 'N/A'}</Typography>
                  </Box>
                </Grid>
                <Grid xs={6}>
                  <Box sx={{ p: 2, borderRadius: 3, bgcolor: alpha('#fff', 0.02), border: '1px solid rgba(255,255,255,0.05)' }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Type</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#3b82f6' }}>{selectedPatientEntry?.queue_type?.toUpperCase()}</Typography>
                  </Box>
                </Grid>
              </Grid>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 4, pt: 0, gap: 2 }}>
          <Button 
            fullWidth 
            variant="contained" 
            disabled={isActionLoading}
            onClick={() => handleStartServing(selectedPatientEntry.id)}
            startIcon={isActionLoading ? <CircularProgress size={20} color="inherit" /> : <UserCheck size={20} />}
            sx={{ 
              py: 2, 
              borderRadius: 4, 
              bgcolor: '#3b82f6',
              fontWeight: 800,
              '&:hover': { bgcolor: '#2563eb' }
            }}>
            Start Serving
          </Button>
          <Button 
            fullWidth 
            variant="outlined" 
            sx={{ 
              py: 2, 
              borderRadius: 4, 
              color: '#fff', 
              borderColor: alpha('#fff', 0.2),
              fontWeight: 800,
              '&:hover': { bgcolor: alpha('#fff', 0.05), borderColor: alpha('#fff', 0.4) }
            }}>
            Open Profile
          </Button>
        </DialogActions>
      </Dialog>
      
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={4000} 
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} variant="filled" sx={{ width: '100%', borderRadius: 3, fontWeight: 600 }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};
