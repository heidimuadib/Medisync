import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Button,
  Avatar,
  Chip,
  Fade,
  CircularProgress,
  Stack,
  useTheme,
  Divider,
  Paper,
  styled,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  TextField,
  alpha,
} from '@mui/material';
import { 
  CheckCircle, 
  Clock, 
  Stethoscope, 
  Video, 
  Users, 
  Sparkles,
  Building,
  ArrowLeft,
  X,
  Search
} from 'lucide-react';
import api from '../../../api';
import socket from '../../../socket';

// --- Types ---
type Doctor = {
  id: string; // the doctor's user_id
  doctorId: string; // the doctor's database id
  name: string;
  specialization: string;
  available: boolean;
  estimatedWaitMinutes: number;
  patientsInQueue: number;
  nowServingQueueNumber: string;
  roomInfo: string;
};

type QueueStatus = 'WAITING' | 'ARRIVED' | 'CALLING' | 'SERVING';

type QueueState = {
  active: boolean;
  status: QueueStatus;
  queueNumber: string;
  patientsAhead: number;
  estimatedWaitMinutes: number;
  nowServing: string;
  queueId: string | null;
  patientId: string | null;
};

// --- Custom Styled Components ---
const GlassCard = styled(Paper)(({ theme }) => {
  const isDark = theme.palette.mode === 'dark';
  return {
    background: isDark ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255, 255, 255, 0.7)',
    backdropFilter: 'blur(24px)',
    WebkitBackdropFilter: 'blur(24px)',
    border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.6)'}`,
    borderRadius: 20,
    boxShadow: isDark 
      ? '0 16px 40px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.05)' 
      : '0 16px 40px rgba(148,163,184,0.1), inset 0 1px 0 rgba(255,255,255,0.5)',
    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
    overflow: 'hidden',
  };
});

export const PatientQueueScreen: React.FC = () => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  
  // --- State ---
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [isQueueJoined, setIsQueueJoined] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  
  const [queueData, setQueueData] = useState<QueueState>({
    active: false,
    status: 'WAITING',
    queueNumber: '',
    patientsAhead: 0,
    estimatedWaitMinutes: 0,
    nowServing: '',
    queueId: null,
    patientId: null,
  });

  const selectedDoctor = selectedDoctorId ? doctors.find(d => d.id === selectedDoctorId) || null : null;

  // --- Derived State for Filters ---
  const categories = ['All Categories', ...Array.from(new Set(doctors.map(d => d.specialization)))];

  const filteredDoctors = doctors.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          doc.specialization.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All Categories' || doc.specialization === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // --- Data Fetching ---
  const loadDoctors = async () => {
    try {
      const response = await api.get('/patient/doctors');
      const docs = response.data?.doctors || [];
      const formattedDocs: Doctor[] = docs.map((d: any) => ({
        id: d.userId, // use userId because `patient/walk-in` expects `doctorUserId`
        doctorId: d.id,
        name: `Dr. ${d.firstName} ${d.lastName}`,
        specialization: d.specialization || 'General',
        available: d.isAvailable,
        estimatedWaitMinutes: (d.waitingCount || 0) * 15,
        patientsInQueue: d.waitingCount || 0,
        nowServingQueueNumber: 'None', // will be dynamically loaded via getDoctorPreview
        roomInfo: `Room ${d.roomNumber || 'TBD'}`
      }));
      setDoctors(formattedDocs);
    } catch (err) {
      console.error('Failed to load doctors:', err);
    }
  };

  const loadQueueStatus = async () => {
    try {
      const resp = await api.get('/queue/patient/status');
      if (resp.data && resp.data.joined) {
        setQueueData({
          active: true,
          status: resp.data.status,
          queueNumber: resp.data.queueNumber,
          patientsAhead: resp.data.peopleAhead || 0,
          estimatedWaitMinutes: resp.data.etaMinutes || 0,
          nowServing: resp.data.nowServing || '',
          queueId: resp.data.id,
          patientId: resp.data.patientId,
        });
        setSelectedDoctorId(resp.data.doctorUserId);
        setIsQueueJoined(true);
      } else {
        setQueueData(prev => ({ ...prev, active: false }));
        setIsQueueJoined(false);
      }
    } catch(err) {
      console.error('Failed to load queue status', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDoctorPreview = async (userId: string) => {
    try {
      const resp = await api.get(`/queue/doctor/${userId}/queue-for-patients`);
      if (resp.data) {
        setDoctors(prevs => prevs.map(doc => {
          if (doc.id === userId) {
             const upcomingCount = resp.data.queue ? resp.data.queue.length : 0;
             return {
               ...doc,
               patientsInQueue: upcomingCount,
               estimatedWaitMinutes: upcomingCount * 15,
               nowServingQueueNumber: resp.data.nowServing || 'None',
             };
          }
          return doc;
        }));
      }
    } catch(err) {
      console.error('Failed to load doctor preview', err);
    }
  };

  const refreshAppData = async (overrideSelectedId?: string) => {
    await Promise.all([loadDoctors(), loadQueueStatus()]);
    // The previous calls might have caused a new render pass, so we rely on functional updates or optional parameters
    if (selectedDoctorId || overrideSelectedId) {
      loadDoctorPreview(overrideSelectedId || selectedDoctorId as string);
    }
  };

  useEffect(() => {
    // If selected doctor changes, fetch their preview
    if (selectedDoctorId) {
      loadDoctorPreview(selectedDoctorId);
    }
  }, [selectedDoctorId]);

  useEffect(() => {
    refreshAppData();
    socket.connect();
    
    const onHandleUpdate = () => refreshAppData();
    
    socket.on('queue:updated', onHandleUpdate);
    socket.on('queue:patient_updated', onHandleUpdate);
    socket.on('queue:global_update', onHandleUpdate);
    
    return () => {
      socket.off('queue:updated', onHandleUpdate);
      socket.off('queue:patient_updated', onHandleUpdate);
      socket.off('queue:global_update', onHandleUpdate);
      socket.disconnect();
    }
  }, []);

  const getStatusConfig = (status: QueueStatus) => {
    if (!isQueueJoined) return { color: '#64748b', bg: 'rgba(100, 116, 139, 0.1)', label: 'Queue Status' };
    
    switch(status) {
      case 'WAITING': return { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', label: 'Waiting List' };
      case 'ARRIVED': return { color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)', label: 'Checked In' };
      case 'CALLING': return { color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.1)', label: 'Being Called' };
      case 'SERVING': return { color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)', label: 'In Consultation' };
      default: return { color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.1)', label: 'Unknown' };
    }
  };

  const statusConfig = getStatusConfig(queueData.status);

  // --- Handlers ---
  const handleSelectDoctor = async (doctor: Doctor) => {
    if (!doctor.available) return;
    
    // Optionally pre-fetch preview data to ensure accurate UI numbers immediately
    await loadDoctorPreview(doctor.id);
    
    setSelectedDoctorId(doctor.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenJoinModal = () => {
    setIsModalOpen(true);
  };

  const handleConfirmJoin = async () => {
    if (!selectedDoctor) return;
    
    setIsJoining(true);
    
    try {
      await api.post('/queue/patient/walk-in', {
        doctorUserId: selectedDoctor.id, // route maps user_id to internal doctor_id
        reasonForVisit: reason
      });
      // the socket automatically refreshes status via `queue:patient_updated`
      await refreshAppData();
      setIsModalOpen(false);
    } catch(err) {
      console.error('Failed to join queue', err);
    } finally {
      setIsJoining(false);
    }
  };

  const handleLeaveQueue = async () => {
    try {
      await api.post('/queue/patient/leave');
      setQueueData(prev => ({ ...prev, active: false }));
      setIsQueueJoined(false);
      setSelectedDoctorId(null);
      setReason('');
      await refreshAppData();
    } catch(err) {
      console.error('Failed to leave queue', err);
    }
  };

  // --- Render Sections ---

  const renderDoctorSelection = () => (
    <Fade in={!selectedDoctorId} timeout={600}>
      <Box sx={{ display: selectedDoctorId ? 'none' : 'block' }}>
        {/* Modern Header Section */}
        <Box sx={{ mb: 6 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1 }}>
            <Typography variant="h4" sx={{ 
              fontWeight: 900, 
              fontFamily: '"Outfit", sans-serif',
              letterSpacing: -1,
              color: 'text.primary'
            }}>
              Consultation Queue
            </Typography>
            <Box sx={{ 
              display: 'flex', alignItems: 'center', gap: 1, 
              px: 1.5, py: 0.5, borderRadius: 2, 
              bgcolor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)'
            }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981', animation: 'pulse 1.5s infinite' }} />
              <Typography variant="caption" sx={{ fontWeight: 800, color: '#10b981', textTransform: 'uppercase', letterSpacing: 1 }}>Live</Typography>
            </Box>
          </Stack>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 500 }}>
            Monitor wait times and secure your spot in line from anywhere.
          </Typography>
        </Box>

        {/* Top Summary Stats (Staff Style) */}
        <Grid container spacing={2} sx={{ mb: 6 }}>
          {[
            { label: 'Available Doctors', count: doctors.filter(d => d.available).length, color: '#3b82f6', icon: <Stethoscope size={18} /> },
            { label: 'Wait Estimate', count: `${doctors.reduce((acc, d) => Math.min(acc, d.estimatedWaitMinutes), 999)}m`, color: '#f59e0b', icon: <Clock size={18} /> },
            { label: 'Busy Clinic', count: doctors.reduce((acc, d) => acc + d.patientsInQueue, 0), color: '#8b5cf6', icon: <Users size={18} /> },
          ].map(s => (
            <Grid xs={12} sm={4} key={s.label}>
              <Box sx={{ 
                background: isDarkMode ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255, 255, 255, 0.7)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                borderRadius: 5,
                boxShadow: isDarkMode 
                  ? '0 16px 40px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.05)' 
                  : '0 16px 40px rgba(148,163,184,0.1), inset 0 1px 0 rgba(255,255,255,0.5)',
                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                bgcolor: isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.6)',
                border: `1px solid ${s.color}20`
              }}>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 900, color: s.color, lineHeight: 1 }}>{s.count}</Typography>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 1 }}>{s.label}</Typography>
                </Box>
                <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: `${s.color}15`, color: s.color }}>{s.icon}</Box>
              </Box>
            </Grid>
          ))}
        </Grid>

        {/* --- Search and Filters --- */}
        <Box sx={{ mb: 4, display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
          <TextField
            placeholder="Search doctors by name or specialization..."
            variant="outlined"
            size="medium"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: <Search size={20} style={{ color: '#94a3b8', marginRight: 8 }} />,
              sx: {
                bgcolor: isDarkMode ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255, 255, 255, 0.7)',
                backdropFilter: 'blur(12px)',
                borderRadius: 4,
                fontWeight: 600,
                '& fieldset': { borderColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' },
                '&:hover fieldset': { borderColor: '#3b82f6' },
                '&.Mui-focused fieldset': { borderColor: '#3b82f6', borderWidth: 2 },
              }
            }}
            sx={{ flex: 1 }}
          />
          <Stack direction="row" spacing={1.5} sx={{ overflowX: 'auto', pb: { xs: 1, md: 0 }, '&::-webkit-scrollbar': { display: 'none' }, pt: {xs: 1, md: 0}, alignItems: 'center' }}>
            {categories.map(cat => (
              <Chip
                key={cat}
                label={cat}
                onClick={() => setSelectedCategory(cat)}
                sx={{
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  px: 1,
                  py: 2.5,
                  borderRadius: 3,
                  bgcolor: selectedCategory === cat ? '#3b82f6' : (isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.7)'),
                  color: selectedCategory === cat ? '#fff' : 'text.primary',
                  cursor: 'pointer',
                  backdropFilter: 'blur(12px)',
                  border: `1px solid ${selectedCategory === cat ? 'transparent' : (isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)')}`,
                  boxShadow: selectedCategory === cat ? '0 8px 16px rgba(59,130,246,0.3)' : 'none',
                  transition: 'all 0.2s',
                  '&:hover': {
                    bgcolor: selectedCategory === cat ? '#2563eb' : (isDarkMode ? 'rgba(255,255,255,0.15)' : '#ffffff'),
                    transform: 'translateY(-2px)'
                  }
                }}
              />
            ))}
          </Stack>
        </Box>

        {/* Doctor Grid */}
        <Grid container spacing={4} sx={{ mb: 4 }}>
          {filteredDoctors.length === 0 ? (
            <Grid xs={12}>
              <Box sx={{ 
                p: 6, 
                textAlign: 'center', 
                bgcolor: isDarkMode ? 'rgba(15,23,42,0.4)' : 'rgba(255,255,255,0.5)',
                borderRadius: 4,
                border: '1px dashed rgba(148,163,184,0.3)'
              }}>
                <Search size={48} style={{ color: '#94a3b8', opacity: 0.5, marginBottom: 16 }} />
                <Typography variant="h6" sx={{ color: 'text.secondary', fontWeight: 600 }}>No doctors found matching your search.</Typography>
              </Box>
            </Grid>
          ) : filteredDoctors.map((doc) => {
            const isSelected = selectedDoctorId === doc.id;
            
            return (
              <Grid xs={12} md={4} key={doc.id}>
                <GlassCard
                  sx={{
                    opacity: doc.available ? 1 : 0.65,
                    transform: 'none',
                    '&:hover': doc.available ? {
                      transform: 'translateY(-6px)',
                      boxShadow: isDarkMode ? '0 32px 64px rgba(0,0,0,0.5)' : '0 32px 64px rgba(59,130,246,0.1)',
                      borderColor: isDarkMode ? 'rgba(255,255,255,0.15)' : 'rgba(59,130,246,0.2)',
                    } : {},
                  }}
                >
                  <Box sx={{ p: 4, display: 'flex', flexDirection: 'column', height: '100%' }}>
                    {/* Header */}
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                      <Avatar sx={{ 
                        width: 56, height: 56, 
                        bgcolor: doc.available ? (isDarkMode ? 'rgba(59,130,246,0.15)' : '#eff6ff') : 'Action.disabledBackground', 
                        color: doc.available ? '#3b82f6' : 'text.disabled',
                      }}>
                        <Stethoscope size={28} />
                      </Avatar>
                      <Chip 
                        label={doc.available ? 'Available' : 'Unavailable'} 
                        size="small"
                        sx={{ 
                          fontWeight: 700,
                          height: 28,
                          bgcolor: doc.available ? 'transparent' : 'rgba(239, 68, 68, 0.1)',
                          color: doc.available ? '#10b981' : '#ef4444',
                          border: doc.available ? '1px solid rgba(16, 185, 129, 0.5)' : 'none',
                        }} 
                      />
                    </Box>

                    {/* Info */}
                    <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: '"Outfit", sans-serif', mb: 0.5, color: 'text.primary' }}>
                      {doc.name}
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 500, mb: 4, display: 'flex', alignItems: 'center' }}>
                       {doc.specialization} <Box component="span" sx={{ mx: 1, opacity: 0.3 }}>•</Box> {doc.roomInfo}
                    </Typography>

                    {/* Stats Box */}
                    <Box sx={{ bgcolor: isDarkMode ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.02)', borderRadius: 4, p: 2.5, mb: 4, mt: 'auto' }}>
                      <Grid container spacing={2}>
                        <Grid xs={6}>
                          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', mb: 0.5, fontWeight: 600 }}>
                            <Clock size={14} style={{ marginRight: 6 }} /> Est. Wait
                          </Typography>
                          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>{doc.estimatedWaitMinutes} mins</Typography>
                        </Grid>
                        <Grid xs={6}>
                          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', mb: 0.5, fontWeight: 600 }}>
                            <Users size={14} style={{ marginRight: 6 }} /> Queue
                          </Typography>
                          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>{doc.patientsInQueue}</Typography>
                        </Grid>
                      </Grid>
                    </Box>

                    <Button 
                      fullWidth 
                      variant="contained"
                      disabled={!doc.available}
                      onClick={() => handleSelectDoctor(doc)}
                      sx={{ 
                        py: 2, 
                        borderRadius: 3, 
                        fontWeight: 800,
                        fontSize: '1rem',
                        textTransform: 'none',
                        bgcolor: '#3b82f6',
                        color: '#fff',
                        boxShadow: 'none',
                        '&:hover': { bgcolor: '#2563eb', boxShadow: '0 8px 20px rgba(59,130,246,0.3)' }
                      }}
                    >
                      {doc.available ? 'Select Doctor' : 'Currently Offline'}
                    </Button>
                  </Box>
                </GlassCard>
              </Grid>
            );
          })}
        </Grid>
      </Box>
    </Fade>
  );

  const renderActiveTracker = () => {
    // Determine which doctor data to display (either confirmed queue or preview selected)
    const activeDocId = isQueueJoined ? queueData.doctor?.id : selectedDoctorId;
    const doc = doctors.find(d => d.id === activeDocId) || selectedDoctor;
    if (!doc) return null;

    return (
      <Fade in={!!selectedDoctorId || isQueueJoined} timeout={600}>
        <Box sx={{ maxWidth: 1200, mx: 'auto', display: (selectedDoctorId || isQueueJoined) ? 'block' : 'none' }}>
          
          {/* Header Section for Tracker */}
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -1, mb: 0.5 }}>{isQueueJoined ? 'Status Tracker' : 'Secure Your Spot'}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                {isQueueJoined ? `Live updates for Dr. ${doc.name.split(' ')[1]}` : `Reviewing Dr. ${doc.name.split(' ')[1]}'s current schedule.`}
              </Typography>
            </Box>
          {!isQueueJoined && (
            <Button 
              startIcon={<ArrowLeft size={18} />} 
              onClick={() => setSelectedDoctorId(null)}
              variant="outlined"
              sx={{ borderRadius: 3, fontWeight: 700, borderColor: subtle(0.12), px: 3 }}
            >
              Back
            </Button>
          )}
        </Stack>
        
        {/* Main Interface Grid */}
        <Grid container spacing={4}>
          
          {/* Left Column: Big Ticket */}
          <Grid xs={12} md={7} lg={8}>
            <GlassCard sx={{ 
              p: 0, height: '100%', position: 'relative', 
              border: `2px solid ${statusConfig.color}60`, 
              boxShadow: `0 32px 64px ${statusConfig.color}20`,
              background: isDarkMode ? `linear-gradient(135deg, rgba(15, 23, 42, 0.8) 0%, ${statusConfig.color}10 100%)` : '#fff'
            }}>
              
              {/* Massive Ambient Glow */}
              <Box sx={{ 
                position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                width: 500, height: 500, background: `radial-gradient(circle, ${statusConfig.color}20 0%, transparent 70%)`,
                filter: 'blur(80px)', pointerEvents: 'none', zIndex: 0
              }} />

              <Box sx={{ position: 'relative', zIndex: 1, p: { xs: 5, md: 8 }, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 450 }}>
                
                <Box sx={{ mb: 5 }}>
                  <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 900, mb: 1, fontFamily: '"Outfit", sans-serif' }}>
                    {doc.name}
                  </Typography>
                  <Chip 
                    label={doc.roomInfo} 
                    size="small"
                    sx={{ fontWeight: 800, bgcolor: `${statusConfig.color}15`, color: statusConfig.color, border: `1px solid ${statusConfig.color}30` }}
                  />
                </Box>

                <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 900, letterSpacing: 5, mb: 1, display: 'block', textTransform: 'uppercase', fontSize: '0.75rem' }}>
                  {isQueueJoined ? 'YOUR TICKET' : 'NOW SERVING'}
                </Typography>
                
                <Typography variant="inherit" sx={{ 
                  fontWeight: 900, 
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: { xs: '7rem', sm: '9rem', md: '11rem' },
                  lineHeight: 1,
                  background: isDarkMode ? `linear-gradient(180deg, #ffffff 0%, ${statusConfig.color} 120%)` : `linear-gradient(180deg, #0f172a 30%, ${statusConfig.color} 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: `drop-shadow(0 0 30px ${statusConfig.color}30)`,
                  mb: 2
                }}>
                  {isQueueJoined ? queueData.queueNumber : doc.nowServingQueueNumber}
                </Typography>

                <Stack direction="row" spacing={3} sx={{ mt: 3 }}>
                   <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block' }}>Estimated Arrival</Typography>
                      <Typography variant="body1" sx={{ fontWeight: 800 }}>{isQueueJoined ? queueData.estimatedWaitMinutes : doc.estimatedWaitMinutes} mins</Typography>
                   </Box>
                   <Divider orientation="vertical" flexItem sx={{ borderColor: subtle(0.1) }} />
                   <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block' }}>Status</Typography>
                      <Typography variant="body1" sx={{ fontWeight: 800, color: statusConfig.color }}>{statusConfig.label}</Typography>
                   </Box>
                </Stack>
              </Box>
            </GlassCard>
          </Grid>

          {/* Right Column: Live Insights */}
          <Grid xs={12} md={5} lg={4}>
            <Stack spacing={3} sx={{ height: '100%' }}>
              
              {/* Insight 1: Patients Ahead / Upcoming */}
              <GlassCard sx={{ p: 4 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Avatar sx={{ bgcolor: 'rgba(59,130,246,0.1)', color: '#3b82f6', mr: 2, width: 44, height: 44 }}><Users size={20} /></Avatar>
                  <Typography variant="h6" sx={{ fontWeight: 800, fontSize: '1.1rem' }}>
                    {isQueueJoined ? 'Patients Ahead' : 'Next & Upcoming'}
                  </Typography>
                </Box>
                
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, display: 'block', mb: 0.5 }}>
                    Next In Line
                  </Typography>
                  
                  {(() => {
                    const servingStr = (doc.nowServingQueueNumber && doc.nowServingQueueNumber !== 'None') ? doc.nowServingQueueNumber : 'A-0';
                    const parts = servingStr.split('-');
                    const prefix = parts.length > 1 ? parts[0] : 'A';
                    const currentNum = parts.length > 1 ? parseInt(parts[1]) : 0;
                    
                    const nextTicket = doc.patientsInQueue > 0 ? `${prefix}-${currentNum + 1}` : 'None';
                    
                    const upcoming = [];
                    if (doc.patientsInQueue > 1) {
                      for(let i = 2; i <= Math.min(doc.patientsInQueue, 4); i++) {
                        upcoming.push(`${prefix}-${currentNum + i}`);
                      }
                    }
                    
                    return (
                      <Box sx={{ mt: 1 }}>
                        <Typography variant="h3" sx={{ fontWeight: 900, fontFamily: '"Outfit", sans-serif', color: '#3b82f6', mb: 2 }}>
                          {nextTicket}
                        </Typography>
                        
                        {(upcoming.length > 0 || !isQueueJoined) && (
                          <>
                            <Divider sx={{ mb: 2, borderColor: isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' }} />
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, display: 'block', mb: 1 }}>
                              Upcoming Tickets
                            </Typography>
                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                              {upcoming.map(ticket => (
                                <Chip 
                                  key={ticket} 
                                  label={ticket} 
                                  size="small" 
                                  sx={{ 
                                    fontWeight: 700, 
                                    bgcolor: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                                    color: 'text.primary',
                                    borderRadius: 2
                                  }} 
                                />
                              ))}
                              {doc.patientsInQueue > 4 && (
                                <Chip label={`+${doc.patientsInQueue - 4} more`} size="small" sx={{ fontWeight: 600, bgcolor: 'transparent', color: 'text.secondary' }} />
                              )}
                            </Stack>
                          </>
                        )}
                      </Box>
                    );
                  })()}
                </Box>
              </GlassCard>

              {/* Insight 2: Wait Time */}
              <GlassCard sx={{ p: 4, flex: 1, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Avatar sx={{ bgcolor: 'rgba(139,92,246,0.1)', color: '#8b5cf6', mr: 2, width: 44, height: 44 }}><Clock size={20} /></Avatar>
                  <Typography variant="h6" sx={{ fontWeight: 800, fontSize: '1.1rem' }}>Estimated Wait</Typography>
                </Box>
                <Typography variant="h2" sx={{ fontWeight: 900, fontFamily: '"Outfit", sans-serif', color: 'text.primary', mb: 1 }}>
                  ~{isQueueJoined ? queueData.estimatedWaitMinutes : doc.estimatedWaitMinutes} <span style={{ fontSize: '1.25rem', fontWeight: 600, color: '#94a3b8' }}>mins</span>
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 4 }}>
                  This is an automatic estimate and may change dynamically.
                </Typography>
                
                <Box sx={{ bgcolor: alpha(statusConfig.color, 0.1), p: 2, borderRadius: 3, mt: 'auto', border: `1px solid ${alpha(statusConfig.color, 0.2)}` }}>
                   <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>Your Status:</Typography>
                   <Typography variant="h6" sx={{ fontWeight: 800, color: statusConfig.color, display: 'flex', alignItems: 'center', fontFamily: '"Outfit", sans-serif' }}>
                     {isQueueJoined ? <CheckCircle size={20} style={{ marginRight: 8 }} /> : <Sparkles size={20} style={{ marginRight: 8 }} />}
                     {statusConfig.label}
                   </Typography>
                </Box>
              </GlassCard>

              {/* Action */}
              <Box sx={{ pt: 1 }}>
                {!isQueueJoined ? (
                  <Button 
                    fullWidth variant="contained" 
                    onClick={handleOpenJoinModal}
                    sx={{ 
                      py: 2, fontWeight: 800, borderRadius: 3, fontSize: '1.05rem', 
                      background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)',
                      boxShadow: '0 8px 20px rgba(59,130,246,0.3)',
                      '&:hover': { transform: 'translateY(-2px)', background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)' }
                    }}
                  >
                    Join Queue
                  </Button>
                ) : (
                  <Button 
                    fullWidth variant="text" color="error" 
                    onClick={handleLeaveQueue}
                    sx={{ py: 1.5, fontWeight: 700, borderRadius: 3, '&:hover': { bgcolor: 'rgba(239,68,68,0.1)' } }}
                  >
                    Cancel / Leave Queue
                  </Button>
                )}
              </Box>

            </Stack>
          </Grid>
        </Grid>

        {/* --- Reason For Visit Modal --- */}
        <Dialog 
          open={isModalOpen} 
          onClose={() => !isJoining && setIsModalOpen(false)}
          PaperProps={{
            style: {
              background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : '#ffffff',
              backdropFilter: 'blur(24px)',
              border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)',
              borderRadius: 24,
              boxShadow: '0 32px 64px rgba(0,0,0,0.4)',
              width: '100%',
              maxWidth: 500
            }
          }}
        >
          <DialogTitle sx={{ p: 4, pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: '"Outfit", sans-serif' }}>
              Confirm Visit
            </Typography>
            <IconButton onClick={() => !isJoining && setIsModalOpen(false)} sx={{ color: 'text.secondary' }}>
              <X size={20} />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ px: 4, pb: 4 }}>
            <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3 }}>
              Please provide a brief reason for your visit so the doctor can prepare ahead of time.
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              placeholder="e.g. Regular checkup, persistent cough, etc."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  bgcolor: isDarkMode ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.02)',
                  borderRadius: 3,
                  '&.Mui-focused fieldset': { borderColor: '#3b82f6', borderWidth: 2 },
                  '&:hover fieldset': { borderColor: '#3b82f6' }
                }
              }}
            />
          </DialogContent>
          <DialogActions sx={{ p: 4, pt: 0, justifyContent: 'space-between' }}>
            <Button 
              onClick={() => setIsModalOpen(false)} 
              disabled={isJoining}
              sx={{ color: 'text.secondary', fontWeight: 700, px: 3 }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleConfirmJoin}
              disabled={isJoining}
              sx={{ 
                px: 4, py: 1.5, borderRadius: 3, fontWeight: 800, 
                bgcolor: '#3b82f6', color: '#fff',
                '&:hover': { bgcolor: '#2563eb' } 
              }}
            >
              {isJoining ? <CircularProgress size={20} color="inherit" /> : 'Confirm & Join'}
            </Button>
          </DialogActions>
        </Dialog>

      </Box>
    </Fade>
    );
  };

  const subtle = (o: number) => isDarkMode ? `rgba(255,255,255,${o})` : `rgba(0,0,0,${o})`;

  return (
    <Box sx={{ pb: 10, pt: { xs: 2, md: 4 } }}>
      {renderDoctorSelection()}
      {renderActiveTracker()}
    </Box>
  );
};

export default PatientQueueScreen;
